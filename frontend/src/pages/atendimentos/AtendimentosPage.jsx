// frontend/src/pages/atendimentos/AtendimentosPage.jsx
// Agenda do UC-03: calendário por dia, semana e mês, filtros por voluntário, sala e status,
// e o detalhe de cada atendimento com as ações do ciclo de vida.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Plus, ChevronLeft, ChevronRight, CalendarCheck, CheckCircle, XCircle, CalendarClock } from 'lucide-react';
import { atendimentoService } from '../../services/atendimentoService';
import { voluntarioService } from '../../services/voluntarioService';
import { Modal, ConfirmarModal } from '../../components/Modal';
import { useToast } from '../../components/Toast';
import {
  hojeIso, somarDias, somarMeses, inicioDaSemana, inicioDoMes, fimDoMes, nomeDoMes, rotuloDia, formatarData,
} from '../../utils/formatters';
import { SALAS, STATUS_ATENDIMENTO, rotuloStatus } from '../../utils/rotulos';
import { lerErro } from '../../utils/erros';

const VISOES = [
  { id: 'dia', rotulo: 'Dia' },
  { id: 'semana', rotulo: 'Semana' },
  { id: 'mes', rotulo: 'Mês' },
];
const DIAS_SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

const ACOES = {
  CONFIRMADO: { rotulo: 'Confirmar', icone: CalendarCheck, classe: 'btn-secondary' },
  REALIZADO: { rotulo: 'Marcar como realizado', icone: CheckCircle, classe: 'btn-primary' },
  CANCELADO: { rotulo: 'Cancelar atendimento', icone: XCircle, classe: 'btn-danger' },
};

// Intervalo de datas que cada visão mostra.
function intervalo(visao, ref) {
  if (visao === 'dia') return { de: ref, ate: ref };
  if (visao === 'semana') {
    const de = inicioDaSemana(ref);
    return { de, ate: somarDias(de, 6) };
  }
  const de = inicioDaSemana(inicioDoMes(ref));
  return { de, ate: somarDias(inicioDaSemana(fimDoMes(ref)), 6) };
}

function mover(visao, ref, passo) {
  if (visao === 'dia') return somarDias(ref, passo);
  if (visao === 'semana') return somarDias(ref, 7 * passo);
  return somarMeses(ref, passo);
}

function tituloPeriodo(visao, ref, { de, ate }) {
  if (visao === 'dia') return rotuloDia(ref, { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });
  if (visao === 'semana') return `${formatarData(de)} a ${formatarData(ate)}`;
  return nomeDoMes(ref);
}

function Evento({ at, compacto, onAbrir }) {
  const st = rotuloStatus(STATUS_ATENDIMENTO, at.status);
  return (
    <button
      type="button"
      className={`agenda-evento ${st.evento || ''} ${compacto ? 'compacto' : ''}`}
      onClick={() => onAbrir(at)}
      title={`${at.horaInicio}–${at.horaFim} · ${at.titulo} · ${at.sala} · ${st.rotulo}`}
      data-testid={`evento-atendimento-${at.id}`}
    >
      {compacto ? (
        <>{at.horaInicio} {at.tipoAtendimento}</>
      ) : (
        <>
          <strong>{at.horaInicio}–{at.horaFim}</strong> · {st.rotulo}
          <div>{at.titulo}</div>
          <div style={{ color: 'var(--text-secondary)' }}>{at.voluntario?.nomeCompleto || `Voluntário #${at.voluntarioId}`} · {at.sala}</div>
        </>
      )}
    </button>
  );
}

