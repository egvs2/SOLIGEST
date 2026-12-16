// frontend/src/components/Modal.jsx
// Janela modal acessível: fecha com Esc ou clicando fora, e devolve o foco ao fechar.
import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

export function Modal({ aberto, titulo, onFechar, children, rodape, largura = 520, testId }) {
  const caixaRef = useRef(null);
  // onFechar costuma ser uma função nova a cada render; guardá-la numa ref evita que o
  // efeito abaixo rode de novo (e roube o foco do campo) a cada tecla digitada.
  const onFecharRef = useRef(onFechar);
  onFecharRef.current = onFechar;

  useEffect(() => {
    if (!aberto) return undefined;
    const focoAnterior = document.activeElement;
    const primeiro = caixaRef.current?.querySelector('input, select, textarea, button:not(.modal-fechar)');
    (primeiro || caixaRef.current)?.focus();

    function aoTeclar(e) {
      if (e.key === 'Escape') onFecharRef.current();
    }
    document.addEventListener('keydown', aoTeclar);
    return () => {
      document.removeEventListener('keydown', aoTeclar);
      focoAnterior?.focus?.();
    };
  }, [aberto]);

  if (!aberto) return null;

  return (
    <div className="modal-fundo" onMouseDown={(e) => e.target === e.currentTarget && onFechar()}>
      <div
        ref={caixaRef}
        className="modal-caixa"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-titulo"
        tabIndex={-1}
        style={{ maxWidth: largura }}
        data-testid={testId}
      >
        <div className="modal-cabecalho">
          <h2 id="modal-titulo">{titulo}</h2>
          <button type="button" className="modal-fechar" onClick={onFechar} aria-label="Fechar">
            <X size={18} />
          </button>
        </div>
        <div className="modal-corpo">{children}</div>
        {rodape && <div className="modal-rodape">{rodape}</div>}
      </div>
    </div>
  );
}

// Pedido de confirmação simples (substitui window.confirm).
export function ConfirmarModal({ aberto, titulo, mensagem, textoConfirmar = 'Confirmar', perigo = false, ocupado = false, onConfirmar, onFechar }) {
  return (
    <Modal
      aberto={aberto}
      titulo={titulo}
      onFechar={onFechar}
      testId="modal-confirmar"
      rodape={(
        <>
          <button type="button" className="btn btn-secondary" onClick={onFechar} disabled={ocupado}>Voltar</button>
          <button
            type="button"
            className={`btn ${perigo ? 'btn-danger' : 'btn-primary'}`}
            onClick={onConfirmar}
            disabled={ocupado}
            data-testid="btn-confirmar-modal"
          >
            {ocupado ? 'Aguarde...' : textoConfirmar}
          </button>
        </>
      )}
    >
      <p style={{ color: 'var(--text-secondary)' }}>{mensagem}</p>
    </Modal>
  );
}
