// src/controllers/relatorioController.js
const relatorioService = require('../services/relatorioService');

function enviarRespostaRelatorio(res, resultado) {
  if (resultado.tipo === 'pdf') {
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${resultado.arquivo}"`);
    return res.status(200).send(resultado.buffer);
  }

  if (resultado.tipo === 'csv') {
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${resultado.arquivo}"`);
    return res.status(200).send(resultado.buffer);
  }

  return res.status(200).json(resultado.dados);
}

class RelatorioController {
  async arrecadacao(req, res, next) {
    try {
      const resultado = await relatorioService.arrecadacao(req.query);
      return enviarRespostaRelatorio(res, resultado);
    } catch (err) {
      return next(err);
    }
  }

  async estoque(req, res, next) {
    try {
      const resultado = await relatorioService.estoque(req.query);
      return enviarRespostaRelatorio(res, resultado);
    } catch (err) {
      return next(err);
    }
  }

  async horasVoluntario(req, res, next) {
    try {
      const resultado = await relatorioService.horasVoluntario(req.query);
      return enviarRespostaRelatorio(res, resultado);
    } catch (err) {
      return next(err);
    }
  }

  async atendimentosRealizados(req, res, next) {
    try {
      const resultado = await relatorioService.atendimentosRealizados(req.query);
      return enviarRespostaRelatorio(res, resultado);
    } catch (err) {
      return next(err);
    }
  }
}

module.exports = new RelatorioController();