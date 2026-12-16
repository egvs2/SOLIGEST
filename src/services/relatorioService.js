// src/services/relatorioService.js
const doacaoRepository = require('../repositories/DoacaoRepository');
const suprimentoRepository = require('../repositories/SuprimentoRepository');
const atendimentoRepository = require('../repositories/AtendimentoRepository');
const { FORMAS_PAGAMENTO } = require('../constants/doacao');
const { CATEGORIAS, STATUS_SUPRIMENTO, ALERTA_VENCIMENTO_DIAS } = require('../constants/suprimento');
const {
  validarRelatorioArrecadacao,
  validarRelatorioEstoque,
  validarRelatorioHorasVoluntario,
  validarRelatorioAtendimentos,
} = require('../validators/relatorioValidator');
const { montarDataHora } = require('../utils/agenda');
const { hojeIso, somarDias } = require('../utils/data');
const { gerarPdfRelatorio } = require('../utils/pdf');
const { gerarCsv } = require('../utils/csv');
const AppError = require('../utils/AppError');

class RelatorioService {
  async arrecadacao(query = {}) {
    const { valido, erros, formato } = validarRelatorioArrecadacao(query);
    if (!valido) throw AppError.validacao(erros, 'Filtros de relatório inválidos.');

    const dataInicio = query.dataInicio.trim();
    const dataFim = query.dataFim.trim();
    const emitidoEm = new Date().toISOString();
    const resumo = await doacaoRepository.resumirPeriodo(dataInicio, dataFim);

    // LGPD: doações anônimas nunca exibem nomeDoador
    const doacoes = resumo.doacoes.map((d) => ({
      id: d.id,
      dataDoacao: d.dataDoacao,
      valor: Number(d.valor).toFixed(2),
      formaPagamento: d.formaPagamento,
      formaPagamentoDescricao: FORMAS_PAGAMENTO[d.formaPagamento] || d.formaPagamento,
      anonima: Boolean(d.anonima),
      doador: d.anonima ? 'Anonimo' : (d.nomeDoador || 'Nao informado'),
      referenciaComprovante: d.referenciaComprovante || '',
    }));

    const porFormaPagamento = resumo.porFormaPagamento.map((p) => ({
      ...p,
      descricao: FORMAS_PAGAMENTO[p.formaPagamento] || p.formaPagamento,
    }));

    const dados = {
      titulo: 'Relatorio de Arrecadacao por Periodo',
      periodo: { dataInicio, dataFim },
      emitidoEm,
      totalGeral: resumo.totalGeral,
      totalRegistros: resumo.totalRegistros,
      porFormaPagamento,
      doacoes,
    };

    if (formato === 'csv') {
      const buffer = gerarCsv(
        [
          { titulo: 'ID', chave: 'id' },
          { titulo: 'Data', chave: 'dataDoacao' },
          { titulo: 'Valor (R$)', valor: (r) => r.valor.replace('.', ',') },
          { titulo: 'Forma de Pagamento', chave: 'formaPagamentoDescricao' },
          { titulo: 'Doador', chave: 'doador' },
          { titulo: 'Referencia', chave: 'referenciaComprovante' },
        ],
        doacoes,
      );
      return { tipo: 'csv', arquivo: `relatorio-arrecadacao-${dataInicio}-a-${dataFim}.csv`, buffer };
    }

    if (formato === 'pdf') {
      const linhas = [
        `TOTAL GERAL ARRECADADO: R$ ${resumo.totalGeral.replace('.', ',')} (${resumo.totalRegistros} doacoes)`,
        '',
        'RESUMO POR FORMA DE PAGAMENTO:',
        ...porFormaPagamento.map((p) => `- ${p.descricao}: ${p.quantidade} lancamento(s) | R$ ${p.total.replace('.', ',')}`),
        '',
        'DETALHAMENTO DAS DOACOES:',
        ...(doacoes.length
          ? doacoes.map((d) => `#${d.id} | ${d.dataDoacao} | R$ ${d.valor.replace('.', ',')} | ${d.formaPagamentoDescricao} | ${d.doador}`)
          : ['Nenhuma doacao confirmada no periodo filtrado.']),
      ];
      const buffer = gerarPdfRelatorio({
        titulo: dados.titulo,
        periodoTexto: `${dataInicio} a ${dataFim}`,
        emitidoEm,
        linhas,
      });
      return { tipo: 'pdf', arquivo: `relatorio-arrecadacao-${dataInicio}-a-${dataFim}.pdf`, buffer };
    }

    return { tipo: 'json', dados };
  }

