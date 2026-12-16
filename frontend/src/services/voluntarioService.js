// frontend/src/services/voluntarioService.js
// Respostas da API: listagem { itens, total, pagina, limite, totalPaginas };
// item { voluntario }. Filtros: nome, areaAtuacao, status (ATIVO, INATIVO ou TODOS).
import api from './api';

export const voluntarioService = {
  async listar(params = {}) {
    const { data } = await api.get('/voluntarios', { params });
    return data;
  },
  // Para seletores (agenda, filtros): todos os ativos, até 100.
  async listarAtivos() {
    const { data } = await api.get('/voluntarios', { params: { status: 'ATIVO', limite: 100 } });
    return data.itens;
  },
  async buscarPorId(id) {
    const { data } = await api.get(`/voluntarios/${id}`);
    return data.voluntario;
  },
  async criar(payload) {
    const { data } = await api.post('/voluntarios', payload);
    return data.voluntario;
  },
  async atualizar(id, payload) {
    const { data } = await api.put(`/voluntarios/${id}`, payload);
    return data.voluntario;
  },
  async alterarStatus(id, status) {
    const { data } = await api.patch(`/voluntarios/${id}/status`, { status });
    return data.voluntario;
  },
};
