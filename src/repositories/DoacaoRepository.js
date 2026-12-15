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
}

module.exports = new DoacaoRepository();