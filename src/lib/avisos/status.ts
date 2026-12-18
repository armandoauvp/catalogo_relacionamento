import type { Prisma, StatusSolicitacao, TomDaNotificacao } from '@prisma/client'
import { ROTULO_STATUS, ehVolta, oQueAconteceAgora } from '@/lib/status'

/**
 * O aviso que o consultor recebe no sininho quando a solicitação dele muda de
 * status (Armando, 18/12/2026): ele acompanha o presente sem abrir a tela.
 * Uma ação vira um aviso, com o status em que o pedido parou: o lote que passa
 * por dois status de uma vez não avisa duas vezes.
 *
 * Hoje só o sininho. O e-mail entra aqui quando houver conta para enviar.
 */

const BOM: readonly StatusSolicitacao[] = ['entregue', 'cliente_confirmou']
const RUIM: readonly StatusSolicitacao[] = ['deu_problema', 'devolvido', 'cancelado']

export type MudancaParaAvisar = {
  codigo: string
  destinatario: string
  statusAnterior: StatusSolicitacao | null
  statusNovo: StatusSolicitacao
  motivo?: string | null
  /** A loja entrega direto: o "o que acontece agora" do comprado muda. */
  entregaDireta?: boolean
}

export function avisoDeStatus(m: MudancaParaAvisar): {
  tom: TomDaNotificacao
  titulo: string
  texto: string
} {
  const volta = m.statusAnterior !== null && ehVolta(m.statusAnterior, m.statusNovo)
  const tom: TomDaNotificacao = BOM.includes(m.statusNovo)
    ? 'entrega'
    : volta || RUIM.includes(m.statusNovo)
      ? 'alerta'
      : 'comum'
  const rotulo = ROTULO_STATUS[m.statusNovo]
  const titulo = volta ? `${m.codigo} voltou para "${rotulo}"` : `${m.codigo}: ${rotulo}`
  const motivo = m.motivo?.trim() ? `Motivo: ${m.motivo.trim()}` : null
  const texto = [`Presente para ${m.destinatario}.`, oQueAconteceAgora(m.statusNovo, m), motivo]
    .filter(Boolean)
    .join(' ')
  return { tom, titulo, texto }
}

/** Quem mudou o próprio pedido (o consultor que cancela) não precisa ser avisado. */
export function avisaOConsultor(consultorId: string, autorId: string): boolean {
  return consultorId !== autorId
}

/**
 * Grava o aviso na mesma transação da mudança: se ela desfizer, o aviso some
 * junto. A chave é o registro do histórico, então repetir não duplica.
 */
export async function avisarMudancaDeStatus(
  tx: Prisma.TransactionClient,
  historicoId: string,
  m: { solicitacaoId: string; autorId: string } & Pick<
    MudancaParaAvisar,
    'statusAnterior' | 'statusNovo' | 'motivo'
  >,
) {
  const s = await tx.solicitacao.findUnique({
    where: { id: m.solicitacaoId },
    select: { codigo: true, consultorId: true, entregaDestinatario: true, entregaDireta: true },
  })
  if (!s || !avisaOConsultor(s.consultorId, m.autorId)) return
  await tx.notificacao.createMany({
    data: [
      {
        usuarioId: s.consultorId,
        solicitacaoId: m.solicitacaoId,
        chave: `status:${historicoId}`,
        ...avisoDeStatus({
          ...m,
          codigo: s.codigo,
          destinatario: s.entregaDestinatario,
          entregaDireta: s.entregaDireta,
        }),
      },
    ],
    skipDuplicates: true,
  })
}
