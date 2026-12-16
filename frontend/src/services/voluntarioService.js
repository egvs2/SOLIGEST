// frontend/src/services/voluntarioService.js
import api from './api';

export const voluntarioService = {
  async listar(params = {}) {
    const { data } = await api.get('/voluntarios', { params });
    return data;
  },
  async buscarPorId(id) {
    const { data } = await api.get(`/voluntarios/${id}`);
    return data;
  },
  async criar(payload) {
    const { data } = await api.post('/voluntarios', payload);
    return data;
  },
  async atualizar(id, payload) {
    const { data } = await api.put(`/voluntarios/${id}`, payload);
    return data;
  },
  async alterarStatus(id, status) {
    const { data } = await api.patch(`/voluntarios/${id}/status`, { status });
    return data;
  },
};