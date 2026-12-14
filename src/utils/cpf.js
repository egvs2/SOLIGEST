// Funções de CPF usadas pelo modelo Voluntario e, na fase 04, pela validação da API.

// Remove pontos, traço e qualquer outro caractere que não seja dígito.
function normalizarCpf(valor) {
  if (valor === null || valor === undefined) return valor;
  return String(valor).replace(/\D/g, '');
}

// Exibe apenas os 3 primeiros e os 2 últimos dígitos (ex.: "123.***.***-45")
function mascararCpf(cpf) {
  const digitos = String(cpf || '').replace(/\D/g, '');
  if (digitos.length !== 11) return '***.***.***-**';
  return `${digitos.slice(0, 3)}.***.***-${digitos.slice(9, 11)}`;
}

// Confere 11 dígitos, rejeita sequências repetidas e valida os dois dígitos verificadores.
function cpfValido(valor) {
  const cpf = normalizarCpf(valor);
  if (!cpf || !/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) return false;

  const digitoVerificador = (base) => {
    const soma = base.split('').reduce((acc, d, i) => acc + Number(d) * (base.length + 1 - i), 0);
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };

  const d1 = digitoVerificador(cpf.slice(0, 9));
  const d2 = digitoVerificador(cpf.slice(0, 10));
  return d1 === Number(cpf[9]) && d2 === Number(cpf[10]);
}

module.exports = { normalizarCpf, cpfValido };
