'use strict';

// Gestor administrador inicial. E-mail e senha vêm das variáveis de ambiente
// ADMIN_NOME, ADMIN_EMAIL e ADMIN_SENHA. Roda em todos os ambientes e não
// duplica o gestor se ele já existir.

const bcrypt = require('bcryptjs');
const { SALT_ROUNDS } = require('../../constants/gestor');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const nome = process.env.ADMIN_NOME || 'Administrador';
    const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    const senha = process.env.ADMIN_SENHA || '';

    if (!email || senha.length < 8) {
      throw new Error('Defina ADMIN_EMAIL e ADMIN_SENHA (mínimo 8 caracteres) no .env antes de rodar o seed.');
    }

    const [existentes] = await queryInterface.sequelize.query(
      'SELECT id FROM gestores WHERE email = :email',
      { replacements: { email } },
    );
    if (existentes.length) return;

    const agora = new Date();
    await queryInterface.bulkInsert('gestores', [{
      nome,
      email,
      senha_hash: await bcrypt.hash(senha, SALT_ROUNDS),
      created_at: agora,
      updated_at: agora,
    }]);
  },

  async down(queryInterface) {
    const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    if (email) await queryInterface.bulkDelete('gestores', { email });
  },
};
