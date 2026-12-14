const { normalizarCpf, cpfValido } = require('../utils/cpf');
const { STATUS_VOLUNTARIO } = require('../constants/voluntario');

const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const REGEX_CONTEM_NUMERO = /\d/;

function textoPreenchido(valor) {
  return typeof valor === 'string' && valor.trim().length > 0;
}

function normalizarTelefone(valor) {
  if (valor === null || valor === undefined) return '';
  return String(valor).replace(/\D/g, '');
}

/**
 * Valida os dados de cadastro ou atualização de voluntário (FE-01).
 * Retorna { valido: boolean, erros: Array<{ campo: string, mensagem: string }> }.
 */
function validarDadosVoluntario(dados = {}) {
  const erros = [];

  // 1. Nome completo: obrigatório, mínimo 3 caracteres, sem números
  if (!textoPreenchido(dados.nomeCompleto)) {
    erros.push({ campo: 'nomeCompleto', mensagem: 'Nome completo é obrigatório.' });
  } else {
    const nome = dados.nomeCompleto.trim();
    if (nome.length < 3) {
      erros.push({ campo: 'nomeCompleto', mensagem: 'Nome completo deve ter pelo menos 3 caracteres.' });
    }
    if (REGEX_CONTEM_NUMERO.test(nome)) {
      erros.push({ campo: 'nomeCompleto', mensagem: 'Nome completo não pode conter números.' });
    }
  }

  // 2. CPF: obrigatório e válido (11 dígitos, sem repetição, dígitos verificadores)
  if (!textoPreenchido(dados.cpf)) {
    erros.push({ campo: 'cpf', mensagem: 'CPF é obrigatório.' });
  } else if (!cpfValido(normalizarCpf(dados.cpf))) {
    erros.push({ campo: 'cpf', mensagem: 'CPF inválido.' });
  }

  // 3. E-mail: obrigatório e formato válido
  if (!textoPreenchido(dados.email)) {
    erros.push({ campo: 'email', mensagem: 'E-mail é obrigatório.' });
  } else if (!REGEX_EMAIL.test(dados.email.trim())) {
    erros.push({ campo: 'email', mensagem: 'E-mail inválido.' });
  }

  // 4. Telefone: obrigatório, com DDD (10 ou 11 dígitos)
  if (!textoPreenchido(dados.telefone)) {
    erros.push({ campo: 'telefone', mensagem: 'Telefone/WhatsApp é obrigatório.' });
  } else {
    const digitosTel = normalizarTelefone(dados.telefone);
    if (digitosTel.length < 10 || digitosTel.length > 11) {
      erros.push({ campo: 'telefone', mensagem: 'Telefone deve conter DDD e 10 ou 11 dígitos.' });
    }
  }

  // 5. Disponibilidade: obrigatória
  if (!textoPreenchido(dados.disponibilidade)) {
    erros.push({ campo: 'disponibilidade', mensagem: 'Disponibilidade de horário é obrigatória.' });
  }

  // 6. Área de atuação: obrigatória
  if (!textoPreenchido(dados.areaAtuacao)) {
    erros.push({ campo: 'areaAtuacao', mensagem: 'Área de atuação é obrigatória.' });
  }

  return {
    valido: erros.length === 0,
    erros,
  };
}

function validarStatusVoluntario(status) {
  const statusPermitidos = Object.keys(STATUS_VOLUNTARIO);
  if (!status || !statusPermitidos.includes(status)) {
    return {
      valido: false,
      erros: [{ campo: 'status', mensagem: `Status inválido. Valores aceitos: ${statusPermitidos.join(', ')}.` }],
    };
  }
  return { valido: true, erros: [] };
}

module.exports = {
  validarDadosVoluntario,
  validarStatusVoluntario,
  normalizarTelefone,
};