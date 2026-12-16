const { Op } = require('sequelize');
const BaseRepository = require('./BaseRepository');
const { Voluntario } = require('../models');

class VoluntarioRepository extends BaseRepository {
  constructor() {
    super(Voluntario);
  }

  async buscarPorCpf(cpf, ignorarId = null) {
    const where = { cpf };
    if (ignorarId) {
      where.id = { [Op.ne]: ignorarId };
    }
    return this.modelo.findOne({ where });
  }

  async listarFiltrado({ pagina = 1, limite = 10, status = 'ATIVO', areaAtuacao, nome } = {}) {
    const where = {};

    if (status && status !== 'TODOS') {
      where.status = status;
    }

    if (areaAtuacao) {
      where.areaAtuacao = { [Op.like]: `%${areaAtuacao.trim()}%` };
    }

    if (nome) {
      where.nomeCompleto = { [Op.like]: `%${nome.trim()}%` };
    }

    return this.listarTodos({
      pagina,
      limite,
      where,
      order: [['nomeCompleto', 'ASC']],
    });
  }
  async contarAtivos() {
  return this.modelo.count({ where: { status: 'ATIVO' } });
}
}



module.exports = new VoluntarioRepository();