// frontend/src/pages/suprimentos/SuprimentosPage.jsx
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Wheat, Shirt, Pill, UtensilsCrossed, AlertTriangle } from 'lucide-react';
import { suprimentoService } from '../../services/suprimentoService';
import { KpiCard } from '../../components/KpiCard';
import { Paginacao } from '../../components/Paginacao';
import { formatarData, codigoRegistro } from '../../utils/formatters';
import { CATEGORIAS, ESTADOS_CONSERVACAO, STATUS_SUPRIMENTO, rotuloStatus } from '../../utils/rotulos';
import { lerErro } from '../../utils/erros';

const LIMITE = 10;
const ICONES = { ALIMENTOS: Wheat, ROUPAS: Shirt, REMEDIOS: Pill, UTENSILIOS: UtensilsCrossed };

export function SuprimentosPage() {
  const [saldo, setSaldo] = useState(null);
  const [resultado, setResultado] = useState({ itens: [], total: 0, pagina: 1, totalPaginas: 0 });
  const [filtros, setFiltros] = useState({ categoria: '', status: '', localizacaoEstoque: '', venceEmDias: '' });
  const [localDigitado, setLocalDigitado] = useState('');
  const [pagina, setPagina] = useState(1);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro('');
    try {
      const params = { pagina, limite: LIMITE };
      Object.entries(filtros).forEach(([k, v]) => { if (v !== '') params[k] = v; });
      // Com o filtro de vencimento, a lista vem pela validade mais próxima.
      if (filtros.venceEmDias !== '') { params.ordenarPor = 'dataValidade'; params.ordem = 'asc'; }
      const [lista, resumo] = await Promise.all([suprimentoService.listar(params), suprimentoService.saldo()]);
      setResultado(lista);
      setSaldo(resumo);
    } catch (err) {
      setErro(lerErro(err, 'Não foi possível carregar o estoque.').mensagem);
    } finally {
      setCarregando(false);
    }
  }, [pagina, filtros]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  function mudarFiltro(campo, valor) {
    setFiltros((f) => ({ ...f, [campo]: valor }));
    setPagina(1);
  }

  const porCategoria = Object.fromEntries((saldo?.disponivel?.porCategoria || []).map((c) => [c.categoria, c]));
  const aguardando = saldo?.aguardandoTriagem;
  const vencendo = saldo?.vencendoEmBreve;
  const itens = resultado.itens;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-0.02em' }}>Suprimentos</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Acompanhe o que chega, o que está em triagem e o que pode ser entregue.</p>
        </div>
        <Link to="/suprimentos/novo" className="btn btn-primary" data-testid="btn-novo-suprimento">
          <Plus size={16} />
          <span>Registrar entrada</span>
        </Link>
      </div>

      {/* Saldo disponível por categoria (só itens Disponíveis contam como estoque) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }} data-testid="saldo-estoque">
        {Object.entries(CATEGORIAS).map(([cod, rotulo]) => (
          <KpiCard
            key={cod}
            title={rotulo}
            value={(porCategoria[cod]?.quantidade ?? 0).toLocaleString('pt-BR')}
            subtitle={`Unidades disponíveis · ${porCategoria[cod]?.itens ?? 0} lote(s)`}
            icon={ICONES[cod]}
          />
        ))}
      </div>

      {aguardando?.itens > 0 && (
        <div className="alert-box alert-amber">
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>{aguardando.itens} lote(s) aguardando triagem</strong> ({aguardando.quantidade} unidades). Eles ainda não contam no saldo disponível.{' '}
            <button type="button" className="link-action" onClick={() => mudarFiltro('status', 'RECEBIDO')}>Ver recebidos</button>
          </div>
        </div>
      )}

      {vencendo?.itens > 0 && (
        <div className="alert-box alert-amber" data-testid="alerta-vencimento">
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Validade próxima: priorizar destinação.</strong> {vencendo.itens} lote(s) vencem nos próximos {vencendo.dias} dias.{' '}
            <button type="button" className="link-action" onClick={() => mudarFiltro('venceEmDias', String(vencendo.dias))}>Ver lotes</button>
          </div>
        </div>
      )}

      <div className="card" style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 10, padding: '14px 20px', fontSize: 13 }}>
        <span className="badge badge-amber">Recebido</span>
        <span aria-hidden="true">→</span>
        <span className="badge badge-amber">Em Triagem</span>
        <span aria-hidden="true">→</span>
        <span className="badge badge-green">Disponível</span>
        <span aria-hidden="true">→</span>
        <span className="badge badge-neutral">Entregue</span>
        <span style={{ color: 'var(--text-muted)' }}>· Da triagem, o item também pode ir para</span>
        <span className="badge badge-red">Descartado/Inapto</span>
      </div>

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
          <select className="form-control" value={filtros.categoria} onChange={(e) => mudarFiltro('categoria', e.target.value)} aria-label="Filtrar por categoria" data-testid="filtro-categoria">
            <option value="">Todas as categorias</option>
            {Object.entries(CATEGORIAS).map(([cod, rot]) => <option key={cod} value={cod}>{rot}</option>)}
          </select>

          <select className="form-control" value={filtros.status} onChange={(e) => mudarFiltro('status', e.target.value)} aria-label="Filtrar por status" data-testid="filtro-status-suprimento">
            <option value="">Todos os status</option>
            {Object.entries(STATUS_SUPRIMENTO).map(([cod, { rotulo }]) => <option key={cod} value={cod}>{rotulo}</option>)}
          </select>

          <select className="form-control" value={filtros.venceEmDias} onChange={(e) => mudarFiltro('venceEmDias', e.target.value)} aria-label="Filtrar por vencimento">
            <option value="">Qualquer validade</option>
            <option value="7">Vence em até 7 dias</option>
            <option value="30">Vence em até 30 dias</option>
            <option value="90">Vence em até 90 dias</option>
          </select>

          <form onSubmit={(e) => { e.preventDefault(); mudarFiltro('localizacaoEstoque', localDigitado.trim()); }}>
            <input
              type="search"
              className="form-control"
              style={{ width: '100%' }}
              placeholder="Localização (Enter)"
              aria-label="Filtrar por localização no estoque"
              value={localDigitado}
              onChange={(e) => setLocalDigitado(e.target.value)}
            />
          </form>
        </div>

        {erro ? (
          <div className="alert-box alert-red" role="alert">
            <span>{erro}</span>
            <button type="button" className="link-action" onClick={carregar}>Tentar de novo</button>
          </div>
        ) : carregando ? (
          <p style={{ color: 'var(--text-secondary)' }}>Carregando suprimentos...</p>
        ) : itens.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', padding: '20px 0' }}>Nenhum suprimento encontrado com os filtros selecionados.</p>
        ) : (
          <>
            <div className="table-wrapper">
              <table className="data-table" data-testid="tabela-suprimentos">
                <thead>
                  <tr>
                    <th>Item / Categoria</th>
                    <th>Quantidade</th>
                    <th>Validade</th>
                    <th>Conservação</th>
                    <th>Localização</th>
                    <th>Status</th>
                    <th><span className="sr-only">Ações</span></th>
                  </tr>
                </thead>
                <tbody>
                  {itens.map((item) => {
                    const st = rotuloStatus(STATUS_SUPRIMENTO, item.status);
                    return (
                      <tr key={item.id}>
                        <td>
                          <div><strong>{item.descricao}</strong> <span className="form-hint">{codigoRegistro('S', item.id)}</span></div>
                          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{CATEGORIAS[item.categoria] || item.categoria}</div>
                        </td>
                        <td>{item.quantidade} un.</td>
                        <td>{item.dataValidade ? formatarData(item.dataValidade) : 'Não se aplica'}</td>
                        <td>{ESTADOS_CONSERVACAO[item.estadoConservacao] || item.estadoConservacao}</td>
                        <td>{item.localizacaoEstoque || '—'}</td>
                        <td><span className={`badge ${st.classe}`}>{st.rotulo}</span></td>
                        <td>
                          <Link to={`/suprimentos/${item.id}`} className="link-action" style={{ fontSize: 12.5 }} data-testid={`gerenciar-suprimento-${item.id}`}>
                            {item.proximosStatus?.length ? 'Gerenciar →' : 'Ver histórico →'}
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Paginacao pagina={resultado.pagina} totalPaginas={resultado.totalPaginas} total={resultado.total} onMudar={setPagina} />
          </>
        )}
      </div>
    </div>
  );
}
