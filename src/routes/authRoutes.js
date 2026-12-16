const { Router } = require('express');
const { rateLimit } = require('express-rate-limit');
const { login, perfilLogado } = require('../controllers/authController');
const { autenticar } = require('../middlewares/authMiddleware');

const router = Router();

const limitadorLogin = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 10, // máximo de 10 tentativas por IP na janela
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  handler: (req, res) => {
    res.status(429).json({
      erro: {
        codigo: 'MUITAS_TENTATIVAS',
        mensagem: 'Muitas tentativas de login. Aguarde 15 minutos antes de tentar novamente.',
      },
    });
  },
});

router.post('/login', limitadorLogin, login);
router.get('/me', autenticar, perfilLogado);

module.exports = router;