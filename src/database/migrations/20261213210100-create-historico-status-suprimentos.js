'use strict';

const STATUS = ['RECEBIDO', 'EM_TRIAGEM', 'DISPONIVEL', 'ENTREGUE', 'DESCARTADO'];

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('historico_status_suprimentos', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true, allowNull: false },
      suprimento_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'suprimentos', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT', // suprimento com histórico não pode ser apagado
      },
      status_anterior: { type: Sequelize.ENUM(...STATUS), allowNull: true },
      status_novo: { type: Sequelize.ENUM(...STATUS), allowNull: false },
      // A chave estrangeira para "gestores" será adicionada depois da migration
      // dessa tabela (fase 02, tarefa 2.7).
      gestor_id: { type: Sequelize.INTEGER, allowNull: true },
      observacao: { type: Sequelize.STRING(255), allowNull: true },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.addIndex('historico_status_suprimentos', ['suprimento_id', 'created_at'], {
      name: 'idx_historico_suprimento_data',
    });
    await queryInterface.addIndex('historico_status_suprimentos', ['gestor_id'], {
      name: 'idx_historico_gestor',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('historico_status_suprimentos');
  },
};
