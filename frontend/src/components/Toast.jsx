// frontend/src/components/Toast.jsx
// Avisos padronizados de sucesso e erro (substituem alert() do navegador).
import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

const ToastContext = createContext(null);
const DURACAO_MS = 5000;

export function ToastProvider({ children }) {
  const [avisos, setAvisos] = useState([]);
  const proximoId = useRef(1);

  const fechar = useCallback((id) => {
    setAvisos((lista) => lista.filter((a) => a.id !== id));
  }, []);

  const mostrar = useCallback((tipo, mensagem) => {
    const id = proximoId.current++;
    setAvisos((lista) => [...lista, { id, tipo, mensagem }]);
    setTimeout(() => fechar(id), DURACAO_MS);
  }, [fechar]);

  const api = useMemo(() => ({
    sucesso: (mensagem) => mostrar('sucesso', mensagem),
    erro: (mensagem) => mostrar('erro', mensagem),
  }), [mostrar]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="toast-area" aria-live="polite">
        {avisos.map((a) => (
          <div
            key={a.id}
            className={`toast ${a.tipo === 'erro' ? 'toast-erro' : 'toast-sucesso'}`}
            role={a.tipo === 'erro' ? 'alert' : 'status'}
            data-testid={`toast-${a.tipo}`}
          >
            {a.tipo === 'erro' ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
            <span>{a.mensagem}</span>
            <button type="button" className="toast-fechar" onClick={() => fechar(a.id)} aria-label="Fechar aviso">
              <X size={15} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
