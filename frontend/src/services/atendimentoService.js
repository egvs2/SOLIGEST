// frontend/src/services/atendimentoService.js
import api from './api';

export const atendimentoService = {
  async listar(params = {}) {
    const { data } = await api.get('/atendimentos', { params });
    return data;
  },
  async agendar(payload) {
    const { data } = await api.post('/atendimentos', payload);
    return data;
  },
  async atualizarStatus(id, payload) {
    const { data } = await api.patch(`/atendimentos/${id}/status`, payload);
    return data;
  },
  async reagendar(id, payload) {
    const { data } = await api.put(`/atendimentos/${id}`, payload);
    return data;
  },
};