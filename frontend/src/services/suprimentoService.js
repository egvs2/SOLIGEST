// frontend/src/services/suprimentoService.js
import api from './api';

export const suprimentoService = {
  async listar(params = {}) {
    const { data } = await api.get('/suprimentos', { params });
    return data;
  },
  async buscarPorId(id) {
    const { data } = await api.get(`/suprimentos/${id}`);
    return data;
  },
  async registrarEntrada(payload) {
    const { data } = await api.post('/suprimentos', payload);
    return data;
  },
  async atualizarStatus(id, payload) {
    const { data } = await api.patch(`/suprimentos/${id}/status`, payload);
    return data;
  },
};