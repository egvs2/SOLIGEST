// frontend/src/services/dashboardService.js
import api from './api';

export const dashboardService = {
  async obterResumo(params = {}) {
    const { data } = await api.get('/dashboard', { params });
    return data;
  },
};