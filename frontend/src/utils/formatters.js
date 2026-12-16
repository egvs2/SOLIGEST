// frontend/src/utils/formatters.js
export function formatarMoeda(valor) {
  const num = Number.isFinite(Number(valor)) ? Number(valor) : 0;
  return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function formatarData(dataStr) {
  if (!dataStr) return '—';
  const [ano, mes, dia] = String(dataStr).slice(0, 10).split('-');
  if (!dia) return dataStr;
  return `${dia}/${mes}/${ano}`;
}

export function formatarDataHora(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

// Data de hoje no fuso do navegador, em AAAA-MM-DD. Não usar toISOString() para isso:
// ele usa UTC e, depois das 21h em Brasília, já devolve o dia seguinte.
export function hojeIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Aritmética de datas AAAA-MM-DD feita em UTC, para não sofrer com horário de verão.
function dataUtc(iso) {
  const [a, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d));
}
function paraIso(data) {
  return data.toISOString().slice(0, 10);
}
export function somarDias(iso, dias) {
  const d = dataUtc(iso);
  d.setUTCDate(d.getUTCDate() + dias);
  return paraIso(d);
}
export function diaDaSemana(iso) {
  return dataUtc(iso).getUTCDay(); // 0 = domingo
}
export function inicioDaSemana(iso) {
  return somarDias(iso, -diaDaSemana(iso)); // semana começando no domingo
}
export function inicioDoMes(iso) {
  return `${iso.slice(0, 7)}-01`;
}
export function fimDoMes(iso) {
  const d = dataUtc(inicioDoMes(iso));
  d.setUTCMonth(d.getUTCMonth() + 1);
  d.setUTCDate(0);
  return paraIso(d);
}
export function somarMeses(iso, meses) {
  const d = dataUtc(inicioDoMes(iso));
  d.setUTCMonth(d.getUTCMonth() + meses);
  return paraIso(d);
}
// Só a primeira letra: text-transform: capitalize deixaria "Dezembro De 2026".
function capitalizar(texto) {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}
export function nomeDoMes(iso) {
  return capitalizar(dataUtc(iso).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' }));
}
export function rotuloDia(iso, opcoes = { weekday: 'short', day: '2-digit', month: '2-digit' }) {
  return capitalizar(dataUtc(iso).toLocaleDateString('pt-BR', { ...opcoes, timeZone: 'UTC' }));
}

export function codigoRegistro(prefixo, id) {
  return `${prefixo}-${String(id).padStart(3, '0')}`;
}

export function mascararCpfInput(valor) {
  const digits = String(valor || '').replace(/\D/g, '').slice(0, 11);
  return digits
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
}

export function mascararTelefoneInput(valor) {
  const digits = String(valor || '').replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 10) {
    return digits.replace(/(\d{2})(\d{4})(\d{0,4})/, '($1) $2-$3').trim();
  }
  return digits.replace(/(\d{2})(\d{5})(\d{0,4})/, '($1) $2-$3').trim();
}

export function mascararEmailLista(email) {
  if (!email || !email.includes('@')) return '—';
  const [user, domain] = email.split('@');
  return `${user.slice(0, 5)}•••@${domain}`;
}

export function mascararTelefoneLista(tel) {
  const d = String(tel || '').replace(/\D/g, '');
  if (d.length < 10) return tel || '—';
  return `(${d.slice(0, 2)}) ${d[2]}••••-${d.slice(-4)}`;
}