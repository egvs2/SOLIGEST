const IRepository = require('./IRepository');

// Implementação genérica de IRepository sobre um modelo Sequelize.
// Repositórios específicos (VoluntarioRepository, SuprimentoRepository...)
// estendem esta classe e acrescentam suas próprias consultas.
class BaseRepository extends IRepository {
  constructor(modelo) {
    super();
    this.modelo = modelo;
  }

  async criar(dados, opcoes = {}) {
    return this.modelo.create(dados, opcoes);
  }

  async buscarPorId(id, opcoes = {}) {
    return this.modelo.findByPk(id, opcoes);
  }

  // opcoes: where, order, include... e paginação por pagina/limite.
  async listarTodos({ pagina, limite, ...opcoes } = {}) {
    if (!pagina || !limite) return this.modelo.findAll(opcoes);

    const { rows, count } = await this.modelo.findAndCountAll({
      ...opcoes,
      limit: limite,
      offset: (pagina - 1) * limite,
    });
    return { itens: rows, total: count, pagina, limite, totalPaginas: Math.ceil(count / limite) };
  }

  async atualizar(id, dados, opcoes = {}) {
    const [linhasAfetadas] = await this.modelo.update(dados, { where: { id }, ...opcoes });
    return linhasAfetadas > 0;
  }
}

module.exports = BaseRepository;
