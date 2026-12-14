const jwt = require('jsonwebtoken');
const { GestorONG } = require('../models');
const AppError = require('../utils/AppError');

async function login(req, res, next) {
  try {
    const { email, senha } = req.body || {};

    if (!email || !senha || typeof email !== 'string' || typeof senha !== 'string') {
      throw AppError.naoAutenticado('E-mail ou senha inválidos.');
    }

    const emailNormalizado = email.trim().toLowerCase();
    const gestor = await GestorONG.scope('comSenha').findOne({
      where: { email: emailNormalizado },
    });

    const senhaValida = gestor ? await gestor.verificarSenha(senha) : false;

    if (!gestor || !senhaValida) {
      throw AppError.naoAutenticado('E-mail ou senha inválidos.');
    }

    const token = jwt.sign(
      { id: gestor.id, nome: gestor.nome },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '8h' },
    );

    return res.status(200).json({
      token,
      gestor: {
        id: gestor.id,
        nome: gestor.nome,
        email: gestor.email,
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function perfilLogado(req, res, next) {
  try {
    const gestor = await GestorONG.findByPk(req.gestor.id);

    if (!gestor) {
      throw AppError.naoAutenticado('Gestor não encontrado ou sessão inválida.');
    }

    return res.status(200).json({ gestor });
  } catch (err) {
    return next(err);
  }
}

module.exports = { login, perfilLogado };