const jwt = require('jsonwebtoken');
const AppError = require('../utils/AppError');

function autenticar(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(AppError.naoAutenticado('Token de autenticação ausente ou mal formatado.'));
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return next(AppError.naoAutenticado('Token de autenticação não informado.'));
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.gestor = {
      id: payload.id,
      nome: payload.nome,
    };
    return next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return next(AppError.naoAutenticado('Sessão expirada. Faça login novamente.'));
    }
    return next(AppError.naoAutenticado('Token de autenticação inválido.'));
  }
}

module.exports = { autenticar };