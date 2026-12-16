// frontend/src/services/relatorioService.js
import api from './api';

export const relatorioService = {
  async buscarJson(tipo, params = {}) {
    const { data } = await api.get(`/relatorios/${tipo}`, { params });
    return data;
  },
  async exportarArquivo(tipo, formato, params = {}) {
    const response = await api.get(`/relatorios/${tipo}`, {
      params: { ...params, formato },
      responseType: 'blob',
    });
    return response;
  },
};