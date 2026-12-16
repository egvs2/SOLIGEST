// frontend/src/services/doacaoService.js
import api from './api';

export const doacaoService = {
  async listar(params = {}) {
    const { data } = await api.get('/doacoes', { params });
    return data;
  },
  async registrar(payload) {
    const { data } = await api.post('/doacoes', payload);
    return data;
  },
  async estornar(id, motivo) {
    const { data } = await api.post(`/doacoes/${id}/estorno`, { motivo });
    return data;
  },
  async baixarComprovante(id) {
    const response = await api.get(`/doacoes/${id}/comprovante`, { responseType: 'blob' });
    return response.data;
  },
};