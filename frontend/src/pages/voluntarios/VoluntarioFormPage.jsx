// frontend/src/pages/voluntarios/VoluntarioFormPage.jsx
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { voluntarioService } from '../../services/voluntarioService';
import { mascararCpfInput, mascararTelefoneInput } from '../../utils/formatters';
import { AREAS_ATUACAO, STATUS_VOLUNTARIO, rotuloStatus } from '../../utils/rotulos';
import { lerErro } from '../../utils/erros';
import { useToast } from '../../components/Toast';
import { ConfirmarModal } from '../../components/Modal';

const FORM_VAZIO = {
  nomeCompleto: '',
  cpf: '',
  email: '',
  telefone: '',
  areaAtuacao: AREAS_ATUACAO[0],
  disponibilidade: '',
};

// Mesmo cálculo do back-end (src/utils/cpf.js): 11 dígitos, sem repetição e dígitos verificadores.
function cpfValido(cpf) {
  const d = cpf.replace(/\D/g, '');
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const digito = (n) => {
    let soma = 0;
    for (let i = 0; i < n; i += 1) soma += Number(d[i]) * (n + 1 - i);
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };
  return digito(9) === Number(d[9]) && digito(10) === Number(d[10]);
}

// Validação no formulário, antes de enviar (as mesmas regras do validador da API).
function validar(form) {
  const erros = {};
  const nome = form.nomeCompleto.trim();
  if (!nome) erros.nomeCompleto = 'Nome completo é obrigatório.';
  else if (nome.length < 3) erros.nomeCompleto = 'Nome completo deve ter pelo menos 3 caracteres.';
  else if (/\d/.test(nome)) erros.nomeCompleto = 'Nome completo não pode conter números.';

  if (!form.cpf.trim()) erros.cpf = 'CPF é obrigatório.';
  else if (!cpfValido(form.cpf)) erros.cpf = 'CPF inválido.';

  if (!form.email.trim()) erros.email = 'E-mail é obrigatório.';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) erros.email = 'E-mail inválido.';

  const tel = form.telefone.replace(/\D/g, '');
  if (!tel) erros.telefone = 'Telefone/WhatsApp é obrigatório.';
  else if (tel.length < 10 || tel.length > 11) erros.telefone = 'Telefone deve conter DDD e 10 ou 11 dígitos.';

  if (!form.disponibilidade.trim()) erros.disponibilidade = 'Disponibilidade de horário é obrigatória.';
  if (!form.areaAtuacao.trim()) erros.areaAtuacao = 'Área de atuação é obrigatória.';
  return erros;
}

