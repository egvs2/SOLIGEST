// frontend/src/pages/atendimentos/AtendimentoFormPage.jsx
// Passos 1 a 5 do UC-03 (agendar) e o reagendamento (PUT). No conflito (FA-01) mostra se o
// problema é o voluntário ou a sala e oferece os horários e voluntários livres da API.
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, AlertCircle, CheckCircle2, Clock } from 'lucide-react';
import { atendimentoService } from '../../services/atendimentoService';
import { voluntarioService } from '../../services/voluntarioService';
import { formatarData, hojeIso } from '../../utils/formatters';
import { SALAS, TIPOS_ATENDIMENTO, STATUS_ATENDIMENTO, rotuloStatus } from '../../utils/rotulos';
import { lerErro } from '../../utils/erros';
import { useToast } from '../../components/Toast';

const DURACOES = [15, 30, 45, 50, 60, 90, 120, 180, 240];

const TEXTO_CONFLITO = {
  VOLUNTARIO: 'O voluntário já tem atendimento nesse horário. A sala está livre.',
  SALA: 'A sala já está ocupada nesse horário. O voluntário está livre.',
  VOLUNTARIO_E_SALA: 'O voluntário e a sala já estão ocupados nesse horário.',
};

function somarMinutos(hora, minutos) {
  if (!/^\d{2}:\d{2}$/.test(hora || '')) return '';
  const [h, m] = hora.split(':').map(Number);
  const total = h * 60 + m + Number(minutos || 0);
  return `${String(Math.floor(total / 60) % 24).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

function validar(form) {
  const erros = {};
  if (!form.nomeBeneficiario.trim()) erros.nomeBeneficiario = 'Nome do beneficiário é obrigatório.';
  if (!form.tipoAtendimento.trim()) erros.tipoAtendimento = 'Tipo de atendimento é obrigatório.';
  if (!form.data) erros.data = 'Data é obrigatória.';
  if (!form.horaInicio) erros.horaInicio = 'Horário é obrigatório.';
  if (!form.voluntarioId) erros.voluntarioId = 'Voluntário responsável é obrigatório.';
  if (!form.sala.trim()) erros.sala = 'Sala é obrigatória.';
  return erros;
}

export function AtendimentoFormPage() {
  const { id } = useParams();
  const isEdicao = Boolean(id);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const hoje = hojeIso();
  const dataInicial = /^\d{4}-\d{2}-\d{2}$/.test(searchParams.get('data') || '') ? searchParams.get('data') : hoje;

  const [voluntariosAtivos, setVoluntariosAtivos] = useState([]);
  const [form, setForm] = useState({
    nomeBeneficiario: '',
    tipoAtendimento: TIPOS_ATENDIMENTO[0],
    data: dataInicial,
    horaInicio: '09:00',
    duracaoMinutos: '60',
    voluntarioId: '',
    sala: SALAS[0],
    observacoes: '',
  });
  const [original, setOriginal] = useState(null);
  const [errosCampo, setErrosCampo] = useState({});
  const [erroGeral, setErroGeral] = useState('');
  const [conflito, setConflito] = useState(null);
  const [livres, setLivres] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    async function carregar() {
      try {
        const [ativos, atual] = await Promise.all([
          voluntarioService.listarAtivos(),
          isEdicao ? atendimentoService.buscarPorId(id) : Promise.resolve(null),
        ]);
        setVoluntariosAtivos(ativos);
        if (atual) {
          setOriginal(atual);
          setForm({
            nomeBeneficiario: atual.nomeBeneficiario,
            tipoAtendimento: atual.tipoAtendimento,
            data: atual.data,
            horaInicio: atual.horaInicio,
            duracaoMinutos: String(atual.duracaoMinutos),
            voluntarioId: String(atual.voluntarioId),
            sala: atual.sala,
            observacoes: atual.observacoes || '',
          });
        } else if (ativos.length) {
          setForm((f) => ({ ...f, voluntarioId: String(ativos[0].id) }));
        }
      } catch (err) {
        setErroGeral(lerErro(err, 'Não foi possível carregar os dados do agendamento.').mensagem);
      } finally {
        setCarregando(false);
      }
    }
    carregar();
  }, [id, isEdicao]);

  function mudar(campo, valor) {
    setForm((f) => ({ ...f, [campo]: valor }));
    setErrosCampo((e) => ({ ...e, [campo]: '' }));
    setLivres(null);
  }

  function aplicarHorario(h) {
    setForm((f) => ({ ...f, horaInicio: h.horaInicio }));
    setErrosCampo({});
    setConflito(null);
    setLivres(null);
  }

  function aplicarVoluntario(v) {
    setForm((f) => ({ ...f, voluntarioId: String(v.id) }));
    setErrosCampo({});
    setConflito(null);
  }

  async function verHorariosLivres() {
    setErroGeral('');
    try {
      const disp = await atendimentoService.disponibilidade({
        data: form.data,
        voluntarioId: form.voluntarioId || undefined,
        sala: form.sala || undefined,
        duracaoMinutos: form.duracaoMinutos,
      });
      setLivres(disp);
    } catch (err) {
      setErroGeral(lerErro(err, 'Não foi possível consultar os horários livres.').mensagem);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setConflito(null);
    setErroGeral('');
    const erros = validar(form);
    setErrosCampo(erros);
    if (Object.keys(erros).length) return;

    setSalvando(true);
    const payload = {
      ...form,
      nomeBeneficiario: form.nomeBeneficiario.trim(),
      voluntarioId: Number(form.voluntarioId),
      duracaoMinutos: Number(form.duracaoMinutos),
      observacoes: form.observacoes.trim() || null,
    };

    try {
      const salvo = isEdicao
        ? await atendimentoService.reagendar(id, payload)
        : await atendimentoService.agendar(payload);
      toast.sucesso(`${isEdicao ? 'Atendimento atualizado' : 'Atendimento agendado'}: ${formatarData(salvo.data)} às ${salvo.horaInicio}, ${salvo.sala}.`);
      navigate(`/atendimentos?visao=dia&data=${salvo.data}`);
    } catch (err) {
      const { status, mensagem, campos, detalhes } = lerErro(err, 'Não foi possível salvar o agendamento.');
      setErrosCampo(campos);
      if (status === 409 && detalhes?.sugestoes) {
        setConflito({ mensagem, ...detalhes });
      } else if (!Object.keys(campos).length) {
        setErroGeral(mensagem);
      }
    } finally {
      setSalvando(false);
    }
  }

  if (carregando) return <div className="card">Carregando agendamento...</div>;

  const finalizado = isEdicao && original && !original.proximosStatus?.length;
  const termino = somarMinutos(form.horaInicio, form.duracaoMinutos);
  // Na edição, o voluntário atual pode ter sido inativado: mantém a opção visível.
  const opcoesVoluntario = [...voluntariosAtivos];
  if (original && !opcoesVoluntario.some((v) => v.id === original.voluntarioId)) {
    opcoesVoluntario.push({ id: original.voluntarioId, nomeCompleto: `${original.voluntario?.nomeCompleto || `#${original.voluntarioId}`} (inativo)`, areaAtuacao: '' });
  }
  const sugestoes = conflito?.sugestoes;
  const mostrarVoluntarios = conflito && conflito.conflitoCom !== 'SALA' && sugestoes?.voluntariosLivres?.length > 0;

  function erroDe(campo) {
    return errosCampo[campo] ? <span className="form-error" data-testid={`erro-${campo}`}>{errosCampo[campo]}</span> : null;
  }
  const classe = (campo) => `form-control ${errosCampo[campo] ? 'is-invalid' : ''}`;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 700 }}>{isEdicao ? 'Reagendar atendimento' : 'Novo agendamento'}</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
            Atendimentos / {isEdicao ? `${original?.titulo || ''}` : 'Novo agendamento'}
            {original && <> · <span className={`badge ${rotuloStatus(STATUS_ATENDIMENTO, original.status).classe}`}>{rotuloStatus(STATUS_ATENDIMENTO, original.status).rotulo}</span></>}
          </p>
        </div>
        <Link to={`/atendimentos?data=${form.data}`} className="btn btn-secondary">
          <ArrowLeft size={16} />
          <span>Voltar à agenda</span>
        </Link>
      </div>

      {erroGeral && <div className="alert-box alert-red" role="alert" data-testid="erro-geral">{erroGeral}</div>}
      {finalizado && (
        <div className="alert-box alert-amber">Este atendimento já está {rotuloStatus(STATUS_ATENDIMENTO, original.status).rotulo.toLowerCase()} e não pode ser alterado.</div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(260px, 1fr)', gap: 18 }} className="form-grid-layout">
        <form onSubmit={handleSubmit} noValidate className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <fieldset disabled={finalizado} style={{ border: 'none', display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <h2 style={{ fontSize: 16, fontWeight: 700 }}>Dados do atendimento</h2>
              <span className="form-hint">* Campos obrigatórios · use "Ver horários livres" para consultar a agenda do dia</span>
            </div>

            <div className="grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <div className="form-group">
                <label className="form-label" htmlFor="at-ben">Beneficiário *</label>
                <input id="at-ben" maxLength={150} className={classe('nomeBeneficiario')} placeholder="Nome do beneficiário" value={form.nomeBeneficiario} onChange={(e) => mudar('nomeBeneficiario', e.target.value)} data-testid="campo-nomeBeneficiario" />
                {erroDe('nomeBeneficiario')}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="at-tipo">Tipo de atendimento *</label>
                <select id="at-tipo" className={classe('tipoAtendimento')} value={form.tipoAtendimento} onChange={(e) => mudar('tipoAtendimento', e.target.value)} data-testid="campo-tipoAtendimento">
                  {[...new Set([...TIPOS_ATENDIMENTO, form.tipoAtendimento])].map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
                {erroDe('tipoAtendimento')}
              </div>
            </div>

            <div className="grid-3" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14 }}>
              <div className="form-group">
                <label className="form-label" htmlFor="at-data">Data *</label>
                <input id="at-data" type="date" min={isEdicao ? undefined : hoje} className={classe('data')} value={form.data} onChange={(e) => mudar('data', e.target.value)} data-testid="campo-data" />
                {erroDe('data')}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="at-ini">Início *</label>
                <input id="at-ini" type="time" step={900} className={classe('horaInicio')} value={form.horaInicio} onChange={(e) => mudar('horaInicio', e.target.value)} data-testid="campo-horaInicio" />
                {erroDe('horaInicio')}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="at-dur">Duração *</label>
                <select id="at-dur" className={classe('duracaoMinutos')} value={form.duracaoMinutos} onChange={(e) => mudar('duracaoMinutos', e.target.value)} data-testid="campo-duracaoMinutos">
                  {[...new Set([...DURACOES, Number(form.duracaoMinutos)])].sort((a, b) => a - b).map((d) => (
                    <option key={d} value={d}>{d < 60 ? `${d} min` : `${Math.floor(d / 60)} h${d % 60 ? ` ${d % 60} min` : ''}`}</option>
                  ))}
                </select>
                {erroDe('duracaoMinutos')}
                {termino && <span className="form-hint">Término às {termino}</span>}
              </div>
            </div>

            <div className="grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <div className="form-group">
                <label className="form-label" htmlFor="at-vol">Voluntário responsável *</label>
                <select id="at-vol" className={classe('voluntarioId')} value={form.voluntarioId} onChange={(e) => mudar('voluntarioId', e.target.value)} data-testid="campo-voluntarioId">
                  {opcoesVoluntario.length === 0 && <option value="">Nenhum voluntário ativo</option>}
                  {opcoesVoluntario.map((v) => (
                    <option key={v.id} value={v.id}>{v.nomeCompleto}{v.areaAtuacao ? ` (${v.areaAtuacao})` : ''}</option>
                  ))}
                </select>
                {erroDe('voluntarioId')}
                {voluntariosAtivos.length === 0 && (
                  <span className="form-hint">Cadastre ou reative um voluntário para poder agendar. <Link to="/voluntarios/novo" className="link-action">Novo voluntário</Link></span>
                )}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="at-sala">Sala *</label>
                <select id="at-sala" className={classe('sala')} value={form.sala} onChange={(e) => mudar('sala', e.target.value)} data-testid="campo-sala">
                  {[...new Set([...SALAS, form.sala])].map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                {erroDe('sala')}
              </div>
            </div>

            {/* FA-01: conflito de horário */}
            {conflito && (
              <div className="alert-box alert-red" role="alert" data-testid="alerta-conflito">
                <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                <div style={{ fontSize: 13, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <strong>Horário indisponível</strong>
                  <div>{TEXTO_CONFLITO[conflito.conflitoCom] || conflito.mensagem}</div>
                  {conflito.atendimentosConflitantes?.length > 0 && (
                    <ul className="lista-erros">
                      {conflito.atendimentosConflitantes.map((c) => (
                        <li key={c.id}>Ocupado das {c.horaInicio} às {c.horaFim} ({c.sala})</li>
                      ))}
                    </ul>
                  )}
                  {!sugestoes?.horariosLivres?.length && !mostrarVoluntarios && (
                    <div>Não há outro horário livre nesse dia para este voluntário e esta sala. Tente outra data.</div>
                  )}
                </div>
              </div>
            )}

            <div className="form-group">
              <label className="form-label" htmlFor="at-obs">Observações</label>
              <textarea id="at-obs" rows={2} maxLength={2000} className={classe('observacoes')} placeholder="Informações relevantes para a sessão" value={form.observacoes} onChange={(e) => mudar('observacoes', e.target.value)} />
              {erroDe('observacoes')}
            </div>

            <div style={{ display: 'flex', gap: 10, marginTop: 6, flexWrap: 'wrap' }}>
              <button type="submit" className="btn btn-primary" disabled={salvando || !form.voluntarioId} data-testid="btn-salvar-atendimento">
                <span>{salvando ? 'Salvando...' : isEdicao ? 'Salvar alterações' : 'Agendar atendimento'}</span>
              </button>
              <button type="button" className="btn btn-secondary" onClick={verHorariosLivres} disabled={!form.data} data-testid="btn-horarios-livres">
                <Clock size={15} /> <span>Ver horários livres</span>
              </button>
              <Link to={`/atendimentos?data=${form.data}`} className="btn btn-secondary">Cancelar</Link>
            </div>
          </fieldset>
        </form>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {sugestoes?.horariosLivres?.length > 0 && (
            <div className="card" data-testid="sugestoes-horario">
              <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 4 }}>Horários livres no mesmo dia</h3>
              <p className="form-hint" style={{ marginBottom: 10 }}>Voluntário e sala livres nestes horários.</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {sugestoes.horariosLivres.map((h) => (
                  <button key={h.inicio} type="button" className="btn btn-secondary btn-sm" onClick={() => aplicarHorario(h)}>
                    {h.horaInicio}–{h.horaFim}
                  </button>
                ))}
              </div>
            </div>
          )}

          {mostrarVoluntarios && (
            <div className="card" data-testid="sugestoes-voluntario">
              <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 4 }}>Voluntários livres no horário pedido</h3>
              <p className="form-hint" style={{ marginBottom: 10 }}>
                {sugestoes.salaLivreNoHorario ? 'A sala está livre: basta trocar o profissional.' : 'Atenção: a sala também está ocupada.'}
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {sugestoes.voluntariosLivres.map((v) => (
                  <button key={v.id} type="button" className="btn btn-secondary btn-sm" style={{ justifyContent: 'flex-start' }} onClick={() => aplicarVoluntario(v)}>
                    {v.nomeCompleto}{v.areaAtuacao ? ` · ${v.areaAtuacao}` : ''}
                  </button>
                ))}
              </div>
            </div>
          )}

          {livres && (
            <div className="card" data-testid="horarios-livres">
              <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 4 }}>Horários livres em {formatarData(livres.data)}</h3>
              <p className="form-hint" style={{ marginBottom: 10 }}>
                Para {livres.voluntario?.nomeCompleto || 'o voluntário'}{livres.sala ? ` na ${livres.sala}` : ''}, {livres.duracaoMinutos} min.
              </p>
              {livres.horariosLivres.length === 0 ? (
                <p className="form-hint">Nenhum horário livre nesse dia (ou fora dos dias de atendimento).</p>
              ) : (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {livres.horariosLivres.map((h) => (
                    <button key={h.inicio} type="button" className="btn btn-secondary btn-sm" onClick={() => aplicarHorario(h)}>
                      {h.horaInicio}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="alert-box alert-green">
            <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <div style={{ fontSize: 12.5 }}>
              <strong>Reserva de recursos</strong>
              <div>Ao salvar, a agenda confere se o voluntário ou a sala já estão ocupados e sugere alternativas.</div>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 900px) {
          .form-grid-layout { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
