// src/services/dashboardService.js
const doacaoRepository = require('../repositories/DoacaoRepository');
const voluntarioRepository = require('../repositories/VoluntarioRepository');
const atendimentoRepository = require('../repositories/AtendimentoRepository');
const suprimentoService = require('./suprimentoService');
const { montarDataHora } = require('../utils/agenda');
const { hojeIso, somarDias } = require('../utils/data');

function intervaloMes(ano, mesZeroBased) {
  const inicio = new Date(Date.UTC(ano, mesZeroBased, 1)).toISOString().slice(0, 10);
  const fim = new Date(Date.UTC(ano, mesZeroBased + 1, 0)).toISOString().slice(0, 10);
  return { inicio, fim };
}

class DashboardService {
  async obterIndicadores() {
    const hoje = hojeIso();
    const [anoStr, mesStr] = hoje.split('-');
    const ano = Number(anoStr);
    const mes = Number(mesStr) - 1;

    const mesAtual = intervaloMes(ano, mes);
    const mesAnterior = intervaloMes(ano, mes - 1);

    const inicioHoje = montarDataHora(hoje, '00:00');
    const fimHoje = montarDataHora(somarDias(hoje, 1), '00:00');
    const fimSemana = montarDataHora(somarDias(hoje, 7), '00:00');
    const inicioMesDt = montarDataHora(mesAtual.inicio, '00:00');
    const fimMesDt = montarDataHora(somarDias(mesAtual.fim, 1), '00:00');

    const [
      totalMesAtual,
      totalMesAnterior,
      estoque,
      voluntariosAtivos,
      agendadosHoje,
      agendadosSemana,
      realizadosMes,
    ] = await Promise.all([
      doacaoRepository.somarPorPeriodo(mesAtual.inicio, mesAtual.fim),
      doacaoRepository.somarPorPeriodo(mesAnterior.inicio, mesAnterior.fim),
      suprimentoService.saldo(),
      voluntarioRepository.contarAtivos(),
      atendimentoRepository.contarPorIntervaloEStatus({
        inicio: inicioHoje,
        fim: fimHoje,
        status: ['AGENDADO', 'CONFIRMADO'],
      }),
      atendimentoRepository.contarPorIntervaloEStatus({
        inicio: inicioHoje,
        fim: fimSemana,
        status: ['AGENDADO', 'CONFIRMADO'],
      }),
      atendimentoRepository.contarPorIntervaloEStatus({
        inicio: inicioMesDt,
        fim: fimMesDt,
        status: 'REALIZADO',
      }),
    ]);

    const atualNum = Number(totalMesAtual);
    const anteriorNum = Number(totalMesAnterior);
    const variacaoPercentual = anteriorNum > 0
      ? Number((((atualNum - anteriorNum) / anteriorNum) * 100).toFixed(2))
      : atualNum > 0 ? 100 : 0;

    return {
      arrecadacao: {
        mesAtual: { periodo: mesAtual, total: totalMesAtual },
        mesAnterior: { periodo: mesAnterior, total: totalMesAnterior },
        variacaoPercentual,
      },
      estoque: {
        disponivel: estoque.disponivel,
        aguardandoTriagem: estoque.aguardandoTriagem,
        alertaValidade: estoque.vencendoEmBreve,
      },
      voluntarios: {
        ativos: voluntariosAtivos,
      },
      atendimentos: {
        agendadosHoje,
        agendadosSemana,
        realizadosMes,
      },
      geradoEm: new Date().toISOString(),
    };
  }
}

module.exports = new DashboardService();