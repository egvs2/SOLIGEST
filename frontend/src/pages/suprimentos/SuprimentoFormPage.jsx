// frontend/src/pages/suprimentos/SuprimentoFormPage.jsx
// Passos 1 a 4 do UC-02: registrar a entrada. O item sempre começa como Recebido.
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { suprimentoService } from '../../services/suprimentoService';
import { hojeIso, codigoRegistro } from '../../utils/formatters';
import { CATEGORIAS, CATEGORIAS_COM_VALIDADE, ESTADOS_CONSERVACAO } from '../../utils/rotulos';
import { lerErro } from '../../utils/erros';
import { useToast } from '../../components/Toast';

function validar(form, hoje) {
  const erros = {};
  if (!form.descricao.trim()) erros.descricao = 'Descrição é obrigatória.';
  else if (form.descricao.trim().length > 150) erros.descricao = 'Descrição deve ter no máximo 150 caracteres.';

  // FE-01: quantidade menor ou igual a zero é rejeitada.
  if (!/^\d+$/.test(String(form.quantidade).trim()) || Number(form.quantidade) <= 0) {
    erros.quantidade = 'Quantidade deve ser um número inteiro maior que zero.';
  }
  if (!form.dataRecebimento) erros.dataRecebimento = 'Data de recebimento é obrigatória.';
  else if (form.dataRecebimento > hoje) erros.dataRecebimento = 'Data de recebimento não pode ser futura.';

  if (CATEGORIAS_COM_VALIDADE.includes(form.categoria) && !form.dataValidade) {
    erros.dataValidade = `Data de validade é obrigatória para ${CATEGORIAS[form.categoria]}.`;
  }
  if (!form.localizacaoEstoque.trim()) erros.localizacaoEstoque = 'Localização no estoque é obrigatória.';
  return erros;
}

export function SuprimentoFormPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const hoje = hojeIso();

  const [form, setForm] = useState({
    categoria: 'ALIMENTOS',
    descricao: '',
    quantidade: '1',
    estadoConservacao: 'NOVO',
    dataValidade: '',
    dataRecebimento: hoje,
    localizacaoEstoque: '',
    nomeDoador: '',
  });
  const [errosCampo, setErrosCampo] = useState({});
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  const validadeObrigatoria = CATEGORIAS_COM_VALIDADE.includes(form.categoria);
  const vencido = form.dataValidade && form.dataValidade < hoje;

  function mudar(campo, valor) {
    setForm((f) => ({ ...f, [campo]: valor }));
    setErrosCampo((e) => ({ ...e, [campo]: '' }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErro('');
    const erros = validar(form, hoje);
    setErrosCampo(erros);
    if (Object.keys(erros).length) return;

    setSalvando(true);
    try {
      const criado = await suprimentoService.registrarEntrada({
        ...form,
        quantidade: Number(form.quantidade),
        dataValidade: form.dataValidade || null,
        nomeDoador: form.nomeDoador.trim() || null,
      });
      toast.sucesso(`Entrada registrada: lote ${codigoRegistro('S', criado.id)} com status Recebido.`);
      navigate(`/suprimentos/${criado.id}`);
    } catch (err) {
      const { mensagem, campos } = lerErro(err, 'Erro ao registrar entrada de suprimento.');
      setErrosCampo(campos);
      if (!Object.keys(campos).length) setErro(mensagem);
    } finally {
      setSalvando(false);
    }
  }

  function erroDe(campo) {
    return errosCampo[campo] ? <span id={`sup-${campo}-erro`} className="form-error" data-testid={`erro-${campo}`}>{errosCampo[campo]}</span> : null;
  }
  function propsCampo(campo) {
    return {
      id: `sup-${campo}`,
      className: `form-control ${errosCampo[campo] ? 'is-invalid' : ''}`,
      value: form[campo],
      onChange: (e) => mudar(campo, e.target.value),
      'aria-invalid': Boolean(errosCampo[campo]),
      'aria-describedby': errosCampo[campo] ? `sup-${campo}-erro` : undefined,
      'data-testid': `campo-${campo}`,
    };
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 700 }}>Registrar entrada de suprimento</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>Suprimentos / Novo lote</p>
        </div>
        <Link to="/suprimentos" className="btn btn-secondary">
          <ArrowLeft size={16} />
          <span>Voltar ao estoque</span>
        </Link>
      </div>

      {erro && <div className="alert-box alert-red" role="alert">{erro}</div>}

      <form onSubmit={handleSubmit} noValidate className="card" style={{ maxWidth: 760, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          <div className="form-group">
            <label className="form-label" htmlFor="sup-categoria">Categoria *</label>
            <select {...propsCampo('categoria')}>
              {Object.entries(CATEGORIAS).map(([cod, rot]) => <option key={cod} value={cod}>{rot}</option>)}
            </select>
            {erroDe('categoria')}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="sup-estadoConservacao">Estado de conservação *</label>
            <select {...propsCampo('estadoConservacao')}>
              {Object.entries(ESTADOS_CONSERVACAO).map(([cod, rot]) => <option key={cod} value={cod}>{rot}</option>)}
            </select>
            {erroDe('estadoConservacao')}
          </div>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="sup-descricao">Descrição do item *</label>
          <input {...propsCampo('descricao')} maxLength={150} placeholder="Ex: Arroz tipo 1, pacote 5 kg" />
          {erroDe('descricao')}
        </div>

        <div className="grid-3" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14 }}>
          <div className="form-group">
            <label className="form-label" htmlFor="sup-quantidade">Quantidade *</label>
            <input {...propsCampo('quantidade')} type="number" min="1" step="1" />
            {erroDe('quantidade')}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="sup-dataValidade">
              Data de validade {validadeObrigatoria ? '*' : '(opcional)'}
            </label>
            <input {...propsCampo('dataValidade')} type="date" />
            {erroDe('dataValidade')}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="sup-dataRecebimento">Data de recebimento *</label>
            <input {...propsCampo('dataRecebimento')} type="date" max={hoje} />
            {erroDe('dataRecebimento')}
          </div>
        </div>

        {vencido && (
          <div className="alert-box alert-amber" role="status">
            Validade já vencida. A entrada pode ser registrada, mas o item não poderá ficar Disponível: na triagem, registre o descarte com o motivo.
          </div>
        )}

        <div className="grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          <div className="form-group">
            <label className="form-label" htmlFor="sup-localizacaoEstoque">Localização no estoque *</label>
            <input {...propsCampo('localizacaoEstoque')} maxLength={100} placeholder="Ex: Prateleira A1" />
            {erroDe('localizacaoEstoque')}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="sup-nomeDoador">Doador (opcional)</label>
            <input {...propsCampo('nomeDoador')} maxLength={150} placeholder="Nome do doador ou empresa" />
            {erroDe('nomeDoador')}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button type="submit" className="btn btn-primary" disabled={salvando} data-testid="btn-salvar-suprimento">
            <span>{salvando ? 'Salvando...' : 'Registrar entrada'}</span>
          </button>
          <Link to="/suprimentos" className="btn btn-secondary">Cancelar</Link>
        </div>
      </form>
    </div>
  );
}
