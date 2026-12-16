// UC-02: máquina de estados e validação da entrada de suprimentos.
const { TRANSICOES_PERMITIDAS, STATUS_SUPRIMENTO } = require('../../src/constants/suprimento');
const { validarEntrada, validarMudancaStatus, validarFiltros } = require('../../src/validators/suprimentoValidator');
const { hojeIso, somarDias } = require('../../src/utils/data');

const TODOS = Object.keys(STATUS_SUPRIMENTO);
const pode = (de, para) => TRANSICOES_PERMITIDAS[de].includes(para);

const ENTRADA = {
  categoria: 'ALIMENTOS',
  descricao: 'Arroz 5 kg',
  quantidade: 10,
  estadoConservacao: 'NOVO',
  dataValidade: somarDias(hojeIso(), 90),
  dataRecebimento: hojeIso(),
  localizacaoEstoque: 'Prateleira A1',
};

const erros = (dados) => validarEntrada(dados).erros.map((e) => e.campo);

describe('máquina de estados do suprimento', () => {
  test.each([
    ['RECEBIDO', 'EM_TRIAGEM'],
    ['EM_TRIAGEM', 'DISPONIVEL'],
    ['EM_TRIAGEM', 'DESCARTADO'],
    ['DISPONIVEL', 'ENTREGUE'],
  ])('permite %s → %s', (de, para) => {
    expect(pode(de, para)).toBe(true);
  });

  test('só essas quatro transições existem', () => {
    const permitidas = TODOS.flatMap((de) => TRANSICOES_PERMITIDAS[de].map((para) => `${de}>${para}`));
    expect(permitidas.sort()).toEqual(['DISPONIVEL>ENTREGUE', 'EM_TRIAGEM>DESCARTADO', 'EM_TRIAGEM>DISPONIVEL', 'RECEBIDO>EM_TRIAGEM']);
  });

  test.each([
    ['RECEBIDO', 'DISPONIVEL', 'pular a triagem'],
    ['RECEBIDO', 'ENTREGUE', 'entregar sem triagem'],
    ['DISPONIVEL', 'RECEBIDO', 'voltar etapa'],
    ['EM_TRIAGEM', 'RECEBIDO', 'voltar etapa'],
  ])('recusa %s → %s (%s)', (de, para) => {
    expect(pode(de, para)).toBe(false);
  });

  test.each(['ENTREGUE', 'DESCARTADO'])('%s é estado final', (estado) => {
    expect(TRANSICOES_PERMITIDAS[estado]).toEqual([]);
  });
});

describe('validarEntrada', () => {
  test('entrada completa passa', () => {
    expect(validarEntrada(ENTRADA)).toEqual({ valido: true, erros: [] });
  });

  test.each([0, -5, '0', 2.5, 'dez'])('quantidade inválida: %p (FE-01)', (quantidade) => {
    expect(erros({ ...ENTRADA, quantidade })).toEqual(['quantidade']);
  });

  test.each([1, '12', 500])('quantidade válida: %p', (quantidade) => {
    expect(erros({ ...ENTRADA, quantidade })).toEqual([]);
  });

  test.each(['ALIMENTOS', 'REMEDIOS'])('validade obrigatória para %s', (categoria) => {
    expect(erros({ ...ENTRADA, categoria, dataValidade: '' })).toEqual(['dataValidade']);
  });

  test.each(['ROUPAS', 'UTENSILIOS'])('validade opcional para %s', (categoria) => {
    expect(erros({ ...ENTRADA, categoria, dataValidade: undefined })).toEqual([]);
  });

  test('recebimento no futuro e data inexistente são recusados', () => {
    expect(erros({ ...ENTRADA, dataRecebimento: somarDias(hojeIso(), 1) })).toEqual(['dataRecebimento']);
    expect(erros({ ...ENTRADA, dataValidade: '2027-02-30' })).toEqual(['dataValidade']);
  });

  test('categoria e conservação aceitam qualquer caixa, mas só valores da lista', () => {
    expect(erros({ ...ENTRADA, categoria: 'alimentos', estadoConservacao: 'bom' })).toEqual([]);
    expect(erros({ ...ENTRADA, categoria: 'MOVEIS' })).toEqual(['categoria']);
  });
});

describe('validarMudancaStatus', () => {
  test('descarte exige o motivo (FA-01)', () => {
    expect(validarMudancaStatus({ status: 'DESCARTADO' }).erros.map((e) => e.campo)).toEqual(['observacao']);
    expect(validarMudancaStatus({ status: 'DESCARTADO', observacao: 'Vencido' }).valido).toBe(true);
  });

  test('outros status não exigem observação', () => {
    expect(validarMudancaStatus({ status: 'EM_TRIAGEM' }).valido).toBe(true);
  });

  test('status fora da lista é recusado', () => {
    expect(validarMudancaStatus({ status: 'PERDIDO' }).valido).toBe(false);
  });
});

describe('validarFiltros', () => {
  test('filtros fora da lista viram erro em vez de lista vazia', () => {
    const r = validarFiltros({ categoria: 'X', status: 'Y', venceEmDias: '-1', ordenarPor: 'nome', ordem: 'cima' });
    expect(r.erros.map((e) => e.campo)).toEqual(['categoria', 'status', 'venceEmDias', 'ordenarPor', 'ordem']);
  });
});
