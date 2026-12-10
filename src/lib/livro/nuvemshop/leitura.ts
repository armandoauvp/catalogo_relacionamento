/**
 * Tradução das respostas da Nuvemshop para os tipos do módulo do livro.
 *
 * Só traduz: nenhuma regra de negócio mora aqui, do mesmo jeito que
 * `tiny/leitura.ts`. O que conta como venda é `livro/contagem.ts`.
 * Formato conferido na documentação da API 2025-03 (docs/17-livro.md).
 */

export type LinhaDoPedido = {
  /** Id da linha, único dentro do pedido. */
  id: string
  produtoId: string
  varianteId: string | null
  sku: string | null
  quantidade: number
}

export type PedidoDaLoja = {
  id: string
  numero: number
  /** "open", "closed", "cancelled". */
  situacao: string
  /** "paid", "pending", "refunded", "partially_refunded"... */
  pagamento: string
  criadoEm: Date
  atualizadoEm: Date
  pagoEm: Date | null
  linhas: LinhaDoPedido[]
}

export type ProdutoDaLoja = {
  id: string
  nome: string
  /** Soma das variantes. Nulo quando alguma não controla estoque: é infinito lá. */
  estoque: number | null
}

type Objeto = Record<string, unknown>

const objeto = (v: unknown): Objeto => (v && typeof v === 'object' ? (v as Objeto) : {})

/** Ids vêm como inteiro; guardamos como texto, que é como a chave os usa. */
const id = (v: unknown): string => (v === null || v === undefined ? '' : String(v))

const textoOuNulo = (v: unknown): string | null =>
  typeof v === 'string' && v.trim() !== '' ? v : null

const inteiro = (v: unknown): number => {
  const n = Number(v)
  return Number.isFinite(n) ? Math.trunc(n) : 0
}

/**
 * Data da loja. O fuso vem sem dois-pontos ("+0000"), que o Zod recusa; aqui
 * ele ganha os dois-pontos antes de virar `Date`, para não depender de o
 * motor aceitar o formato curto.
 */
export function dataDaLoja(v: unknown): Date | null {
  if (typeof v !== 'string' || !v.trim()) return null
  const normalizado = v.trim().replace(/([+-]\d{2})(\d{2})$/, '$1:$2')
  const data = new Date(normalizado)
  return Number.isNaN(data.getTime()) ? null : data
}

function lerLinha(bruta: unknown): LinhaDoPedido {
  const l = objeto(bruta)
  return {
    id: id(l.id),
    produtoId: id(l.product_id),
    varianteId: textoOuNulo(id(l.variant_id)),
    sku: textoOuNulo(l.sku),
    quantidade: inteiro(l.quantity),
  }
}

/** Um pedido, ou nulo quando faltam as datas sem as quais ele não se ordena. */
export function lerPedido(bruto: unknown): PedidoDaLoja | null {
  const p = objeto(bruto)
  const criadoEm = dataDaLoja(p.created_at)
  const atualizadoEm = dataDaLoja(p.updated_at) ?? criadoEm
  if (!id(p.id) || !criadoEm || !atualizadoEm) return null
  return {
    id: id(p.id),
    numero: inteiro(p.number),
    situacao: String(p.status ?? ''),
    pagamento: String(p.payment_status ?? ''),
    criadoEm,
    atualizadoEm,
    pagoEm: dataDaLoja(p.paid_at),
    linhas: Array.isArray(p.products) ? p.products.map(lerLinha) : [],
  }
}

export function lerPaginaDePedidos(json: unknown): PedidoDaLoja[] {
  if (!Array.isArray(json)) return []
  return json.map(lerPedido).filter((p): p is PedidoDaLoja => p !== null)
}

/** `name` é objeto por idioma: o português primeiro, senão o primeiro que houver. */
function nomeDoProduto(nome: unknown): string {
  if (typeof nome === 'string') return nome
  const porIdioma = objeto(nome)
  const pt = textoOuNulo(porIdioma.pt)
  if (pt) return pt
  const primeiro = Object.values(porIdioma).find((v) => textoOuNulo(v))
  return typeof primeiro === 'string' ? primeiro : ''
}

/**
 * O estoque é da variante, não do produto. A soma continua escrita como soma
 * porque a área pode criar outra edição do livro sem avisar ninguém.
 */
export function lerProdutoDaLoja(json: unknown): ProdutoDaLoja {
  const p = objeto(json)
  const variantes = Array.isArray(p.variants) ? p.variants.map(objeto) : []
  const infinito = variantes.some((v) => v.stock_management === false || v.stock === null)
  return {
    id: id(p.id),
    nome: nomeDoProduto(p.name),
    estoque: infinito ? null : variantes.reduce((soma, v) => soma + inteiro(v.stock), 0),
  }
}

/**
 * A próxima página, lida do cabeçalho `Link`. A documentação pede para seguir
 * esse endereço, e não montar o próximo `page` à mão.
 */
export function proximaPagina(link: string | null | undefined): string | null {
  if (!link) return null
  for (const parte of link.split(',')) {
    const m = /<([^>]+)>\s*;(.*)$/.exec(parte.trim())
    if (m && /rel\s*=\s*"?next"?/i.test(m[2]!)) return m[1]!
  }
  return null
}

/** O balde de chamadas, como a resposta o descreve. `resetMs` é até ele esvaziar. */
export function lerLimite(cabecalhos: { get(nome: string): string | null }): {
  restante: number | null
  resetMs: number | null
} {
  const numero = (nome: string) => {
    const v = cabecalhos.get(nome)
    const n = v === null ? NaN : Number(v)
    return Number.isFinite(n) ? n : null
  }
  return { restante: numero('x-rate-limit-remaining'), resetMs: numero('x-rate-limit-reset') }
}
