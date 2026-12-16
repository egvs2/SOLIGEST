// frontend/src/components/Paginacao.jsx
// Usa os campos de paginação que a API devolve: { pagina, totalPaginas, total }.
export function Paginacao({ pagina, totalPaginas, total, onMudar }) {
  if (!totalPaginas || totalPaginas <= 1) {
    return total ? <div className="paginacao"><span>{total} registro(s)</span></div> : null;
  }
  return (
    <nav className="paginacao" aria-label="Paginação">
      <span>{total} registro(s) · página {pagina} de {totalPaginas}</span>
      <div style={{ display: 'flex', gap: 8 }}>
        <button type="button" className="btn btn-secondary btn-sm" disabled={pagina <= 1} onClick={() => onMudar(pagina - 1)}>
          Anterior
        </button>
        <button type="button" className="btn btn-secondary btn-sm" disabled={pagina >= totalPaginas} onClick={() => onMudar(pagina + 1)}>
          Próxima
        </button>
      </div>
    </nav>
  );
}
