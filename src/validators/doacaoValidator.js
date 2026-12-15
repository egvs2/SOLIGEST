const { FORMAS_PAGAMENTO } = require('../constants/doacao');

const REGEX_DATA_ISO = /^\d{4}-\d{2}-\d{2}$/;
const REGEX_DUAS_CASAS = /^\d+(\.\d{1,2})?$/;

function textoPreenchido(valor) {
  return typeof valor === 'string' && valor.trim().length > 0;
}

function dataAtualIsoLocal() {
  const agora = new Date();
  const ano = agora.getFullYear();
  const mes = String(agora.getMonth() + 1).padStart(2, '0');
  const dia = String(agora.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

function validarNovaDoacao(dados = {}) {
  const erros = [];

  // 1. Valor: obrigatório, numérico, > 0 e até 2 casas decimais
  if (dados.valor === undefined || dados.valor === null || dados.valor === '') {
    erros.push({ campo: 'valor', mensagem: 'Valor da doação é obrigatório.' });
  } else {
    const valorNormalizado = String(dados.valor).trim().replace(',', '.');
    const numero = Number(valorNormalizado);
    if (!Number.isFinite(numero) || numero <= 0) {
      erros.push({ campo: 'valor', mensagem: 'Valor deve ser maior que zero.' });
    } else if (!REGEX_DUAS_CASAS.test(valorNormalizado)) {
      erros.push({ campo: 'valor', mensagem: 'Valor deve ter no máximo duas casas decimais.' });
    }
  }

  // 2. Data da doação: obrigatória, válida e não futura
  if (!textoPreenchido(dados.dataDoacao)) {
    erros.push({ campo: 'dataDoacao', mensagem: 'Data da doação é obrigatória.' });
  } else {
    const dataStr = dados.dataDoacao.trim();
    const dataObj = new Date(`${dataStr}T00:00:00Z`);
    if (!REGEX_DATA_ISO.test(dataStr) || Number.isNaN(dataObj.getTime())) {
      erros.push({ campo: 'dataDoacao', mensagem: 'Data da doação inválida (use AAAA-MM-DD).' });
    } else if (dataStr > dataAtualIsoLocal()) {
      erros.push({ campo: 'dataDoacao', mensagem: 'Data da doação não pode ser futura.' });
    }
  }

  // 3. Forma de pagamento: obrigatória e restrita a PIX, TRANSFERENCIA ou BOLETO
  const formasPermitidas = Object.keys(FORMAS_PAGAMENTO);
  if (!textoPreenchido(dados.formaPagamento)) {
    erros.push({ campo: 'formaPagamento', mensagem: 'Forma de pagamento é obrigatória.' });
  } else {
    const forma = dados.formaPagamento.trim().toUpperCase();
    if (!formasPermitidas.includes(forma)) {
      erros.push({
        campo: 'formaPagamento',
        mensagem: `Forma de pagamento inválida. Valores aceitos: ${formasPermitidas.join(', ')}.`,
      });
    }
  }

  return {
    valido: erros.length === 0,
    erros,
  };
}

function validarEstornoDoacao(dados = {}) {
  const erros = [];
  const status = typeof dados.status === 'string' ? dados.status.trim().toUpperCase() : dados.status;

  if (status !== 'ESTORNADA') {
    erros.push({ campo: 'status', mensagem: 'Status inválido. Para estornar, informe status ESTORNADA.' });
  }

  if (!textoPreenchido(dados.motivoEstorno)) {
    erros.push({ campo: 'motivoEstorno', mensagem: 'Informe o motivo do estorno.' });
  }

  return {
    valido: erros.length === 0,
    erros,
  };
}

module.exports = {
  validarNovaDoacao,
  validarEstornoDoacao,
};