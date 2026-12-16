// frontend/src/pages/suprimentos/SuprimentoDetalhePage.jsx
// Passos 5 e 6 do UC-02 e FA-01: mudar o status (só as transições permitidas) e ver o histórico.
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { suprimentoService } from '../../services/suprimentoService';
import { formatarData, formatarDataHora, hojeIso, codigoRegistro } from '../../utils/formatters';
import { CATEGORIAS, ESTADOS_CONSERVACAO, STATUS_SUPRIMENTO, rotuloStatus } from '../../utils/rotulos';
import { lerErro } from '../../utils/erros';
import { useToast } from '../../components/Toast';

const ETAPAS = ['RECEBIDO', 'EM_TRIAGEM', 'DISPONIVEL', 'ENTREGUE'];

export function SuprimentoDetalhePage() {
  const { id } = useParams();
  const toast = useToast();
  const [item, setItem] = useState(null);
  const [erroCarga, setErroCarga] = useState('');
  const [novoStatus, setNovoStatus] = useState('');
  const [observacao, setObservacao] = useState('');
  const [erroObs, setErroObs] = useState('');
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  const carregar = useCallback(async () => {
    setErroCarga('');
    try {
      const res = await suprimentoService.buscarPorId(id);
      setItem(res);
      setNovoStatus(res.proximosStatus?.[0] || '');
    } catch (err) {
      setErroCarga(lerErro(err, 'Não foi possível carregar o lote.').mensagem);
    }
  }, [id]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  async function handleAtualizarStatus(e) {
    e.preventDefault();
    setErro('');
    setErroObs('');
    // FA-01: o descarte exige o motivo.
    if (novoStatus === 'DESCARTADO' && !observacao.trim()) {
      setErroObs('Informe o motivo do descarte (por exemplo, vencido ou avariado).');
      return;
    }
    setSalvando(true);
    try {
      const atualizado = await suprimentoService.atualizarStatus(id, {
        status: novoStatus,
        observacao: observacao.trim() || null,
      });
      setItem(atualizado);
      setNovoStatus(atualizado.proximosStatus?.[0] || '');
      setObservacao('');
      toast.sucesso(`Lote ${codigoRegistro('S', atualizado.id)} agora está ${rotuloStatus(STATUS_SUPRIMENTO, atualizado.status).rotulo}.`);
    } catch (err) {
      const { mensagem, campos } = lerErro(err, 'Não foi possível atualizar o status.');
      if (campos.observacao) setErroObs(campos.observacao);
      else setErro(mensagem);
    } finally {
      setSalvando(false);
    }
  }

  if (erroCarga) {
    return (
      <div className="alert-box alert-red" role="alert">
        <span>{erroCarga}</span>
        <Link to="/suprimentos" className="link-action">Voltar ao estoque</Link>
      </div>
    );
  }
  if (!item) return <div className="card">Carregando lote...</div>;

  const permitidas = item.proximosStatus || [];
  const historico = [...(item.historico || [])].reverse(); // mais recente primeiro
  const st = rotuloStatus(STATUS_SUPRIMENTO, item.status);
  const indiceAtual = ETAPAS.indexOf(item.status);
  const vencido = item.dataValidade && item.dataValidade < hojeIso();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 700 }}>{item.descricao}</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
            Suprimentos / Lote {codigoRegistro('S', item.id)} · Recebido em {formatarData(item.dataRecebimento)}
          </p>
        </div>
        <Link to="/suprimentos" className="btn btn-secondary">
          <ArrowLeft size={16} />
          <span>Voltar ao estoque</span>
        </Link>
      </div>

      {/* Etapas do ciclo de vida */}
      <ol className="card" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10, listStyle: 'none' }} aria-label="Etapas do lote">
        {item.status === 'DESCARTADO' ? (
          <li><span className="badge badge-red" data-testid="status-atual-suprimento">Descartado/Inapto</span> <span className="form-hint">Estado final: o item saiu do estoque.</span></li>
        ) : ETAPAS.map((etapa, i) => (
          <li key={etapa} style={{ display: 'flex', alignItems: 'center', gap: 10 }} aria-current={i === indiceAtual ? 'step' : undefined}>
            <span
              className={`badge ${i === indiceAtual ? 'badge-green' : 'badge-neutral'}`}
              style={{ fontWeight: i === indiceAtual ? 700 : 500, opacity: i > indiceAtual ? 0.6 : 1 }}
              data-testid={i === indiceAtual ? 'status-atual-suprimento' : undefined}
            >
              {i < indiceAtual ? '✓ ' : ''}{STATUS_SUPRIMENTO[etapa].rotulo}
            </span>
            {i < ETAPAS.length - 1 && <span aria-hidden="true" style={{ color: 'var(--text-muted)' }}>→</span>}
          </li>
        ))}
      </ol>

      {erro && <div className="alert-box alert-red" role="alert" data-testid="erro-transicao">{erro}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(260px, 1fr)', gap: 18 }} className="form-grid-layout">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <dl className="card grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div><dt className="form-hint">Categoria</dt><dd><strong>{CATEGORIAS[item.categoria] || item.categoria}</strong></dd></div>
            <div><dt className="form-hint">Quantidade</dt><dd><strong>{item.quantidade} unidades</strong></dd></div>
            <div><dt className="form-hint">Estado de conservação</dt><dd><strong>{ESTADOS_CONSERVACAO[item.estadoConservacao] || item.estadoConservacao}</strong></dd></div>
            <div>
              <dt className="form-hint">Validade</dt>
              <dd>
                <strong style={{ color: vencido ? 'var(--danger)' : undefined }}>
                  {item.dataValidade ? formatarData(item.dataValidade) : 'Não se aplica'}{vencido ? ' (vencido)' : ''}
                </strong>
              </dd>
            </div>
            <div><dt className="form-hint">Localização no estoque</dt><dd><strong>{item.localizacaoEstoque || '—'}</strong></dd></div>
            <div><dt className="form-hint">Doador</dt><dd><strong>{item.nomeDoador || 'Não informado'}</strong></dd></div>
            <div><dt className="form-hint">Status atual</dt><dd><span className={`badge ${st.classe}`}>{st.rotulo}</span></dd></div>
          </dl>

          {permitidas.length > 0 ? (
            <form onSubmit={handleAtualizarStatus} noValidate className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700 }}>Atualizar etapa do lote</h3>

              <div className="form-group">
                <label className="form-label" htmlFor="sup-next-status">Próxima situação permitida</label>
                <select
                  id="sup-next-status"
                  className="form-control"
                  value={novoStatus}
                  onChange={(e) => { setNovoStatus(e.target.value); setErroObs(''); setErro(''); }}
                  data-testid="seletor-status-suprimento"
                >
                  {permitidas.map((s) => <option key={s} value={s}>{rotuloStatus(STATUS_SUPRIMENTO, s).rotulo}</option>)}
                </select>
              </div>

              {novoStatus === 'DISPONIVEL' && vencido && (
                <div className="alert-box alert-amber">Este lote está vencido e não pode ficar Disponível. Registre o descarte informando o motivo.</div>
              )}

              <div className="form-group">
                <label className="form-label" htmlFor="sup-obs">
                  {novoStatus === 'DESCARTADO' ? 'Motivo do descarte *' : 'Observação (opcional)'}
                </label>
                <input
                  id="sup-obs"
                  maxLength={255}
                  className={`form-control ${erroObs ? 'is-invalid' : ''}`}
                  aria-invalid={Boolean(erroObs)}
                  placeholder={novoStatus === 'DESCARTADO' ? 'Ex: produto vencido ou embalagem danificada' : 'Ex: conferência concluída ou beneficiário de destino'}
                  value={observacao}
                  onChange={(e) => { setObservacao(e.target.value); setErroObs(''); }}
                  data-testid="campo-observacao"
                />
                {erroObs && <span className="form-error" data-testid="erro-observacao">{erroObs}</span>}
              </div>

              <div>
                <button type="submit" disabled={salvando} className={`btn ${novoStatus === 'DESCARTADO' ? 'btn-danger' : 'btn-primary'}`} data-testid="btn-confirmar-transicao">
                  <span>{salvando ? 'Salvando...' : `Mudar para ${rotuloStatus(STATUS_SUPRIMENTO, novoStatus).rotulo}`}</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="card form-hint">Este lote está em um estado final ({st.rotulo}) e não muda mais de status.</div>
          )}
        </div>

        {/* Linha do tempo do histórico de status */}
        <div className="card">
          <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Histórico do lote</h3>
          {historico.length === 0 ? (
            <p className="form-hint">Sem movimentações registradas.</p>
          ) : (
            <ol style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 0 }} data-testid="historico-suprimento">
              {historico.map((h, idx) => (
                <li key={h.id || idx} style={{ position: 'relative', paddingLeft: 20, paddingBottom: 14, borderLeft: idx < historico.length - 1 ? '2px solid var(--border-color)' : '2px solid transparent', marginLeft: 5 }}>
                  <span aria-hidden="true" style={{ position: 'absolute', left: -7, top: 2, width: 12, height: 12, borderRadius: '50%', background: idx === 0 ? 'var(--green-primary)' : 'var(--border-strong)' }} />
                  <strong style={{ color: idx === 0 ? 'var(--green-primary)' : 'var(--text-primary)' }}>
                    {h.statusAnterior ? `${rotuloStatus(STATUS_SUPRIMENTO, h.statusAnterior).rotulo} → ` : ''}
                    {rotuloStatus(STATUS_SUPRIMENTO, h.statusNovo).rotulo}
                  </strong>
                  <div className="form-hint">
                    {formatarDataHora(h.createdAt)}{h.gestor?.nome ? ` · por ${h.gestor.nome}` : ''}
                  </div>
                  {h.observacao && <div style={{ fontSize: 12.5, marginTop: 2 }}>{h.observacao}</div>}
                </li>
              ))}
            </ol>
          )}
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
