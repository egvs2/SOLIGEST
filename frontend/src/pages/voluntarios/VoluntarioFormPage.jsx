// frontend/src/pages/voluntarios/VoluntarioFormPage.jsx
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { voluntarioService } from '../../services/voluntarioService';
import { mascararCpfInput, mascararTelefoneInput } from '../../utils/formatters';

export function VoluntarioFormPage() {
  const { id } = useParams();
  const isEdicao = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState({
    nome_completo: '',
    cpf: '',
    email: '',
    telefone: '',
    area_atuacao: 'Assistência Social',
    disponibilidade: '',
    status: 'ATIVO',
  });
  const [errosCampo, setErrosCampo] = useState({});
  const [erroGeral, setErroGeral] = useState('');
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!isEdicao) return;
    voluntarioService.buscarPorId(id).then((v) => {
      setForm({
        nome_completo: v.nome_completo || '',
        cpf: mascararCpfInput(v.cpf || ''),
        email: v.email || '',
        telefone: mascararTelefoneInput(v.telefone || ''),
        area_atuacao: v.area_atuacao || 'Assistência Social',
        disponibilidade: v.disponibilidade || '',
        status: v.status || 'ATIVO',
      });
    });
  }, [id, isEdicao]);

  function handleChange(campo, valor) {
    setForm((prev) => ({ ...prev, [campo]: valor }));
    setErrosCampo((prev) => ({ ...prev, [campo]: '' }));
    setErroGeral('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSalvando(true);
    setErrosCampo({});
    setErroGeral('');

    const payload = {
      ...form,
      cpf: form.cpf.replace(/\D/g, ''),
      telefone: form.telefone.replace(/\D/g, ''),
    };

    try {
      if (isEdicao) {
        await voluntarioService.atualizar(id, payload);
      } else {
        await voluntarioService.criar(payload);
      }
      navigate('/voluntarios');
    } catch (err) {
      const data = err.response?.data;
      if (data?.erros && typeof data.erros === 'object') {
        setErrosCampo(data.erros);
      } else if (err.response?.status === 409 || String(data?.erro).toLowerCase().includes('cpf')) {
        setErrosCampo({ cpf: data?.erro || 'CPF informado já pertence a outro vínculo. Revise antes de salvar.' });
      } else {
        setErroGeral(data?.erro || 'Verifique os campos obrigatórios antes de salvar.');
      }
    } finally {
      setSalvando(false);
    }
  }

  async function handleConfirmarInativacao() {
    try {
      await voluntarioService.alterarStatus(id, 'INATIVO');
      navigate('/voluntarios');
    } catch (err) {
      setErroGeral(err.response?.data?.erro || 'Erro ao inativar voluntário.');
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Cabeçalho */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 700 }}>
            {isEdicao ? 'Editar voluntário' : 'Cadastrar voluntário'}
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
            Voluntários / {isEdicao ? form.nome_completo : 'Novo cadastro'}
          </p>
        </div>
        <Link to="/voluntarios" className="btn btn-secondary">
          <ArrowLeft size={16} />
          <span>Voltar à listagem</span>
        </Link>
      </div>

      {erroGeral && <div className="alert-box alert-red">{erroGeral}</div>}

      {/* Grid Principal (Formulário + Painel Lateral) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(260px, 1fr)', gap: 18 }} className="form-grid-layout">
        <form onSubmit={handleSubmit} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <h2 style={{ fontSize: 16, fontWeight: 700 }}>Dados do voluntário</h2>
            <span className="form-hint">* Campos obrigatórios</span>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="vol-nome">Nome completo *</label>
            <input
              id="vol-nome"
              required
              className={`form-control ${errosCampo.nome_completo ? 'is-invalid' : ''}`}
              value={form.nome_completo}
              onChange={(e) => handleChange('nome_completo', e.target.value)}
            />
            {errosCampo.nome_completo && <span className="form-error">{errosCampo.nome_completo}</span>}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div className="form-group">
              <label className="form-label" htmlFor="vol-cpf">CPF *</label>
              <input
                id="vol-cpf"
                required
                className={`form-control ${errosCampo.cpf ? 'is-invalid' : ''}`}
                placeholder="000.000.000-00"
                value={form.cpf}
                onChange={(e) => handleChange('cpf', mascararCpfInput(e.target.value))}
              />
              {errosCampo.cpf && <span className="form-error">{errosCampo.cpf}</span>}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="vol-status">Status *</label>
              <select
                id="vol-status"
                className="form-control"
                value={form.status}
                onChange={(e) => handleChange('status', e.target.value)}
              >
                <option value="ATIVO">Ativo</option>
                <option value="INATIVO">Inativo</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div className="form-group">
              <label className="form-label" htmlFor="vol-email">E-mail *</label>
              <input
                id="vol-email"
                type="email"
                required
                className={`form-control ${errosCampo.email ? 'is-invalid' : ''}`}
                value={form.email}
                onChange={(e) => handleChange('email', e.target.value)}
              />
              {errosCampo.email && <span className="form-error">{errosCampo.email}</span>}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="vol-tel">Telefone / WhatsApp *</label>
              <input
                id="vol-tel"
                required
                className={`form-control ${errosCampo.telefone ? 'is-invalid' : ''}`}
                placeholder="(82) 90000-0000"
                value={form.telefone}
                onChange={(e) => handleChange('telefone', mascararTelefoneInput(e.target.value))}
              />
              {errosCampo.telefone && <span className="form-error">{errosCampo.telefone}</span>}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div className="form-group">
              <label className="form-label" htmlFor="vol-area">Área de atuação *</label>
              <select
                id="vol-area"
                className="form-control"
                value={form.area_atuacao}
                onChange={(e) => handleChange('area_atuacao', e.target.value)}
              >
                <option value="Assistência Social">Assistência Social</option>
                <option value="Psicologia">Psicologia</option>
                <option value="Orientação Jurídica">Orientação Jurídica</option>
                <option value="Logística">Logística</option>
                <option value="Triagem de doações">Triagem de doações</option>
                <option value="Apoio administrativo">Apoio administrativo</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="vol-disp">Disponibilidade de horário *</label>
              <input
                id="vol-disp"
                required
                className={`form-control ${errosCampo.disponibilidade ? 'is-invalid' : ''}`}
                placeholder="Ex: Segunda e quarta · 08h às 12h"
                value={form.disponibilidade}
                onChange={(e) => handleChange('disponibilidade', e.target.value)}
              />
              {errosCampo.disponibilidade && <span className="form-error">{errosCampo.disponibilidade}</span>}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, marginTop: 6 }}>
            <button type="submit" className="btn btn-primary" disabled={salvando} data-testid="btn-salvar-voluntario">
              <span>{salvando ? 'Salvando...' : isEdicao ? 'Salvar alterações' : 'Cadastrar voluntário'}</span>
            </button>
            <Link to="/voluntarios" className="btn btn-secondary">Cancelar</Link>
          </div>
        </form>

        {/* Coluna Lateral */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="card">
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 8 }}>Vínculo com a instituição</h3>
            <span className={`badge ${form.status === 'ATIVO' ? 'badge-green' : 'badge-neutral'}`}>
              {form.status === 'ATIVO' ? 'Ativo' : 'Inativo'}
            </span>
            <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 12 }}>
              Voluntários ativos ficam disponíveis para seleção imediata na agenda de atendimentos sociais.
            </p>
          </div>

          <div className="card">
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 6 }}>Privacidade no cadastro</h3>
            <p style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
              Utilize os dados apenas nas atividades da instituição. O histórico é preservado mesmo após a inativação.
            </p>
          </div>
        </div>
      </div>

      {/* Painel Inferior de Confirmação de Inativação (na edição de voluntário ativo) */}
      {isEdicao && form.status === 'ATIVO' && (
        <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
          <div>
            <h3 style={{ fontSize: 15, fontWeight: 700 }}>Deseja inativar {form.nome_completo}?</h3>
            <p style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
              O vínculo ficará inativo e não estará disponível para novos agendamentos. Atendimentos e horas anteriores serão mantidos.
            </p>
          </div>
          <button type="button" className="btn btn-danger" onClick={handleConfirmarInativacao}>
            Confirmar inativação
          </button>
        </div>
      )}

      <style>{`
        @media (max-width: 900px) {
          .form-grid-layout { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}