const { ValidationError, UniqueConstraintError, ForeignKeyConstraintError } = require('sequelize');
const AppError = require('../utils/AppError');

// Rota inexistente: registrado depois de todas as rotas.
function rotaNaoEncontrada(req, res, next) {
  next(AppError.naoEncontrado(`Rota ${req.method} ${req.originalUrl} não encontrada.`));
}

// Formato padrão de erro: { erro: { codigo, mensagem, campos?, detalhes? } }
function responder(res, statusCode, codigo, mensagem, campos, detalhes) {
  const erro = { codigo, mensagem };
  if (campos && campos.length) erro.campos = campos;
  if (detalhes) erro.detalhes = detalhes;
  return res.status(statusCode).json({ erro });
}

// Middleware central de erros: registrado por último no app.
// O Express só reconhece o tratador de erros pela assinatura com 4 parâmetros (next fica sem uso).
function tratadorDeErros(err, req, res, next) {
  if (err instanceof AppError) {
    return responder(res, err.statusCode, err.codigo, err.message, err.campos, err.detalhes);
  }

  // Unicidade violada no banco (ex.: CPF duplicado em cadastros simultâneos).
  if (err instanceof UniqueConstraintError) {
    const campos = err.errors.map((e) => ({ campo: e.path, mensagem: 'Valor já cadastrado.' }));
    return responder(res, 409, 'CONFLITO', 'Registro duplicado.', campos);
  }

  // Validações declaradas nos modelos.
  if (err instanceof ValidationError) {
    const campos = err.errors.map((e) => ({ campo: e.path, mensagem: e.message }));
    return responder(res, 400, 'VALIDACAO', 'Dados inválidos.', campos);
  }

  if (err instanceof ForeignKeyConstraintError) {
    return responder(res, 409, 'CONFLITO', 'Operação viola um relacionamento entre registros.');
  }

  // JSON mal formado ou corpo grande demais (express.json).
  if (err.type === 'entity.parse.failed') {
    return responder(res, 400, 'JSON_INVALIDO', 'O corpo da requisição não é um JSON válido.');
  }
  if (err.type === 'entity.too.large') {
    return responder(res, 413, 'CORPO_GRANDE', 'O corpo da requisição excede o tamanho permitido.');
  }

  // Erro inesperado: detalhe só no log do servidor, nunca na resposta (LGPD).
  console.error(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`, err);
  return responder(res, 500, 'ERRO_INTERNO', 'Ocorreu um erro interno. Tente novamente mais tarde.');
}

module.exports = { rotaNaoEncontrada, tratadorDeErros };
