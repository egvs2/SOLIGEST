const { sequelize } = require('../models');
const atendimentoRepository = require('../repositories/AtendimentoRepository');
const {
  STATUS_ATENDIMENTO,
  TRANSICOES_ATENDIMENTO,
  STATUS_FINAIS_ATENDIMENTO,
  HORARIO_FUNCIONAMENTO,
  INTERVALO_SUGESTOES_MINUTOS,
  MAX_SUGESTOES,
} = require('../constants/atendimento');
const {
  validarAgendamento,
  validarMudancaStatus,
  validarFiltrosAgenda,
  validarConsultaDisponibilidade,
  normalizarCodigo,
} = require('../validators/atendimentoValidator');
const {
  MS_MINUTO,
  montarDataHora,
  partesBrasilia,
  normalizarSala,
  chaveSala,
  encontrarConflitos,
  horariosLivres,
} = require('../utils/agenda');
const { hojeIso, somarDias } = require('../utils/data');
const AppError = require('../utils/AppError');

const TENTATIVAS_DEADLOCK = 3;

function idValido(id) {
  return /^\d+$/.test(String(id)) && Number(id) > 0;
}

function textoOuNulo(valor) {
  return typeof valor === 'string' && valor.trim() ? valor.trim() : null;
}

// Dois agendamentos simultâneos na mesma sala e faixa de horário podem terminar em
// deadlock no InnoDB (os dois travam o mesmo vão do índice). O banco aborta um deles;
// repetir a transação faz esse segundo enxergar o primeiro e receber 409.
async function emTransacaoComRetentativa(trabalho) {
  for (let tentativa = 1; ; tentativa += 1) {
    try {
      return await sequelize.transaction(trabalho);
    } catch (err) {
      const deadlock = err?.parent?.code === 'ER_LOCK_DEADLOCK' || err?.original?.code === 'ER_LOCK_DEADLOCK';
      if (!deadlock || tentativa >= TENTATIVAS_DEADLOCK) throw err;
    }
  }
}

// Campos de calendário em horário de Brasília, além dos campos do modelo.
function formatarAtendimento(atendimento) {
  const dados = atendimento.toJSON ? atendimento.toJSON() : { ...atendimento };
  const inicio = partesBrasilia(dados.dataHoraInicio);
  const fim = partesBrasilia(dados.dataHoraFim);
  return {
    ...dados,
    titulo: `${dados.tipoAtendimento} - ${dados.nomeBeneficiario}`,
    inicio: new Date(dados.dataHoraInicio).toISOString(),
    fim: new Date(dados.dataHoraFim).toISOString(),
    data: inicio.data,
    horaInicio: inicio.hora,
    horaFim: fim.hora,
    duracaoMinutos: Math.round((new Date(dados.dataHoraFim) - new Date(dados.dataHoraInicio)) / MS_MINUTO),
    proximosStatus: [...(TRANSICOES_ATENDIMENTO[dados.status] || [])],
  };
}

// Só o necessário para o gestor entender o conflito (sem dados do beneficiário).
function resumirOcupacao(at) {
  return {
    id: at.id,
    data: partesBrasilia(at.dataHoraInicio).data,
    horaInicio: partesBrasilia(at.dataHoraInicio).hora,
    horaFim: partesBrasilia(at.dataHoraFim).hora,
    voluntarioId: at.voluntarioId,
    sala: at.sala,
    status: at.status,
  };
}

function inicioEFimDoDia(data) {
  return { inicio: montarDataHora(data, '00:00'), fim: montarDataHora(somarDias(data, 1), '00:00') };
}

class AtendimentoService {
  // Passos 2 a 5 do UC-03: valida, verifica choque de horário e grava com status Agendado.
  async agendar(dados) {
    const pedido = this.montarPedido(dados);

    const resultado = await emTransacaoComRetentativa(async (transaction) => {
      await this.exigirVoluntarioAtivo(pedido.voluntarioId, transaction);

      const ocupacoes = await atendimentoRepository.buscarOcupacoes(pedido, transaction);
      const conflitos = encontrarConflitos(pedido, ocupacoes);
      if (conflitos.voluntario.length || conflitos.sala.length) return { conflitos };

      const criado = await atendimentoRepository.criar({
        nomeBeneficiario: pedido.nomeBeneficiario,
        tipoAtendimento: pedido.tipoAtendimento,
        dataHoraInicio: pedido.inicio,
        dataHoraFim: pedido.fim,
        sala: pedido.sala,
        voluntarioId: pedido.voluntarioId,
        observacoes: pedido.observacoes,
        status: 'AGENDADO',
      }, { transaction });
      return { id: criado.id };
    });

    // A sugestão de alternativas é montada fora da transação, que já foi desfeita.
    if (resultado.conflitos) throw await this.erroDeConflito(pedido, resultado.conflitos);
    return this.buscarPorId(resultado.id);
  }

