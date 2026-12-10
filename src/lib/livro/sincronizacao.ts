import { db } from '@/lib/db'
import { nuvemshopConfigurado } from '@/lib/env'
import { chaveDaVenda, contaComoVenda } from './contagem'
import { lerPedidos, lerProduto } from './nuvemshop/api'
import type { PedidoDaLoja } from './nuvemshop/leitura'

/**
 * Sincronização da Iniciativa do Livro com a Nuvemshop.
 *
 * Não é fila de escrita como a do Tiny: a loja aqui só é lida, então o desenho
 * é cursor + upsert. A loja é a fonte da venda; `VendaDoLivro` é espelho, e
 * nada nele é apagado: situação nova sobrescreve a antiga.
 */

/**
 * A janela volta 48 h além do cursor de propósito: cancelamento e estorno
 * mexem no `updated_at` do pedido, e um minuto perdido entre duas rodadas
 * deixaria uma venda cancelada contando para sempre.
 */
export const JANELA_DE_RELEITURA_MS = 48 * 60 * 60 * 1000

export type Resumo = {
  ok: boolean
  /** Linhas do livro lidas na loja nesta rodada. */
  lidas: number
  completou: boolean
  mensagem: string
}

/** Uma linha do espelho, pronta para gravar. */
export type LinhaDoEspelho = {
  chave: string
  pedidoId: string
  itemId: string
  numero: number
  produtoDaLoja: string
  varianteDaLoja: string | null
  sku: string | null
  quantidade: number
  situacao: string
  pagamento: string
  conta: boolean
  criadoNaLojaEm: Date
  pagoEm: Date | null
  atualizadoNaLojaEm: Date
}

/**
 * As linhas que trazem o livro. Filtra pelo produto, nunca pelo SKU: o da HQ
 * está em branco na loja, e um filtro por SKU contaria zero sem ninguém ver.
 */
export function linhasDoEspelho(
  pedidos: PedidoDaLoja[],
  produtosDaLoja: readonly string[],
): LinhaDoEspelho[] {
  const doLivro = new Set(produtosDaLoja)
  return pedidos.flatMap((p) =>
    p.linhas
      .filter((l) => doLivro.has(l.produtoId) && l.quantidade > 0)
      .map((l) => ({
        chave: chaveDaVenda(p.id, l.id),
        pedidoId: p.id,
        itemId: l.id,
        numero: p.numero,
        produtoDaLoja: l.produtoId,
        varianteDaLoja: l.varianteId,
        sku: l.sku,
        quantidade: l.quantidade,
        situacao: p.situacao,
        pagamento: p.pagamento,
        conta: contaComoVenda({ situacao: p.situacao, pagamento: p.pagamento }),
        criadoNaLojaEm: p.criadoEm,
        pagoEm: p.pagoEm,
        atualizadoNaLojaEm: p.atualizadoEm,
      })),
  )
}

/** O que a sincronização precisa do banco. Trocado por um falso nos testes. */
export type RepositorioDoLivro = {
  lerConfiguracao(): Promise<{ produtosDaLoja: string[]; sincronizadoAte: Date | null }>
  /** Upsert pela chave; a versão mais velha da loja não sobrescreve a mais nova. */
  gravarVendas(linhas: LinhaDoEspelho[]): Promise<void>
  gravarCursor(ate: Date | null): Promise<void>
  gravarEstoque(estoque: number | null, lidoEm: Date): Promise<void>
}

export type Dependencias = {
  repositorio: RepositorioDoLivro
  lerPedidos: typeof lerPedidos
  lerProduto: typeof lerProduto
  configurado: boolean
}

const NAO_CONFIGURADA: Resumo = {
  ok: false,
  lidas: 0,
  completou: false,
  mensagem: 'A Nuvemshop não está configurada: faltam NUVEMSHOP_ACCESS_TOKEN e NUVEMSHOP_STORE_ID.',
}

const mensagemDoErro = (e: unknown) =>
  e instanceof Error ? e.message : 'Não foi possível ler a Nuvemshop.'

