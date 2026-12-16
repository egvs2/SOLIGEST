// UC-01: regras de CPF e validação do cadastro de voluntário.
const { cpfValido, normalizarCpf, mascararCpf } = require('../../src/utils/cpf');
const { validarDadosVoluntario, validarStatusVoluntario } = require('../../src/validators/voluntarioValidator');

const VALIDO = {
  nomeCompleto: 'Maria das Dores',
  cpf: '529.982.247-25',
  email: 'maria@exemplo.com',
  telefone: '(82) 99999-0000',
  disponibilidade: 'Segunda, manhã',
  areaAtuacao: 'Psicologia',
};

function camposComErro(dados) {
  return validarDadosVoluntario(dados).erros.map((e) => e.campo);
}

describe('CPF', () => {
  test('aceita CPF válido, com ou sem máscara', () => {
    expect(cpfValido('52998224725')).toBe(true);
    expect(cpfValido('529.982.247-25')).toBe(true);
  });

  test('recusa dígito verificador errado', () => {
    expect(cpfValido('52998224724')).toBe(false);
    expect(cpfValido('52998224735')).toBe(false);
  });

  test('recusa sequência repetida', () => {
    ['00000000000', '11111111111', '99999999999'].forEach((cpf) => expect(cpfValido(cpf)).toBe(false));
  });

  test('recusa tamanho errado e valores vazios', () => {
    expect(cpfValido('5299822472')).toBe(false);
    expect(cpfValido('')).toBe(false);
    expect(cpfValido(null)).toBe(false);
  });

  test('normaliza e mascara', () => {
    expect(normalizarCpf('529.982.247-25')).toBe('52998224725');
    expect(mascararCpf('52998224725')).toBe('529.***.***-25');
  });
});

describe('validarDadosVoluntario', () => {
  test('dados completos e corretos passam', () => {
    expect(validarDadosVoluntario(VALIDO)).toEqual({ valido: true, erros: [] });
  });

  test.each([
    ['sem @', 'maria.exemplo.com'],
    ['sem domínio', 'maria@'],
    ['com espaço', 'maria @exemplo.com'],
  ])('e-mail inválido (%s)', (_, email) => {
    expect(camposComErro({ ...VALIDO, email })).toEqual(['email']);
  });

  test.each([
    ['sem DDD', '99999-0000'],
    ['dígitos demais', '(82) 99999-00001'],
  ])('telefone inválido (%s)', (_, telefone) => {
    expect(camposComErro({ ...VALIDO, telefone })).toEqual(['telefone']);
  });

  test('telefone fixo com DDD (10 dígitos) é aceito', () => {
    expect(camposComErro({ ...VALIDO, telefone: '(82) 3333-4444' })).toEqual([]);
  });

  test('nome com número ou curto demais é recusado', () => {
    expect(camposComErro({ ...VALIDO, nomeCompleto: 'Maria 2' })).toEqual(['nomeCompleto']);
    expect(camposComErro({ ...VALIDO, nomeCompleto: 'Al' })).toEqual(['nomeCompleto']);
  });

  test('devolve a lista com todos os campos inválidos de uma vez (FE-01)', () => {
    const { valido, erros } = validarDadosVoluntario({ nomeCompleto: '', cpf: '123', email: 'x', telefone: '1' });
    expect(valido).toBe(false);
    expect(erros.map((e) => e.campo)).toEqual(['nomeCompleto', 'cpf', 'email', 'telefone', 'disponibilidade', 'areaAtuacao']);
    erros.forEach((e) => expect(e.mensagem).toEqual(expect.any(String)));
  });

  test('status aceita só ATIVO e INATIVO', () => {
    expect(validarStatusVoluntario('ATIVO').valido).toBe(true);
    expect(validarStatusVoluntario('INATIVO').valido).toBe(true);
    expect(validarStatusVoluntario('EXCLUIDO').valido).toBe(false);
  });
});
