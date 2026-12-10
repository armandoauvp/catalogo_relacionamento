import { AlertTriangle } from 'lucide-react'
import type { AlertaDoEstoque } from '@/lib/livro/saldo'
import { cn } from '@/lib/utils'

const livros = (n: number) => `${n.toLocaleString('pt-BR')} ${n === 1 ? 'livro' : 'livros'}`

/**
 * A faixa acima dos números. O compromisso é o mais grave: a doação já
 * prometida não cabe no que a loja tem. O estoque baixo avisa antes.
 */
export function AlertaDoEstoqueFaixa({ alerta }: { alerta: AlertaDoEstoque }) {
  const compromisso = alerta.tipo === 'compromisso'
  return (
    <div
      role="status"
      className={cn(
        'mb-6 flex items-start gap-3 rounded-lg px-4 py-3 text-sm',
        compromisso
          ? 'bg-destructive text-destructive-foreground'
          : 'bg-warning text-warning-foreground',
      )}
    >
      <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <p>
        {compromisso ? (
          <>
            <strong>O estoque não cobre a doação prometida.</strong> Faltam {livros(alerta.faltam)}{' '}
            para doar o que já foi vendido.
          </>
        ) : (
          <>
            <strong>Estoque baixo.</strong> Reservada a doação, sobram {livros(alerta.restam)} na
            loja.
          </>
        )}
      </p>
    </div>
  )
}