export function AtendimentosPage() {
  const toast = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const visao = VISOES.some((v) => v.id === searchParams.get('visao')) ? searchParams.get('visao') : 'semana';
  const dataRef = /^\d{4}-\d{2}-\d{2}$/.test(searchParams.get('data') || '') ? searchParams.get('data') : hojeIso();

  const [filtros, setFiltros] = useState({ voluntarioId: '', sala: '', status: '' });
  const [voluntarios, setVoluntarios] = useState([]);
  const [itens, setItens] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  const [aberto, setAberto] = useState(null);
  const [cancelando, setCancelando] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  const periodo = useMemo(() => intervalo(visao, dataRef), [visao, dataRef]);
  const hoje = hojeIso();

  function irPara(novaVisao, novaData) {
    setSearchParams({ visao: novaVisao, data: novaData }, { replace: true });
  }

  useEffect(() => {
    // Inclui inativos: o filtro também serve para consultar atendimentos antigos.
    voluntarioService.listar({ status: 'TODOS', limite: 100 })
      .then((res) => setVoluntarios(res.itens))
      .catch(() => setVoluntarios([]));
  }, []);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro('');
    try {
      const params = { dataInicio: periodo.de, dataFim: periodo.ate };
      Object.entries(filtros).forEach(([k, v]) => { if (v) params[k] = v; });
      const res = await atendimentoService.listar(params);
      setItens(res.itens);
    } catch (err) {
      setErro(lerErro(err, 'Não foi possível carregar a agenda.').mensagem);
    } finally {
      setCarregando(false);
    }
  }, [periodo, filtros]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const porDia = useMemo(() => {
    const mapa = {};
    itens.forEach((at) => { (mapa[at.data] ||= []).push(at); });
    Object.values(mapa).forEach((lista) => lista.sort((a, b) => a.inicio.localeCompare(b.inicio)));
    return mapa;
  }, [itens]);

  async function mudarStatus(at, status) {
    setOcupado(true);
    try {
      const atualizado = await atendimentoService.atualizarStatus(at.id, status);
      toast.sucesso(`Atendimento de ${atualizado.nomeBeneficiario} agora está ${rotuloStatus(STATUS_ATENDIMENTO, atualizado.status).rotulo}.`);
      setAberto(atualizado);
      setCancelando(false);
      carregar();
    } catch (err) {
      toast.erro(lerErro(err, 'Não foi possível atualizar o atendimento.').mensagem);
    } finally {
      setOcupado(false);
    }
  }

  function acao(at, status) {
    if (status === 'CANCELADO') setCancelando(true); // pede confirmação
    else mudarStatus(at, status);
  }

  const dias = [];
  for (let d = periodo.de; d <= periodo.ate; d = somarDias(d, 1)) dias.push(d);
  const mesRef = dataRef.slice(0, 7);
  const totalAtivos = itens.filter((a) => ['AGENDADO', 'CONFIRMADO'].includes(a.status)).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-0.02em' }}>Agenda de atendimentos</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Organize a agenda da equipe e acompanhe cada sessão.</p>
        </div>
        <Link to={`/atendimentos/novo?data=${dataRef >= hoje ? dataRef : hoje}`} className="btn btn-primary" data-testid="btn-novo-atendimento">
          <Plus size={16} />
          <span>Novo agendamento</span>
        </Link>
      </div>

      <div className="card" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
        <select className="form-control" value={filtros.voluntarioId} onChange={(e) => setFiltros((f) => ({ ...f, voluntarioId: e.target.value }))} aria-label="Filtrar por voluntário" data-testid="filtro-voluntario">
          <option value="">Todos os voluntários</option>
          {voluntarios.map((v) => (
            <option key={v.id} value={v.id}>{v.nomeCompleto}{v.status === 'INATIVO' ? ' (inativo)' : ''}</option>
          ))}
        </select>
        <select className="form-control" value={filtros.sala} onChange={(e) => setFiltros((f) => ({ ...f, sala: e.target.value }))} aria-label="Filtrar por sala" data-testid="filtro-sala">
          <option value="">Todas as salas</option>
          {SALAS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="form-control" value={filtros.status} onChange={(e) => setFiltros((f) => ({ ...f, status: e.target.value }))} aria-label="Filtrar por status">
          <option value="">Todos os status</option>
          {Object.entries(STATUS_ATENDIMENTO).map(([cod, { rotulo }]) => <option key={cod} value={cod}>{rotulo}</option>)}
        </select>
      </div>

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="agenda-barra">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => irPara(visao, mover(visao, dataRef, -1))} aria-label="Período anterior">
              <ChevronLeft size={16} />
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => irPara(visao, hoje)}>Hoje</button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => irPara(visao, mover(visao, dataRef, 1))} aria-label="Próximo período">
              <ChevronRight size={16} />
            </button>
            <strong style={{ fontSize: 15, marginLeft: 6 }} data-testid="titulo-periodo">
              {tituloPeriodo(visao, dataRef, periodo)}
            </strong>
          </div>
          <div className="agenda-visoes" role="group" aria-label="Visualização da agenda">
            {VISOES.map((v) => (
              <button key={v.id} type="button" aria-pressed={visao === v.id} onClick={() => irPara(v.id, dataRef)} data-testid={`visao-${v.id}`}>
                {v.rotulo}
              </button>
            ))}
          </div>
        </div>

        <div className="agenda-legenda" aria-label="Legenda de status">
          {Object.values(STATUS_ATENDIMENTO).map((s) => <span key={s.rotulo} className={s.evento}>{s.rotulo}</span>)}
          <span style={{ marginLeft: 'auto' }} className="form-hint">{itens.length} atendimento(s) no período · {totalAtivos} ativo(s)</span>
        </div>

        {erro ? (
          <div className="alert-box alert-red" role="alert">
            <span>{erro}</span>
            <button type="button" className="link-action" onClick={carregar}>Tentar de novo</button>
          </div>
        ) : carregando ? (
          <p style={{ color: 'var(--text-secondary)' }}>Carregando agenda...</p>
        ) : visao === 'dia' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }} data-testid="agenda-dia">
            {(porDia[dataRef] || []).length === 0 ? (
              <p style={{ color: 'var(--text-muted)', padding: '20px 0' }}>Nenhum atendimento neste dia.</p>
            ) : porDia[dataRef].map((at) => <Evento key={at.id} at={at} onAbrir={setAberto} />)}
          </div>
        ) : visao === 'semana' ? (
          <div className="agenda-semana" data-testid="agenda-semana">
            {dias.map((d) => (
              <div key={d} className="agenda-coluna">
                <button
                  type="button"
                  className={`agenda-dia-titulo link-action ${d === hoje ? 'hoje' : ''}`}
                  style={{ textAlign: 'left' }}
                  onClick={() => irPara('dia', d)}
                  title="Abrir o dia"
                >
                  {rotuloDia(d)}
                </button>
                {(porDia[d] || []).map((at) => <Evento key={at.id} at={at} onAbrir={setAberto} />)}
                {!(porDia[d] || []).length && <span className="form-hint" style={{ padding: '4px' }}>Livre</span>}
              </div>
            ))}
          </div>
        ) : (
          <div className="agenda-mes" data-testid="agenda-mes">
            {DIAS_SEMANA.map((d) => <div key={d} className="agenda-mes-cabecalho">{d}</div>)}
            {dias.map((d) => {
              const lista = porDia[d] || [];
              return (
                <div key={d} className={`agenda-celula ${d.slice(0, 7) !== mesRef ? 'fora-do-mes' : ''}`}>
                  <button type="button" className={`link-action agenda-numero-dia ${d === hoje ? 'hoje' : ''}`} onClick={() => irPara('dia', d)} title="Abrir o dia" style={{ alignSelf: 'flex-start' }}>
                    {Number(d.slice(8))}
                  </button>
                  {lista.slice(0, 3).map((at) => <Evento key={at.id} at={at} compacto onAbrir={setAberto} />)}
                  {lista.length > 3 && (
                    <button type="button" className="link-action" style={{ fontSize: 11 }} onClick={() => irPara('dia', d)}>
                      + {lista.length - 3} mais
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Detalhe do atendimento */}
      <Modal aberto={Boolean(aberto) && !cancelando} titulo="Detalhe do atendimento" onFechar={() => setAberto(null)} testId="modal-atendimento">
        {aberto && (() => {
          const st = rotuloStatus(STATUS_ATENDIMENTO, aberto.status);
          const editavel = aberto.proximosStatus?.length > 0;
          return (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <strong style={{ fontSize: 16 }}>{aberto.titulo}</strong>
                <span className={`badge ${st.classe}`} data-testid="status-atendimento">{st.rotulo}</span>
              </div>
              <dl className="grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: 13.5 }}>
                <div><dt className="form-hint">Data</dt><dd>{formatarData(aberto.data)}</dd></div>
                <div><dt className="form-hint">Horário</dt><dd>{aberto.horaInicio}–{aberto.horaFim} ({aberto.duracaoMinutos} min)</dd></div>
                <div><dt className="form-hint">Voluntário</dt><dd>{aberto.voluntario?.nomeCompleto || `#${aberto.voluntarioId}`}</dd></div>
                <div><dt className="form-hint">Sala</dt><dd>{aberto.sala}</dd></div>
                <div style={{ gridColumn: '1 / -1' }}><dt className="form-hint">Observações</dt><dd>{aberto.observacoes || '—'}</dd></div>
              </dl>
              {editavel ? (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, paddingTop: 6, borderTop: '1px solid var(--border-color)' }}>
                  {aberto.proximosStatus.map((s) => {
                    const a = ACOES[s];
                    if (!a) return null;
                    const Icone = a.icone;
                    return (
                      <button key={s} type="button" className={`btn btn-sm ${a.classe}`} disabled={ocupado} onClick={() => acao(aberto, s)} data-testid={`acao-${s.toLowerCase()}`}>
                        <Icone size={14} /> <span>{a.rotulo}</span>
                      </button>
                    );
                  })}
                  <button type="button" className="btn btn-sm btn-secondary" onClick={() => navigate(`/atendimentos/${aberto.id}/editar`)} data-testid="acao-reagendar">
                    <CalendarClock size={14} /> <span>Reagendar ou editar</span>
                  </button>
                </div>
              ) : (
                <p className="form-hint">Atendimento {st.rotulo.toLowerCase()}: estado final, sem outras ações.</p>
              )}
            </>
          );
        })()}
      </Modal>

      <ConfirmarModal
        aberto={cancelando}
        titulo="Cancelar atendimento"
        mensagem={aberto ? `Cancelar o atendimento de ${aberto.nomeBeneficiario} em ${formatarData(aberto.data)} às ${aberto.horaInicio}? O horário fica livre para outro agendamento.` : ''}
        textoConfirmar="Cancelar atendimento"
        perigo
        ocupado={ocupado}
        onConfirmar={() => mudarStatus(aberto, 'CANCELADO')}
        onFechar={() => setCancelando(false)}
      />
    </div>
  );
}
