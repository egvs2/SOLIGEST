'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('atendimentos_sociais', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true, allowNull: false },
      nome_beneficiario: { type: Sequelize.STRING(150), allowNull: false },
      tipo_atendimento: { type: Sequelize.STRING(100), allowNull: false },
      data_hora_inicio: { type: Sequelize.DATE, allowNull: false },
      data_hora_fim: { type: Sequelize.DATE, allowNull: false },
      sala: { type: Sequelize.STRING(50), allowNull: false },
      // A chave estrangeira para "voluntarios" será adicionada depois da migration
      // dessa tabela (fase 02, tarefa 2.7).
      voluntario_id: { type: Sequelize.INTEGER, allowNull: false },
      observacoes: { type: Sequelize.TEXT, allowNull: true },
      status: {
        type: Sequelize.ENUM('AGENDADO', 'CONFIRMADO', 'REALIZADO', 'CANCELADO'),
        allowNull: false,
        defaultValue: 'AGENDADO',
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

    await queryInterface.addConstraint('atendimentos_sociais', {
      type: 'check',
      fields: ['data_hora_fim'],
      where: { data_hora_fim: { [Sequelize.Op.gt]: Sequelize.col('data_hora_inicio') } },
      name: 'ck_atendimentos_fim_apos_inicio',
    });

    // Índices para a verificação de choque de horário (fase 06):
    // por voluntário e por sala, a partir do início do atendimento.
    await queryInterface.addIndex('atendimentos_sociais', ['voluntario_id', 'data_hora_inicio'], {
      name: 'idx_atendimentos_voluntario_inicio',
    });
    await queryInterface.addIndex('atendimentos_sociais', ['sala', 'data_hora_inicio'], {
      name: 'idx_atendimentos_sala_inicio',
    });
    await queryInterface.addIndex('atendimentos_sociais', ['status'], { name: 'idx_atendimentos_status' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('atendimentos_sociais');
  },
};
