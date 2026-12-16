// frontend/src/services/suprimentoService.js
// Listagem: { itens, total, pagina, limite, totalPaginas }; cada item traz proximosStatus.
// Filtros: categoria, status, localizacaoEstoque, venceEmDias, ordenarPor, ordem.
import api from './api';

export const suprimentoService = {
  async listar(params = {}) {
    const { data } = await api.get('/suprimentos', { params });
    return data;
  },
  async saldo() {
    const { data } = await api.get('/suprimentos/saldo');
    return data.saldo;
  },
  async buscarPorId(id) {
    const { data } = await api.get(`/suprimentos/${id}`);
    return data.suprimento;
  },
  async registrarEntrada(payload) {
    const { data } = await api.post('/suprimentos', payload);
    return data.suprimento;
  },
  async atualizarStatus(id, payload) {
    const { data } = await api.patch(`/suprimentos/${id}/status`, payload);
    return data.suprimento;
  },
};
