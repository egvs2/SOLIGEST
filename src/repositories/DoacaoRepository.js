const { Op } = require('sequelize');
const BaseRepository = require('./BaseRepository');
const { DoacaoFinanceira, GestorONG } = require('../models');

class DoacaoRepository extends BaseRepository {
  constructor() {
    super(DoacaoFinanceira);
  }

  montarFiltro({ dataInicio, dataFim, formaPagamento, anonima, status } = {}) {
    const where = {};

    if (dataInicio || dataFim) {
      where.dataDoacao = {};
      if (dataInicio) where.dataDoacao[Op.gte] = dataInicio;
      if (dataFim) where.dataDoacao[Op.lte] = dataFim;
    }

    if (formaPagamento) {
      where.formaPagamento = String(formaPagamento).trim().toUpperCase();
    }

    if (anonima !== undefined && anonima !== '') {
      where.anonima = anonima === true || String(anonima).toLowerCase() === 'true';
    }

    if (status) {
      where.status = String(status).trim().toUpperCase();
    }

    return where;
  }

  async listarFiltrado({ pagina = 1, limite = 10, dataInicio, dataFim, formaPagamento, anonima, status } = {}) {
    const where = this.montarFiltro({ dataInicio, dataFim, formaPagamento, anonima, status });

    const paginado = await this.listarTodos({
      pagina,
      limite,
      where,
      include: [{ model: GestorONG, as: 'gestor', attributes: ['id', 'nome', 'email'] }],
      order: [
        ['dataDoacao', 'DESC'],
        ['id', 'DESC'],
      ],
    });

    // Total do período considera apenas doações CONFIRMADAS (estornadas não entram nos totais)
    const whereConfirmadas = { ...where, status: 'CONFIRMADA' };
    const soma = await this.modelo.sum('valor', { where: whereConfirmadas });
    const totalPeriodo = Number(soma || 0).toFixed(2);

    return {
      ...paginado,
      totalPeriodo,
    };
  }

  async buscarDetalhadoPorId(id) {
    return this.modelo.findByPk(id, {
      include: [{ model: GestorONG, as: 'gestor', attributes: ['id', 'nome', 'email'] }],
    });
  }
  async somarPorPeriodo(dataInicio, dataFim) {
  const where = this.montarFiltro({ dataInicio, dataFim, status: 'CONFIRMADA' });
  const soma = await this.modelo.sum('valor', { where });
  return Number(soma || 0).toFixed(2);
}

async resumirPeriodo(dataInicio, dataFim) {
  const where = this.montarFiltro({ dataInicio, dataFim, status: 'CONFIRMADA' });
  const [porFormaPagamento, doacoes] = await Promise.all([
    this.modelo.findAll({
      attributes: [
        'formaPagamento',
        [this.modelo.sequelize.fn('COUNT', this.modelo.sequelize.col('id')), 'quantidade'],
        [this.modelo.sequelize.fn('COALESCE', this.modelo.sequelize.fn('SUM', this.modelo.sequelize.col('valor')), 0), 'total'],
      ],
      where,
      group: ['formaPagamento'],
      raw: true,
    }),
    this.modelo.findAll({
      where,
      order: [['dataDoacao', 'ASC'], ['id', 'ASC']],
      raw: true,
    }),
  ]);

  const totalGeral = doacoes.reduce((acc, d) => acc + Number(d.valor || 0), 0);
  return {
    totalGeral: totalGeral.toFixed(2),
    totalRegistros: doacoes.length,
    porFormaPagamento: porFormaPagamento.map((p) => ({
      formaPagamento: p.formaPagamento,
      quantidade: Number(p.quantidade || 0),
      total: Number(p.total || 0).toFixed(2),
    })),
    doacoes,
  };
}
}

module.exports = new DoacaoRepository();