'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('suprimentos', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true, allowNull: false },
      categoria: {
        type: Sequelize.ENUM('ALIMENTOS', 'ROUPAS', 'REMEDIOS', 'UTENSILIOS'),
        allowNull: false,
      },
      descricao: { type: Sequelize.STRING(150), allowNull: false },
      quantidade: { type: Sequelize.INTEGER, allowNull: false },
      estado_conservacao: {
        type: Sequelize.ENUM('NOVO', 'BOM', 'REGULAR', 'AVARIADO'),
        allowNull: false,
      },
      data_validade: { type: Sequelize.DATEONLY, allowNull: true },
      data_recebimento: { type: Sequelize.DATEONLY, allowNull: false },
      localizacao_estoque: { type: Sequelize.STRING(100), allowNull: false },
      nome_doador: { type: Sequelize.STRING(150), allowNull: true },
      status: {
        type: Sequelize.ENUM('RECEBIDO', 'EM_TRIAGEM', 'DISPONIVEL', 'ENTREGUE', 'DESCARTADO'),
        allowNull: false,
        defaultValue: 'RECEBIDO',
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });

    // Segunda barreira (além da validação da API) contra quantidade inválida.
    await queryInterface.addConstraint('suprimentos', {
      type: 'check',
      fields: ['quantidade'],
      where: { quantidade: { [Sequelize.Op.gt]: 0 } },
      name: 'ck_suprimentos_quantidade_positiva',
    });

    // Filtros mais usados: estoque por status/categoria e alerta de vencimento.
    await queryInterface.addIndex('suprimentos', ['status', 'categoria'], { name: 'idx_suprimentos_status_categoria' });
    await queryInterface.addIndex('suprimentos', ['data_validade'], { name: 'idx_suprimentos_data_validade' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('suprimentos');
  },
};
