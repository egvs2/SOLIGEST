const { Router } = require('express');
const authRoutes = require('./authRoutes');
const voluntarioRoutes = require('./voluntarioRoutes');
const suprimentoRoutes = require('./suprimentoRoutes');
const atendimentoRoutes = require('./atendimentoRoutes');
const doacaoRoutes = require('./doacaoRoutes');
const { autenticar } = require('../middlewares/authMiddleware');
const dashboardRoutes = require('./dashboardRoutes');
const relatorioRoutes = require('./relatorioRoutes');

const router = Router();

// Rotas de autenticação (POST /api/auth/login público; GET /api/auth/me protegido)
router.use('/auth', authRoutes);

// A partir daqui, todas as rotas exigem JWT válido
router.use(autenticar);

router.use('/voluntarios', voluntarioRoutes);
router.use('/suprimentos', suprimentoRoutes);
router.use('/atendimentos', atendimentoRoutes);
router.use('/doacoes', doacaoRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/relatorios', relatorioRoutes);

module.exports = router;