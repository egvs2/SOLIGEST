'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('voluntarios', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true, allowNull: false },
      nome_completo: { type: Sequelize.STRING(150), allowNull: false },
      cpf: { type: Sequelize.CHAR(11), allowNull: false }, // só dígitos
      email: { type: Sequelize.STRING(150), allowNull: false },
      telefone: { type: Sequelize.STRING(20), allowNull: false },
      disponibilidade: { type: Sequelize.STRING(255), allowNull: false },
      area_atuacao: { type: Sequelize.STRING(100), allowNull: false },
      status: {
        type: Sequelize.ENUM('ATIVO', 'INATIVO'),
        allowNull: false,
        defaultValue: 'ATIVO',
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

    // Segunda barreira (além da verificação da API) contra CPF duplicado.
    await queryInterface.addIndex('voluntarios', ['cpf'], { unique: true, name: 'uq_voluntarios_cpf' });
    // CPF só com 11 dígitos, mesmo em inserções feitas direto no banco.
    await queryInterface.sequelize.query(
      "ALTER TABLE voluntarios ADD CONSTRAINT ck_voluntarios_cpf_digitos CHECK (cpf REGEXP '^[0-9]{11}$')",
    );
    await queryInterface.addIndex('voluntarios', ['status', 'nome_completo'], { name: 'idx_voluntarios_status_nome' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('voluntarios');
  },
};
