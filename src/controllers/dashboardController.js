// src/controllers/dashboardController.js
const dashboardService = require('../services/dashboardService');

class DashboardController {
  async obter(req, res, next) {
    try {
      const indicadores = await dashboardService.obterIndicadores();
      return res.status(200).json(indicadores);
    } catch (err) {
      return next(err);
    }
  }
}

module.exports = new DashboardController();