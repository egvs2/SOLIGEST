// Doações: validação do registro e do estorno.
const { validarNovaDoacao, validarEstornoDoacao } = require('../../src/validators/doacaoValidator');

const DOACAO = { valor: '150.50', dataDoacao: '2026-01-10', formaPagamento: 'PIX' };
const campos = (dados) => validarNovaDoacao(dados).erros.map((e) => e.campo);

describe('validarNovaDoacao', () => {
  test('doação válida passa, inclusive com vírgula decimal', () => {
    expect(campos(DOACAO)).toEqual([]);
    expect(campos({ ...DOACAO, valor: '150,50' })).toEqual([]);
  });

  test.each(['0', '-10', 'abc', '10.555'])('valor inválido: %p', (valor) => {
    expect(campos({ ...DOACAO, valor })).toEqual(['valor']);
  });

  test('data futura é recusada', () => {
    expect(campos({ ...DOACAO, dataDoacao: '2999-01-01' })).toEqual(['dataDoacao']);
  });

  test('forma de pagamento só PIX, TRANSFERENCIA ou BOLETO', () => {
    expect(campos({ ...DOACAO, formaPagamento: 'transferencia' })).toEqual([]);
    expect(campos({ ...DOACAO, formaPagamento: 'DINHEIRO' })).toEqual(['formaPagamento']);
  });
});

describe('validarEstornoDoacao', () => {
  test('exige status ESTORNADA e motivo', () => {
    expect(validarEstornoDoacao({ status: 'ESTORNADA', motivoEstorno: 'Duplicada' }).valido).toBe(true);
    expect(validarEstornoDoacao({ status: 'ESTORNADA' }).erros.map((e) => e.campo)).toEqual(['motivoEstorno']);
    expect(validarEstornoDoacao({ status: 'CANCELADA', motivoEstorno: 'x' }).erros.map((e) => e.campo)).toEqual(['status']);
  });
});
