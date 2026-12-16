// frontend/src/utils/formatters.js
export function formatarMoeda(valor) {
  const num = Number(valor || 0);
  return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function formatarData(dataStr) {
  if (!dataStr) return '—';
  const [ano, mes, dia] = String(dataStr).slice(0, 10).split('-');
  if (!dia) return dataStr;
  return `${dia}/${mes}/${ano}`;
}

export function mascararCpfInput(valor) {
  const digits = valor.replace(/\D/g, '').slice(0, 11);
  return digits
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
}

export function mascararTelefoneInput(valor) {
  const digits = valor.replace(/\D/g, '').slice(0, 11);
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