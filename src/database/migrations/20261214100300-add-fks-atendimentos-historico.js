'use strict';

// Chaves estrangeiras que ficaram pendentes na fase 02 (tarefa 2.7): as tabelas
// atendimentos_sociais e historico_status_suprimentos foram criadas antes de
// voluntarios e gestores.

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    // Voluntário com atendimentos não pode ser excluído fisicamente.
    await queryInterface.addConstraint('atendimentos_sociais', {
      type: 'foreign key',
      fields: ['voluntario_id'],
      name: 'fk_atendimentos_voluntario',
      references: { table: 'voluntarios', field: 'id' },
      onDelete: 'RESTRICT',
      onUpdate: 'CASCADE',
    });

    // O histórico sobrevive à exclusão do gestor (fica sem autor).
    await queryInterface.addConstraint('historico_status_suprimentos', {
      type: 'foreign key',
      fields: ['gestor_id'],
      name: 'fk_historico_gestor',
      references: { table: 'gestores', field: 'id' },
      onDelete: 'SET NULL',
      onUpdate: 'CASCADE',
    });
  },

  async down(queryInterface) {
    await queryInterface.removeConstraint('historico_status_suprimentos', 'fk_historico_gestor');
    await queryInterface.removeConstraint('atendimentos_sociais', 'fk_atendimentos_voluntario');
  },
};
