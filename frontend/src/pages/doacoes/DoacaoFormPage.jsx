// frontend/src/pages/doacoes/DoacaoFormPage.jsx
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { doacaoService } from '../../services/doacaoService';
import { formatarMoeda, formatarData } from '../../utils/formatters';

const FORMAS = [
  { id: 'PIX', label: 'PIX' },
  { id: 'TRANSFERENCIA', label: 'Transferência' },
  { id: 'BOLETO', label: 'Boleto' },
  { id: 'DINHEIRO', label: 'Dinheiro' },
];

export function DoacaoFormPage() {
  const navigate = useNavigate();
  const hoje = new Date().toISOString().slice(0, 10);

  const [valor, setValor] = useState('');
  const [dataDoacao, setDataDoacao] = useState(hoje);
  const [formaPagamento, setFormaPagamento] = useState('PIX');
  const [anonima, setAnonima] = useState(false);
  const [nomeDoador, setNomeDoador] = useState('');
  const [referencia, setReferencia] = useState('');
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setErro('');
    setSalvando(true);
    try {
      await doacaoService.registrar({
        valor: Number(String(valor).replace(',', '.')),
        data_doacao: dataDoacao,
        forma_pagamento: formaPagamento,
        anonima,
        nome_doador: anonima ? null : nomeDoador.trim() || null,
        referencia: referencia.trim() || null,
      });
      navigate('/doacoes');
    } catch (err) {
      setErro(err.response?.data?.erro || 'Verifique os dados da doação antes de salvar.');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 700 }}>Registrar doação financeira</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>Doações financeiras / Novo registro</p>
        </div>
        <Link to="/doacoes" className="btn btn-secondary">
          <ArrowLeft size={16} />
          <span>Voltar à listagem</span>
        </Link>
      </div>

      {erro && <div className="alert-box alert-red">{erro}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(260px, 1fr)', gap: 18 }} className="form-grid-layout">
        <form onSubmit={handleSubmit} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <h2 style={{ fontSize: 16, fontWeight: 700 }}>Informações da doação</h2>
            <span className="form-hint">* Campos obrigatórios</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div className="form-group">
              <label className="form-label" htmlFor="doacao-valor">Valor da doação (R$) *</label>
              <input
                id="doacao-valor"
                type="number"
                step="0.01"
                min="0.01"
                required
                className="form-control"
                placeholder="150.00"
                value={valor}
                onChange={(e) => setValor(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="doacao-data">Data da doação *</label>
              <input
                id="doacao-data"
                type="date"
                required
                className="form-control"
                value={dataDoacao}
                onChange={(e) => setDataDoacao(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Forma de pagamento *</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              {FORMAS.map((f) => {
                const ativo = formaPagamento === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFormaPagamento(f.id)}
                    className={`btn ${ativo ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ height: 36 }}
                  >
                    <span>{ativo ? '●' : '○'} {f.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontWeight: 500 }}>
            <input
              type="checkbox"
              checked={anonima}
              onChange={(e) => setAnonima(e.target.checked)}
              data-testid="chk-doacao-anonima"
            />
            <span>Doação anônima</span>
          </label>

          {!anonima && (
            <div className="form-group">
              <label className="form-label" htmlFor="doacao-doador">Identificação do doador</label>
              <input
                id="doacao-doador"
                className="form-control"
                placeholder="Nome completo ou razão social"
                value={nomeDoador}
                onChange={(e) => setNomeDoador(e.target.value)}
              />
            </div>
          )}

          <div className="form-group">
            <label className="form-label" htmlFor="doacao-ref">Referência / Identificador da transação (opcional)</label>
            <input
              id="doacao-ref"
              className="form-control"
              placeholder="Ex: ID PIX, número do comprovante ou observação"
              value={referencia}
              onChange={(e) => setReferencia(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', gap: 10, marginTop: 6 }}>
            <button type="submit" className="btn btn-primary" disabled={salvando}>
              <span>{salvando ? 'Salvando...' : 'Salvar doação'}</span>
            </button>
            <Link to="/doacoes" className="btn btn-secondary">Cancelar</Link>
          </div>
        </form>

        {/* Resumo em tempo real */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="card">
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 8 }}>Resumo</h3>
            <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8 }}>
              {formatarMoeda(valor || 0)}
            </div>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              Recebido em {formatarData(dataDoacao)} · Forma: {formaPagamento}
            </p>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>
              Doador: <strong>{anonima ? 'Anônimo' : nomeDoador || 'Não informado'}</strong>
            </p>
          </div>

          <div className="alert-box alert-green">
            <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <div style={{ fontSize: 12.5 }}>
              <strong>Histórico preservado</strong>
              <div>As informações deste registro compõem os relatórios financeiros e geram comprovante PDF rastreável.</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}