  // Reagendar ou editar (PUT substitui o registro inteiro, como em voluntários).
  async reagendar(id, dados) {
    if (!idValido(id)) throw AppError.naoEncontrado('Atendimento não encontrado.');

    const atual = await atendimentoRepository.buscarPorId(id);
    if (!atual) throw AppError.naoEncontrado('Atendimento não encontrado.');

    // As regras de horário (passado e funcionamento) só valem se o horário mudar: corrigir
    // o nome do beneficiário de um atendimento de ontem não deve ser bloqueado.
    const inicioAtual = partesBrasilia(atual.dataHoraInicio);
    const duracaoAtual = Math.round((atual.dataHoraFim - atual.dataHoraInicio) / MS_MINUTO);
    const pedidoPrevio = validarAgendamento(dados, new Date(), { regrasDeHorario: false });
    const horarioMudou = !pedidoPrevio.valido
      || String(dados.data).trim() !== inicioAtual.data
      || String(dados.horaInicio).trim() !== inicioAtual.hora
      || pedidoPrevio.duracaoMinutos !== duracaoAtual;

    const pedido = this.montarPedido(dados, { regrasDeHorario: horarioMudou });
    pedido.ignorarId = atual.id;
    const agendaMudou = horarioMudou
      || Number(pedido.voluntarioId) !== Number(atual.voluntarioId)
      || chaveSala(pedido.sala) !== chaveSala(atual.sala);

    const resultado = await emTransacaoComRetentativa(async (transaction) => {
      const atendimento = await atendimentoRepository.buscarParaAtualizar(id, transaction);
      if (!atendimento) throw AppError.naoEncontrado('Atendimento não encontrado.');
      if (STATUS_FINAIS_ATENDIMENTO.includes(atendimento.status)) {
        throw AppError.regraNegocio(`Atendimento ${STATUS_ATENDIMENTO[atendimento.status]} não pode ser editado.`);
      }

      if (agendaMudou) {
        await this.exigirVoluntarioAtivo(pedido.voluntarioId, transaction);
        const ocupacoes = await atendimentoRepository.buscarOcupacoes(pedido, transaction);
        const conflitos = encontrarConflitos(pedido, ocupacoes);
        if (conflitos.voluntario.length || conflitos.sala.length) return { conflitos };
      }

      await atendimento.update({
        nomeBeneficiario: pedido.nomeBeneficiario,
        tipoAtendimento: pedido.tipoAtendimento,
        dataHoraInicio: pedido.inicio,
        dataHoraFim: pedido.fim,
        sala: pedido.sala,
        voluntarioId: pedido.voluntarioId,
        observacoes: pedido.observacoes,
      }, { transaction });
      return {};
    });

    if (resultado.conflitos) throw await this.erroDeConflito(pedido, resultado.conflitos);
    return this.buscarPorId(id);
  }

  // Ciclo de vida: Agendado → Confirmado/Cancelado; Confirmado → Realizado/Cancelado.
  async alterarStatus(id, dados) {
    if (!idValido(id)) throw AppError.naoEncontrado('Atendimento não encontrado.');

    const { valido, erros } = validarMudancaStatus(dados);
    if (!valido) throw AppError.validacao(erros);
    const novoStatus = normalizarCodigo(dados.status);

    await sequelize.transaction(async (transaction) => {
      const atendimento = await atendimentoRepository.buscarParaAtualizar(id, transaction);
      if (!atendimento) throw AppError.naoEncontrado('Atendimento não encontrado.');

      const atual = atendimento.status;
      const permitidos = TRANSICOES_ATENDIMENTO[atual] || [];
      if (!permitidos.includes(novoStatus)) {
        throw AppError.regraNegocio(permitidos.length
          ? `Transição não permitida: de ${STATUS_ATENDIMENTO[atual]} para ${STATUS_ATENDIMENTO[novoStatus]}. A partir de ${STATUS_ATENDIMENTO[atual]}, o atendimento pode ir para: ${permitidos.map((s) => `${s} (${STATUS_ATENDIMENTO[s]})`).join(', ')}.`
          : `Transição não permitida: ${STATUS_ATENDIMENTO[atual]} é um estado final.`);
      }

      // Só conta nas horas do voluntário o que de fato aconteceu: não se marca como
      // Realizado um atendimento que ainda não começou.
      if (novoStatus === 'REALIZADO' && atendimento.dataHoraInicio > new Date()) {
        throw AppError.regraNegocio('O atendimento ainda não começou: não pode ser marcado como Realizado.');
      }

      await atendimento.update({ status: novoStatus }, { transaction });
    });

    return this.buscarPorId(id);
  }

