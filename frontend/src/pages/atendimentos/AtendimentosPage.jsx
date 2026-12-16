// frontend/src/pages/atendimentos/AtendimentosPage.jsx
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, CheckCircle, XCircle, CalendarCheck } from 'lucide-react';
import { atendimentoService } from '../../services/atendimentoService';
import { voluntarioService } from '../../services/voluntarioService';
import { formatarData } from '../../utils/formatters';

const STATUS_BADGE = {
  AGENDADO: { label: 'Agendado', cls: 'badge-amber' },
  CONFIRMADO: { label: 'Confirmado', cls: 'badge-green' },
  REALIZADO: { label: 'Realizado', cls: 'badge-neutral' },
  CANCELADO: { label: 'Cancelado', cls: 'badge-red' },
};

export function AtendimentosPage() {
  const [atendimentos, setAtendimentos] = useState([]);
  const [voluntarios, setVoluntarios] = useState([]);
  const [busca, setBusca] = useState('');
  const [filtroVoluntario, setFiltroVoluntario] = useState('');
  const [filtroSala, setFiltroSala] = useState('');
  const [filtroStatus, setFiltroStatus] = useState('');
  const [carregando, setCarregando] = useState(true);

  async function carregar() {
    setCarregando(true);
    try {
      const params = {};
      if (filtroVoluntario) params.voluntario_id = filtroVoluntario;
      if (filtroSala) params.sala = filtroSala;
      if (filtroStatus) params.status = filtroStatus;
      const [resAt, resVol] = await Promise.all([
        atendimentoService.listar(params),
        voluntarioService.listar(),
      ]);
      setAtendimentos(Array.isArray(resAt) ? resAt : resAt.dados || resAt.atendimentos || []);
      setVoluntarios(Array.isArray(resVol) ? resVol : resVol.dados || resVol.voluntarios || []);
    } catch {
      setAtendimentos([]);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, [filtroVoluntario, filtroSala, filtroStatus]);

  async function handleStatus(id, novoStatus) {
    try {
      await atendimentoService.atualizarStatus(id, { status: novoStatus });
      carregar();
    } catch (err) {
      alert(err.response?.data?.erro || 'Erro ao atualizar atendimento.');
    }
  }

  const filtrados = atendimentos.filter((a) => {
    if (!busca.trim()) return true;
    const t = busca.toLowerCase();
    return (a.nome_beneficiario || '').toLowerCase().includes(t) || (a.tipo_atendimento || '').toLowerCase().includes(t);
  });

  const proximo = filtrados.find((a) => ['AGENDADO', 'CONFIRMADO'].includes(a.status));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-0.02em' }}>Atendimentos sociais</h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            Organize a agenda da equipe e os registros de cada sessão.
          </p>
        </div>
        <Link to="/atendimentos/novo" className="btn btn-primary" data-testid="btn-novo-atendimento">
          <Plus size={16} />
          <span>Agendar atendimento</span>
        </Link>
      </div>

      {/* Filtros */}
      <div className="card" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
        <div style={{ position: 'relative' }}>
          <Search size={16} color="var(--text-muted)" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            className="form-control"
            style={{ width: '100%', paddingLeft: 36 }}
            placeholder="Buscar beneficiário ou tipo"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
        </div>

        <select className="form-control" value={filtroVoluntario} onChange={(e) => setFiltroVoluntario(e.target.value)}>
          <option value="">Todos os responsáveis</option>
          {voluntarios.map((v) => (
            <option key={v.id} value={v.id}>{v.nome_completo}</option>
          ))}
        </select>

        <select className="form-control" value={filtroSala} onChange={(e) => setFiltroSala(e.target.value)}>
          <option value="">Todas as salas</option>
          <option value="Sala 1">Sala 1</option>
          <option value="Sala 2">Sala 2</option>
          <option value="Sala 3">Sala 3</option>
        </select>

        <select className="form-control" value={filtroStatus} onChange={(e) => setFiltroStatus(e.target.value)}>
          <option value="">Todos os status</option>
          <option value="AGENDADO">Agendado</option>
          <option value="CONFIRMADO">Confirmado</option>
          <option value="REALIZADO">Realizado</option>
          <option value="CANCELADO">Cancelado</option>
        </select>
      </div>

      {/* Agenda + Painel Lateral */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(250px, 1fr)', gap: 18 }} className="form-grid-layout">
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {carregando ? (
            <p style={{ color: 'var(--text-secondary)' }}>Carregando agenda...</p>
          ) : filtrados.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', padding: '20px 0' }}>Nenhum atendimento encontrado.</p>
          ) : (
            filtrados.map((at) => {
              const ini = at.data_hora_inicio ? new Date(at.data_hora_inicio) : null;
              const fim = at.data_hora_fim ? new Date(at.data_hora_fim) : null;
              const horaStr = ini ? `${ini.toTimeString().slice(0, 5)} – ${fim ? fim.toTimeString().slice(0, 5) : ''}` : '--:--';
              const st = STATUS_BADGE[at.status] || { label: at.status, cls: 'badge-neutral' };

              return (
                <div
                  key={at.id}
                  style={{
                    padding: 16,
                    borderRadius: 'var(--radius-sm)',
                    backgroundColor: 'var(--bg-page)',
                    border: '1px solid var(--border-color)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 12,
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                      <strong style={{ color: 'var(--green-primary)' }}>
                        {ini ? formatarData(ini.toISOString()) : ''} · {horaStr}
                      </strong>
                      <span className={`badge ${st.cls}`}>{st.label}</span>
                    </div>
                    <div style={{ fontWeight: 600 }}>
                      {at.tipo_atendimento} · {at.nome_beneficiario}
                    </div>
                    <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                      {at.voluntario?.nome_completo || `Voluntário #${at.voluntario_id}`} · {at.sala}
                    </div>
                  </div>

                  {/* Ações de Status */}
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {at.status === 'AGENDADO' && (
                      <button type="button" className="btn btn-secondary" style={{ height: 32, padding: '0 10px' }} onClick={() => handleStatus(at.id, 'CONFIRMADO')}>
                        <CalendarCheck size={14} />
                        <span>Confirmar</span>
                      </button>
                    )}
                    {['AGENDADO', 'CONFIRMADO'].includes(at.status) && (
                      <>
                        <button type="button" className="btn btn-primary" style={{ height: 32, padding: '0 10px' }} onClick={() => handleStatus(at.id, 'REALIZADO')}>
                          <CheckCircle size={14} />
                          <span>Concluir</span>
                        </button>
                        <button type="button" className="btn btn-secondary" style={{ height: 32, padding: '0 10px', color: 'var(--danger)' }} onClick={() => handleStatus(at.id, 'CANCELADO')}>
                          <XCircle size={14} />
                          <span>Cancelar</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Coluna Lateral */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="card">
            <div className="form-hint">Total listado</div>
            <div style={{ fontSize: 28, fontWeight: 700, margin: '4px 0' }}>{filtrados.length} atendimentos</div>
            <span className="badge badge-green">
              {filtrados.filter((a) => ['AGENDADO', 'CONFIRMADO'].includes(a.status)).length} ativos na agenda
            </span>
          </div>

          {proximo && (
            <div className="card">
              <div className="form-hint">Próxima sessão</div>
              <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--green-primary)', margin: '6px 0' }}>
                {new Date(proximo.data_hora_inicio).toTimeString().slice(0, 5)}
              </div>
              <div style={{ fontWeight: 600 }}>{proximo.tipo_atendimento}</div>
              <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                {proximo.nome_beneficiario} · {proximo.sala}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}