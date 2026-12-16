// Autenticação e UC-01 (voluntários) contra a API e o banco de testes.
const { api, sequelize, obterToken, limparDados, dadosVoluntario } = require('./helpers');
const { ADMIN_TESTE } = require('../setup/banco');

let token;

beforeAll(async () => {
  await limparDados();
  token = await obterToken();
});

afterAll(() => sequelize.close());

describe('autenticação', () => {
  test('login correto devolve token e dados do gestor, sem a senha', async () => {
    const res = await api().post('/api/auth/login').send({ email: ADMIN_TESTE.email, senha: ADMIN_TESTE.senha });
    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.gestor).toEqual({ id: expect.any(Number), nome: ADMIN_TESTE.nome, email: ADMIN_TESTE.email });
  });

  test('senha errada devolve 401 com mensagem genérica', async () => {
    const res = await api().post('/api/auth/login').send({ email: ADMIN_TESTE.email, senha: 'senha-errada' });
    expect(res.status).toBe(401);
    expect(res.body.erro.mensagem).toBe('E-mail ou senha inválidos.');
  });

  test('rota protegida sem token devolve 401', async () => {
    const res = await api().get('/api/voluntarios');
    expect(res.status).toBe(401);
    expect(res.body.erro.codigo).toEqual(expect.any(String));
  });

  test('token inválido devolve 401', async () => {
    const res = await api().get('/api/voluntarios').set('Authorization', 'Bearer token-falso');
    expect(res.status).toBe(401);
  });
});

describe('UC-01: voluntários', () => {
  const auth = () => ({ Authorization: `Bearer ${token}` });
  let cpfCadastrado;

  test('cadastro válido devolve 201 com status ATIVO', async () => {
    const dados = dadosVoluntario({ nomeCompleto: 'Ana Lima', cpf: '529.982.247-25' });
    const res = await api().post('/api/voluntarios').set(auth()).send(dados);
    expect(res.status).toBe(201);
    expect(res.body.voluntario).toMatchObject({ nomeCompleto: 'Ana Lima', cpf: '52998224725', status: 'ATIVO' });
    cpfCadastrado = dados.cpf;
  });

  test('CPF duplicado devolve 409 apontando o campo cpf (FA-01)', async () => {
    const res = await api().post('/api/voluntarios').set(auth()).send(dadosVoluntario({ cpf: cpfCadastrado }));
    expect(res.status).toBe(409);
    expect(res.body.erro.campos).toEqual([{ campo: 'cpf', mensagem: 'Voluntário já possui cadastro.' }]);
  });

  test('campos inválidos devolvem 400 com a lista de campos (FE-01)', async () => {
    const res = await api().post('/api/voluntarios').set(auth()).send({ nomeCompleto: 'X', cpf: '11111111111', email: 'x' });
    expect(res.status).toBe(400);
    expect(res.body.erro.codigo).toBe('VALIDACAO');
    expect(res.body.erro.campos.map((c) => c.campo)).toEqual(expect.arrayContaining(['nomeCompleto', 'cpf', 'email', 'telefone']));
  });

  test('listagem mascara o CPF e inativação preserva o cadastro', async () => {
    const lista = await api().get('/api/voluntarios').set(auth());
    expect(lista.status).toBe(200);
    const ana = lista.body.itens.find((v) => v.nomeCompleto === 'Ana Lima');
    expect(ana.cpf).toBe('529.***.***-25');

    const inativo = await api().patch(`/api/voluntarios/${ana.id}/status`).set(auth()).send({ status: 'INATIVO' });
    expect(inativo.status).toBe(200);
    expect(inativo.body.voluntario.status).toBe('INATIVO');

    const ativos = await api().get('/api/voluntarios').set(auth());
    expect(ativos.body.itens.some((v) => v.id === ana.id)).toBe(false);
    const todos = await api().get('/api/voluntarios?status=TODOS').set(auth());
    expect(todos.body.itens.some((v) => v.id === ana.id)).toBe(true);
  });
});
