// Valores fixos e configuração do módulo de atendimentos sociais (UC-03).

const STATUS_ATENDIMENTO = Object.freeze({
  AGENDADO: 'Agendado',
  CONFIRMADO: 'Confirmado',
  REALIZADO: 'Realizado',
  CANCELADO: 'Cancelado',
});

// Ciclo de vida: status atual → status para os quais pode ir. Lista vazia = estado final.
const TRANSICOES_ATENDIMENTO = Object.freeze({
  AGENDADO: Object.freeze(['CONFIRMADO', 'CANCELADO']),
  CONFIRMADO: Object.freeze(['REALIZADO', 'CANCELADO']),
  REALIZADO: Object.freeze([]),
  CANCELADO: Object.freeze([]),
});

// Cancelados liberam o horário: não entram na verificação de choque.
const STATUS_QUE_OCUPAM_HORARIO = Object.freeze(['AGENDADO', 'CONFIRMADO', 'REALIZADO']);
const STATUS_FINAIS_ATENDIMENTO = Object.freeze(['REALIZADO', 'CANCELADO']);

// Duração usada quando o gestor não informa, e os limites aceitos.
const DURACAO_PADRAO_MINUTOS = 60;
const DURACAO_MINIMA_MINUTOS = 15;
const DURACAO_MAXIMA_MINUTOS = 480;

// Horário de funcionamento (o "horarioFuncionamento" da AV2, seção 3.2.3).
// Configurável pelo .env; padrão: segunda a sexta, das 08:00 às 18:00 (horário de Brasília).
// Dias da semana: 0 = domingo ... 6 = sábado.
function lerDias(valor) {
  const dias = String(valor).split(',').map((d) => Number(d.trim())).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6);
  return dias.length ? [...new Set(dias)].sort() : [1, 2, 3, 4, 5];
}
function lerHora(valor, padrao) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(String(valor || '')) ? valor : padrao;
}

const HORARIO_FUNCIONAMENTO = Object.freeze({
  abertura: lerHora(process.env.ATENDIMENTO_ABERTURA, '08:00'),
  fechamento: lerHora(process.env.ATENDIMENTO_FECHAMENTO, '18:00'),
  dias: Object.freeze(lerDias(process.env.ATENDIMENTO_DIAS || '1,2,3,4,5')),
});

// Passo entre os horários sugeridos (disponibilidade e alternativas do FA-01).
const INTERVALO_SUGESTOES_MINUTOS = 30;
const MAX_SUGESTOES = 5;

// Maior intervalo aceito na consulta da agenda.
const MAX_DIAS_AGENDA = 92;

module.exports = {
  STATUS_ATENDIMENTO,
  TRANSICOES_ATENDIMENTO,
  STATUS_QUE_OCUPAM_HORARIO,
  STATUS_FINAIS_ATENDIMENTO,
  DURACAO_PADRAO_MINUTOS,
  DURACAO_MINIMA_MINUTOS,
  DURACAO_MAXIMA_MINUTOS,
  HORARIO_FUNCIONAMENTO,
  INTERVALO_SUGESTOES_MINUTOS,
  MAX_SUGESTOES,
  MAX_DIAS_AGENDA,
};