  async buscarPorId(id) {
    const atendimento = idValido(id) ? await atendimentoRepository.buscarDetalhado(id) : null;
    if (!atendimento) throw AppError.naoEncontrado('Atendimento não encontrado.');
    return formatarAtendimento(atendimento);
  }

  // Agenda por intervalo de datas. Padrão: de hoje até 6 dias depois (uma semana).
  async listarAgenda({ dataInicio, dataFim, voluntarioId, sala, status } = {}) {
    const { valido, erros } = validarFiltrosAgenda({ dataInicio, dataFim, voluntarioId, status });
    if (!valido) throw AppError.validacao(erros, 'Filtros inválidos.');

    const de = dataInicio || hojeIso();
    const ate = dataFim || somarDias(de, 6);
    if (ate < de) throw AppError.validacao([{ campo: 'dataFim', mensagem: 'A data final deve ser igual ou posterior à inicial.' }], 'Filtros inválidos.');

    const itens = await atendimentoRepository.listarAgenda({
      inicio: inicioEFimDoDia(de).inicio,
      fim: inicioEFimDoDia(ate).fim,
      voluntarioId: voluntarioId ? Number(voluntarioId) : undefined,
      sala: textoOuNulo(sala) ? normalizarSala(sala) : undefined,
      status: status ? normalizarCodigo(status) : undefined,
    });

    return { periodo: { dataInicio: de, dataFim: ate }, total: itens.length, itens: itens.map(formatarAtendimento) };
  }

  // O "consultarDisponibilidade" da AV2: horários livres de um dia para o voluntário,
  // a sala ou os dois juntos.
  async disponibilidade({ data, voluntarioId, sala, duracaoMinutos } = {}) {
    const { valido, erros, duracaoMinutos: duracao } = validarConsultaDisponibilidade({ data, voluntarioId, sala, duracaoMinutos });
    if (!valido) throw AppError.validacao(erros, 'Filtros inválidos.');

    let voluntario = null;
    if (voluntarioId) {
      voluntario = await atendimentoRepository.buscarVoluntario(Number(voluntarioId));
      if (!voluntario) throw AppError.validacao([{ campo: 'voluntarioId', mensagem: 'Voluntário não encontrado.' }], 'Filtros inválidos.');
    }
    return this.montarDisponibilidade({ data, voluntarioId, sala, duracao, voluntario });
  }

  // ---- auxiliares ----

  montarPedido(dados, opcoes) {
    const { valido, erros, duracaoMinutos } = validarAgendamento(dados, new Date(), opcoes);
    if (!valido) throw AppError.validacao(erros);

    const inicio = montarDataHora(dados.data.trim(), dados.horaInicio.trim());
    return {
      nomeBeneficiario: dados.nomeBeneficiario.trim(),
      tipoAtendimento: dados.tipoAtendimento.trim(),
      sala: normalizarSala(dados.sala),
      voluntarioId: Number(dados.voluntarioId),
      observacoes: textoOuNulo(dados.observacoes),
      data: dados.data.trim(),
      duracaoMinutos,
      inicio,
      fim: new Date(inicio.getTime() + duracaoMinutos * MS_MINUTO),
    };
  }

  // Pré-condição do UC-03: o voluntário existe e está Ativo.
  async exigirVoluntarioAtivo(voluntarioId, transaction) {
    const voluntario = await atendimentoRepository.travarVoluntario(voluntarioId, transaction);
    if (!voluntario) {
      throw AppError.validacao([{ campo: 'voluntarioId', mensagem: 'Voluntário não encontrado.' }]);
    }
    if (voluntario.status !== 'ATIVO') {
      throw AppError.regraNegocio('O voluntário está inativo e não pode receber atendimentos.');
    }
    return voluntario;
  }

