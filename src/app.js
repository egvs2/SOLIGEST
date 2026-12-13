const express = require('express');
const cors = require('cors');
const { sequelize } = require('./config/database');
const rotas = require('./routes');
const { rotaNaoEncontrada, tratadorDeErros } = require('./middlewares/errorHandler');

// Criação da aplicação separada da inicialização (server.js),
// para que os testes possam importar o app sem abrir a porta.
const app = express();

app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:5173' }));
app.use(express.json());

// Rota pública de saúde: não expõe detalhes do erro ao cliente.
app.get('/health', async (req, res) => {
  try {
    await sequelize.authenticate();
    res.status(200).json({ status: 'ok', banco: 'conectado' });
  } catch (err) {
    console.error('Health check: falha ao conectar no banco:', err.message || err.name);
    res.status(503).json({ status: 'erro', banco: 'indisponivel' });
  }
});

app.use('/api', rotas);

app.use(rotaNaoEncontrada);
app.use(tratadorDeErros);

module.exports = app;
