// frontend/src/pages/voluntarios/VoluntariosPage.jsx
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, ShieldCheck } from 'lucide-react';
import { voluntarioService } from '../../services/voluntarioService';
import { mascararEmailLista, mascararTelefoneLista } from '../../utils/formatters';

export function VoluntariosPage() {
  const [lista, setLista] = useState([]);
  const [busca, setBusca] = useState('');
  const [filtroArea, setFiltroArea] = useState('');
  const [filtroStatus, setFiltroStatus] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [mensagem, setMensagem] = useState('');

  async function carregar() {
    setCarregando(true);
    try {
      const params = {};
      if (busca.trim()) params.busca = busca.trim();
      if (filtroArea) params.area_atuacao = filtroArea;
      if (filtroStatus) params.status = filtroStatus;
      const res = await voluntarioService.listar(params);
      setLista(Array.isArray(res) ? res : res.dados || res.voluntarios || []);
    } catch {
      setLista([]);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, [filtroArea, filtroStatus]);

  async function handleToggleStatus(vol) {
    const novoStatus = vol.status === 'ATIVO' ? 'INATIVO' : 'ATIVO';
    if (novoStatus === 'INATIVO' && !window.confirm(`Deseja inativar ${vol.nome_completo}? O histórico será preservado.`)) {
      return;
    }
    try {
      await voluntarioService.alterarStatus(vol.id, novoStatus);
      setMensagem(`Voluntário ${vol.nome_completo} atualizado para ${novoStatus === 'ATIVO' ? 'Ativo' : 'Inativo'}.`);
      carregar();
    } catch (err) {
      alert(err.response?.data?.erro || 'Erro ao alterar status.');
    }
  }

  const ativos = lista.filter((v) => v.status === 'ATIVO').length;
  const inativos = lista.filter((v) => v.status === 'INATIVO').length;
  const areasUnicas = [...new Set(lista.map((v) => v.area_atuacao).filter(Boolean))];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Cabeçalho */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-0.02em' }}>Voluntários</h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            Pessoas, disponibilidades e áreas de atuação da instituição.
          </p>
        </div>
        <Link to="/voluntarios/novo" className="btn btn-primary" data-testid="btn-novo-voluntario">
          <Plus size={16} />
          <span>Cadastrar voluntário</span>
        </Link>
      </div>

      {/* Pílulas de Resumo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 13 }}>
        <span className="badge badge-green">{ativos} ativos</span>
        <span style={{ color: 'var(--text-secondary)' }}>{inativos} inativos</span>
        <span style={{ color: 'var(--text-muted)' }}>· {lista.length} voluntários exibidos</span>
      </div>

      {mensagem && (
        <div className="alert-box alert-green">
          <span>{mensagem}</span>
        </div>
      )}

      {/* Filtros e Listagem */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            carregar();
          }}
          style={{ display: 'grid', gridTemplateColumns: '1fr auto auto', gap: 10 }}
        >
          <div style={{ position: 'relative' }}>
            <Search
              size={16}
              color="var(--text-muted)"
              style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}
            />
            <input
              type="text"
              className="form-control"
              style={{ width: '100%', paddingLeft: 36 }}
              placeholder="Buscar por nome ou CPF"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>

          <select
            className="form-control"
            value={filtroArea}
            onChange={(e) => setFiltroArea(e.target.value)}
            aria-label="Filtrar por área"
          >
            <option value="">Todas as áreas</option>
            {areasUnicas.map((area) => (
              <option key={area} value={area}>{area}</option>
            ))}
          </select>

          <select
            className="form-control"
            value={filtroStatus}
            onChange={(e) => setFiltroStatus(e.target.value)}
            aria-label="Filtrar por status"
          >
            <option value="">Todos os status</option>
            <option value="ATIVO">Ativo</option>
            <option value="INATIVO">Inativo</option>
          </select>
        </form>

        {carregando ? (
          <p style={{ color: 'var(--text-secondary)' }}>Carregando voluntários...</p>
        ) : lista.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', padding: '20px 0' }}>
            Nenhum voluntário encontrado com os filtros selecionados.
          </p>
        ) : (
          <>
            {/* Tabela Desktop */}
            <div className="table-wrapper desktop-only-table">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Nome</th>
                    <th>Contato protegido</th>
                    <th>Área de atuação</th>
                    <th>Disponibilidade</th>
                    <th>Status</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {lista.map((v) => (
                    <tr key={v.id}>
                      <td><strong>{v.nome_completo}</strong></td>
                      <td style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                        <div>{mascararEmailLista(v.email)}</div>
                        <div>{mascararTelefoneLista(v.telefone)}</div>
                      </td>
                      <td>{v.area_atuacao}</td>
                      <td>{v.disponibilidade}</td>
                      <td>
                        <span className={`badge ${v.status === 'ATIVO' ? 'badge-green' : 'badge-neutral'}`}>
                          {v.status === 'ATIVO' ? 'Ativo' : 'Inativo'}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 10, fontSize: 13 }}>
                          <Link to={`/voluntarios/${v.id}/editar`} className="link-action">
                            Editar
                          </Link>
                          <span>·</span>
                          <button
                            type="button"
                            className={v.status === 'ATIVO' ? 'link-danger' : 'link-action'}
                            onClick={() => handleToggleStatus(v)}
                          >
                            {v.status === 'ATIVO' ? 'Inativar' : 'Reativar'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Cards Mobile (fiel ao print Voluntários — mobile) */}
            <div className="mobile-only-cards" style={{ display: 'none', flexDirection: 'column', gap: 12 }}>
              {lista.map((v) => (
                <div key={v.id} className="card" style={{ padding: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <strong>{v.nome_completo}</strong>
                    <span className={`badge ${v.status === 'ATIVO' ? 'badge-green' : 'badge-neutral'}`}>
                      {v.status === 'ATIVO' ? 'Ativo' : 'Inativo'}
                    </span>
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{v.area_atuacao}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{v.disponibilidade}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                    {mascararEmailLista(v.email)} · {mascararTelefoneLista(v.telefone)}
                  </div>
                  <div
                    style={{
                      marginTop: 12,
                      paddingTop: 10,
                      borderTop: '1px solid var(--border-color)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 13,
                    }}
                  >
                    <Link to={`/voluntarios/${v.id}/editar`} className="link-action">Editar</Link>
                    <button
                      type="button"
                      className={v.status === 'ATIVO' ? 'link-danger' : 'link-action'}
                      onClick={() => handleToggleStatus(v)}
                    >
                      {v.status === 'ATIVO' ? 'Inativar' : 'Reativar'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Banner LGPD */}
      <div className="alert-box alert-green">
        <ShieldCheck size={18} style={{ flexShrink: 0, marginTop: 2 }} />
        <div style={{ fontSize: 13 }}>
          <strong>Dados pessoais com acesso restrito</strong>
          <div>Contatos são exibidos com máscara na listagem. A inativação mantém o histórico do voluntário e não apaga seus registros.</div>
        </div>
      </div>

      <style>{`
        @media (max-width: 768px) {
          .desktop-only-table { display: none; }
          .mobile-only-cards { display: flex !important; }
        }
      `}</style>
    </div>
  );
}