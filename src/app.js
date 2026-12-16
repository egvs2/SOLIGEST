const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { sequelize } = require('./config/database');
const rotas = require('./routes');
const { rotaNaoEncontrada, tratadorDeErros } = require('./middlewares/errorHandler');

const app = express();

// Atrás de um proxy (ex.: Railway), informe quantos proxies confiar para o IP real do cliente
// chegar ao limitador de login. Sem a variável, nada muda.
const saltosProxy = Number(process.env.TRUST_PROXY);
if (saltosProxy > 0) app.set('trust proxy', saltosProxy);

// CORS_ORIGIN aceita um endereço ou vários separados por vírgula.
const origensPermitidas = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(helmet());
app.use(cors({ origin: origensPermitidas }));
app.use(express.json({ limit: '100kb' }));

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