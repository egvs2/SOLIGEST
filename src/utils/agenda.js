// Lógica pura da agenda de atendimentos (UC-03): choque de horário, horário de
// funcionamento e horários livres. Não acessa o banco: recebe os atendimentos já
// carregados, o que permite testá-la de forma unitária (fase 10).
//
// Horários sempre no fuso de Brasília (-03:00, sem horário de verão desde 2019).

const { STATUS_QUE_OCUPAM_HORARIO } = require('../constants/atendimento');

const FUSO = 'America/Sao_Paulo';
const OFFSET_BRASILIA = '-03:00';
const MS_MINUTO = 60 * 1000;
const REGEX_HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

function horaValida(valor) {
  return typeof valor === 'string' && REGEX_HORA.test(valor);
}

function minutosDoDia(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function formatarMinutos(minutos) {
  return `${String(Math.floor(minutos / 60)).padStart(2, '0')}:${String(minutos % 60).padStart(2, '0')}`;
}

// "2026-12-16" + "09:30" → Date no instante correspondente em Brasília.
function montarDataHora(dataIso, hhmm) {
  return new Date(`${dataIso}T${hhmm}:00${OFFSET_BRASILIA}`);
}

// Date → { data: "AAAA-MM-DD", hora: "HH:MM" } em Brasília.
function partesBrasilia(dataHora) {
  const partes = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: FUSO, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date(dataHora)).map((p) => [p.type, p.value]));
  return { data: `${partes.year}-${partes.month}-${partes.day}`, hora: `${partes.hour}:${partes.minute}` };
}

// 0 = domingo ... 6 = sábado, para uma data AAAA-MM-DD.
function diaDaSemana(dataIso) {
  return new Date(`${dataIso}T12:00:00Z`).getUTCDay();
}

// Sala é texto livre: compara ignorando maiúsculas, acentos e espaços repetidos
// (o mesmo critério da collation utf8mb4_0900_ai_ci do MySQL).
function normalizarSala(sala) {
  return typeof sala === 'string' ? sala.trim().replace(/\s+/g, ' ') : sala;
}
function chaveSala(sala) {
  return normalizarSala(sala || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

// Sobreposição de intervalos semiabertos [inicio, fim): encostados (um termina às 10h e
// o outro começa às 10h) NÃO se sobrepõem.
function intervalosSobrepoem(a, b) {
  return new Date(a.inicio) < new Date(b.fim) && new Date(a.fim) > new Date(b.inicio);
}

// O "verificarChoqueHorario" da AV2. Separa os conflitos por voluntário e por sala.
// pedido: { inicio, fim, voluntarioId, sala, ignorarId? }
// existentes: [{ id, dataHoraInicio, dataHoraFim, voluntarioId, sala, status }]
function encontrarConflitos(pedido, existentes) {
  const conflitos = { voluntario: [], sala: [] };

  existentes.forEach((at) => {
    if (pedido.ignorarId && at.id === pedido.ignorarId) return;
    if (!STATUS_QUE_OCUPAM_HORARIO.includes(at.status)) return; // cancelado libera o horário
    if (!intervalosSobrepoem(pedido, { inicio: at.dataHoraInicio, fim: at.dataHoraFim })) return;

    if (Number(at.voluntarioId) === Number(pedido.voluntarioId)) conflitos.voluntario.push(at);
    if (chaveSala(at.sala) === chaveSala(pedido.sala)) conflitos.sala.push(at);
  });

  return conflitos;
}

// Confere se o atendimento começa e termina dentro do funcionamento, no mesmo dia.
// Devolve null se estiver tudo certo, ou a mensagem do problema.
function foraDoFuncionamento(dataIso, horaInicio, duracaoMinutos, funcionamento) {
  if (!funcionamento.dias.includes(diaDaSemana(dataIso))) {
    return 'Não há atendimento neste dia da semana.';
  }
  const inicio = minutosDoDia(horaInicio);
  const fim = inicio + duracaoMinutos;
  if (inicio < minutosDoDia(funcionamento.abertura) || fim > minutosDoDia(funcionamento.fechamento)) {
    return `O atendimento deve começar e terminar entre ${funcionamento.abertura} e ${funcionamento.fechamento}.`;
  }
  return null;
}

// Horários livres de um dia, a cada "passo" minutos, dentro do funcionamento.
// ocupados: intervalos { inicio, fim } que bloqueiam (do voluntário e/ou da sala).
// aPartirDe: Date; horários que começam antes dele são descartados (passado ou anterior ao pedido).
function horariosLivres({ data, duracaoMinutos, ocupados, funcionamento, passo, aPartirDe, limite }) {
  if (!funcionamento.dias.includes(diaDaSemana(data))) return [];

  const livres = [];
  const ultimoInicio = minutosDoDia(funcionamento.fechamento) - duracaoMinutos;

  for (let m = minutosDoDia(funcionamento.abertura); m <= ultimoInicio; m += passo) {
    const inicio = montarDataHora(data, formatarMinutos(m));
    const fim = new Date(inicio.getTime() + duracaoMinutos * MS_MINUTO);
    if (aPartirDe && inicio < aPartirDe) continue;
    if (ocupados.some((o) => intervalosSobrepoem({ inicio, fim }, o))) continue;

    livres.push({ inicio, fim, horaInicio: formatarMinutos(m), horaFim: formatarMinutos(m + duracaoMinutos) });
    if (limite && livres.length >= limite) break;
  }

  return livres;
}

module.exports = {
  MS_MINUTO,
  horaValida,
  minutosDoDia,
  montarDataHora,
  partesBrasilia,
  diaDaSemana,
  normalizarSala,
  chaveSala,
  intervalosSobrepoem,
  encontrarConflitos,
  foraDoFuncionamento,
  horariosLivres,
};
