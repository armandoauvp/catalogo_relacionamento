/**
 * Erros da API da Nuvemshop, com a mensagem que a tela mostra a quem gerencia.
 */

export class ErroDaNuvemshop extends Error {
  constructor(
    mensagem: string,
    /** Status HTTP; nulo quando a loja nem respondeu. */
    readonly status: number | null,
  ) {
    super(mensagem)
    this.name = 'ErroDaNuvemshop'
  }
}

/**
 * O que cada status quer dizer aqui. O 400 vem primeiro porque é o que mais
 * engana: sem User-Agent com contato, a Nuvemshop responde 400, e não 401.
 */
export function mensagemDoStatus(status: number): string {
  if (status === 400) {
    return 'A Nuvemshop recusou a chamada (400). Confira o NUVEMSHOP_USER_AGENT: ele precisa ter nome e contato.'
  }
  if (status === 401) {
    return 'A Nuvemshop não aceitou o token (401). Confira o NUVEMSHOP_ACCESS_TOKEN; token antigo usa outro esquema de autenticação.'
  }
  if (status === 403) return 'O token não tem permissão de leitura de pedidos e produtos (403).'
  if (status === 404)
    return 'A loja ou o produto não foi encontrado (404). Confira o NUVEMSHOP_STORE_ID.'
  if (status === 429) return 'A Nuvemshop pediu para esperar (429). A próxima rodada continua.'
  if (status >= 500)
    return `A Nuvemshop está com problema (HTTP ${status}). A próxima rodada tenta de novo.`
  return `A Nuvemshop respondeu HTTP ${status}.`
}

/** Rede, limite e falha da loja passam sozinhos; token e loja errados, não. */
export function ehTemporario(erro: unknown): boolean {
  if (!(erro instanceof ErroDaNuvemshop)) return true
  return erro.status === null || erro.status === 429 || erro.status >= 500
}
