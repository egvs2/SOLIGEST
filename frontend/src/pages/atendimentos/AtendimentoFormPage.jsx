// frontend/src/pages/atendimentos/AtendimentoFormPage.jsx
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, AlertCircle, CheckCircle2 } from 'lucide-react';
import { atendimentoService } from '../../services/atendimentoService';
import { voluntarioService } from '../../services/voluntarioService';

export function AtendimentoFormPage() {
  const navigate = useNavigate();
  const hoje = new Date().toISOString().slice(0, 10);

  const [voluntariosAtivos, setVoluntariosAtivos] = useState([]);
  const [form, setForm] = useState({
    nome_beneficiario: '',
    tipo_atendimento: 'Acolhimento social',
    data: hoje,
    hora_inicio: '09:00',
    hora_fim: '09:50',
    voluntario_id: '',
    sala: 'Sala 1',
    observacoes: '',
  });
  const [conflito, setConflito] = useState(null);
  const [erroGeral, setErroGeral] = useState('');
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    voluntarioService.listar({ status: 'ATIVO' }).then((res) => {
      const lista = (Array.isArray(res) ? res : res.dados || res.voluntarios || []).filter((v) => v.status === 'ATIVO');
      setVoluntariosAtivos(lista);
      if (lista.length > 0) {
        setForm((prev) => ({ ...prev, voluntario_id: String(lista[0].id) }));
      }
    });
  }, []);

  function aplicarSugestaoHorario(sugestao) {
    if (!sugestao) return;
    const ini = new Date(sugestao.data_hora_inicio || sugestao.inicio);
    const fim = new Date(sugestao.data_hora_fim || sugestao.fim);
    setForm((prev) => ({
      ...prev,
      data: ini.toISOString().slice(0, 10),
      hora_inicio: ini.toTimeString().slice(0, 5),
      hora_fim: fim.toTimeString().slice(0, 5),
    }));
    setConflito(null);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setConflito(null);
    setErroGeral('');
    setSalvando(true);

    try {
      await atendimentoService.agendar({
        voluntario_id: Number(form.voluntario_id),
        nome_beneficiario: form.nome_beneficiario.trim(),
        tipo_atendimento: form.tipo_atendimento,
        data_hora_inicio: `${form.data}T${form.hora_inicio}:00-03:00`,
        data_hora_fim: `${form.data}T${form.hora_fim}:00-03:00`,
        sala: form.sala,
        observacoes: form.observacoes.trim() || null,
      });
      navigate('/atendimentos');
    } catch (err) {
      const data = err.response?.data;
      if (err.response?.status === 409) {
        setConflito({
          mensagem: data?.erro || 'Horário indisponível: profissional ou sala já ocupados.',
          sugestoes: data?.sugestoes || null,
        });
      } else {
        setErroGeral(data?.erro || 'Não foi possível agendar o atendimento.');
      }
    } finally {
      setSalvando(false);
    }
  }

  const horarioSugerido = conflito?.sugestoes?.horarios?.[0] || conflito?.sugestoes?.proximoHorario;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 700 }}>Agendar e registrar atendimento</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>Atendimentos sociais / Novo agendamento</p>
        </div>
        <Link to="/atendimentos" className="btn btn-secondary">
          <ArrowLeft size={16} />
          <span>Voltar à agenda</span>
        </Link>
      </div>

      {erroGeral && <div className="alert-box alert-red">{erroGeral}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(260px, 1fr)', gap: 18 }} className="form-grid-layout">
        <form onSubmit={handleSubmit} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <h2 style={{ fontSize: 16, fontWeight: 700 }}>Dados do atendimento</h2>
            <span className="form-hint">* Campos obrigatórios</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div className="form-group">
              <label className="form-label" htmlFor="at-ben">Beneficiário *</label>
              <input
                id="at-ben"
                required
                className="form-control"
                placeholder="Nome do beneficiário"
                value={form.nome_beneficiario}
                onChange={(e) => setForm({ ...form, nome_beneficiario: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="at-tipo">Tipo de atendimento *</label>
              <select
                id="at-tipo"
                className="form-control"
                value={form.tipo_atendimento}
                onChange={(e) => setForm({ ...form, tipo_atendimento: e.target.value })}
              >
                <option value="Acolhimento social">Acolhimento social</option>
                <option value="Orientação familiar">Orientação familiar</option>
                <option value="Orientação jurídica">Orientação jurídica</option>
                <option value="Acolhimento psicológico">Acolhimento psicológico</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14 }}>
            <div className="form-group">
              <label className="form-label" htmlFor="at-data">Data *</label>
              <input
                id="at-data"
                type="date"
                required
                className="form-control"
                value={form.data}
                onChange={(e) => setForm({ ...form, data: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="at-ini">Início *</label>
              <input
                id="at-ini"
                type="time"
                required
                className={`form-control ${conflito ? 'is-invalid' : ''}`}
                value={form.hora_inicio}
                onChange={(e) => setForm({ ...form, hora_inicio: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="at-fim">Término *</label>
              <input
                id="at-fim"
                type="time"
                required
                className={`form-control ${conflito ? 'is-invalid' : ''}`}
                value={form.hora_fim}
                onChange={(e) => setForm({ ...form, hora_fim: e.target.value })}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div className="form-group">
              <label className="form-label" htmlFor="at-vol">Voluntário / profissional *</label>
              <select
                id="at-vol"
                required
                className={`form-control ${conflito ? 'is-invalid' : ''}`}
                value={form.voluntario_id}
                onChange={(e) => setForm({ ...form, voluntario_id: e.target.value })}
              >
                {voluntariosAtivos.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.nome_completo} ({v.area_atuacao})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="at-sala">Sala *</label>
              <select
                id="at-sala"
                className={`form-control ${conflito ? 'is-invalid' : ''}`}
                value={form.sala}
                onChange={(e) => setForm({ ...form, sala: e.target.value })}
              >
                <option value="Sala 1">Sala 1</option>
                <option value="Sala 2">Sala 2</option>
                <option value="Sala 3">Sala 3</option>
              </select>
            </div>
          </div>

          {/* Alerta de Conflito (FA-01) */}
          {conflito && (
            <div className="alert-box alert-red" role="alert">
              <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <div style={{ fontSize: 13 }}>
                <strong>Horário indisponível</strong>
                <div>{conflito.mensagem}</div>
              </div>
            </div>
          )}

          <div className="form-group">
            <label className="form-label" htmlFor="at-obs">Observações para o agendamento</label>
            <input
              id="at-obs"
              className="form-control"
              placeholder="Informações relevantes para a sessão"
              value={form.observacoes}
              onChange={(e) => setForm({ ...form, observacoes: e.target.value })}
            />
          </div>

          <div style={{ display: 'flex', gap: 10, marginTop: 6 }}>
            <button type="submit" className="btn btn-primary" disabled={salvando}>
              <span>{salvando ? 'Agendando...' : 'Salvar agendamento'}</span>
            </button>
            <Link to="/atendimentos" className="btn btn-secondary">Cancelar</Link>
          </div>
        </form>

        {/* Painel Lateral: Alternativa disponível */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {horarioSugerido && (
            <div className="card">
              <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 8 }}>Alternativa disponível</h3>
              <span className="badge badge-green">Sem conflito</span>
              <div style={{ fontSize: 22, fontWeight: 700, margin: '10px 0 4px' }}>
                {new Date(horarioSugerido.data_hora_inicio || horarioSugerido.inicio).toTimeString().slice(0, 5)} –{' '}
                {new Date(horarioSugerido.data_hora_fim || horarioSugerido.fim).toTimeString().slice(0, 5)}
              </div>
              <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginBottom: 12 }}>
                Profissional e sala livres neste intervalo.
              </p>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ width: '100%' }}
                onClick={() => aplicarSugestaoHorario(horarioSugerido)}
              >
                Usar este horário
              </button>
            </div>
          )}

          <div className="alert-box alert-green">
            <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <div style={{ fontSize: 12.5 }}>
              <strong>Reserva de recursos</strong>
              <div>A agenda valida automaticamente conflitos do profissional ou da sala antes de confirmar o horário.</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}