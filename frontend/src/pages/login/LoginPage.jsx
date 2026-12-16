// frontend/src/pages/login/LoginPage.jsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight, Lock } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { lerErro } from '../../utils/erros';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setErro('');
    setCarregando(true);
    try {
      await login(email.trim(), senha);
      navigate('/dashboard');
    } catch (err) {
      setErro(lerErro(err, 'Credenciais inválidas. Verifique e-mail e senha.').mensagem);
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: 'var(--bg-page)' }}>
      {/* Coluna Institucional Esquerda */}
      <div
        className="login-brand-panel"
        style={{
          flex: '0 0 44%',
          backgroundColor: 'var(--bg-login-brand)',
          color: '#ffffff',
          padding: '48px 56px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        <div>
          <div style={{ fontSize: 22, fontWeight: 700 }}>SoliGest</div>
          <div style={{ fontSize: 10, letterSpacing: '0.08em', opacity: 0.72, marginTop: 2 }}>
            SISTEMA DE GESTÃO SOLIDÁRIA
          </div>
        </div>

        <div style={{ maxWidth: 420 }}>
          <div style={{ fontSize: 11, letterSpacing: '0.08em', color: '#9ec5b0', marginBottom: 14 }}>
            GESTÃO QUE APROXIMA PESSOAS
          </div>
          <h1 style={{ fontSize: 40, lineHeight: 1.15, fontWeight: 700, marginBottom: 18 }}>
            Mais clareza na gestão. Mais tempo para cuidar.
          </h1>
          <p style={{ fontSize: 15, lineHeight: 1.6, color: '#d5e3db' }}>
            Voluntários, doações e atendimentos no mesmo lugar. Uma rotina organizada para quem transforma realidades.
          </p>
        </div>

        <div style={{ fontSize: 12, color: '#9ec5b0' }}>
          SoliGest — Sistema de Gestão Solidária
        </div>
      </div>

      {/* Coluna de Formulário Direita */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '32px 24px',
        }}
      >
        <div style={{ width: '100%', maxWidth: 400 }}>
          <h2 style={{ fontSize: 26, fontWeight: 700, marginBottom: 6 }}>Bem-vindo de volta</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: 28 }}>
            Entre com seu acesso institucional para continuar.
          </p>

          {erro && (
            <div className="alert-box alert-red" style={{ marginBottom: 18 }} role="alert">
              <span style={{ fontSize: 13 }}>{erro}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="form-group">
              <label className="form-label" htmlFor="login-email">
                E-mail ou identificação
              </label>
              <input
                id="login-email"
                type="email"
                required
                className="form-control"
                placeholder="admin@soligest.local"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="login-senha">
                Senha
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  id="login-senha"
                  type={mostrarSenha ? 'text' : 'password'}
                  required
                  className="form-control"
                  style={{ width: '100%', paddingRight: 40 }}
                  placeholder="••••••••••••"
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setMostrarSenha((v) => !v)}
                  aria-label="Mostrar ou ocultar senha"
                  style={{
                    position: 'absolute',
                    right: 10,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: 'var(--text-secondary)',
                  }}
                >
                  {mostrarSenha ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
              <span className="form-hint">
                {mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
              </span>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={carregando}
              style={{ height: 42, marginTop: 4 }}
              data-testid="btn-login-submit"
            >
              <ArrowRight size={17} />
              <span>{carregando ? 'Entrando...' : 'Entrar no SoliGest'}</span>
            </button>
          </form>

          <div
            style={{
              marginTop: 28,
              paddingTop: 18,
              borderTop: '1px solid var(--border-color)',
              display: 'flex',
              gap: 10,
              color: 'var(--text-muted)',
              fontSize: 12,
            }}
          >
            <Lock size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>
              Acesso exclusivo para pessoas autorizadas. Use os dados da instituição com responsabilidade e preserve a privacidade de todos.
            </span>
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 900px) {
          .login-brand-panel { display: none !important; }
        }
      `}</style>
    </div>
  );
}