// src/routes/dashboardRoutes.js
const { Router } = require('express');
const dashboardController = require('../controllers/dashboardController');

const router = Router();
router.get('/', (req, res, next) => dashboardController.obter(req, res, next));

module.exports = router;