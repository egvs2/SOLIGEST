const { sequelize } = require('../models');
const suprimentoRepository = require('../repositories/SuprimentoRepository');
const {
  CATEGORIAS,
  STATUS_SUPRIMENTO,
  TRANSICOES_PERMITIDAS,
  STATUS_AGUARDANDO_TRIAGEM,
  ALERTA_VENCIMENTO_DIAS,
} = require('../constants/suprimento');
const {
  validarEntrada,
  validarMudancaStatus,
  validarFiltros,
  normalizarCodigo,
} = require('../validators/suprimentoValidator');
const { hojeIso, somarDias } = require('../utils/data');
const AppError = require('../utils/AppError');

function textoOuNulo(valor) {
  return typeof valor === 'string' && valor.trim() ? valor.trim() : null;
}

function idValido(id) {
  return /^\d+$/.test(String(id)) && Number(id) > 0;
}

// Acrescenta os status para os quais o item pode ir agora (o front-end monta o seletor com isso).
function formatarSuprimento(suprimento) {
  const dados = suprimento.toJSON ? suprimento.toJSON() : { ...suprimento };
  dados.proximosStatus = [...(TRANSICOES_PERMITIDAS[dados.status] || [])];
  return dados;
}

function descreverStatus(lista) {
  return lista.map((s) => `${s} (${STATUS_SUPRIMENTO[s]})`).join(', ');
}

class SuprimentoService {
  // Passos 1 a 4 do UC-02: grava com status Recebido e abre o histórico, na mesma transação.
  async registrarEntrada(dados, gestorId) {
    const { valido, erros } = validarEntrada(dados);
    if (!valido) throw AppError.validacao(erros);

    const id = await sequelize.transaction(async (transaction) => {
      const criado = await suprimentoRepository.criar({
        categoria: normalizarCodigo(dados.categoria),
        descricao: dados.descricao.trim(),
        quantidade: Number(dados.quantidade),
        estadoConservacao: normalizarCodigo(dados.estadoConservacao),
        dataValidade: textoOuNulo(dados.dataValidade),
        dataRecebimento: dados.dataRecebimento.trim(),
        localizacaoEstoque: dados.localizacaoEstoque.trim(),
        nomeDoador: textoOuNulo(dados.nomeDoador),
        status: 'RECEBIDO', // ignora qualquer status enviado pelo cliente
      }, { transaction });

      await suprimentoRepository.registrarHistorico({
        suprimentoId: criado.id,
        statusAnterior: null,
        statusNovo: 'RECEBIDO',
        gestorId: gestorId || null,
        observacao: 'Entrada registrada.',
      }, transaction);

      return criado.id;
    });

    return this.buscarPorId(id);
  }

  async listar({ pagina = 1, limite = 10, categoria, status, localizacaoEstoque, venceEmDias, ordenarPor, ordem } = {}) {
    const { valido, erros } = validarFiltros({ categoria, status, venceEmDias, ordenarPor, ordem });
    if (!valido) throw AppError.validacao(erros, 'Filtros inválidos.');

    const hoje = hojeIso();
    const temVencimento = venceEmDias !== undefined && venceEmDias !== '';

    const resultado = await suprimentoRepository.listarFiltrado({
      pagina: Math.max(1, Number(pagina) || 1),
      limite: Math.min(100, Math.max(1, Number(limite) || 10)),
      categoria: categoria ? normalizarCodigo(categoria) : undefined,
      status: status ? normalizarCodigo(status) : undefined,
      localizacaoEstoque: textoOuNulo(localizacaoEstoque),
      vencimentoAte: temVencimento ? somarDias(hoje, Number(venceEmDias)) : undefined,
      hoje,
      ordenarPor: ordenarPor || 'dataRecebimento',
      ordem: ordem ? normalizarCodigo(ordem) : undefined,
    });

    return { ...resultado, itens: resultado.itens.map(formatarSuprimento) };
  }

  async buscarPorId(id) {
    const suprimento = idValido(id) ? await suprimentoRepository.buscarComHistorico(id) : null;
    if (!suprimento) throw AppError.naoEncontrado('Suprimento não encontrado.');
    return formatarSuprimento(suprimento);
  }

