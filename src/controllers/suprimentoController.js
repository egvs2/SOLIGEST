const suprimentoService = require('../services/suprimentoService');

// UC-02: Registrar e Triar Doações de Suprimentos (SuprimentoController da AV2, seção 3.2.2).

async function registrarEntrada(req, res, next) {
  try {
    const suprimento = await suprimentoService.registrarEntrada(req.body, req.gestor?.id);
    return res.status(201).json({ suprimento });
  } catch (err) {
    return next(err);
  }
}

async function listar(req, res, next) {
  try {
    const { pagina, limite, categoria, status, localizacaoEstoque, venceEmDias, ordenarPor, ordem } = req.query;
    const resultado = await suprimentoService.listar({
      pagina,
      limite,
      categoria,
      status,
      localizacaoEstoque,
      venceEmDias,
      ordenarPor,
      ordem,
    });
    return res.status(200).json(resultado);
  } catch (err) {
    return next(err);
  }
}

async function saldo(req, res, next) {
  try {
    const resultado = await suprimentoService.saldo();
    return res.status(200).json({ saldo: resultado });
  } catch (err) {
    return next(err);
  }
}

async function buscarPorId(req, res, next) {
  try {
    const suprimento = await suprimentoService.buscarPorId(req.params.id);
    return res.status(200).json({ suprimento });
  } catch (err) {
    return next(err);
  }
}

async function atualizarStatusTriagem(req, res, next) {
  try {
    const suprimento = await suprimentoService.atualizarStatusTriagem(req.params.id, req.body, req.gestor?.id);
    return res.status(200).json({ suprimento });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  registrarEntrada,
  listar,
  saldo,
  buscarPorId,
  atualizarStatusTriagem,
};
