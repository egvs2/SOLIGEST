// src/routes/relatorioRoutes.js
const { Router } = require('express');
const relatorioController = require('../controllers/relatorioController');

const router = Router();
router.get('/arrecadacao', (req, res, next) => relatorioController.arrecadacao(req, res, next));
router.get('/estoque', (req, res, next) => relatorioController.estoque(req, res, next));
router.get('/horas-voluntarios', (req, res, next) => relatorioController.horasVoluntario(req, res, next));
router.get('/atendimentos', (req, res, next) => relatorioController.atendimentosRealizados(req, res, next));

module.exports = router;