  // FA-01: 409 dizendo se o choque foi do voluntário, da sala ou dos dois, com o
  // atendimento que conflita e as alternativas (outros horários e outros voluntários).
  async erroDeConflito(pedido, conflitos) {
    const doVoluntario = conflitos.voluntario.length > 0;
    const daSala = conflitos.sala.length > 0;

    let conflitoCom = 'VOLUNTARIO_E_SALA';
    let mensagem = 'Conflito de horário: o voluntário e a sala já estão ocupados nesse intervalo.';
    if (!daSala) { conflitoCom = 'VOLUNTARIO'; mensagem = 'Conflito de horário: o voluntário já tem atendimento nesse intervalo.'; }
    if (!doVoluntario) { conflitoCom = 'SALA'; mensagem = 'Conflito de horário: a sala já está ocupada nesse intervalo.'; }

    const campos = [];
    if (doVoluntario) campos.push({ campo: 'voluntarioId', mensagem: 'Voluntário ocupado nesse horário.' });
    if (daSala) campos.push({ campo: 'sala', mensagem: 'Sala ocupada nesse horário.' });

    const atendimentosConflitantes = [...new Map(
      [...conflitos.voluntario, ...conflitos.sala].map((a) => [a.id, a]),
    ).values()].map(resumirOcupacao);

    // Outros horários no mesmo dia em que o voluntário E a sala estão livres,
    // os mais próximos do horário pedido primeiro.
    const { horariosLivres: livresNoDia } = await this.montarDisponibilidade({
      data: pedido.data,
      voluntarioId: pedido.voluntarioId,
      sala: pedido.sala,
      duracao: pedido.duracaoMinutos,
      ignorarId: pedido.ignorarId,
    });
    const horarios = livresNoDia
      .sort((a, b) => Math.abs(new Date(a.inicio) - pedido.inicio) - Math.abs(new Date(b.inicio) - pedido.inicio))
      .slice(0, MAX_SUGESTOES)
      .sort((a, b) => new Date(a.inicio) - new Date(b.inicio));

    // Outros voluntários ativos livres no horário pedido.
    const voluntarios = (await atendimentoRepository.voluntariosAtivosLivres({
      inicio: pedido.inicio,
      fim: pedido.fim,
      excetoId: pedido.voluntarioId,
    })).map((v) => v.toJSON());

    return AppError.conflito(mensagem, campos, {
      conflitoCom,
      atendimentosConflitantes,
      sugestoes: {
        horariosLivres: horarios,
        voluntariosLivres: voluntarios,
        salaLivreNoHorario: !daSala,
      },
    });
  }

  async montarDisponibilidade({ data, voluntarioId, sala, duracao, voluntario, ignorarId }) {
    const dia = inicioEFimDoDia(data);
    const salaNormalizada = textoOuNulo(sala) ? normalizarSala(sala) : null;
    const ocupacoes = (await atendimentoRepository.buscarOcupacoes({
      inicio: dia.inicio,
      fim: dia.fim,
      voluntarioId: voluntarioId ? Number(voluntarioId) : null,
      sala: salaNormalizada,
    })).filter((o) => o.id !== ignorarId);

    const livres = horariosLivres({
      data,
      duracaoMinutos: duracao,
      ocupados: ocupacoes.map((o) => ({ inicio: o.dataHoraInicio, fim: o.dataHoraFim })),
      funcionamento: HORARIO_FUNCIONAMENTO,
      passo: INTERVALO_SUGESTOES_MINUTOS,
      aPartirDe: new Date(),
    });

    return {
      data,
      duracaoMinutos: duracao,
      funcionamento: HORARIO_FUNCIONAMENTO,
      ...(voluntarioId && { voluntarioId: Number(voluntarioId) }),
      ...(voluntario && { voluntario: { id: voluntario.id, nomeCompleto: voluntario.nomeCompleto, status: voluntario.status } }),
      ...(salaNormalizada && { sala: salaNormalizada }),
      horariosLivres: livres.map((l) => ({ ...l, inicio: l.inicio.toISOString(), fim: l.fim.toISOString() })),
    };
  }
}

module.exports = new AtendimentoService();
