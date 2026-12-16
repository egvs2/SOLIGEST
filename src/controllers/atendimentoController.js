const atendimentoService = require('../services/atendimentoService');

// UC-03: Agendar Atendimento Social (AtendimentoController da AV2, seção 3.2.3).

async function agendarAtendimento(req, res, next) {
  try {
    const atendimento = await atendimentoService.agendar(req.body);
    return res.status(201).json({ atendimento });
  } catch (err) {
    return next(err);
  }
}

async function listarAgenda(req, res, next) {
  try {
    const { dataInicio, dataFim, voluntarioId, sala, status } = req.query;
    const resultado = await atendimentoService.listarAgenda({ dataInicio, dataFim, voluntarioId, sala, status });
    return res.status(200).json(resultado);
  } catch (err) {
    return next(err);
  }
}

async function consultarDisponibilidade(req, res, next) {
  try {
    const { data, voluntarioId, sala, duracaoMinutos } = req.query;
    const disponibilidade = await atendimentoService.disponibilidade({ data, voluntarioId, sala, duracaoMinutos });
    return res.status(200).json({ disponibilidade });
  } catch (err) {
    return next(err);
  }
}

async function buscarPorId(req, res, next) {
  try {
    const atendimento = await atendimentoService.buscarPorId(req.params.id);
    return res.status(200).json({ atendimento });
  } catch (err) {
    return next(err);
  }
}

async function reagendar(req, res, next) {
  try {
    const atendimento = await atendimentoService.reagendar(req.params.id, req.body);
    return res.status(200).json({ atendimento });
  } catch (err) {
    return next(err);
  }
}

async function alterarStatus(req, res, next) {
  try {
    const atendimento = await atendimentoService.alterarStatus(req.params.id, req.body);
    return res.status(200).json({ atendimento });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  agendarAtendimento,
  listarAgenda,
  consultarDisponibilidade,
  buscarPorId,
  reagendar,
  alterarStatus,
};
