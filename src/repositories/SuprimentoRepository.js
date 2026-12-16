const { Op, fn, col } = require('sequelize');
const BaseRepository = require('./BaseRepository');
const { Suprimento, HistoricoStatusSuprimento, GestorONG } = require('../models');
const { STATUS_FINAIS } = require('../constants/suprimento');

const INCLUDE_HISTORICO = {
  model: HistoricoStatusSuprimento,
  as: 'historico',
  include: [{ model: GestorONG, as: 'gestor', attributes: ['id', 'nome'] }],
};

class SuprimentoRepository extends BaseRepository {
  constructor() {
    super(Suprimento);
  }

  // Filtros já validados e normalizados pelo service.
  montarFiltro({ categoria, status, localizacaoEstoque, vencimentoAte, hoje } = {}) {
    const where = {};

    if (categoria) where.categoria = categoria;
    if (status) where.status = status;
    if (localizacaoEstoque) {
      // Busca parcial; % e _ digitados pelo usuário valem como texto, não como curinga.
      const termo = localizacaoEstoque.replace(/[\\%_]/g, '\\$&');
      where.localizacaoEstoque = { [Op.like]: `%${termo}%` };
    }

    // "Vence nos próximos N dias": de hoje até a data limite. Sem filtro de status,
    // ignora itens que já saíram do estoque (entregues ou descartados).
    if (vencimentoAte) {
      where.dataValidade = { [Op.between]: [hoje, vencimentoAte] };
      if (!status) where.status = { [Op.notIn]: STATUS_FINAIS };
    }

    return where;
  }

  async listarFiltrado({ pagina, limite, ordenarPor = 'dataRecebimento', ordem, ...filtros } = {}) {
    let order;
    if (ordenarPor === 'dataValidade') {
      // Itens sem validade (roupas, utensílios) vão para o fim da lista.
      order = [[fn('ISNULL', col('data_validade')), 'ASC'], ['dataValidade', ordem || 'ASC'], ['id', 'ASC']];
    } else {
      order = [['dataRecebimento', ordem || 'DESC'], ['id', 'DESC']];
    }

    return this.listarTodos({ pagina, limite, where: this.montarFiltro(filtros), order });
  }

  // Consulta individual com o histórico completo, em ordem cronológica.
  async buscarComHistorico(id) {
    return this.modelo.findByPk(id, {
      include: [INCLUDE_HISTORICO],
      order: [
        [{ model: HistoricoStatusSuprimento, as: 'historico' }, 'createdAt', 'ASC'],
        [{ model: HistoricoStatusSuprimento, as: 'historico' }, 'id', 'ASC'],
      ],
    });
  }

  // Lê o suprimento travando a linha até o fim da transação: duas mudanças de status
  // simultâneas no mesmo item não conseguem partir do mesmo status atual.
  async buscarParaAtualizar(id, transaction) {
    return this.modelo.findByPk(id, { transaction, lock: transaction.LOCK.UPDATE });
  }

  async registrarHistorico(dados, transaction) {
    return HistoricoStatusSuprimento.create(dados, { transaction });
  }

  // Soma das quantidades agrupada por categoria, para os status informados.
  async somarQuantidadePorCategoria(status) {
    return this.modelo.findAll({
      attributes: [
        'categoria',
        [fn('COUNT', col('id')), 'itens'],
        [fn('COALESCE', fn('SUM', col('quantidade')), 0), 'quantidade'],
      ],
      where: { status: { [Op.in]: status } },
      group: ['categoria'],
      raw: true,
    });
  }

  // Itens ainda em estoque (não finais) cuja validade cai entre hoje e a data limite.
  async contarVencendo(hoje, ate) {
    return this.modelo.count({
      where: {
        status: { [Op.notIn]: STATUS_FINAIS },
        dataValidade: { [Op.between]: [hoje, ate] },
      },
    });
  }
  async agruparPorCategoriaEStatus(categoria) {
  const where = categoria ? { categoria } : {};
  return this.modelo.findAll({
    attributes: [
      'categoria',
      'status',
      [fn('COUNT', col('id')), 'itens'],
      [fn('COALESCE', fn('SUM', col('quantidade')), 0), 'quantidade'],
    ],
    where,
    group: ['categoria', 'status'],
    raw: true,
  });
}

async listarProximosVencimento(hoje, ate, categoria) {
  const where = {
    status: { [Op.notIn]: STATUS_FINAIS },
    dataValidade: { [Op.between]: [hoje, ate] },
  };
  if (categoria) where.categoria = categoria;

  return this.modelo.findAll({
    attributes: ['id', 'categoria', 'descricao', 'quantidade', 'status', 'dataValidade', 'localizacaoEstoque'],
    where,
    order: [['dataValidade', 'ASC'], ['id', 'ASC']],
    raw: true,
  });
}
}

module.exports = new SuprimentoRepository();
