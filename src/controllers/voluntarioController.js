const voluntarioService = require('../services/voluntarioService');

async function cadastrar(req, res, next) {
  try {
    const voluntario = await voluntarioService.cadastrar(req.body);
    return res.status(201).json({ voluntario });
  } catch (err) {
    return next(err);
  }
}

async function listar(req, res, next) {
  try {
    const { pagina, limite, status, areaAtuacao, nome } = req.query;
    const resultado = await voluntarioService.listar({
      pagina,
      limite,
      status,
      areaAtuacao,
      nome,
    });
    return res.status(200).json(resultado);
  } catch (err) {
    return next(err);
  }
}

async function buscarPorId(req, res, next) {
  try {
    const voluntario = await voluntarioService.buscarPorId(req.params.id);
    return res.status(200).json({ voluntario });
  } catch (err) {
    return next(err);
  }
}

async function atualizar(req, res, next) {
  try {
    const voluntario = await voluntarioService.atualizar(req.params.id, req.body);
    return res.status(200).json({ voluntario });
  } catch (err) {
    return next(err);
  }
}

async function alterarStatus(req, res, next) {
  try {
    const voluntario = await voluntarioService.alterarStatus(req.params.id, req.body.status);
    return res.status(200).json({ voluntario });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  cadastrar,
  listar,
  buscarPorId,
  atualizar,
  alterarStatus,
};