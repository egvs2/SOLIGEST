const {
  STATUS_ATENDIMENTO,
  DURACAO_PADRAO_MINUTOS,
  DURACAO_MINIMA_MINUTOS,
  DURACAO_MAXIMA_MINUTOS,
  HORARIO_FUNCIONAMENTO,
  MAX_DIAS_AGENDA,
} = require('../constants/atendimento');
const { dataIsoValida } = require('../utils/data');
const { horaValida, montarDataHora, foraDoFuncionamento } = require('../utils/agenda');

function textoPreenchido(valor) {
  return typeof valor === 'string' && valor.trim().length > 0;
}

function vazio(valor) {
  return valor === undefined || valor === null || valor === '';
}

function inteiroPositivo(valor) {
  if (typeof valor === 'number') return Number.isInteger(valor) && valor > 0;
  return typeof valor === 'string' && /^\d+$/.test(valor.trim()) && Number(valor) > 0;
}

function normalizarCodigo(valor) {
  return typeof valor === 'string' ? valor.trim().toUpperCase() : valor;
}

function validarTexto(erros, dados, campo, rotulo, { obrigatorio, max }) {
  const valor = dados[campo];
  if (vazio(valor)) {
    if (obrigatorio) erros.push({ campo, mensagem: `${rotulo} é obrigatório(a).` });
    return;
  }
  if (!textoPreenchido(valor)) {
    erros.push({ campo, mensagem: `${rotulo} deve ser um texto preenchido.` });
  } else if (valor.trim().length > max) {
    erros.push({ campo, mensagem: `${rotulo} deve ter no máximo ${max} caracteres.` });
  }
}

// Duração em minutos: opcional (padrão de 60), inteira e dentro dos limites.
function lerDuracao(erros, valor) {
  if (vazio(valor)) return DURACAO_PADRAO_MINUTOS;
  if (!inteiroPositivo(valor) || Number(valor) < DURACAO_MINIMA_MINUTOS || Number(valor) > DURACAO_MAXIMA_MINUTOS) {
    erros.push({
      campo: 'duracaoMinutos',
      mensagem: `Duração deve ser um número inteiro de ${DURACAO_MINIMA_MINUTOS} a ${DURACAO_MAXIMA_MINUTOS} minutos.`,
    });
    return null;
  }
  return Number(valor);
}

// Campos do agendamento (POST) e do reagendamento (PUT, que substitui o registro inteiro).
// Com regrasDeHorario (padrão), confere também: nada no passado e tudo dentro do horário
// de funcionamento. O reagendamento desliga essas regras quando o horário não muda.
function validarAgendamento(dados = {}, agora = new Date(), { regrasDeHorario = true } = {}) {
  const erros = [];

  validarTexto(erros, dados, 'nomeBeneficiario', 'Nome do beneficiário', { obrigatorio: true, max: 150 });
  validarTexto(erros, dados, 'tipoAtendimento', 'Tipo de atendimento', { obrigatorio: true, max: 100 });
  validarTexto(erros, dados, 'sala', 'Sala', { obrigatorio: true, max: 50 });
  validarTexto(erros, dados, 'observacoes', 'Observações', { obrigatorio: false, max: 2000 });

  if (vazio(dados.voluntarioId)) {
    erros.push({ campo: 'voluntarioId', mensagem: 'Voluntário responsável é obrigatório.' });
  } else if (!inteiroPositivo(dados.voluntarioId)) {
    erros.push({ campo: 'voluntarioId', mensagem: 'Voluntário inválido.' });
  }

  const dataOk = textoPreenchido(dados.data) && dataIsoValida(dados.data.trim());
  if (vazio(dados.data)) erros.push({ campo: 'data', mensagem: 'Data é obrigatória.' });
  else if (!dataOk) erros.push({ campo: 'data', mensagem: 'Data inválida (use AAAA-MM-DD).' });

  const horaOk = horaValida(typeof dados.horaInicio === 'string' ? dados.horaInicio.trim() : dados.horaInicio);
  if (vazio(dados.horaInicio)) erros.push({ campo: 'horaInicio', mensagem: 'Horário é obrigatório.' });
  else if (!horaOk) erros.push({ campo: 'horaInicio', mensagem: 'Horário inválido (use HH:MM, de 00:00 a 23:59).' });

  const duracaoMinutos = lerDuracao(erros, dados.duracaoMinutos);

  if (regrasDeHorario && dataOk && horaOk && duracaoMinutos) {
    const data = dados.data.trim();
    const horaInicio = dados.horaInicio.trim();
    if (montarDataHora(data, horaInicio) <= agora) {
      erros.push({ campo: 'horaInicio', mensagem: 'Não é possível agendar atendimento no passado.' });
    } else {
      const problema = foraDoFuncionamento(data, horaInicio, duracaoMinutos, HORARIO_FUNCIONAMENTO);
      if (problema) erros.push({ campo: 'horaInicio', mensagem: problema });
    }
  }

  return { valido: erros.length === 0, erros, duracaoMinutos };
}

