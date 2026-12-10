import { revalidateTag } from 'next/cache'
import { NextResponse } from 'next/server'
import { env, nuvemshopConfigurado } from '@/lib/env'
import { bearerConfere } from '@/lib/segredo'
import { ETIQUETA_DO_PUBLICO } from '@/lib/livro/painel'
import { sincronizarEstoque, sincronizarVendas } from '@/lib/livro/sincronizacao'

/**
 * O agendador da Iniciativa do Livro: traz as vendas e o estoque da Nuvemshop.
 *
 * Chamado pelo GitHub Actions a cada 30 minutos (.github/workflows/livro.yml),
 * com `Authorization: Bearer <CRON_SECRET>`, como a rota do Tiny. Sem o
 * segredo configurado a rota não roda.
 */

export const maxDuration = 60
export const dynamic = 'force-dynamic'

async function rodar(req: Request) {
  if (!env.CRON_SECRET) {
    return NextResponse.json({ erro: 'CRON_SECRET não configurado.' }, { status: 503 })
  }
  if (!bearerConfere(req.headers.get('authorization'), env.CRON_SECRET)) {
    return NextResponse.json({ erro: 'Não autorizado.' }, { status: 401 })
  }
  // Sem a loja configurada não é falha do agendador: ele só não tem o que fazer.
  if (!nuvemshopConfigurado) {
    return NextResponse.json({ ignorado: 'NUVEMSHOP_ACCESS_TOKEN e NUVEMSHOP_STORE_ID ausentes.' })
  }

  // Cabe nos 60 s do Hobby; o que sobrar fica para a próxima chamada.
  const vendas = await sincronizarVendas({ prazoMs: 40_000 })
  const estoque = await sincronizarEstoque()
  revalidateTag(ETIQUETA_DO_PUBLICO)
  return NextResponse.json({ vendas, estoque }, { status: vendas.ok && estoque.ok ? 200 : 502 })
}

export const GET = rodar
export const POST = rodar
