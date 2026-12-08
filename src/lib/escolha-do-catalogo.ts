/**
 * Presentes escolhidos no catálogo para levar à nova solicitação.
 *
 * A escolha vive no `sessionStorage` durante a visita: trocar de categoria ou
 * buscar não a perde, e fechar a aba a esquece. Ela chega à nova solicitação
 * pela URL (`?itens=a,b`), e é o servidor que decide quais ids valem: só os
 * do catálogo ativo entram.
 */

export const CHAVE_DA_ESCOLHA = 'catalogo:escolhidos'
/** Mais que isso não é um presente, é um lote: vai pela Gestão. */
export const MAXIMO_DE_ESCOLHIDOS = 20

/** Ids sem repetição, na ordem em que vieram, até o máximo. */
export function lerEscolhidos(texto: string | null | undefined): string[] {
  if (!texto) return []
  const ids = texto
    .split(',')
    .map((id) => id.trim())
    .filter((id) => /^[\w-]{1,64}$/.test(id))
  return [...new Set(ids)].slice(0, MAXIMO_DE_ESCOLHIDOS)
}

export function hrefDaSolicitacao(ids: readonly string[]): string {
  return ids.length ? `/solicitacoes/nova?itens=${ids.join(',')}` : '/solicitacoes/nova'
}

/** Liga ou desliga um presente da escolha, sem passar do máximo. */
export function alternarEscolhido(ids: readonly string[], id: string): string[] {
  if (ids.includes(id)) return ids.filter((outro) => outro !== id)
  return ids.length >= MAXIMO_DE_ESCOLHIDOS ? [...ids] : [...ids, id]
}

// O armazenamento pode faltar (aba anônima, bloqueio do navegador): sem ele a
// escolha só não sobrevive à troca de tela.
export function escolhidosGuardados(): string[] {
  try {
    return lerEscolhidos(window.sessionStorage.getItem(CHAVE_DA_ESCOLHA))
  } catch {
    return []
  }
}

export function guardarEscolhidos(ids: readonly string[]) {
  try {
    if (ids.length) window.sessionStorage.setItem(CHAVE_DA_ESCOLHA, ids.join(','))
    else window.sessionStorage.removeItem(CHAVE_DA_ESCOLHA)
  } catch {
    // Sem armazenamento, segue só na memória da tela.
  }
}
