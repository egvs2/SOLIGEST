'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('doacoes_financeiras', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true, allowNull: false },
      valor: { type: Sequelize.DECIMAL(12, 2), allowNull: false },
      data_doacao: { type: Sequelize.DATEONLY, allowNull: false },
      forma_pagamento: {
        type: Sequelize.ENUM('PIX', 'TRANSFERENCIA', 'BOLETO'),
        allowNull: false,
      },
      anonima: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      nome_doador: { type: Sequelize.STRING(150), allowNull: true },
      referencia_comprovante: { type: Sequelize.STRING(255), allowNull: true },
      gestor_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: 'gestores', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      // Correção por estorno, nunca por exclusão (fase 07).
      status: {
        type: Sequelize.ENUM('CONFIRMADA', 'ESTORNADA'),
        allowNull: false,
        defaultValue: 'CONFIRMADA',
      },
      motivo_estorno: { type: Sequelize.STRING(255), allowNull: true },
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

    await queryInterface.addConstraint('doacoes_financeiras', {
      type: 'check',
      fields: ['valor'],
      where: { valor: { [Sequelize.Op.gt]: 0 } },
      name: 'ck_doacoes_valor_positivo',
    });

    // Relatório de arrecadação por período (fase 08).
    await queryInterface.addIndex('doacoes_financeiras', ['status', 'data_doacao'], {
      name: 'idx_doacoes_status_data',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('doacoes_financeiras');
  },
};
