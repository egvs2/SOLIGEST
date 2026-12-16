// src/utils/csv.js
function escaparCelulaCsv(valor) {
  if (valor === null || valor === undefined) return '';
  const texto = String(valor).replace(/\r?\n/g, ' ');
  if (/[;"\n]/.test(texto)) {
    return `"${texto.replace(/"/g, '""')}"`;
  }
  return texto;
}

function gerarCsv(colunas, linhas) {
  const cabecalho = colunas.map((c) => escaparCelulaCsv(c.titulo)).join(';');
  const corpo = linhas.map((item) =>
    colunas.map((c) => escaparCelulaCsv(typeof c.valor === 'function' ? c.valor(item) : item[c.chave])).join(';'),
  );
  // BOM UTF-8 (\uFEFF) garante reconhecimento imediato de acentos pelo Excel
  return Buffer.from(`\uFEFF${[cabecalho, ...corpo].join('\r\n')}`, 'utf8');
}

module.exports = { gerarCsv };