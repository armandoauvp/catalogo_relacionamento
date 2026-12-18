import { unstable_cache } from 'next/cache'
import { tinyLigado } from '@/lib/env'
import { pesquisarProdutos } from './api'
import { CONTA_PADRAO } from './contas'
import { ErroDoTiny } from './erros'
import { conferirSku } from './skus'

/**
 * Confere no Tiny um SKU do cadastro. Guardado por dez minutos: o Recebimento
 * abre muitas vezes ao dia, e o limite do Tiny é por minuto.
 */
const conferirGuardado = unstable_cache(
  async (sku: string): Promise<string | null> => {
    const r = conferirSku(sku, await pesquisarProdutos(CONTA_PADRAO, sku))
    return r.ok ? null : r.erro
  },
  ['recebimento-sku-no-tiny'],
  { revalidate: 600 },
)

/**
 * Os SKUs que o Tiny recusou, com o motivo. Só leitura. Sem Tiny ligado não há
 * o que conferir; um erro do Tiny (limite, fora do ar) para a conferência, e o
 * que faltou fica como estava, em vez de travar a tela.
 */
export async function skusRecusadosPeloTiny(skus: readonly string[]): Promise<Map<string, string>> {
  const recusados = new Map<string, string>()
  if (!tinyLigado(CONTA_PADRAO)) return recusados
  for (const sku of skus) {
    try {
      const erro = await conferirGuardado(sku)
      if (erro) recusados.set(sku, erro)
    } catch (e) {
      if (e instanceof ErroDoTiny) break
      throw e
    }
  }
  return recusados
}
