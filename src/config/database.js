require('dotenv').config({ quiet: true });

const { Sequelize } = require('sequelize');

const ambiente = process.env.NODE_ENV || 'development';
const usarSsl = process.env.DB_SSL === 'true';

// Configuração única, usada pela aplicação e pela CLI do Sequelize (migrations/seeds).
const config = {
  dialect: 'mysql',
  host: process.env.DB_HOST || 'db',
  port: Number(process.env.DB_PORT) || 3306,
  database: process.env.DB_NAME || 'soligest',
  username: process.env.DB_USER || 'soligest_user',
  password: process.env.DB_PASSWORD || 'soligest_pass',
  timezone: '-03:00', // Horário de Brasília
  logging: ambiente === 'development' && process.env.DB_LOGGING === 'true' ? console.log : false,
  ...(usarSsl && {
    dialectOptions: {
      ssl: {
        require: true,
        rejectUnauthorized: true,
      },
    },
  }),
  define: {
    underscored: true, // colunas no padrão snake_case (created_at, voluntario_id...)
    timestamps: true,
  },
  pool: { max: 10, min: 0, acquire: 30000, idle: 10000 },
};

const sequelize = new Sequelize(config.database, config.username, config.password, config);

module.exports = { sequelize, config, ambiente };