  async estoque(query = {}) {
    const { valido, erros, formato } = validarRelatorioEstoque(query);
    if (!valido) throw AppError.validacao(erros, 'Filtros de relatório inválidos.');

    const categoria = query.categoria ? String(query.categoria).trim().toUpperCase() : undefined;
    const hoje = hojeIso();
    const limiteVencimento = somarDias(hoje, ALERTA_VENCIMENTO_DIAS);
    const emitidoEm = new Date().toISOString();

    const [agrupado, proximosVencimento] = await Promise.all([
      suprimentoRepository.agruparPorCategoriaEStatus(categoria),
      suprimentoRepository.listarProximosVencimento(hoje, limiteVencimento, categoria),
    ]);

    const resumoEstoque = agrupado.map((row) => ({
      categoria: row.categoria,
      categoriaDescricao: CATEGORIAS[row.categoria] || row.categoria,
      status: row.status,
      statusDescricao: STATUS_SUPRIMENTO[row.status] || row.status,
      itens: Number(row.itens || 0),
      quantidade: Number(row.quantidade || 0),
    }));

    const vencendo = proximosVencimento.map((item) => ({
      ...item,
      categoriaDescricao: CATEGORIAS[item.categoria] || item.categoria,
      statusDescricao: STATUS_SUPRIMENTO[item.status] || item.status,
    }));

    const dados = {
      titulo: 'Relatorio de Estoque de Suprimentos',
      filtro: { categoria: categoria || 'TODAS', alertaValidadeDias: ALERTA_VENCIMENTO_DIAS },
      emitidoEm,
      resumoPorCategoriaEStatus: resumoEstoque,
      proximosVencimento: vencendo,
    };

    if (formato === 'csv') {
      const buffer = gerarCsv(
        [
          { titulo: 'Categoria', chave: 'categoriaDescricao' },
          { titulo: 'Status', chave: 'statusDescricao' },
          { titulo: 'Registros', chave: 'itens' },
          { titulo: 'Quantidade Total', chave: 'quantidade' },
        ],
        resumoEstoque,
      );
      return { tipo: 'csv', arquivo: `relatorio-estoque-${hoje}.csv`, buffer };
    }

    if (formato === 'pdf') {
      const linhas = [
        'QUANTIDADE POR CATEGORIA E STATUS:',
        ...(resumoEstoque.length
          ? resumoEstoque.map((r) => `- ${r.categoriaDescricao} | ${r.statusDescricao}: ${r.quantidade} un. (${r.itens} lote(s))`)
          : ['Nenhum suprimento encontrado para o filtro informado.']),
        '',
        `ITENS PROXIMOS DO VENCIMENTO (ATE ${ALERTA_VENCIMENTO_DIAS} DIAS - ${limiteVencimento}):`,
        ...(vencendo.length
          ? vencendo.map((v) => `#${v.id} | Validade: ${v.dataValidade} | ${v.descricao} (${v.quantidade} un.) | ${v.localizacaoEstoque}`)
          : ['Nenhum item vencendo nos proximos dias.']),
      ];
      const buffer = gerarPdfRelatorio({
        titulo: dados.titulo,
        periodoTexto: `Categoria: ${categoria ? CATEGORIAS[categoria] : 'Todas'} | Referencia: ${hoje}`,
        emitidoEm,
        linhas,
      });
      return { tipo: 'pdf', arquivo: `relatorio-estoque-${hoje}.pdf`, buffer };
    }

    return { tipo: 'json', dados };
  }

  async horasVoluntario(query = {}) {
    const { valido, erros, formato } = validarRelatorioHorasVoluntario(query);
    if (!valido) throw AppError.validacao(erros, 'Filtros de relatório inválidos.');

    const dataInicio = query.dataInicio.trim();
    const dataFim = query.dataFim.trim();
    const voluntarioIdFiltro = query.voluntarioId ? Number(query.voluntarioId) : null;
    const emitidoEm = new Date().toISOString();

    const registros = await atendimentoRepository.horasRealizadasPorVoluntario({
      inicio: montarDataHora(dataInicio, '00:00'),
      fim: montarDataHora(somarDias(dataFim, 1), '00:00'),
    });

    const voluntarios = registros
      .filter((r) => !voluntarioIdFiltro || Number(r.voluntarioId) === voluntarioIdFiltro)
      .map((r) => ({
        voluntarioId: r.voluntarioId,
        nomeVoluntario: r.voluntario?.nomeCompleto || `Voluntario #${r.voluntarioId}`,
        atendimentosRealizados: Number(r.atendimentos || 0),
        horasTrabalhadas: Number(r.horas || 0).toFixed(2),
      }))
      .sort((a, b) => Number(b.horasTrabalhadas) - Number(a.horasTrabalhadas));

    const totalHoras = voluntarios.reduce((acc, v) => acc + Number(v.horasTrabalhadas), 0).toFixed(2);

    const dados = {
      titulo: 'Relatorio de Horas por Voluntario',
      periodo: { dataInicio, dataFim },
      emitidoEm,
      totalHoras,
      voluntarios,
    };

    if (formato === 'csv') {
      const buffer = gerarCsv(
        [
          { titulo: 'ID Voluntario', chave: 'voluntarioId' },
          { titulo: 'Voluntario', chave: 'nomeVoluntario' },
          { titulo: 'Atendimentos Realizados', chave: 'atendimentosRealizados' },
          { titulo: 'Horas Trabalhadas', valor: (r) => r.horasTrabalhadas.replace('.', ',') },
        ],
        voluntarios,
      );
      return { tipo: 'csv', arquivo: `relatorio-horas-voluntarios-${dataInicio}-a-${dataFim}.csv`, buffer };
    }

    if (formato === 'pdf') {
      const linhas = [
        `TOTAL DE HORAS REALIZADAS NO PERIODO: ${totalHoras.replace('.', ',')}h`,
        '',
        'DETALHAMENTO POR VOLUNTARIO:',
        ...(voluntarios.length
          ? voluntarios.map((v) => `${v.nomeVoluntario} (#${v.voluntarioId}) | Atendimentos: ${v.atendimentosRealizados} | Horas: ${v.horasTrabalhadas.replace('.', ',')}h`)
          : ['Nenhum atendimento realizado no periodo filtrado.']),
      ];
      const buffer = gerarPdfRelatorio({
        titulo: dados.titulo,
        periodoTexto: `${dataInicio} a ${dataFim}`,
        emitidoEm,
        linhas,
      });
      return { tipo: 'pdf', arquivo: `relatorio-horas-voluntarios-${dataInicio}-a-${dataFim}.pdf`, buffer };
    }

    return { tipo: 'json', dados };
  }

