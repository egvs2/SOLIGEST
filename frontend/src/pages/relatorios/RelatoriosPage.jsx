// frontend/src/pages/relatorios/RelatoriosPage.jsx
import { useState } from 'react';
import { BarChart3, FileText, FileSpreadsheet } from 'lucide-react';
import { relatorioService } from '../../services/relatorioService';
import { formatarMoeda } from '../../utils/formatters';

const TIPOS_RELATORIO = [
  { id: 'arrecadacao', label: 'Arrecadação financeira por período', precisaPeriodo: true },
  { id: 'estoque', label: 'Estoque de suprimentos por categoria e status', precisaPeriodo: false },
  { id: 'horas-voluntarios', label: 'Horas acumuladas por voluntário', precisaPeriodo: true },
  { id: 'atendimentos', label: 'Atendimentos sociais realizados (LGPD)', precisaPeriodo: true },
];

export function RelatoriosPage() {
  const hoje = new Date();
  const inicioMes = new Date(hoje.getFullYear(), hoje.getMonth(), 1).toISOString().slice(0, 10);
  const fimMes = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0).toISOString().slice(0, 10);

  const [tipo, setTipo] = useState('arrecadacao');
  const [dataInicio, setDataInicio] = useState(inicioMes);
  const [dataFim, setDataFim] = useState(fimMes);
  const [resultado, setResultado] = useState(null);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');

  const configAtual = TIPOS_RELATORIO.find((t) => t.id === tipo);

  function montarParams() {
    if (!configAtual?.precisaPeriodo) return {};
    return { dataInicio, dataFim };
  }

  async function handleGerar(e) {
    e.preventDefault();
    setErro('');
    setCarregando(true);
    try {
      const data = await relatorioService.buscarJson(tipo, montarParams());
      setResultado(data);
    } catch (err) {
      setErro(err.response?.data?.erro || 'Erro ao gerar relatório.');
    } finally {
      setCarregando(false);
    }
  }

  async function handleExportar(formato) {
    setErro('');
    try {
      const response = await relatorioService.exportarArquivo(tipo, formato, montarParams());
      const blob = new Blob([response.data], {
        type: formato === 'pdf' ? 'application/pdf' : 'text/csv;charset=utf-8;',
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `relatorio-${tipo}.${formato}`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setErro(err.response?.data?.erro || `Não foi possível exportar o arquivo ${formato.toUpperCase()}.`);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-0.02em' }}>Relatórios gerenciais</h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            Uma leitura integrada dos recursos e dos atendimentos da instituição.
          </p>
        </div>
        <span className="badge badge-green">Consolidado gerencial</span>
      </div>

      {/* Configurar Relatório */}
      <form onSubmit={handleGerar} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700 }}>Configurar relatório</h2>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 12, alignItems: 'end' }}>
          <div className="form-group">
            <label className="form-label" htmlFor="rel-tipo">Tipo de relatório</label>
            <select id="rel-tipo" className="form-control" value={tipo} onChange={(e) => { setTipo(e.target.value); setResultado(null); }}>
              {TIPOS_RELATORIO.map((t) => (
                <option key={t.id} value={t.id}>{t.label}</option>
              ))}
            </select>
          </div>

          {configAtual?.precisaPeriodo && (
            <>
              <div className="form-group">
                <label className="form-label" htmlFor="rel-ini">Período inicial</label>
                <input id="rel-ini" type="date" required className="form-control" value={dataInicio} onChange={(e) => setDataInicio(e.target.value)} />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="rel-fim">Período final</label>
                <input id="rel-fim" type="date" required className="form-control" value={dataFim} onChange={(e) => setDataFim(e.target.value)} />
              </div>
            </>
          )}

          <button type="submit" className="btn btn-primary" disabled={carregando}>
            <BarChart3 size={16} />
            <span>{carregando ? 'Gerando...' : 'Gerar relatório'}</span>
          </button>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', paddingTop: 8, borderTop: '1px solid var(--border-color)' }}>
          <button type="button" className="btn btn-secondary" onClick={() => handleExportar('pdf')} data-testid="btn-exportar-pdf">
            <FileText size={16} />
            <span>Exportar PDF</span>
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => handleExportar('csv')} data-testid="btn-exportar-csv">
            <FileSpreadsheet size={16} />
            <span>Exportar CSV</span>
          </button>
        </div>
      </form>

      {erro && <div className="alert-box alert-red">{erro}</div>}

      {/* Visualização do Resultado */}
      {resultado && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <h3 style={{ fontSize: 18, fontWeight: 700 }}>{resultado.titulo}</h3>
            <p className="form-hint">
              Emitido em {new Date(resultado.emitidoEm).toLocaleString('pt-BR')}
            </p>
          </div>

          {tipo === 'arrecadacao' && (
            <>
              <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--green-primary)' }}>
                Total arrecadado: {formatarMoeda(resultado.totalGeral)} ({resultado.totalRegistros} registros)
              </div>
              <div className="table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Forma de Pagamento</th>
                      <th>Quantidade</th>
                      <th>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(resultado.porFormaPagamento || []).map((item) => (
                      <tr key={item.formaPagamento}>
                        <td><strong>{item.descricao || item.formaPagamento}</strong></td>
                        <td>{item.quantidade}</td>
                        <td>{formatarMoeda(item.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {tipo === 'estoque' && (
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Categoria</th>
                    <th>Situação</th>
                    <th>Lotes</th>
                    <th>Quantidade</th>
                  </tr>
                </thead>
                <tbody>
                  {(resultado.resumoPorCategoriaEStatus || []).map((row, idx) => (
                    <tr key={idx}>
                      <td><strong>{row.categoriaDescricao || row.categoria}</strong></td>
                      <td>{row.statusDescricao || row.status}</td>
                      <td>{row.itens}</td>
                      <td>{row.quantidade} un.</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tipo === 'horas-voluntarios' && (
            <>
              <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--green-primary)' }}>
                Total acumulado: {resultado.totalHoras} horas
              </div>
              <div className="table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Voluntário</th>
                      <th>Atendimentos Realizados</th>
                      <th>Horas Trabalhadas</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(resultado.voluntarios || []).map((v) => (
                      <tr key={v.voluntarioId}>
                        <td><strong>{v.nomeVoluntario}</strong></td>
                        <td>{v.atendimentosRealizados}</td>
                        <td>{v.horasTrabalhadas} h</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {tipo === 'atendimentos' && (
            <>
              <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--green-primary)' }}>
                Total de sessões realizadas: {resultado.totalRealizados}
              </div>
              <div className="table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Tipo de Atendimento</th>
                      <th>Sessões</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(resultado.porTipo || []).map((t, idx) => (
                      <tr key={idx}>
                        <td><strong>{t.tipoAtendimento}</strong></td>
                        <td>{t.quantidade}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}