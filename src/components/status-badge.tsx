import type { StatusSolicitacao } from '@prisma/client'
import { Badge, type BadgeProps } from '@/components/ui/badge'
import { ROTULO_ENVIADO, ROTULO_STATUS, saiuParaEntrega } from '@/lib/status'
import { cn } from '@/lib/utils'

/**
 * Selo de status, nas cores semânticas do Design System AUVP.
 *
 * Antes usava a paleta crua do Tailwind (`bg-amber-100`), que não passa pelas
 * travas de contraste do DS e não acompanha o tema escuro. Agora cada status
 * mapeia para um token semântico (`success`, `warning`, `info`, `error`),
 * que já vem com o par fundo/texto resolvido nos dois temas.
 *
 * O agrupamento é o que o painel precisa comunicar numa varredura:
 *
 * - cinza    → ainda não começou
 * - âmbar    → parado esperando alguém agir
 * - azul     → em andamento
 * - verde    → terminou bem
 * - vermelho → deu errado (sólido enquanto aberto, vazado quando encerrado)
 *
 * O "Enviado" é azul vazado: ainda em andamento, mas já fora das mãos da
 * área, e diferente do "Organizando envio" numa varredura (Lilian, 08/12/2026).
 */
type Estilo = { variant: BadgeProps['variant']; className?: string }

const ESTILO: Record<StatusSolicitacao, Estilo> = {
  pendente: { variant: 'muted' },
  aguardando_aprovacao: { variant: 'warning' },
  aguardando_compra: { variant: 'warning' },
  comprado: { variant: 'info' },
  organizando_envio: { variant: 'info' },
  entregue: { variant: 'success' },
  // Desfecho ideal: recebe o verde cheio da marca, e não o verde de status.
  cliente_confirmou: { variant: 'default' },
  deu_problema: { variant: 'error' },
  // Vazado: também é desfecho negativo, mas encerrado, não pede ação como
  // "deu problema", que segue aberto.
  devolvido: { variant: 'outline', className: 'border-error text-error' },
  cancelado: { variant: 'outline', className: 'text-muted-foreground' },
}

const ESTILO_ENVIADO: Estilo = { variant: 'outline', className: 'border-info text-info' }

export function StatusBadge({
  status,
  rastreio,
  tinyStatus,
  className,
}: {
  status: StatusSolicitacao
  /** Com eles, o "Organizando envio" que já saiu aparece como "Enviado". */
  rastreio?: string | null
  tinyStatus?: string | null
  className?: string
}) {
  const saiu = saiuParaEntrega({ status, rastreio, tinyStatus })
  const estilo = saiu ? ESTILO_ENVIADO : ESTILO[status]

  return (
    <Badge variant={estilo.variant} className={cn(estilo.className, className)}>
      {saiu ? ROTULO_ENVIADO : ROTULO_STATUS[status]}
    </Badge>
  )
}
