import { db } from '@/lib/db'
import { tinyLigado } from '@/lib/env'
import { pesquisarProdutos } from './api'
import { CONTA_PADRAO } from './contas'
import { conferirSku } from './skus'

/**
 * Gravação do SKU já conferido no Tiny, no item do pedido. Vale para o
 * "Chegou" da Expedição e para o "Corrigir SKU" da tela do Tiny: os dois
 * acertam o presente do mesmo jeito.
 */

/** O SKU do cadastro existe no Tiny? Sem o Tiny para perguntar, fica como está. */
export async function skuDoCadastroValido(sku: string | null | undefined): Promise<boolean> {
  if (!sku?.trim()) return false
  if (!tinyLigado(CONTA_PADRAO)) return true
  try {
    return conferirSku(sku, await pesquisarProdutos(CONTA_PADRAO, sku)).ok
  } catch {
    return true
  }
}

/**
 * O item guarda o SKU conferido. O presente novo ganha o mesmo SKU e não pede
 * mais, e o cadastrado errado, que o Tiny não tem, é corrigido junto. O SKU
 * que existe lá não é trocado daqui: vale só para este item.
 */
export async function gravarSkuConferido(
  item: { id: string; produtoId: string | null; skuDoProduto: string | null | undefined },
  sku: string,
  nomeNoTiny?: string,
  /** Os outros SKUs do item que junta mais de um produto; ausente, não mexe. */
  extras?: readonly string[],
) {
  await db.solicitacaoItem.update({
    where: { id: item.id },
    data: { skuTiny: sku, ...(extras ? { skusExtrasTiny: [...extras] } : {}) },
  })
  if (item.produtoId && !(await skuDoCadastroValido(item.skuDoProduto))) {
    await db.produto.update({
      where: { id: item.produtoId },
      data: { skuTiny: sku, nomeNoTiny: nomeNoTiny?.slice(0, 200) ?? null },
    })
  }
}
