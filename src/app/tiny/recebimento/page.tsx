import type { Route } from 'next'
import { PackageCheck } from 'lucide-react'
import { exigirPermissao } from '@/lib/auth-guards'
import { chegaSemConferirSku } from '@/lib/permissions'
import {
  aplicarConferenciaDoTiny,
  diasDesde,
  entraNaAba,
  pedidosACaminho,
  skusParaConferir,
  type AbaDoRecebimento,
} from '@/lib/expedicao'
import { skusRecusadosPeloTiny } from '@/lib/tiny/conferencia-do-recebimento'
import { LinkDeFiltro } from '@/components/filtro-sem-piscar'
import { CabecalhoDaPagina, EstadoVazio } from '@/components/pagina'
import { cn } from '@/lib/utils'
import { CartaoDoPedido } from './pedido'

/**
 * Recebimento: o que o Financeiro comprou e ainda não chegou, um pedido por
 * cartão, com o SKU de cada item e o "Chegou".
 *
 * Mora no Tiny, e não na Expedição, porque é a entrada no estoque de lá: o
 * "Chegou" confere o SKU no Tiny e lança a entrada. A Expedição fica só com o
 * que está pronto para separar (João e Murilo, 10/12/2026). Quem confirma
 * chegada sem operar o Tiny, como o Admin de Relacionamento, vê só esta aba.
 *
 * As abas separam o que preencher (falta SKU) do que conferir (o SKU veio
 * sozinho do cadastro do presente), como pediu a Maria em 18/12/2026.
 */
const ABAS: { aba: AbaDoRecebimento; rotulo: string }[] = [
  { aba: 'todos', rotulo: 'Todos' },
  { aba: 'falta', rotulo: 'Falta SKU' },
  { aba: 'cadastro', rotulo: 'SKU automático' },
]

export default async function RecebimentoPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const usuario = await exigirPermissao('expedicao.receberItem')
  const semConferirSku = chegaSemConferirSku(usuario.email)
  const params = await searchParams
  const aba: AbaDoRecebimento =
    params.aba === 'falta' || params.aba === 'cadastro' ? params.aba : 'todos'
  // O SKU do cadastro que o Tiny não tem volta a faltar, em vez de passar por certo.
  const lidos = await pedidosACaminho()
  const pedidos = aplicarConferenciaDoTiny(
    lidos,
    await skusRecusadosPeloTiny(skusParaConferir(lidos)),
  )
  const agora = new Date()

  const quantos = (a: AbaDoRecebimento) =>
    pedidos.reduce((n, p) => n + p.itens.filter((i) => entraNaAba(i, a)).length, 0)
  const naAba = pedidos.filter((p) => p.itens.some((i) => entraNaAba(i, aba)))

  return (
    <>
      <CabecalhoDaPagina
        titulo="Recebimento"
        descricao="Cada pedido que o Financeiro comprou e ainda não chegou, com o SKU de cada item. Preencha o que falta, confira o que veio do cadastro e, com o item na mão, clique em Chegou: ele entra no estoque do Tiny e, quando chega o último item, o pedido vai para a Expedição."
      />

      {pedidos.length === 0 ? (
        <EstadoVazio
          titulo="Nada a caminho"
          descricao="Os pedidos aparecem aqui quando o Financeiro marca a compra. O item de estoque não passa por aqui: já está na prateleira."
        />
      ) : (
        <>
          <nav aria-label="Abas do recebimento" className="mb-4 flex flex-wrap gap-2">
            {ABAS.map(({ aba: a, rotulo }) => {
              const ligada = a === aba
              return (
                <LinkDeFiltro
                  key={a}
                  href={
                    (a === 'todos' ? '/tiny/recebimento' : `/tiny/recebimento?aba=${a}`) as Route
                  }
                  aria-current={ligada ? 'page' : undefined}
                  className={cn(
                    'inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors',
                    ligada
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-input bg-background hover:bg-accent',
                  )}
                >
                  {rotulo}
                  <span
                    className={cn(
                      'tabular-nums',
                      ligada ? 'text-primary-foreground/80' : 'text-muted-foreground',
                      a === 'falta' && !ligada && quantos('falta') > 0 && 'text-destructive',
                    )}
                  >
                    {quantos(a)}
                  </span>
                </LinkDeFiltro>
              )
            })}
          </nav>

          <p className="text-muted-foreground mb-4 flex items-center gap-2 text-sm">
            <PackageCheck className="size-4" aria-hidden="true" />
            <span className="tabular-nums">
              {naAba.length} {naAba.length === 1 ? 'pedido' : 'pedidos'}
              {aba === 'falta'
                ? ' com item sem SKU'
                : aba === 'cadastro'
                  ? ' com SKU vindo do cadastro, para conferir'
                  : ' a caminho'}
            </span>
          </p>

          {naAba.length === 0 ? (
            <EstadoVazio
              titulo={aba === 'falta' ? 'Nenhum SKU faltando' : 'Nada para conferir'}
              descricao={
                aba === 'falta'
                  ? 'Todo item a caminho já tem SKU.'
                  : 'Nenhum item a caminho usa o SKU do cadastro.'
              }
            />
          ) : (
            <div className="space-y-4" data-tour="recebimento">
              {naAba.map((pedido) => (
                <CartaoDoPedido
                  key={pedido.solicitacaoId}
                  pedido={pedido}
                  aba={aba}
                  dias={diasDesde(pedido.compradoEm, agora)}
                  semConferirSku={semConferirSku}
                />
              ))}
            </div>
          )}
        </>
      )}
    </>
  )
}