  async atendimentosRealizados(query = {}) {
    const { valido, erros, formato } = validarRelatorioAtendimentos(query);
    if (!valido) throw AppError.validacao(erros, 'Filtros de relatório inválidos.');

    const dataInicio = query.dataInicio.trim();
    const dataFim = query.dataFim.trim();
    const tipoAtendimento = query.tipoAtendimento ? query.tipoAtendimento.trim() : undefined;
    const emitidoEm = new Date().toISOString();

    // LGPD: retorna apenas agregações por tipo e por voluntário, omitindo nomes de beneficiários
    const resultado = await atendimentoRepository.relatorioRealizados({
      inicio: montarDataHora(dataInicio, '00:00'),
      fim: montarDataHora(somarDias(dataFim, 1), '00:00'),
      tipoAtendimento,
    });

    const totalRealizados = resultado.porTipo.reduce((acc, t) => acc + t.quantidade, 0);

    const dados = {
      titulo: 'Relatorio de Atendimentos Realizados',
      periodo: { dataInicio, dataFim, tipoAtendimento: tipoAtendimento || 'TODOS' },
      emitidoEm,
      totalRealizados,
      porTipo: resultado.porTipo,
      porVoluntario: resultado.porVoluntario,
    };

    if (formato === 'csv') {
      const linhasCsv = [
        ...resultado.porTipo.map((t) => ({ agrupamento: 'Tipo de Atendimento', descricao: t.tipoAtendimento, quantidade: t.quantidade })),
        ...resultado.porVoluntario.map((v) => ({ agrupamento: 'Voluntario', descricao: v.nomeVoluntario, quantidade: v.quantidade })),
      ];
      const buffer = gerarCsv(
        [
          { titulo: 'Agrupamento', chave: 'agrupamento' },
          { titulo: 'Descricao', chave: 'descricao' },
          { titulo: 'Atendimentos Realizados', chave: 'quantidade' },
        ],
        linhasCsv,
      );
      return { tipo: 'csv', arquivo: `relatorio-atendimentos-${dataInicio}-a-${dataFim}.csv`, buffer };
    }

    if (formato === 'pdf') {
      const linhas = [
        `TOTAL DE ATENDIMENTOS REALIZADOS: ${totalRealizados}`,
        '',
        'POR TIPO DE ATENDIMENTO:',
        ...(resultado.porTipo.length
          ? resultado.porTipo.map((t) => `- ${t.tipoAtendimento}: ${t.quantidade}`)
          : ['Nenhum atendimento realizado para os filtros informados.']),
        '',
        'POR VOLUNTARIO:',
        ...(resultado.porVoluntario.length
          ? resultado.porVoluntario.map((v) => `- ${v.nomeVoluntario}: ${v.quantidade}`)
          : ['Nenhum voluntario com atendimentos realizados no periodo.']),
      ];
      const buffer = gerarPdfRelatorio({
        titulo: dados.titulo,
        periodoTexto: `${dataInicio} a ${dataFim}${tipoAtendimento ? ` | Tipo: ${tipoAtendimento}` : ''}`,
        emitidoEm,
        linhas,
      });
      return { tipo: 'pdf', arquivo: `relatorio-atendimentos-${dataInicio}-a-${dataFim}.pdf`, buffer };
    }

    return { tipo: 'json', dados };
  }
}

module.exports = new RelatorioService();