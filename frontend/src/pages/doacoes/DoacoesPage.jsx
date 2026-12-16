// frontend/src/pages/doacoes/DoacoesPage.jsx
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, HandCoins, QrCode, Landmark, Barcode, Download, RotateCcw } from 'lucide-react';
import { doacaoService } from '../../services/doacaoService';
import { KpiCard } from '../../components/KpiCard';
import { formatarMoeda, formatarData } from '../../utils/formatters';

const FORMA_LABEL = {
  PIX: 'PIX',
  TRANSFERENCIA: 'Transferência',
  BOLETO: 'Boleto',
  DINHEIRO: 'Dinheiro',
  CARTAO: 'Cartão',
};

export function DoacoesPage() {
  const [doacoes, setDoacoes] = useState([]);
  const [busca, setBusca] = useState('');
  const [forma, setForma] = useState('');
  const [dataInicio, setDataInicio] = useState('');
  const [dataFim, setDataFim] = useState('');
  const [selecionada, setSelecionada] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [mensagem, setMensagem] = useState('');

  async function carregar() {
    setCarregando(true);
    try {
      const params = {};
      if (forma) params.forma_pagamento = forma;
      if (dataInicio) params.data_inicio = dataInicio;
      if (dataFim) params.data_fim = dataFim;
      const res = await doacaoService.listar(params);
      const lista = Array.isArray(res) ? res : res.dados || res.doacoes || [];
      setDoacoes(lista);
      if (lista.length > 0 && !selecionada) setSelecionada(lista[0]);
    } catch {
      setDoacoes([]);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, [forma, dataInicio, dataFim]);

  async function handleBaixarComprovante(id) {
    try {
      const blob = await doacaoService.baixarComprovante(id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `comprovante-doacao-${id}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch {
      alert('Não foi possível baixar o comprovante desta doação.');
    }
  }

  async function handleEstornar(doacao) {
    const motivo = window.prompt(`Informe o motivo do estorno da doação #${doacao.id}:`);
    if (!motivo || !motivo.trim()) return;
    try {
      await doacaoService.estornar(doacao.id, motivo.trim());
      setMensagem(`Doação #${doacao.id} estornada com sucesso.`);
      carregar();
    } catch (err) {
      alert(err.response?.data?.erro || 'Erro ao registrar estorno.');
    }
  }

  const filtradas = doacoes.filter((d) => {
    if (!busca.trim()) return true;
    const termo = busca.toLowerCase();
    const doador = d.anonima ? 'anônimo' : (d.nome_doador || '').toLowerCase();
    return doador.includes(termo) || String(d.id).includes(termo);
  });

  const ativas = filtradas.filter((d) => d.status !== 'ESTORNADA');
  const totalGeral = ativas.reduce((acc, d) => acc + Number(d.valor || 0), 0);
  const totalPix = ativas.filter((d) => d.forma_pagamento === 'PIX').reduce((acc, d) => acc + Number(d.valor || 0), 0);
  const totalTransf = ativas.filter((d) => d.forma_pagamento === 'TRANSFERENCIA').reduce((acc, d) => acc + Number(d.valor || 0), 0);
  const totalBoleto = ativas.filter((d) => d.forma_pagamento === 'BOLETO').reduce((acc, d) => acc + Number(d.valor || 0), 0);
  const pct = (v) => (totalGeral > 0 ? `${((v / totalGeral) * 100).toFixed(1).replace('.', ',')}% do arrecadado` : '0% do arrecadado');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-0.02em' }}>Doações financeiras</h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            Entradas organizadas, do recebimento ao histórico.
          </p>
        </div>
        <Link to="/doacoes/nova" className="btn btn-primary" data-testid="btn-nova-doacao">
          <Plus size={16} />
          <span>Registrar doação</span>
        </Link>
      </div>

      {/* 4 Cards de KPI */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 16 }}>
        <KpiCard title="Total arrecadado" value={formatarMoeda(totalGeral)} subtitle={`${ativas.length} doações válidas`} icon={HandCoins} />
        <KpiCard title="PIX" value={formatarMoeda(totalPix)} subtitle={pct(totalPix)} icon={QrCode} />
        <KpiCard title="Transferência" value={formatarMoeda(totalTransf)} subtitle={pct(totalTransf)} icon={Landmark} />
        <KpiCard title="Boleto" value={formatarMoeda(totalBoleto)} subtitle={pct(totalBoleto)} icon={Barcode} />
      </div>

      {mensagem && <div className="alert-box alert-green">{mensagem}</div>}

      {/* Filtros + Tabela */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
          <div style={{ position: 'relative' }}>
            <Search size={16} color="var(--text-muted)" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="text"
              className="form-control"
              style={{ width: '100%', paddingLeft: 36 }}
              placeholder="Buscar doador ou ID"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>
          <input type="date" className="form-control" value={dataInicio} onChange={(e) => setDataInicio(e.target.value)} aria-label="Data inicial" />
          <input type="date" className="form-control" value={dataFim} onChange={(e) => setDataFim(e.target.value)} aria-label="Data final" />
          <select className="form-control" value={forma} onChange={(e) => setForma(e.target.value)} aria-label="Forma de pagamento">
            <option value="">Todas as formas</option>
            <option value="PIX">PIX</option>
            <option value="TRANSFERENCIA">Transferência</option>
            <option value="BOLETO">Boleto</option>
            <option value="DINHEIRO">Dinheiro</option>
          </select>
        </div>

        {carregando ? (
          <p style={{ color: 'var(--text-secondary)' }}>Carregando doações...</p>
        ) : filtradas.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', padding: '20px 0' }}>Nenhuma doação registrada no filtro atual.</p>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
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
                {filtradas.map((d) => (
                  <tr
                    key={d.id}
                    onClick={() => setSelecionada(d)}
                    style={{
                      cursor: 'pointer',
                      backgroundColor: selecionada?.id === d.id ? 'var(--bg-page)' : undefined,
                    }}
                  >
                    <td>
                      <strong>D-{String(d.id).padStart(3, '0')} · {d.anonima ? 'Anônimo' : d.nome_doador || 'Não informado'}</strong>
                    </td>
                    <td>{formatarData(d.data_doacao)}</td>
                    <td>{FORMA_LABEL[d.forma_pagamento] || d.forma_pagamento}</td>
                    <td><strong>{formatarMoeda(d.valor)}</strong></td>
                    <td>
                      <span className={`badge ${d.status === 'ESTORNADA' ? 'badge-red' : 'badge-green'}`}>
                        {d.status === 'ESTORNADA' ? 'Estornada' : 'Confirmada'}
                      </span>
                    </td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <div style={{ display: 'flex', gap: 12, fontSize: 13 }}>
                        <button type="button" className="link-action" onClick={() => handleBaixarComprovante(d.id)} title="Baixar comprovante">
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <Download size={14} /> Comprovante
                          </span>
                        </button>
                        {d.status !== 'ESTORNADA' && (
                          <button type="button" className="link-danger" onClick={() => handleEstornar(d)}>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              <RotateCcw size={14} /> Estornar
                            </span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Histórico do Registro Selecionado */}
      {selecionada && (
        <div className="card">
          <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>
            Histórico do registro D-{String(selecionada.id).padStart(3, '0')}
          </h3>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            {selecionada.anonima ? 'Doação anônima (LGPD)' : `Doador: ${selecionada.nome_doador}`} · {formatarMoeda(selecionada.valor)} ·{' '}
            {FORMA_LABEL[selecionada.forma_pagamento] || selecionada.forma_pagamento}
            {selecionada.referencia ? ` · Ref.: ${selecionada.referencia}` : ''}
          </p>
        </div>
      )}
    </div>
  );
}