function validarMudancaStatus(dados = {}) {
  const erros = [];
  const permitidos = Object.keys(STATUS_ATENDIMENTO);
  if (!textoPreenchido(dados.status)) {
    erros.push({ campo: 'status', mensagem: 'Status é obrigatório.' });
  } else if (!permitidos.includes(normalizarCodigo(dados.status))) {
    erros.push({ campo: 'status', mensagem: `Status inválido. Valores aceitos: ${permitidos.join(', ')}.` });
  }
  return { valido: erros.length === 0, erros };
}

// Filtros da agenda: intervalo de datas (até 92 dias), voluntário, sala e status.
function validarFiltrosAgenda(filtros = {}) {
  const erros = [];

  ['dataInicio', 'dataFim'].forEach((campo) => {
    if (!vazio(filtros[campo]) && !dataIsoValida(String(filtros[campo]))) {
      erros.push({ campo, mensagem: 'Data inválida (use AAAA-MM-DD).' });
    }
  });
  if (!erros.length && !vazio(filtros.dataInicio) && !vazio(filtros.dataFim)) {
    const dias = (new Date(filtros.dataFim) - new Date(filtros.dataInicio)) / 86400000;
    if (dias < 0) erros.push({ campo: 'dataFim', mensagem: 'A data final deve ser igual ou posterior à inicial.' });
    else if (dias > MAX_DIAS_AGENDA) erros.push({ campo: 'dataFim', mensagem: `O intervalo da agenda pode ter no máximo ${MAX_DIAS_AGENDA} dias.` });
  }
  if (!vazio(filtros.voluntarioId) && !inteiroPositivo(String(filtros.voluntarioId))) {
    erros.push({ campo: 'voluntarioId', mensagem: 'Voluntário inválido.' });
  }
  if (!vazio(filtros.status) && !Object.keys(STATUS_ATENDIMENTO).includes(normalizarCodigo(filtros.status))) {
    erros.push({ campo: 'status', mensagem: `Status inválido. Valores aceitos: ${Object.keys(STATUS_ATENDIMENTO).join(', ')}.` });
  }

  return { valido: erros.length === 0, erros };
}

// Consulta de disponibilidade: data obrigatória e pelo menos voluntário ou sala.
function validarConsultaDisponibilidade(filtros = {}) {
  const erros = [];

  if (vazio(filtros.data)) erros.push({ campo: 'data', mensagem: 'Data é obrigatória.' });
  else if (!dataIsoValida(String(filtros.data))) erros.push({ campo: 'data', mensagem: 'Data inválida (use AAAA-MM-DD).' });

  if (vazio(filtros.voluntarioId) && !textoPreenchido(filtros.sala)) {
    erros.push({ campo: 'voluntarioId', mensagem: 'Informe o voluntário, a sala ou os dois.' });
  }
  if (!vazio(filtros.voluntarioId) && !inteiroPositivo(String(filtros.voluntarioId))) {
    erros.push({ campo: 'voluntarioId', mensagem: 'Voluntário inválido.' });
  }

  const duracaoMinutos = lerDuracao(erros, filtros.duracaoMinutos);
  return { valido: erros.length === 0, erros, duracaoMinutos };
}

module.exports = {
  validarAgendamento,
  validarMudancaStatus,
  validarFiltrosAgenda,
  validarConsultaDisponibilidade,
  normalizarCodigo,
};
