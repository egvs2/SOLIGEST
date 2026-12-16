// frontend/src/pages/suprimentos/SuprimentoFormPage.jsx
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { suprimentoService } from '../../services/suprimentoService';

export function SuprimentoFormPage() {
  const navigate = useNavigate();
  const hoje = new Date().toISOString().slice(0, 10);

  const [form, setForm] = useState({
    categoria: 'ALIMENTOS',
    descricao: '',
    quantidade: 1,
    estado_conservacao: 'NOVO',
    data_validade: '',
    data_recebimento: hoje,
    localizacao_estoque: '',
    nome_doador: '',
  });
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  const validadeObrigatoria = ['ALIMENTOS', 'REMEDIOS'].includes(form.categoria);

  async function handleSubmit(e) {
    e.preventDefault();
    setErro('');
    setSalvando(true);
    try {
      await suprimentoService.registrarEntrada({
        ...form,
        quantidade: Number(form.quantidade),
        data_validade: form.data_validade || null,
        nome_doador: form.nome_doador.trim() || null,
      });
      navigate('/suprimentos');
    } catch (err) {
      setErro(err.response?.data?.erro || 'Erro ao registrar entrada de suprimento.');
    } finally {
      setSalvando(false);
    }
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

      {erro && <div className="alert-box alert-red">{erro}</div>}

      <form onSubmit={handleSubmit} className="card" style={{ maxWidth: 760, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          <div className="form-group">
            <label className="form-label" htmlFor="sup-cat">Categoria *</label>
            <select
              id="sup-cat"
              className="form-control"
              value={form.categoria}
              onChange={(e) => setForm({ ...form, categoria: e.target.value })}
            >
              <option value="ALIMENTOS">Alimentos</option>
              <option value="ROUPAS">Roupas</option>
              <option value="REMEDIOS">Remédios</option>
              <option value="UTENSILIOS">Utensílios</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="sup-cons">Estado de conservação *</label>
            <select
              id="sup-cons"
              className="form-control"
              value={form.estado_conservacao}
              onChange={(e) => setForm({ ...form, estado_conservacao: e.target.value })}
            >
              <option value="NOVO">Novo / Lacrado</option>
              <option value="BOM">Bom estado</option>
              <option value="REGULAR">Regular</option>
            </select>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="sup-desc">Descrição do item *</label>
          <input
            id="sup-desc"
            required
            className="form-control"
            placeholder="Ex: Arroz tipo 1 - pacote 5kg"
            value={form.descricao}
            onChange={(e) => setForm({ ...form, descricao: e.target.value })}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14 }}>
          <div className="form-group">
            <label className="form-label" htmlFor="sup-qtd">Quantidade *</label>
            <input
              id="sup-qtd"
              type="number"
              min="1"
              required
              className="form-control"
              value={form.quantidade}
              onChange={(e) => setForm({ ...form, quantidade: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="sup-val">
              Data de validade {validadeObrigatoria ? '*' : '(opcional)'}
            </label>
            <input
              id="sup-val"
              type="date"
              required={validadeObrigatoria}
              className="form-control"
              value={form.data_validade}
              onChange={(e) => setForm({ ...form, data_validade: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="sup-rec">Data de recebimento *</label>
            <input
              id="sup-rec"
              type="date"
              required
              className="form-control"
              value={form.data_recebimento}
              onChange={(e) => setForm({ ...form, data_recebimento: e.target.value })}
            />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          <div className="form-group">
            <label className="form-label" htmlFor="sup-loc">Localização no estoque *</label>
            <input
              id="sup-loc"
              required
              className="form-control"
              placeholder="Ex: Prateleira A1"
              value={form.localizacao_estoque}
              onChange={(e) => setForm({ ...form, localizacao_estoque: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="sup-doador">Doador (opcional)</label>
            <input
              id="sup-doador"
              className="form-control"
              placeholder="Nome do doador ou empresa"
              value={form.nome_doador}
              onChange={(e) => setForm({ ...form, nome_doador: e.target.value })}
            />
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button type="submit" className="btn btn-primary" disabled={salvando}>
            <span>{salvando ? 'Salvando...' : 'Registrar entrada'}</span>
          </button>
          <Link to="/suprimentos" className="btn btn-secondary">Cancelar</Link>
        </div>
      </form>
    </div>
  );
}