export function VoluntarioFormPage() {
  const { id } = useParams();
  const isEdicao = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState(FORM_VAZIO);
  const [status, setStatus] = useState('ATIVO');
  const [errosCampo, setErrosCampo] = useState({});
  const [erroGeral, setErroGeral] = useState('');
  const [carregando, setCarregando] = useState(isEdicao);
  const [salvando, setSalvando] = useState(false);
  const [confirmando, setConfirmando] = useState(false);

  useEffect(() => {
    if (!isEdicao) return;
    setCarregando(true);
    voluntarioService.buscarPorId(id)
      .then((v) => {
        setForm({
          nomeCompleto: v.nomeCompleto || '',
          cpf: mascararCpfInput(v.cpf || ''),
          email: v.email || '',
          telefone: mascararTelefoneInput(v.telefone || ''),
          areaAtuacao: v.areaAtuacao || AREAS_ATUACAO[0],
          disponibilidade: v.disponibilidade || '',
        });
        setStatus(v.status);
      })
      .catch((err) => setErroGeral(lerErro(err, 'Não foi possível carregar o voluntário.').mensagem))
      .finally(() => setCarregando(false));
  }, [id, isEdicao]);

  function handleChange(campo, valor) {
    setForm((prev) => ({ ...prev, [campo]: valor }));
    setErrosCampo((prev) => ({ ...prev, [campo]: '' }));
    setErroGeral('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErroGeral('');

    const erros = validar(form);
    setErrosCampo(erros);
    if (Object.keys(erros).length) return;

    setSalvando(true);
    const payload = {
      ...form,
      cpf: form.cpf.replace(/\D/g, ''),
      telefone: form.telefone.replace(/\D/g, ''),
    };

    try {
      if (isEdicao) await voluntarioService.atualizar(id, payload);
      else await voluntarioService.criar(payload);
      toast.sucesso(isEdicao ? 'Alterações salvas.' : `Voluntário ${payload.nomeCompleto.trim()} cadastrado com sucesso.`);
      navigate('/voluntarios');
    } catch (err) {
      // FE-01 e FA-01: a API indica o campo (inclusive o CPF duplicado, com 409).
      const { mensagem, campos } = lerErro(err, 'Não foi possível salvar o voluntário.');
      setErrosCampo(campos);
      if (!Object.keys(campos).length) setErroGeral(mensagem);
    } finally {
      setSalvando(false);
    }
  }

  async function alterarStatus(novoStatus) {
    setSalvando(true);
    try {
      await voluntarioService.alterarStatus(id, novoStatus);
      setStatus(novoStatus);
      setConfirmando(false);
      toast.sucesso(`Voluntário ${novoStatus === 'ATIVO' ? 'reativado' : 'inativado'}.`);
    } catch (err) {
      toast.erro(lerErro(err, 'Erro ao alterar o status do voluntário.').mensagem);
    } finally {
      setSalvando(false);
    }
  }

  function campoTexto(campo, rotulo, props = {}) {
    const idCampo = `vol-${campo}`;
    return (
      <div className="form-group">
        <label className="form-label" htmlFor={idCampo}>{rotulo}</label>
        <input
          id={idCampo}
          className={`form-control ${errosCampo[campo] ? 'is-invalid' : ''}`}
          aria-invalid={Boolean(errosCampo[campo])}
          aria-describedby={errosCampo[campo] ? `${idCampo}-erro` : undefined}
          value={form[campo]}
          onChange={(e) => handleChange(campo, props.mascara ? props.mascara(e.target.value) : e.target.value)}
          placeholder={props.placeholder}
          type={props.type || 'text'}
          data-testid={`campo-${campo}`}
        />
        {errosCampo[campo] && <span id={`${idCampo}-erro`} className="form-error" data-testid={`erro-${campo}`}>{errosCampo[campo]}</span>}
      </div>
    );
  }

  if (carregando) return <div className="card">Carregando voluntário...</div>;

  const st = rotuloStatus(STATUS_VOLUNTARIO, status);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 700 }}>{isEdicao ? 'Editar voluntário' : 'Cadastrar voluntário'}</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
            Voluntários / {isEdicao ? form.nomeCompleto : 'Novo cadastro'}
          </p>
        </div>
        <Link to="/voluntarios" className="btn btn-secondary">
          <ArrowLeft size={16} />
          <span>Voltar à listagem</span>
        </Link>
      </div>

      {erroGeral && <div className="alert-box alert-red" role="alert">{erroGeral}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(260px, 1fr)', gap: 18 }} className="form-grid-layout">
        <form onSubmit={handleSubmit} noValidate className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <h2 style={{ fontSize: 16, fontWeight: 700 }}>Dados do voluntário</h2>
            <span className="form-hint">Todos os campos são obrigatórios</span>
          </div>

          {campoTexto('nomeCompleto', 'Nome completo *')}

          <div className="grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            {campoTexto('cpf', 'CPF *', { mascara: mascararCpfInput, placeholder: '000.000.000-00' })}
            {campoTexto('telefone', 'Telefone / WhatsApp *', { mascara: mascararTelefoneInput, placeholder: '(82) 90000-0000' })}
          </div>

          {campoTexto('email', 'E-mail *', { type: 'email' })}

          <div className="grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div className="form-group">
              <label className="form-label" htmlFor="vol-areaAtuacao">Área de atuação *</label>
              <select
                id="vol-areaAtuacao"
                className={`form-control ${errosCampo.areaAtuacao ? 'is-invalid' : ''}`}
                value={form.areaAtuacao}
                onChange={(e) => handleChange('areaAtuacao', e.target.value)}
                data-testid="campo-areaAtuacao"
              >
                {/* Mantém a área gravada mesmo que não esteja na lista sugerida. */}
                {[...new Set([...AREAS_ATUACAO, form.areaAtuacao])].map((a) => <option key={a} value={a}>{a}</option>)}
              </select>
              {errosCampo.areaAtuacao && <span className="form-error">{errosCampo.areaAtuacao}</span>}
            </div>
            {campoTexto('disponibilidade', 'Disponibilidade de horário *', { placeholder: 'Ex: Segunda e quarta, 08h às 12h' })}
          </div>

          <div style={{ display: 'flex', gap: 10, marginTop: 6 }}>
            <button type="submit" className="btn btn-primary" disabled={salvando} data-testid="btn-salvar-voluntario">
              <span>{salvando ? 'Salvando...' : isEdicao ? 'Salvar alterações' : 'Cadastrar voluntário'}</span>
            </button>
            <Link to="/voluntarios" className="btn btn-secondary">Cancelar</Link>
          </div>
        </form>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="card">
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 8 }}>Vínculo com a instituição</h3>
            <span className={`badge ${st.classe}`} data-testid="status-atual-voluntario">{st.rotulo}</span>
            <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 12 }}>
              {isEdicao
                ? 'Voluntários inativos não aparecem na agenda de atendimentos. O histórico é mantido.'
                : 'Todo cadastro novo começa como Ativo e fica disponível na agenda de atendimentos.'}
            </p>
            {isEdicao && (
              <button
                type="button"
                className={`btn ${status === 'ATIVO' ? 'btn-danger' : 'btn-secondary'}`}
                style={{ marginTop: 12 }}
                disabled={salvando}
                onClick={() => (status === 'ATIVO' ? setConfirmando(true) : alterarStatus('ATIVO'))}
                data-testid="btn-alterar-status-voluntario"
              >
                {status === 'ATIVO' ? 'Inativar voluntário' : 'Reativar voluntário'}
              </button>
            )}
          </div>

          <div className="card">
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 6 }}>Privacidade no cadastro</h3>
            <p style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
              Utilize os dados apenas nas atividades da instituição. O histórico é preservado mesmo após a inativação.
            </p>
          </div>
        </div>
      </div>

      <ConfirmarModal
        aberto={confirmando}
        titulo="Inativar voluntário"
        mensagem={`Deseja inativar ${form.nomeCompleto}? Ele não poderá receber novos agendamentos; atendimentos e horas anteriores serão mantidos.`}
        textoConfirmar="Inativar"
        perigo
        ocupado={salvando}
        onConfirmar={() => alterarStatus('INATIVO')}
        onFechar={() => setConfirmando(false)}
      />

      <style>{`
        @media (max-width: 900px) {
          .form-grid-layout { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
