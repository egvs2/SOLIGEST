// Banco de testes: um banco separado (soligest_test) no mesmo MySQL do Docker.
// O Jest recria o banco do zero a cada execução (migrations + gestor administrador);
// os testes E2E (Playwright) só apagam os dados entre os testes, sem derrubar a API que usa o banco.
const path = require('path');
const { execFileSync } = require('child_process');

const RAIZ = path.resolve(__dirname, '..', '..');
require('dotenv').config({ path: path.join(RAIZ, '.env'), quiet: true });
const mysql = require('mysql2/promise');

const BANCO_TESTE = process.env.TEST_DB_NAME || 'soligest_test';

const ADMIN_TESTE = Object.freeze({
  nome: 'Gestor de Testes',
  email: 'gestor.teste@soligest.local',
  senha: 'senhaDeTeste123',
});

// Tabelas com dados de negócio (os gestores e o controle de migrations ficam).
const TABELAS_DE_DADOS = [
  'historico_status_suprimentos',
  'atendimentos_sociais',
  'doacoes_financeiras',
  'suprimentos',
  'voluntarios',
];

// Variáveis que apontam a aplicação para o banco de testes. Chamada antes de qualquer
// require da aplicação (o dotenv da aplicação não sobrescreve o que já está definido).
function configurarAmbienteTeste() {
  process.env.NODE_ENV = 'test';
  process.env.DB_HOST = process.env.TEST_DB_HOST || 'localhost';
  process.env.DB_NAME = BANCO_TESTE;
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'segredo-apenas-para-testes';
  process.env.ADMIN_NOME = ADMIN_TESTE.nome;
  process.env.ADMIN_EMAIL = ADMIN_TESTE.email;
  process.env.ADMIN_SENHA = ADMIN_TESTE.senha;
}

function conectar({ comoRoot = false, banco } = {}) {
  return mysql.createConnection({
    host: process.env.TEST_DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: comoRoot ? 'root' : process.env.DB_USER || 'soligest_user',
    password: comoRoot ? process.env.DB_ROOT_PASSWORD || 'root_secret' : process.env.DB_PASSWORD || 'soligest_pass',
    database: banco,
  });
}

function sequelizeCli(args) {
  execFileSync(process.execPath, [path.join(RAIZ, 'node_modules', 'sequelize-cli', 'lib', 'sequelize'), ...args], {
    cwd: RAIZ,
    env: process.env,
    stdio: 'pipe',
  });
}

// Apaga e recria o banco de testes, roda as migrations e cria o gestor administrador.
async function recriarBanco() {
  configurarAmbienteTeste();
  const usuario = process.env.DB_USER || 'soligest_user';
  const conexao = await conectar({ comoRoot: true });
  try {
    await conexao.query(`DROP DATABASE IF EXISTS \`${BANCO_TESTE}\``);
    await conexao.query(`CREATE DATABASE \`${BANCO_TESTE}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    await conexao.query(`GRANT ALL PRIVILEGES ON \`${BANCO_TESTE}\`.* TO ?@'%'`, [usuario]);
  } finally {
    await conexao.end();
  }
  sequelizeCli(['db:migrate']);
  sequelizeCli(['db:seed', '--seed', '20261214110000-gestor-admin.js']);
}

// Apaga os dados de negócio, mantendo as tabelas e o gestor.
async function limparDados() {
  configurarAmbienteTeste();
  const conexao = await conectar({ banco: BANCO_TESTE });
  try {
    await conexao.query('SET FOREIGN_KEY_CHECKS = 0');
    for (const tabela of TABELAS_DE_DADOS) {
      await conexao.query(`TRUNCATE TABLE \`${tabela}\``);
    }
    await conexao.query('SET FOREIGN_KEY_CHECKS = 1');
  } finally {
    await conexao.end();
  }
  return null; // cy.task exige um valor diferente de undefined
}

module.exports = { BANCO_TESTE, ADMIN_TESTE, configurarAmbienteTeste, recriarBanco, limparDados };
