import { env, nuvemshopConfigurado } from '@/lib/env'
import { ErroDaNuvemshop, mensagemDoStatus } from './erros'
import {
  lerLimite,
  lerPaginaDePedidos,
  lerProdutoDaLoja,
  proximaPagina,
  type PedidoDaLoja,
  type ProdutoDaLoja,
} from './leitura'

/**
 * Cliente da API da Nuvemshop, só de leitura. Roda no servidor: o token vai
 * daqui direto para a loja e nunca ao navegador nem ao banco.
 * Ver docs/17-livro.md e o anexo do plano.
 */

/** Uma chamada presa não pode segurar a sincronização inteira. */
const TEMPO_LIMITE_MS = 20_000

/**
 * Token de "Aplicativo sob medida" usa `Authorization: Bearer`. Os do esquema
 * antigo (v1) usam `Authentication: bearer`: se o token novo der 401, é aqui
 * que se troca, num lugar só.
 */
const ESQUEMA_DE_AUTENTICACAO = { cabecalho: 'Authorization', prefixo: 'Bearer' } as const

/** Balde de 40 chamadas: abaixo disto, espera esvaziar antes da próxima. */
const FOLGA_MINIMA = 5
/** Nunca dorme mais que isto de uma vez, mesmo que o `reset` peça. */
const ESPERA_MAXIMA_MS = 20_000
const TENTATIVAS_NO_429 = 3

const CAMPOS_DO_PEDIDO = 'id,number,status,payment_status,created_at,updated_at,paid_at,products'
const POR_PAGINA = 200

const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms))

function exigirConfiguracao() {
  if (!nuvemshopConfigurado) {
    throw new ErroDaNuvemshop(
      'A Nuvemshop não está configurada: faltam NUVEMSHOP_ACCESS_TOKEN e NUVEMSHOP_STORE_ID.',
      null,
    )
  }
}

const urlDaLoja = (caminho: string) =>
  `${env.NUVEMSHOP_API_BASE_URL.replace(/\/$/, '')}/${env.NUVEMSHOP_STORE_ID}/${caminho}`

/** Quanto ainda dá para esperar sem passar do prazo da rodada. */
type Prazo = { ate: number }

async function chamar(url: string, prazo?: Prazo): Promise<{ json: unknown; resposta: Response }> {
  for (let tentativa = 1; ; tentativa++) {
    let resposta: Response
    try {
      resposta = await fetch(url, {
        headers: {
          [ESQUEMA_DE_AUTENTICACAO.cabecalho]: `${ESQUEMA_DE_AUTENTICACAO.prefixo} ${env.NUVEMSHOP_ACCESS_TOKEN}`,
          'User-Agent': env.NUVEMSHOP_USER_AGENT,
          Accept: 'application/json',
        },
        cache: 'no-store',
        signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
      })
    } catch {
      throw new ErroDaNuvemshop('A Nuvemshop não respondeu a tempo.', null)
    }

    const { restante, resetMs } = lerLimite(resposta.headers)

    if (resposta.status === 429) {
      const espera = Math.min(resetMs ?? 1_000, ESPERA_MAXIMA_MS)
      const cabe = !prazo || Date.now() + espera < prazo.ate
      if (tentativa >= TENTATIVAS_NO_429 || !cabe) {
        throw new ErroDaNuvemshop(mensagemDoStatus(429), 429)
      }
      await esperar(espera)
      continue
    }

    if (!resposta.ok) throw new ErroDaNuvemshop(mensagemDoStatus(resposta.status), resposta.status)

    // Balde quase cheio: espera antes que a próxima chamada vire 429.
    if (restante !== null && restante < FOLGA_MINIMA && resetMs) {
      await esperar(Math.min(resetMs, ESPERA_MAXIMA_MS))
    }

    const json = await resposta.json().catch(() => {
      throw new ErroDaNuvemshop(
        'A Nuvemshop devolveu uma resposta que não é JSON.',
        resposta.status,
      )
    })
    return { json, resposta }
  }
}

/**
 * Pedidos alterados a partir de `desde`, já paginados até o fim.
 *
 * Não filtra por pagamento na chamada: pedido pago e depois estornado sairia
 * do filtro e continuaria contando para sempre. Quem decide é `contaComoVenda`.
 * `completou` falso quer dizer que o prazo acabou antes da última página.
 */
export async function lerPedidos(opcoes: {
  desde?: Date
  prazoMs: number
}): Promise<{ pedidos: PedidoDaLoja[]; completou: boolean; ate: Date }> {
  exigirConfiguracao()
  const inicio = Date.now()
  const prazo = { ate: inicio + opcoes.prazoMs }

  const busca = new URLSearchParams({
    per_page: String(POR_PAGINA),
    page: '1',
    fields: CAMPOS_DO_PEDIDO,
  })
  if (opcoes.desde) busca.set('updated_at_min', opcoes.desde.toISOString())

  const pedidos: PedidoDaLoja[] = []
  let url: string | null = `${urlDaLoja('orders')}?${busca}`
  let completou = true

  while (url) {
    if (Date.now() >= prazo.ate) {
      completou = false
      break
    }
    const { json, resposta } = await chamar(url, prazo)
    pedidos.push(...lerPaginaDePedidos(json))
    url = proximaPagina(resposta.headers.get('link'))
  }

  // Sem pedido na janela, o cursor vai ao instante em que a leitura começou.
  const maisNovo = pedidos.reduce<Date | null>(
    (maior, p) => (!maior || p.atualizadoEm > maior ? p.atualizadoEm : maior),
    null,
  )
  return { pedidos, completou, ate: maisNovo ?? new Date(inicio) }
}

/** Estoque e nome do produto. `null` em estoque é infinito na loja. */
export async function lerProduto(produtoId: string): Promise<ProdutoDaLoja> {
  exigirConfiguracao()
  const { json } = await chamar(
    `${urlDaLoja(`products/${encodeURIComponent(produtoId)}`)}?fields=id,name,variants`,
  )
  return lerProdutoDaLoja(json)
}
