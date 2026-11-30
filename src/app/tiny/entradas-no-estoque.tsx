import type { EntradaEstoqueTiny } from '@prisma/client'
import { Badge } from '@/components/ui/badge'
import { formatarDataHora } from '@/lib/datas'
import { BotaoReenviar } from './acoes-da-fila'

type Entrada = Pick<
  EntradaEstoqueTiny,
  | 'id'
  | 'origem'
  | 'sku'
  | 'descricao'
  | 'quantidade'
  | 'observacao'
  | 'envio'
  | 'erro'
  | 'saldoDepois'
  | 'criadoEm'
>

const SELO: Record<
  EntradaEstoqueTiny['envio'],
  { texto: string; variant: 'muted' | 'info' | 'success' | 'error' }
> = {
  pendente: { texto: 'Na fila', variant: 'muted' },
  processando: { texto: 'Enviando', variant: 'info' },
  enviado: { texto: 'Lançada', variant: 'success' },
  falhou: { texto: 'Parada', variant: 'error' },
  cancelado: { texto: 'Cancelada', variant: 'muted' },
}

/** As entradas no estoque do Tiny, com o que parou e o botão de reenviar. */
export function EntradasNoEstoque({
  entradas,
  podeReenviar,
  comProduto = true,
}: {
  entradas: readonly Entrada[]
  podeReenviar: boolean
  /** Na tela de um produto, o nome dele já está no título. */
  comProduto?: boolean
}) {
  if (entradas.length === 0) {
    return <p className="text-muted-foreground text-sm">Nenhuma entrada lançada por aqui ainda.</p>
  }
  return (
    <ul className="divide-y text-sm">
      {entradas.map((e) => {
        const selo = SELO[e.envio]
        return (
          <li key={e.id} className="flex flex-wrap items-start justify-between gap-2 py-2.5">
            <div className="min-w-0">
              <p className="font-medium">
                <span className="tabular-nums">{e.quantidade}×</span>{' '}
                {comProduto ? `${e.descricao} ` : null}
                <span className="text-muted-foreground font-normal">{e.sku}</span>
              </p>
              <p className="text-muted-foreground text-xs">
                {formatarDataHora(e.criadoEm)} ·{' '}
                {e.origem === 'reposicao' && !e.observacao.startsWith('Reposição')
                  ? `Reposição · ${e.observacao}`
                  : e.observacao}
                {e.envio === 'enviado' && e.saldoDepois ? ` · saldo ${e.saldoDepois}` : ''}
              </p>
              {e.erro ? <p className="text-destructive mt-0.5 text-xs">{e.erro}</p> : null}
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={selo.variant}>{selo.texto}</Badge>
              {podeReenviar && e.envio === 'falhou' ? <BotaoReenviar id={e.id} entrada /> : null}
            </div>
          </li>
        )
      })}
    </ul>
  )
}

export const CAMPOS_DA_ENTRADA = {
  id: true,
  origem: true,
  sku: true,
  descricao: true,
  quantidade: true,
  observacao: true,
  envio: true,
  erro: true,
  saldoDepois: true,
  criadoEm: true,
} as const
