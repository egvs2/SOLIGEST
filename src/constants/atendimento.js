// Valores fixos do módulo de atendimentos sociais (UC-03).

const STATUS_ATENDIMENTO = Object.freeze({
  AGENDADO: 'Agendado',
  CONFIRMADO: 'Confirmado',
  REALIZADO: 'Realizado',
  CANCELADO: 'Cancelado',
});

// Duração usada quando o gestor não informa (decisão registrada no PLANNER, fase 06).
const DURACAO_PADRAO_MINUTOS = 60;

module.exports = { STATUS_ATENDIMENTO, DURACAO_PADRAO_MINUTOS };
