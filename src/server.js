const app = require('./app');
const { sequelize, ambiente } = require('./config/database');
require('./models'); // registra os modelos e associações

// PORT é definida pelas plataformas de hospedagem (ex.: Railway); APP_PORT é a do .env local.
const porta = Number(process.env.PORT || process.env.APP_PORT) || 3000;

const TENTATIVAS_CONEXAO = 5;
const INTERVALO_TENTATIVAS_MS = 3000;

// Tenta conectar algumas vezes antes de desistir: o banco pode ainda estar subindo.
async function conectarComRetentativa() {
  for (let tentativa = 1; ; tentativa++) {
    try {
      await sequelize.authenticate();
      return;
    } catch (err) {
      if (tentativa >= TENTATIVAS_CONEXAO) throw err;
      console.warn(`Banco indisponível (tentativa ${tentativa}/${TENTATIVAS_CONEXAO}), nova tentativa em ${INTERVALO_TENTATIVAS_MS / 1000}s...`);
      await new Promise((resolve) => setTimeout(resolve, INTERVALO_TENTATIVAS_MS));
    }
  }
}

async function iniciar() {
  try {
    await conectarComRetentativa();
    console.log('Conexão com o MySQL (Sequelize) estabelecida com sucesso!');

    // Sincronização automática só em desenvolvimento e só se habilitada.
    // A versão final cria as tabelas exclusivamente por migrations.
    if (ambiente === 'development' && process.env.DB_SYNC === 'true') {
      await sequelize.sync({ alter: true });
      console.log('Modelos sincronizados com o banco (DB_SYNC=true).');
    }
  } catch (err) {
    console.error('Erro inicial ao conectar no MySQL:', err.message || err.name);
  }

  app.listen(porta, () => console.log(`Servidor rodando na porta ${porta} (${ambiente})`));
}

iniciar();
