// frontend/src/pages/relatorios/RelatoriosPage.jsx
import { useState } from 'react';
import { BarChart3, FileText, FileSpreadsheet } from 'lucide-react';
import { relatorioService } from '../../services/relatorioService';
import { formatarMoeda, formatarData, formatarDataHora, hojeIso, inicioDoMes, fimDoMes } from '../../utils/formatters';
import { CATEGORIAS, TIPOS_ATENDIMENTO } from '../../utils/rotulos';
import { lerErro, lerErroDownload } from '../../utils/erros';
import { salvarArquivo } from '../../utils/download';
import { useToast } from '../../components/Toast';

const TIPOS_RELATORIO = [
  { id: 'arrecadacao', label: 'Arrecadação financeira por período', precisaPeriodo: true },
  { id: 'estoque', label: 'Estoque de suprimentos por categoria e status', precisaPeriodo: false },
  { id: 'horas-voluntarios', label: 'Horas acumuladas por voluntário', precisaPeriodo: true },
  { id: 'atendimentos', label: 'Atendimentos sociais realizados (LGPD)', precisaPeriodo: true },
];

export function RelatoriosPage() {
  const toast = useToast();
  const hoje = hojeIso();
  const inicioMes = inicioDoMes(hoje);
  const fimMes = fimDoMes(hoje);

  const [tipo, setTipo] = useState('arrecadacao');
  const [dataInicio, setDataInicio] = useState(inicioMes);
  const [dataFim, setDataFim] = useState(fimMes);
  const [categoria, setCategoria] = useState('');
  const [tipoAtendimento, setTipoAtendimento] = useState('');
  const [resultado, setResultado] = useState(null);
  const [exportando, setExportando] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');

  const configAtual = TIPOS_RELATORIO.find((t) => t.id === tipo);

  function montarParams() {
    if (tipo === 'estoque') return categoria ? { categoria } : {};
    const params = { dataInicio, dataFim };
    if (tipo === 'atendimentos' && tipoAtendimento) params.tipoAtendimento = tipoAtendimento;
    return params;
  }

  async function handleGerar(e) {
    e.preventDefault();
    setErro('');
    setCarregando(true);
    try {
      const data = await relatorioService.buscarJson(tipo, montarParams());
      setResultado(data);
    } catch (err) {
      setResultado(null);
      setErro(lerErro(err, 'Erro ao gerar relatório.').mensagem);
    } finally {
      setCarregando(false);
    }
  }

  async function handleExportar(formato) {
    setErro('');
    setExportando(formato);
    try {
      const response = await relatorioService.exportarArquivo(tipo, formato, montarParams());
      const sufixo = tipo === 'estoque' ? hoje : `${dataInicio}-a-${dataFim}`;
      salvarArquivo(response.data, `relatorio-${tipo}-${sufixo}.${formato}`, response.headers?.['content-disposition']);
      toast.sucesso(`Arquivo ${formato.toUpperCase()} gerado.`);
    } catch (err) {
      setErro((await lerErroDownload(err, `Não foi possível exportar o arquivo ${formato.toUpperCase()}.`)).mensagem);
    } finally {
      setExportando('');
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
            <select id="rel-tipo" className="form-control" value={tipo} onChange={(e) => { setTipo(e.target.value); setResultado(null); setErro(''); }} data-testid="seletor-relatorio">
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

          {tipo === 'estoque' && (
            <div className="form-group">
              <label className="form-label" htmlFor="rel-cat">Categoria</label>
              <select id="rel-cat" className="form-control" value={categoria} onChange={(e) => setCategoria(e.target.value)}>
                <option value="">Todas</option>
                {Object.entries(CATEGORIAS).map(([cod, rot]) => <option key={cod} value={cod}>{rot}</option>)}
              </select>
            </div>
          )}

          {tipo === 'atendimentos' && (
            <div className="form-group">
              <label className="form-label" htmlFor="rel-tipo-at">Tipo de atendimento</label>
              <select id="rel-tipo-at" className="form-control" value={tipoAtendimento} onChange={(e) => setTipoAtendimento(e.target.value)}>
                <option value="">Todos</option>
                {TIPOS_ATENDIMENTO.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          )}

          <button type="submit" className="btn btn-primary" disabled={carregando} data-testid="btn-gerar-relatorio">
            <BarChart3 size={16} />
            <span>{carregando ? 'Gerando...' : 'Gerar relatório'}</span>
          </button>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', paddingTop: 8, borderTop: '1px solid var(--border-color)' }}>
          <button type="button" className="btn btn-secondary" onClick={() => handleExportar('pdf')} disabled={Boolean(exportando)} data-testid="btn-exportar-pdf">
            <FileText size={16} />
            <span>{exportando === 'pdf' ? 'Gerando PDF...' : 'Exportar PDF'}</span>
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => handleExportar('csv')} disabled={Boolean(exportando)} data-testid="btn-exportar-csv">
            <FileSpreadsheet size={16} />
            <span>{exportando === 'csv' ? 'Gerando CSV...' : 'Exportar CSV'}</span>
          </button>
        </div>
      </form>

      {erro && <div className="alert-box alert-red" role="alert">{erro}</div>}

      {/* Visualização do Resultado */}
      {resultado && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }} data-testid="resultado-relatorio">
          <div>
            <h3 style={{ fontSize: 18, fontWeight: 700 }}>{configAtual?.label}</h3>
            <p className="form-hint">
              {resultado.periodo ? `Período: ${formatarData(resultado.periodo.dataInicio)} a ${formatarData(resultado.periodo.dataFim)} · ` : ''}
              Emitido em {formatarDataHora(resultado.emitidoEm)}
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
              {resultado.totalRegistros === 0 && <p className="form-hint">Nenhuma doação confirmada no período.</p>}
            </>
          )}

          {tipo === 'estoque' && (
            <>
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
            {!resultado.resumoPorCategoriaEStatus?.length && <p className="form-hint">Nenhum item no estoque.</p>}
            {resultado.proximosVencimento?.length > 0 && (
              <>
                <h4 style={{ fontSize: 15, fontWeight: 700 }}>Vencem nos próximos {resultado.filtro?.alertaValidadeDias} dias</h4>
                <div className="table-wrapper">
                  <table className="data-table">
                    <thead><tr><th>Item</th><th>Categoria</th><th>Quantidade</th><th>Validade</th><th>Situação</th></tr></thead>
                    <tbody>
                      {resultado.proximosVencimento.map((i) => (
                        <tr key={i.id}>
                          <td><strong>{i.descricao}</strong></td>
                          <td>{i.categoriaDescricao}</td>
                          <td>{i.quantidade} un.</td>
                          <td>{formatarData(i.dataValidade)}</td>
                          <td>{i.statusDescricao}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
            </>
          )}

          {tipo === 'horas-voluntarios' && (
            <>
              <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--green-primary)' }}>
                Total acumulado: {String(resultado.totalHoras).replace('.', ',')} horas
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
                        <td>{String(v.horasTrabalhadas).replace('.', ',')} h</td>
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
              {resultado.porVoluntario?.length > 0 && (
                <div className="table-wrapper">
                  <table className="data-table">
                    <thead><tr><th>Voluntário</th><th>Sessões</th></tr></thead>
                    <tbody>
                      {resultado.porVoluntario.map((v) => (
                        <tr key={v.voluntarioId}><td><strong>{v.nomeVoluntario}</strong></td><td>{v.quantidade}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <p className="form-hint">Por privacidade (LGPD), o relatório não mostra nomes de beneficiários.</p>
            </>
          )}
        </div>
      )}
    </div>
  );
}