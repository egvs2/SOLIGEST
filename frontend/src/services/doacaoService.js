// frontend/src/services/doacaoService.js
// Listagem: { itens, total, pagina, limite, totalPaginas, totalPeriodo }.
// Filtros: dataInicio, dataFim, formaPagamento, anonima, status.
import api from './api';

export const doacaoService = {
  async listar(params = {}) {
    const { data } = await api.get('/doacoes', { params });
    return data;
  },
  async registrar(payload) {
    const { data } = await api.post('/doacoes', payload);
    return data.doacao;
  },
  // Estorno: a doação nunca é apagada, só muda para ESTORNADA com o motivo.
  async estornar(id, motivoEstorno) {
    const { data } = await api.patch(`/doacoes/${id}/status`, { status: 'ESTORNADA', motivoEstorno });
    return data.doacao;
  },
  async baixarComprovante(id) {
    const response = await api.get(`/doacoes/${id}/comprovante`, {
      params: { formato: 'pdf' },
      responseType: 'blob',
    });
    return response.data;
  },
};
