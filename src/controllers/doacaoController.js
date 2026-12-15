const doacaoService = require('../services/doacaoService');

async function registrar(req, res, next) {
  try {
    const gestorId = req.gestor?.id;
    const doacao = await doacaoService.registrar(req.body, gestorId);
    return res.status(201).json({ doacao });
  } catch (err) {
    return next(err);
  }
}

async function listar(req, res, next) {
  try {
    const { pagina, limite, dataInicio, dataFim, formaPagamento, anonima, status } = req.query;
    const resultado = await doacaoService.listar({
      pagina,
      limite,
      dataInicio,
      dataFim,
      formaPagamento,
      anonima,
      status,
    });
    return res.status(200).json(resultado);
  } catch (err) {
    return next(err);
  }
}

async function buscarPorId(req, res, next) {
  try {
    const doacao = await doacaoService.buscarPorId(req.params.id);
    return res.status(200).json({ doacao });
  } catch (err) {
    return next(err);
  }
}

async function emitirComprovante(req, res, next) {
  try {
    const resultado = await doacaoService.emitirComprovante(req.params.id, req.query.formato);
    if (resultado.tipo === 'pdf') {
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `inline; filename="${resultado.arquivo}"`);
      return res.status(200).send(resultado.buffer);
    }
    return res.status(200).json({ comprovante: resultado.comprovante });
  } catch (err) {
    return next(err);
  }
}

async function estornar(req, res, next) {
  try {
    const doacao = await doacaoService.estornar(req.params.id, req.body);
    return res.status(200).json({ doacao });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  registrar,
  listar,
  buscarPorId,
  emitirComprovante,
  estornar,
};