// frontend/src/utils/download.js
// Salva um Blob como arquivo. Usa o nome do Content-Disposition quando o servidor envia.
export function salvarArquivo(blob, nomePadrao, contentDisposition) {
  const nome = /filename="?([^";]+)"?/i.exec(contentDisposition || '')?.[1] || nomePadrao;
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => window.URL.revokeObjectURL(url), 1000);
}
