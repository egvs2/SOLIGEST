// frontend/src/pages/doacoes/DoacoesPage.jsx
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, HandCoins, Download, RotateCcw, FileText } from 'lucide-react';
import { doacaoService } from '../../services/doacaoService';
import { KpiCard } from '../../components/KpiCard';
import { Modal } from '../../components/Modal';
import { Paginacao } from '../../components/Paginacao';
import { useToast } from '../../components/Toast';
import { formatarMoeda, formatarData, codigoRegistro } from '../../utils/formatters';
import { FORMAS_PAGAMENTO, STATUS_DOACAO, rotuloStatus } from '../../utils/rotulos';
import { lerErro, lerErroDownload } from '../../utils/erros';
import { salvarArquivo } from '../../utils/download';

const LIMITE = 10;

export function DoacoesPage() {
  const toast = useToast();
  const [resultado, setResultado] = useState({ itens: [], total: 0, pagina: 1, totalPaginas: 0, totalPeriodo: '0.00' });
  const [filtros, setFiltros] = useState({ dataInicio: '', dataFim: '', formaPagamento: '', status: '' });
  const [pagina, setPagina] = useState(1);
  const [selecionada, setSelecionada] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  const [estornando, setEstornando] = useState(null);
  const [motivo, setMotivo] = useState('');
  const [erroMotivo, setErroMotivo] = useState('');
  const [ocupado, setOcupado] = useState(false);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro('');
    try {
      const params = { pagina, limite: LIMITE };
      Object.entries(filtros).forEach(([k, v]) => { if (v) params[k] = v; });
      const res = await doacaoService.listar(params);
      setResultado(res);
      setSelecionada((atual) => res.itens.find((d) => d.id === atual?.id) || null);
    } catch (err) {
      setErro(lerErro(err, 'Não foi possível carregar as doações.').mensagem);
    } finally {
      setCarregando(false);
    }
  }, [pagina, filtros]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  function mudarFiltro(campo) {
    return (e) => {
      setFiltros((f) => ({ ...f, [campo]: e.target.value }));
      setPagina(1);
    };
  }

  async function handleBaixarComprovante(id) {
    try {
      const blob = await doacaoService.baixarComprovante(id);
      salvarArquivo(blob, `comprovante-doacao-${id}.pdf`);
    } catch (err) {
      toast.erro((await lerErroDownload(err, 'Não foi possível baixar o comprovante.')).mensagem);
    }
  }

  function abrirEstorno(doacao) {
    setEstornando(doacao);
    setMotivo('');
    setErroMotivo('');
  }

  async function confirmarEstorno() {
    if (!motivo.trim()) {
      setErroMotivo('Informe o motivo do estorno.');
      return;
    }
    setOcupado(true);
    try {
      await doacaoService.estornar(estornando.id, motivo.trim());
      toast.sucesso(`Doação ${codigoRegistro('D', estornando.id)} estornada.`);
      setEstornando(null);
      carregar();
    } catch (err) {
      const { mensagem, campos } = lerErro(err, 'Não foi possível registrar o estorno.');
      if (campos.motivoEstorno) setErroMotivo(campos.motivoEstorno);
      else toast.erro(mensagem);
    } finally {
      setOcupado(false);
    }
  }

  const lista = resultado.itens;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-0.02em' }}>Doações financeiras</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Entradas organizadas, do recebimento ao histórico.</p>
        </div>
        <Link to="/doacoes/nova" className="btn btn-primary" data-testid="btn-nova-doacao">
          <Plus size={16} />
          <span>Registrar doação</span>
        </Link>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 16 }}>
        <KpiCard
          title="Total do período (confirmadas)"
          value={formatarMoeda(resultado.totalPeriodo)}
          subtitle="Estornos não entram no total"
          icon={HandCoins}
        />
        <KpiCard title="Registros no filtro" value={resultado.total} subtitle="Confirmadas e estornadas" icon={FileText} />
      </div>

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10 }}>
          <div className="form-group">
            <label className="form-label" htmlFor="filtro-doacao-ini">De</label>
            <input id="filtro-doacao-ini" type="date" className="form-control" value={filtros.dataInicio} onChange={mudarFiltro('dataInicio')} />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="filtro-doacao-fim">Até</label>
            <input id="filtro-doacao-fim" type="date" className="form-control" value={filtros.dataFim} onChange={mudarFiltro('dataFim')} />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="filtro-doacao-forma">Forma de pagamento</label>
            <select id="filtro-doacao-forma" className="form-control" value={filtros.formaPagamento} onChange={mudarFiltro('formaPagamento')} data-testid="filtro-forma-pagamento">
              <option value="">Todas</option>
              {Object.entries(FORMAS_PAGAMENTO).map(([cod, rot]) => <option key={cod} value={cod}>{rot}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="filtro-doacao-status">Situação</label>
            <select id="filtro-doacao-status" className="form-control" value={filtros.status} onChange={mudarFiltro('status')}>
              <option value="">Todas</option>
              {Object.entries(STATUS_DOACAO).map(([cod, { rotulo }]) => <option key={cod} value={cod}>{rotulo}</option>)}
            </select>
          </div>
        </div>

        {erro ? (
          <div className="alert-box alert-red" role="alert">
            <span>{erro}</span>
            <button type="button" className="link-action" onClick={carregar}>Tentar de novo</button>
          </div>
        ) : carregando ? (
          <p style={{ color: 'var(--text-secondary)' }}>Carregando doações...</p>
        ) : lista.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', padding: '20px 0' }}>Nenhuma doação registrada no filtro atual.</p>
        ) : (
          <>
            <div className="table-wrapper">
              <table className="data-table" data-testid="tabela-doacoes">
                <thead>
                  <tr>
                    <th>Registro / Doador</th>
                    <th>Data</th>
                    <th>Forma</th>
                    <th>Valor</th>
                    <th>Situação</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {lista.map((d) => {
                    const st = rotuloStatus(STATUS_DOACAO, d.status);
                    return (
                      <tr key={d.id} style={{ backgroundColor: selecionada?.id === d.id ? 'var(--bg-page)' : undefined }}>
                        <td>
                          <button type="button" className="link-action" onClick={() => setSelecionada(d)} style={{ color: 'var(--text-primary)', textAlign: 'left' }}>
                            <strong>{codigoRegistro('D', d.id)} · {d.anonima ? 'Anônimo' : d.nomeDoador || 'Não informado'}</strong>
                          </button>
                        </td>
                        <td>{formatarData(d.dataDoacao)}</td>
                        <td>{FORMAS_PAGAMENTO[d.formaPagamento] || d.formaPagamento}</td>
                        <td><strong>{formatarMoeda(d.valor)}</strong></td>
                        <td><span className={`badge ${st.classe}`}>{st.rotulo}</span></td>
                        <td>
                          <div style={{ display: 'flex', gap: 12, fontSize: 13, flexWrap: 'wrap' }}>
                            <button type="button" className="link-action" onClick={() => handleBaixarComprovante(d.id)} data-testid={`comprovante-doacao-${d.id}`}>
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><Download size={14} /> Comprovante</span>
                            </button>
                            {d.status !== 'ESTORNADA' && (
                              <button type="button" className="link-danger" onClick={() => abrirEstorno(d)} data-testid={`estornar-doacao-${d.id}`}>
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><RotateCcw size={14} /> Estornar</span>
                              </button>
                            )}
                          </div>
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

      {selecionada && (
        <div className="card" data-testid="detalhe-doacao">
          <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>Registro {codigoRegistro('D', selecionada.id)}</h3>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            {selecionada.anonima ? 'Doação anônima (LGPD)' : `Doador: ${selecionada.nomeDoador || 'Não informado'}`} · {formatarMoeda(selecionada.valor)} ·{' '}
            {FORMAS_PAGAMENTO[selecionada.formaPagamento] || selecionada.formaPagamento}
            {selecionada.referenciaComprovante ? ` · Ref.: ${selecionada.referenciaComprovante}` : ''}
            {selecionada.gestor?.nome ? ` · Registrado por ${selecionada.gestor.nome}` : ''}
          </p>
          {selecionada.status === 'ESTORNADA' && (
            <p style={{ fontSize: 13, color: 'var(--danger)', marginTop: 6 }}>
              Estornada. Motivo: {selecionada.motivoEstorno || 'não informado'}
            </p>
          )}
        </div>
      )}

      <Modal
        aberto={Boolean(estornando)}
        titulo={estornando ? `Estornar doação ${codigoRegistro('D', estornando.id)}` : ''}
        onFechar={() => !ocupado && setEstornando(null)}
        testId="modal-estorno"
        rodape={(
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setEstornando(null)} disabled={ocupado}>Voltar</button>
            <button type="button" className="btn btn-danger" onClick={confirmarEstorno} disabled={ocupado} data-testid="btn-confirmar-estorno">
              {ocupado ? 'Estornando...' : 'Confirmar estorno'}
            </button>
          </>
        )}
      >
        {estornando && (
          <>
            <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
              {formatarMoeda(estornando.valor)} em {formatarData(estornando.dataDoacao)}. O registro não é apagado: ele fica como Estornado e sai dos totais.
            </p>
            <div className="form-group">
              <label className="form-label" htmlFor="motivo-estorno">Motivo do estorno *</label>
              <textarea
                id="motivo-estorno"
                rows={3}
                className={`form-control ${erroMotivo ? 'is-invalid' : ''}`}
                value={motivo}
                onChange={(e) => { setMotivo(e.target.value); setErroMotivo(''); }}
                placeholder="Ex: valor registrado em duplicidade"
                data-testid="campo-motivo-estorno"
              />
              {erroMotivo && <span className="form-error">{erroMotivo}</span>}
            </div>
          </>
        )}
      </Modal>
    </div>
  );
}
