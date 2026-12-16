// frontend/src/utils/erros.js
// A API devolve todo erro no formato { erro: { codigo, mensagem, campos?, detalhes? } },
// em que campos é uma lista [{ campo, mensagem }]. Estas funções transformam isso em algo
// fácil de exibir: uma mensagem geral e um mapa campo → mensagem.

const MENSAGEM_SEM_CONEXAO = 'Não foi possível falar com o servidor. Verifique a conexão e tente novamente.';

function montarErro(status, corpo, padrao) {
  const erro = corpo?.erro;
  if (!erro || typeof erro !== 'object') {
    return { status, codigo: null, mensagem: padrao, campos: {}, detalhes: null };
  }

  // Se o mesmo campo vier com mais de uma mensagem, junta as duas.
  const campos = {};
  (Array.isArray(erro.campos) ? erro.campos : []).forEach(({ campo, mensagem }) => {
    if (!campo) return;
    campos[campo] = campos[campo] ? `${campos[campo]} ${mensagem}` : mensagem;
  });

  return {
    status,
    codigo: erro.codigo || null,
    mensagem: erro.mensagem || padrao,
    campos,
    detalhes: erro.detalhes || null,
  };
}

// Para respostas JSON (o caso comum).
export function lerErro(err, padrao = 'Não foi possível concluir a operação.') {
  if (!err?.response) {
    return { status: null, codigo: null, mensagem: MENSAGEM_SEM_CONEXAO, campos: {}, detalhes: null };
  }
  return montarErro(err.response.status, err.response.data, padrao);
}

// Para downloads (responseType: 'blob'): o corpo do erro chega como Blob e precisa ser lido.
export async function lerErroDownload(err, padrao = 'Não foi possível baixar o arquivo.') {
  if (!err?.response) return lerErro(err, padrao);
  const { data, status } = err.response;
  if (data instanceof Blob) {
    try {
      return montarErro(status, JSON.parse(await data.text()), padrao);
    } catch {
      return montarErro(status, null, padrao);
    }
  }
  return montarErro(status, data, padrao);
}
