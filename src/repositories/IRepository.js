// Contrato IRepository<T> do diagrama de classes da AV2 (seção 4.3).
// JavaScript não tem interfaces: esta classe define os métodos obrigatórios
// e falha caso uma implementação esqueça algum deles.
class IRepository {
  constructor() {
    if (new.target === IRepository) {
      throw new TypeError('IRepository é uma interface e não pode ser instanciada.');
    }
  }

  /** @returns {Promise<object>} */
  async criar(dados) { this.#naoImplementado('criar'); }

  /** @returns {Promise<object|null>} */
  async buscarPorId(id) { this.#naoImplementado('buscarPorId'); }

  /** @returns {Promise<object[]>} */
  async listarTodos(opcoes) { this.#naoImplementado('listarTodos'); }

  /** @returns {Promise<boolean>} */
  async atualizar(id, dados) { this.#naoImplementado('atualizar'); }

  #naoImplementado(metodo) {
    throw new Error(`${this.constructor.name} deve implementar ${metodo}().`);
  }
}

module.exports = IRepository;
