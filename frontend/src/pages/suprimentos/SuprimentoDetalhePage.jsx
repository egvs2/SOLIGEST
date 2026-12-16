// frontend/src/pages/suprimentos/SuprimentoDetalhePage.jsx
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { suprimentoService } from '../../services/suprimentoService';
import { formatarData } from '../../utils/formatters';

const TRANSICOES_PERMITIDAS = {
  RECEBIDO: ['EM_TRIAGEM', 'DESCARTADO'],
  EM_TRIAGEM: ['DISPONIVEL', 'DESCARTADO'],
  DISPONIVEL: ['ENTREGUE', 'DESCARTADO'],
  ENTREGUE: [],
  DESCARTADO: [],
};

const LABEL_STATUS = {
  RECEBIDO: 'Recebido',
  EM_TRIAGEM: 'Em Triagem',
  DISPONIVEL: 'Disponível',
  ENTREGUE: 'Entregue',
  DESCARTADO: 'Descartado',
};

export function SuprimentoDetalhePage() {
  const { id } = useParams();
  const [item, setItem] = useState(null);
  const [novoStatus, setNovoStatus] = useState('');
  const [observacao, setObservacao] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');

  async function carregar() {
    const res = await suprimentoService.buscarPorId(id);
    setItem(res);
    const permitidas = TRANSICOES_PERMITIDAS[res.status] || [];
    setNovoStatus(permitidas[0] || '');
  }

  useEffect(() => {
    carregar();
  }, [id]);

  async function handleAtualizarStatus(e) {
    e.preventDefault();
    setErro('');
    setMensagem('');
    if (novoStatus === 'DESCARTADO' && !observacao.trim()) {
      setErro('Informe o motivo do descarte / inaptidão.');
      return;
    }
    try {
      await suprimentoService.atualizarStatus(id, {
        status: novoStatus,
        observacao: observacao.trim() || null,
      });
      setObservacao('');
      setMensagem(`Situação atualizada para ${LABEL_STATUS[novoStatus]}.`);
      await carregar();
    } catch (err) {
      setErro(err.response?.data?.erro || 'Não foi possível atualizar o status.');
    }
  }

  if (!item) return <div className="card">Carregando lote...</div>;

  const permitidas = TRANSICOES_PERMITIDAS[item.status] || [];
  const historico = item.historico || item.historico_status || [];
  const etapas = ['RECEBIDO', 'EM_TRIAGEM', 'DISPONIVEL', 'ENTREGUE'];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 700 }}>{item.descricao}</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
            Suprimentos / Lote S-{String(item.id).padStart(3, '0')} · Recebido em {formatarData(item.data_recebimento)}
          </p>
        </div>
        <Link to="/suprimentos" className="btn btn-secondary">
          <ArrowLeft size={16} />
          <span>Voltar ao estoque</span>
        </Link>
      </div>

      {/* Stepper de Etapas */}
      <div className="card" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
        {etapas.map((etapa) => {
          const ativo = item.status === etapa;
          return (
            <div key={etapa}>
              <span className={`badge ${ativo ? 'badge-green' : 'badge-neutral'}`}>
                {LABEL_STATUS[etapa]}
              </span>
            </div>
          );
        })}
      </div>

      {mensagem && <div className="alert-box alert-green">{mensagem}</div>}
      {erro && <div className="alert-box alert-red">{erro}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(260px, 1fr)', gap: 18 }} className="form-grid-layout">
        {/* Informações do Lote + Transição de Status */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div>
              <div className="form-hint">Categoria</div>
              <strong>{item.categoria}</strong>
            </div>
            <div>
              <div className="form-hint">Quantidade</div>
              <strong>{item.quantidade} unidades</strong>
            </div>
            <div>
              <div className="form-hint">Estado de conservação</div>
              <strong>{item.estado_conservacao}</strong>
            </div>
            <div>
              <div className="form-hint">Validade</div>
              <strong>{item.data_validade ? formatarData(item.data_validade) : 'Não se aplica'}</strong>
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <div className="form-hint">Localização no estoque</div>
              <strong>{item.localizacao_estoque || '—'}</strong>
            </div>
          </div>

          {permitidas.length > 0 && (
            <form onSubmit={handleAtualizarStatus} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700 }}>Atualizar etapa do lote</h3>

              <div className="form-group">
                <label className="form-label" htmlFor="sup-next-status">Próxima situação permitida</label>
                <select
                  id="sup-next-status"
                  className="form-control"
                  value={novoStatus}
                  onChange={(e) => setNovoStatus(e.target.value)}
                >
                  {permitidas.map((st) => (
                    <option key={st} value={st}>{LABEL_STATUS[st]}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="sup-obs">
                  {novoStatus === 'DESCARTADO' ? 'Motivo do descarte *' : 'Observação / Destinação (opcional)'}
                </label>
                <input
                  id="sup-obs"
                  required={novoStatus === 'DESCARTADO'}
                  className="form-control"
                  placeholder={novoStatus === 'DESCARTADO' ? 'Ex: Produto vencido ou embalagem danificada' : 'Ex: Conferência concluída ou beneficiário destino'}
                  value={observacao}
                  onChange={(e) => setObservacao(e.target.value)}
                />
              </div>

              <div>
                <button type="submit" className={`btn ${novoStatus === 'DESCARTADO' ? 'btn-danger' : 'btn-primary'}`}>
                  <span>Confirmar transição → {LABEL_STATUS[novoStatus]}</span>
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Histórico do Lote */}
        <div className="card">
          <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Histórico do lote</h3>
          {historico.length === 0 ? (
            <p className="form-hint">Sem movimentações registradas além da entrada.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {historico.map((h, idx) => (
                <div key={h.id || idx} style={{ paddingBottom: 10, borderBottom: '1px solid var(--border-color)' }}>
                  <strong style={{ color: 'var(--green-primary)' }}>{LABEL_STATUS[h.status_novo] || h.status_novo}</strong>
                  <div className="form-hint">{new Date(h.created_at).toLocaleString('pt-BR')}</div>
                  {h.observacao && <div style={{ fontSize: 12.5, marginTop: 2 }}>{h.observacao}</div>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}