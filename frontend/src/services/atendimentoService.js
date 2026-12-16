// frontend/src/services/atendimentoService.js
// Agenda: { periodo, total, itens }. Cada item traz data, horaInicio, horaFim (horário de
// Brasília), inicio/fim (ISO), duracaoMinutos, proximosStatus e voluntario.nomeCompleto.
// Filtros: dataInicio, dataFim (até 92 dias), voluntarioId, sala, status.
import api from './api';

export const atendimentoService = {
  async listar(params = {}) {
    const { data } = await api.get('/atendimentos', { params });
    return data;
  },
  async buscarPorId(id) {
    const { data } = await api.get(`/atendimentos/${id}`);
    return data.atendimento;
  },
  async disponibilidade(params) {
    const { data } = await api.get('/atendimentos/disponibilidade', { params });
    return data.disponibilidade;
  },
  async agendar(payload) {
    const { data } = await api.post('/atendimentos', payload);
    return data.atendimento;
  },
  async atualizarStatus(id, status) {
    const { data } = await api.patch(`/atendimentos/${id}/status`, { status });
    return data.atendimento;
  },
  async reagendar(id, payload) {
    const { data } = await api.put(`/atendimentos/${id}`, payload);
    return data.atendimento;
  },
};
