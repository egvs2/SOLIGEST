// src/utils/pdf.js
const NOME_ONG = process.env.ONG_NOME || 'SoliGest — Gestao Solidaria';

function escaparTextoPdf(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function quebrarLinha(texto, maxCols = 92) {
  const limpo = String(texto ?? '').replace(/\s+/g, ' ').trim();
  if (limpo.length <= maxCols) return [limpo];

  const partes = [];
  let restante = limpo;
  while (restante.length > maxCols) {
    let corte = restante.lastIndexOf(' ', maxCols);
    if (corte <= 0) corte = maxCols;
    partes.push(restante.slice(0, corte).trim());
    restante = restante.slice(corte).trim();
  }
  if (restante) partes.push(restante);
  return partes;
}

function gerarPdfRelatorio({ titulo, periodoTexto, emitidoEm, linhas }) {
  const cabecalho = [
    NOME_ONG,
    titulo.toUpperCase(),
    `Periodo / Filtro: ${periodoTexto || 'Geral'}`,
    `Emitido em: ${emitidoEm || new Date().toISOString()}`,
    '--------------------------------------------------------------------------------------------',
  ];

  const todasLinhas = [...cabecalho, ...linhas].flatMap((l) => quebrarLinha(l, 92));
  const linhasPorPagina = 42;
  const paginas = [];

  for (let i = 0; i < todasLinhas.length; i += linhasPorPagina) {
    paginas.push(todasLinhas.slice(i, i + linhasPorPagina));
  }
  if (paginas.length === 0) paginas.push(cabecalho);

  const objetos = [];
  // 1: Catalog, 2: Pages, 3: Font
  objetos.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj');
  const idsPaginas = paginas.map((_, idx) => 4 + idx * 2);
  objetos.push(`2 0 obj\n<< /Type /Pages /Kids [${idsPaginas.map((id) => `${id} 0 R`).join(' ')}] /Count ${paginas.length} >>\nendobj`);
  objetos.push('3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>\nendobj');

  paginas.forEach((linhasPagina, idx) => {
    const idPage = 4 + idx * 2;
    const idContent = idPage + 1;
    const comandos = linhasPagina
      .map((linha, pos) => `1 0 0 1 40 ${780 - pos * 17} Tm (${escaparTextoPdf(linha)}) Tj`)
      .join('\n');
    const rodape = `1 0 0 1 40 32 Tm (Pagina ${idx + 1} de ${paginas.length}) Tj`;
    const stream = `BT\n/F1 9 Tf\n${comandos}\n${rodape}\nET`;

    objetos.push(
      `${idPage} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents ${idContent} 0 R /Resources << /Font << /F1 3 0 R >> >> >>\nendobj`,
    );
    objetos.push(`${idContent} 0 obj\n<< /Length ${Buffer.byteLength(stream, 'utf8')} >>\nstream\n${stream}\nendstream\nendobj`);
  });

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objetos) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += `${obj}\n`;
  }
  const xrefPos = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objetos.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;

  return Buffer.from(pdf, 'utf8');
}

module.exports = { escaparTextoPdf, gerarPdfRelatorio };