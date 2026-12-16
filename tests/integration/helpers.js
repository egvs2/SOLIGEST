// Apoio aos testes de integração: a aplicação, o login e montagem de dados.
const request = require('supertest');
const app = require('../../src/app');
const { sequelize } = require('../../src/config/database');
require('../../src/models');
const { ADMIN_TESTE, limparDados } = require('../setup/banco');
const { hojeIso, somarDias } = require('../../src/utils/data');
const { diaDaSemana } = require('../../src/utils/agenda');

const api = () => request(app);

async function obterToken() {
  const res = await api().post('/api/auth/login').send({ email: ADMIN_TESTE.email, senha: ADMIN_TESTE.senha });
  if (res.status !== 200) throw new Error(`Login de teste falhou: ${res.status}`);
  return res.body.token;
}

// Próximo dia útil a pelo menos "minimo" dias de hoje (para agendar sem cair no passado).
function proximoDiaUtil(minimo = 2) {
  let data = somarDias(hojeIso(), minimo);
  while ([0, 6].includes(diaDaSemana(data))) data = somarDias(data, 1);
  return data;
}

let contadorCpf = 0;
// CPF válido diferente a cada chamada.
function gerarCpf() {
  contadorCpf += 1;
  const base = String(100000000 + contadorCpf * 7919).slice(0, 9);
  const dv = (s) => {
    const soma = s.split('').reduce((acc, d, i) => acc + Number(d) * (s.length + 1 - i), 0);
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };
  const d1 = dv(base);
  return `${base}${d1}${dv(`${base}${d1}`)}`;
}

function dadosVoluntario(extra = {}) {
  return {
    nomeCompleto: 'Voluntário de Teste',
    cpf: gerarCpf(),
    email: 'voluntario@teste.com',
    telefone: '82999990000',
    disponibilidade: 'Manhãs',
    areaAtuacao: 'Assistência Social',
    ...extra,
  };
}

async function criarVoluntario(token, extra = {}) {
  const res = await api().post('/api/voluntarios').set('Authorization', `Bearer ${token}`).send(dadosVoluntario(extra));
  if (res.status !== 201) throw new Error(`Falha ao criar voluntário: ${JSON.stringify(res.body)}`);
  return res.body.voluntario;
}

module.exports = {
  api, sequelize, obterToken, limparDados, proximoDiaUtil, gerarCpf, dadosVoluntario, criarVoluntario, hojeIso, somarDias,
};