  // Passos 5 e 6 do UC-02 e FA-01 (o "atualizarStatusTriagem" da AV2).
  async atualizarStatusTriagem(id, dados, gestorId) {
    if (!idValido(id)) throw AppError.naoEncontrado('Suprimento não encontrado.');

    const { valido, erros } = validarMudancaStatus(dados);
    if (!valido) throw AppError.validacao(erros);

    const novoStatus = normalizarCodigo(dados.status);
    const observacao = textoOuNulo(dados.observacao);

    await sequelize.transaction(async (transaction) => {
      const suprimento = await suprimentoRepository.buscarParaAtualizar(id, transaction);
      if (!suprimento) throw AppError.naoEncontrado('Suprimento não encontrado.');

      const statusAtual = suprimento.status;
      const permitidos = TRANSICOES_PERMITIDAS[statusAtual] || [];

      if (!permitidos.includes(novoStatus)) {
        const destino = `${novoStatus} (${STATUS_SUPRIMENTO[novoStatus]})`;
        const origem = `${statusAtual} (${STATUS_SUPRIMENTO[statusAtual]})`;
        throw AppError.regraNegocio(permitidos.length
          ? `Transição não permitida: de ${origem} para ${destino}. A partir de ${STATUS_SUPRIMENTO[statusAtual]}, o item pode ir para: ${descreverStatus(permitidos)}.`
          : `Transição não permitida: ${STATUS_SUPRIMENTO[statusAtual]} é um estado final.`);
      }

      // Item vencido não pode ficar disponível: o caminho é o descarte (FA-01).
      if (novoStatus === 'DISPONIVEL' && suprimento.dataValidade && suprimento.dataValidade < hojeIso()) {
        throw AppError.regraNegocio(
          `Item vencido em ${suprimento.dataValidade}: não pode ficar Disponível. Registre o descarte (status DESCARTADO) informando o motivo.`,
        );
      }

      // Status e histórico na mesma transação: ou os dois são gravados, ou nenhum.
      await suprimento.update({ status: novoStatus }, { transaction });
      await suprimentoRepository.registrarHistorico({
        suprimentoId: suprimento.id,
        statusAnterior: statusAtual,
        statusNovo: novoStatus,
        gestorId: gestorId || null,
        observacao,
      }, transaction);
    });

    return this.buscarPorId(id);
  }

  // Saldo do estoque: soma só os itens Disponíveis, por categoria. Os itens que aguardam
  // triagem aparecem à parte. Reaproveitado pelo dashboard (fase 08).
  async saldo() {
    const hoje = hojeIso();
    const [disponiveis, aguardando, vencendo] = await Promise.all([
      suprimentoRepository.somarQuantidadePorCategoria(['DISPONIVEL']),
      suprimentoRepository.somarQuantidadePorCategoria([...STATUS_AGUARDANDO_TRIAGEM]),
      suprimentoRepository.contarVencendo(hoje, somarDias(hoje, ALERTA_VENCIMENTO_DIAS)),
    ]);

    const porCategoria = (linhas) => Object.keys(CATEGORIAS).map((categoria) => {
      const linha = linhas.find((l) => l.categoria === categoria);
      return {
        categoria,
        descricao: CATEGORIAS[categoria],
        itens: Number(linha?.itens || 0),
        quantidade: Number(linha?.quantidade || 0),
      };
    });

    const totalizar = (lista) => lista.reduce(
      (acc, c) => ({ itens: acc.itens + c.itens, quantidade: acc.quantidade + c.quantidade }),
      { itens: 0, quantidade: 0 },
    );

    const disponivelPorCategoria = porCategoria(disponiveis);
    const aguardandoPorCategoria = porCategoria(aguardando);

    return {
      disponivel: { ...totalizar(disponivelPorCategoria), porCategoria: disponivelPorCategoria },
      aguardandoTriagem: { ...totalizar(aguardandoPorCategoria), porCategoria: aguardandoPorCategoria },
      vencendoEmBreve: { dias: ALERTA_VENCIMENTO_DIAS, itens: vencendo },
      calculadoEm: new Date().toISOString(),
    };
  }
}

module.exports = new SuprimentoService();
