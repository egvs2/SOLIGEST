// frontend/src/pages/doacoes/DoacaoFormPage.jsx
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { doacaoService } from '../../services/doacaoService';
import { formatarMoeda, formatarData, hojeIso } from '../../utils/formatters';
import { FORMAS_PAGAMENTO } from '../../utils/rotulos';
import { lerErro } from '../../utils/erros';
import { useToast } from '../../components/Toast';

// Só as formas que a API aceita (src/constants/doacao.js).
const FORMAS = Object.entries(FORMAS_PAGAMENTO).map(([id, label]) => ({ id, label }));

function validar({ valor, dataDoacao }, hoje) {
  const erros = {};
  const v = String(valor).trim().replace(',', '.');
  if (!v) erros.valor = 'Valor da doação é obrigatório.';
  else if (!(Number(v) > 0)) erros.valor = 'Valor deve ser maior que zero.';
  else if (!/^\d+(\.\d{1,2})?$/.test(v)) erros.valor = 'Valor deve ter no máximo duas casas decimais.';
  if (!dataDoacao) erros.dataDoacao = 'Data da doação é obrigatória.';
  else if (dataDoacao > hoje) erros.dataDoacao = 'Data da doação não pode ser futura.';
  return erros;
}

export function DoacaoFormPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const hoje = hojeIso();

  const [valor, setValor] = useState('');
  const [dataDoacao, setDataDoacao] = useState(hoje);
  const [formaPagamento, setFormaPagamento] = useState('PIX');
  const [anonima, setAnonima] = useState(false);
  const [nomeDoador, setNomeDoador] = useState('');
  const [referencia, setReferencia] = useState('');
  const [erro, setErro] = useState('');
  const [errosCampo, setErrosCampo] = useState({});
  const [salvando, setSalvando] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setErro('');
    const erros = validar({ valor, dataDoacao }, hoje);
    setErrosCampo(erros);
    if (Object.keys(erros).length) return;

    setSalvando(true);
    try {
      const doacao = await doacaoService.registrar({
        valor: String(valor).trim().replace(',', '.'),
        dataDoacao,
        formaPagamento,
        anonima,
        nomeDoador: anonima ? null : nomeDoador.trim() || null,
        referenciaComprovante: referencia.trim() || null,
      });
      toast.sucesso(`Doação de ${formatarMoeda(doacao.valor)} registrada. O comprovante está disponível na listagem.`);
      navigate('/doacoes');
    } catch (err) {
      const { mensagem, campos } = lerErro(err, 'Verifique os dados da doação antes de salvar.');
      setErrosCampo(campos);
      if (!Object.keys(campos).length) setErro(mensagem);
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

      {erro && <div className="alert-box alert-red" role="alert">{erro}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(260px, 1fr)', gap: 18 }} className="form-grid-layout">
        <form onSubmit={handleSubmit} noValidate className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <h2 style={{ fontSize: 16, fontWeight: 700 }}>Informações da doação</h2>
            <span className="form-hint">* Campos obrigatórios</span>
          </div>

          <div className="grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div className="form-group">
              <label className="form-label" htmlFor="doacao-valor">Valor da doação (R$) *</label>
              <input
                id="doacao-valor"
                inputMode="decimal"
                className={`form-control ${errosCampo.valor ? 'is-invalid' : ''}`}
                placeholder="150,00"
                value={valor}
                onChange={(e) => { setValor(e.target.value); setErrosCampo((c) => ({ ...c, valor: '' })); }}
                data-testid="campo-valor"
              />
              {errosCampo.valor && <span className="form-error">{errosCampo.valor}</span>}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="doacao-data">Data da doação *</label>
              <input
                id="doacao-data"
                type="date"
                max={hoje}
                className={`form-control ${errosCampo.dataDoacao ? 'is-invalid' : ''}`}
                value={dataDoacao}
                onChange={(e) => { setDataDoacao(e.target.value); setErrosCampo((c) => ({ ...c, dataDoacao: '' })); }}
                data-testid="campo-dataDoacao"
              />
              {errosCampo.dataDoacao && <span className="form-error">{errosCampo.dataDoacao}</span>}
            </div>
          </div>

          <div className="form-group">
            <span className="form-label" id="rotulo-forma">Forma de pagamento *</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }} role="radiogroup" aria-labelledby="rotulo-forma">
              {FORMAS.map((f) => {
                const ativo = formaPagamento === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    role="radio"
                    aria-checked={ativo}
                    onClick={() => setFormaPagamento(f.id)}
                    data-testid={`forma-${f.id}`}
                    className={`btn ${ativo ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ height: 36 }}
                  >
                    <span>{ativo ? '●' : '○'} {f.label}</span>
                  </button>
                );
              })}
            </div>
            {errosCampo.formaPagamento && <span className="form-error">{errosCampo.formaPagamento}</span>}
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
                data-testid="campo-nomeDoador"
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
            <button type="submit" className="btn btn-primary" disabled={salvando} data-testid="btn-salvar-doacao">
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
              {formatarMoeda(String(valor).replace(',', '.') || 0)}
            </div>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              Recebido em {formatarData(dataDoacao)} · Forma: {FORMAS_PAGAMENTO[formaPagamento]}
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