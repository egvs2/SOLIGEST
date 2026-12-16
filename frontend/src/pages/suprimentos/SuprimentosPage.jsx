// frontend/src/pages/suprimentos/SuprimentosPage.jsx
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Wheat, Shirt, Pill, UtensilsCrossed, AlertTriangle } from 'lucide-react';
import { suprimentoService } from '../../services/suprimentoService';
import { KpiCard } from '../../components/KpiCard';
import { formatarData } from '../../utils/formatters';

const STATUS_BADGE = {
  RECEBIDO: { label: 'Recebido', cls: 'badge-amber' },
  EM_TRIAGEM: { label: 'Em Triagem', cls: 'badge-amber' },
  DISPONIVEL: { label: 'Disponível', cls: 'badge-green' },
  ENTREGUE: { label: 'Entregue', cls: 'badge-neutral' },
  DESCARTADO: { label: 'Descartado', cls: 'badge-red' },
};

export function SuprimentosPage() {
  const [itens, setItens] = useState([]);
  const [busca, setBusca] = useState('');
  const [categoria, setCategoria] = useState('');
  const [status, setStatus] = useState('');
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    async function carregar() {
      setCarregando(true);
      try {
        const params = {};
        if (categoria) params.categoria = categoria;
        if (status) params.status = status;
        const res = await suprimentoService.listar(params);
        setItens(Array.isArray(res) ? res : res.dados || res.suprimentos || []);
      } catch {
        setItens([]);
      } finally {
        setCarregando(false);
      }
    }
    carregar();
  }, [categoria, status]);

  const filtrados = itens.filter((item) => {
    if (!busca.trim()) return true;
    const t = busca.toLowerCase();
    return (item.descricao || '').toLowerCase().includes(t) || String(item.id).includes(t);
  });

  const emEstoque = itens.filter((i) => !['ENTREGUE', 'DESCARTADO'].includes(i.status));
  const somaCat = (cat) =>
    emEstoque.filter((i) => i.categoria === cat).reduce((acc, i) => acc + Number(i.quantidade || 0), 0);

  const hoje = new Date();
  const em30Dias = new Date(Date.now() + 30 * 86400000);
  const proximosVencer = emEstoque.filter((i) => {
    if (!i.data_validade) return false;
    const val = new Date(i.data_validade);
    return val >= hoje && val <= em30Dias;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-0.02em' }}>Suprimentos</h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            Acompanhe o que chega, o que está em triagem e o que pode ser entregue.
          </p>
        </div>
        <Link to="/suprimentos/novo" className="btn btn-primary" data-testid="btn-novo-suprimento">
          <Plus size={16} />
          <span>Registrar entrada</span>
        </Link>
      </div>

      {/* 4 Cards de Categoria */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
        <KpiCard title="Alimentos" value={somaCat('ALIMENTOS')} subtitle="Unidades em estoque" icon={Wheat} />
        <KpiCard title="Roupas" value={somaCat('ROUPAS')} subtitle="Peças em estoque" icon={Shirt} />
        <KpiCard title="Remédios" value={somaCat('REMEDIOS')} subtitle="Unidades em estoque" icon={Pill} />
        <KpiCard title="Utensílios" value={somaCat('UTENSILIOS')} subtitle="Unidades em estoque" icon={UtensilsCrossed} />
      </div>

      {proximosVencer.length > 0 && (
        <div className="alert-box alert-amber">
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Validade próxima · priorizar destinação</strong>
            <div>{proximosVencer.length} lote(s) vencem nos próximos 30 dias. Confira antes de registrar entregas.</div>
          </div>
        </div>
      )}

      {/* Fluxo Visual */}
      <div className="card" style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 10, padding: '14px 20px' }}>
        <span className="badge badge-amber">Recebido</span>
        <span>→</span>
        <span className="badge badge-amber">Em Triagem</span>
        <span>→</span>
        <span className="badge badge-green">Disponível</span>
        <span>→</span>
        <span className="badge badge-neutral">Entregue</span>
        <span style={{ fontSize: 12.5, color: 'var(--text-muted)', marginLeft: 'auto' }}>
          {emEstoque.reduce((a, b) => a + Number(b.quantidade || 0), 0)} un. ativas · {emEstoque.length} lotes
        </span>
      </div>

      {/* Filtros + Tabela */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr auto auto', gap: 10 }}>
          <div style={{ position: 'relative' }}>
            <Search size={16} color="var(--text-muted)" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="text"
              className="form-control"
              style={{ width: '100%', paddingLeft: 36 }}
              placeholder="Buscar item ou lote"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>

          <select className="form-control" value={categoria} onChange={(e) => setCategoria(e.target.value)}>
            <option value="">Todas as categorias</option>
            <option value="ALIMENTOS">Alimentos</option>
            <option value="ROUPAS">Roupas</option>
            <option value="REMEDIOS">Remédios</option>
            <option value="UTENSILIOS">Utensílios</option>
          </select>

          <select className="form-control" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">Todos os status</option>
            <option value="RECEBIDO">Recebido</option>
            <option value="EM_TRIAGEM">Em Triagem</option>
            <option value="DISPONIVEL">Disponível</option>
            <option value="ENTREGUE">Entregue</option>
            <option value="DESCARTADO">Descartado</option>
          </select>
        </div>

        {carregando ? (
          <p style={{ color: 'var(--text-secondary)' }}>Carregando suprimentos...</p>
        ) : filtrados.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', padding: '20px 0' }}>Nenhum suprimento encontrado.</p>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Item / Categoria</th>
                  <th>Quantidade</th>
                  <th>Validade</th>
                  <th>Conservação</th>
                  <th>Localização</th>
                  <th>Status / Ação</th>
                </tr>
              </thead>
              <tbody>
                {filtrados.map((item) => {
                  const st = STATUS_BADGE[item.status] || { label: item.status, cls: 'badge-neutral' };
                  return (
                    <tr key={item.id}>
                      <td>
                        <div><strong>{item.descricao} · S-{String(item.id).padStart(3, '0')}</strong></div>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{item.categoria}</div>
                      </td>
                      <td>{item.quantidade} un.</td>
                      <td>{item.data_validade ? formatarData(item.data_validade) : 'Não se aplica'}</td>
                      <td>{item.estado_conservacao}</td>
                      <td>{item.localizacao_estoque || '—'}</td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'flex-start' }}>
                          <span className={`badge ${st.cls}`}>{st.label}</span>
                          <Link to={`/suprimentos/${item.id}`} className="link-action" style={{ fontSize: 12.5 }}>
                            Gerenciar →
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}