// Apoio aos testes E2E: limpeza do banco, login pronto e criação de dados pela API.
import { test as base, expect } from '@playwright/test';
import { createRequire } from 'node:module';
import { API_URL } from '../playwright.config.js';

const require = createRequire(import.meta.url);
const { ADMIN_TESTE, limparDados } = require('../../tests/setup/banco.js');

export { expect, ADMIN_TESTE, API_URL };

export const test = base.extend({
  // Cada teste começa com as tabelas de negócio vazias (o gestor de testes continua).
  bancoLimpo: [async ({}, use) => { await limparDados(); await use(); }, { auto: true }],

  // Token do gestor de testes, obtido direto na API.
  token: async ({ request }, use) => {
    const res = await request.post(`${API_URL}/auth/login`, { data: { email: ADMIN_TESTE.email, senha: ADMIN_TESTE.senha } });
    expect(res.status()).toBe(200);
    await use((await res.json()).token);
  },

  // Página já autenticada: grava a sessão no localStorage antes de o app carregar.
  logado: async ({ page, request }, use) => {
    const res = await request.post(`${API_URL}/auth/login`, { data: { email: ADMIN_TESTE.email, senha: ADMIN_TESTE.senha } });
    const { token, gestor } = await res.json();
    await page.addInitScript(([t, g]) => {
      localStorage.setItem('soligest_token', t);
      localStorage.setItem('soligest_user', g);
    }, [token, JSON.stringify(gestor)]);
    await use(page);
  },
});

let contadorCpf = 0;
// CPF válido e diferente a cada chamada.
export function gerarCpf() {
  contadorCpf += 1;
  const base9 = String(200000000 + contadorCpf * 7919 + Date.now() % 1000).slice(0, 9);
  const dv = (s) => {
    const soma = s.split('').reduce((acc, d, i) => acc + Number(d) * (s.length + 1 - i), 0);
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };
  const d1 = dv(base9);
  return `${base9}${d1}${dv(`${base9}${d1}`)}`;
}

export async function criarVoluntario(request, token, extra = {}) {
  const res = await request.post(`${API_URL}/voluntarios`, {
    headers: { Authorization: `Bearer ${token}` },
    data: {
      nomeCompleto: 'Voluntária da Agenda',
      cpf: gerarCpf(),
      email: 'agenda@teste.com',
      telefone: '82999990000',
      disponibilidade: 'Manhãs',
      areaAtuacao: 'Assistência Social',
      ...extra,
    },
  });
  expect(res.status(), await res.text()).toBe(201);
  return (await res.json()).voluntario;
}

// Data local AAAA-MM-DD do próximo dia útil a pelo menos "minimo" dias de hoje.
export function proximoDiaUtil(minimo = 2) {
  const d = new Date();
  d.setDate(d.getDate() + minimo);
  while ([0, 6].includes(d.getDay())) d.setDate(d.getDate() + 1);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