/** Traz os pedidos alterados desde o cursor e reescreve o espelho. */
export async function sincronizarVendas(
  opcoes: { prazoMs: number },
  deps: Dependencias = padrao(),
): Promise<Resumo> {
  if (!deps.configurado) return NAO_CONFIGURADA
  try {
    const config = await deps.repositorio.lerConfiguracao()
    const desde = config.sincronizadoAte
      ? new Date(config.sincronizadoAte.getTime() - JANELA_DE_RELEITURA_MS)
      : undefined

    const { pedidos, completou, ate } = await deps.lerPedidos({ desde, prazoMs: opcoes.prazoMs })
    const linhas = linhasDoEspelho(pedidos, config.produtosDaLoja)
    // O que foi lido grava mesmo sem completar: o upsert torna a releitura inofensiva.
    await deps.repositorio.gravarVendas(linhas)

    // O cursor só avança quando a leitura foi até a última página.
    if (completou) {
      const novo =
        config.sincronizadoAte && config.sincronizadoAte > ate ? config.sincronizadoAte : ate
      await deps.repositorio.gravarCursor(novo)
    }

    return {
      ok: true,
      lidas: linhas.length,
      completou,
      mensagem: completou
        ? `${linhas.length} ${linhas.length === 1 ? 'linha lida' : 'linhas lidas'} na loja.`
        : 'O prazo acabou antes da última página; a próxima rodada continua de onde parou.',
    }
  } catch (e) {
    return { ok: false, lidas: 0, completou: false, mensagem: mensagemDoErro(e) }
  }
}

/** Lê o estoque das variantes e grava o snapshot na configuração. */
export async function sincronizarEstoque(deps: Dependencias = padrao()): Promise<Resumo> {
  if (!deps.configurado) return NAO_CONFIGURADA
  try {
    const { produtosDaLoja } = await deps.repositorio.lerConfiguracao()
    const produtos = await Promise.all(produtosDaLoja.map((id) => deps.lerProduto(id)))
    // Um produto sem controle de estoque torna o total infinito.
    const estoque = produtos.some((p) => p.estoque === null)
      ? null
      : produtos.reduce((soma, p) => soma + (p.estoque ?? 0), 0)
    await deps.repositorio.gravarEstoque(estoque, new Date())
    return {
      ok: true,
      lidas: produtos.length,
      completou: true,
      mensagem: estoque === null ? 'Sem controle de estoque na loja.' : `${estoque} em estoque.`,
    }
  } catch (e) {
    return { ok: false, lidas: 0, completou: false, mensagem: mensagemDoErro(e) }
  }
}

/** Zera o cursor: a próxima rodada relê a loja inteira. Conserto, não rotina. */
export async function resincronizarTudo(deps: Dependencias = padrao()): Promise<void> {
  await deps.repositorio.gravarCursor(null)
}

// ---------------------------------------------------------------------------
// O banco de verdade
// ---------------------------------------------------------------------------

/** A linha única da configuração, criada com o padrão se ainda não existir. */
export async function configuracaoDoLivro() {
  return db.configuracaoDoLivro.upsert({
    where: { id: 'unica' },
    create: { id: 'unica', produtosDaLoja: ['377069238'] },
    update: {},
  })
}

const repositorioPrisma: RepositorioDoLivro = {
  async lerConfiguracao() {
    const c = await configuracaoDoLivro()
    return { produtosDaLoja: c.produtosDaLoja, sincronizadoAte: c.sincronizadoAte }
  },

  async gravarVendas(linhas) {
    if (linhas.length === 0) return
    const existentes = new Map(
      (
        await db.vendaDoLivro.findMany({
          where: { chave: { in: linhas.map((l) => l.chave) } },
          select: { chave: true, atualizadoNaLojaEm: true },
        })
      ).map((v) => [v.chave, v.atualizadoNaLojaEm]),
    )
    const agora = new Date()
    const novas = linhas.filter((l) => !existentes.has(l.chave))
    const mudadas = linhas.filter((l) => {
      const antes = existentes.get(l.chave)
      return antes !== undefined && l.atualizadoNaLojaEm >= antes
    })
    await db.$transaction([
      db.vendaDoLivro.createMany({
        data: novas.map((l) => ({ ...l, sincronizadoEm: agora })),
        skipDuplicates: true,
      }),
      ...mudadas.map(({ chave, ...resto }) =>
        db.vendaDoLivro.update({ where: { chave }, data: { ...resto, sincronizadoEm: agora } }),
      ),
    ])
  },

  async gravarCursor(ate) {
    await configuracaoDoLivro()
    await db.configuracaoDoLivro.update({ where: { id: 'unica' }, data: { sincronizadoAte: ate } })
  },

  async gravarEstoque(estoque, lidoEm) {
    await configuracaoDoLivro()
    await db.configuracaoDoLivro.update({
      where: { id: 'unica' },
      data: { estoqueNaLoja: estoque, estoqueLidoEm: lidoEm },
    })
  },
}

function padrao(): Dependencias {
  return {
    repositorio: repositorioPrisma,
    lerPedidos,
    lerProduto,
    configurado: nuvemshopConfigurado,
  }
}
