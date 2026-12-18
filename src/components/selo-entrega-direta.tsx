import { Truck } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * O pedido que a loja entrega direto ao cliente. Grande de propósito: quem
 * compra precisa informar o endereço do cliente à loja, e não o do estoque
 * (Daniela, 18/12/2026).
 */
export function SeloEntregaDireta({
  compacto = false,
  className,
}: {
  /** Numa linha de tabela: só o selo, sem a explicação. */
  compacto?: boolean
  className?: string
}) {
  if (compacto) {
    return (
      <span
        className={cn(
          'bg-warning text-warning-foreground inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold',
          className,
        )}
      >
        <Truck aria-hidden="true" className="size-3.5" />
        Entrega direta
      </span>
    )
  }
  return (
    <div
      role="note"
      className={cn(
        'bg-warning text-warning-foreground flex items-start gap-3 rounded-lg px-4 py-3',
        className,
      )}
    >
      <Truck aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
      <div>
        <p className="font-display text-base font-semibold">Entrega direta ao cliente</p>
        <p className="text-sm">
          A loja entrega no endereço do cliente, não no estoque. Não passa pela Logística nem pelo
          Tiny.
        </p>
      </div>
    </div>
  )
}

/** Na fila de compras: o selo e o endereço que vai para a loja. */
export function EntregaDiretaNaCompra({ endereco }: { endereco: string }) {
  return (
    <div className="mt-2 space-y-1">
      <SeloEntregaDireta compacto />
      <p className="text-xs">
        <span className="font-medium">Peça à loja para entregar em:</span> {endereco}
      </p>
    </div>
  )
}
