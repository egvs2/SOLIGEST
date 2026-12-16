// Datas no fuso de Brasília, independentemente do fuso do servidor ou do container.

const FUSO = 'America/Sao_Paulo';
const REGEX_DATA_ISO = /^\d{4}-\d{2}-\d{2}$/;

// Data de hoje em Brasília, no formato AAAA-MM-DD.
function hojeIso() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: FUSO }).format(new Date());
}

// Soma dias a uma data AAAA-MM-DD e devolve outra data AAAA-MM-DD.
function somarDias(dataIso, dias) {
  const data = new Date(`${dataIso}T00:00:00Z`);
  data.setUTCDate(data.getUTCDate() + dias);
  return data.toISOString().slice(0, 10);
}

// Confere o formato AAAA-MM-DD e se a data existe no calendário (rejeita 2026-02-30).
function dataIsoValida(valor) {
  if (typeof valor !== 'string' || !REGEX_DATA_ISO.test(valor)) return false;
  const data = new Date(`${valor}T00:00:00Z`);
  return !Number.isNaN(data.getTime()) && data.toISOString().slice(0, 10) === valor;
}

module.exports = { hojeIso, somarDias, dataIsoValida };
