import type {
  ComplexidadeDemanda,
  FaseOperacional,
  Prisma,
  StatusSolicitacao,
} from '@prisma/client'
import { fimDoDiaLocal, formatarISO } from '@/lib/datas'
import { concluidaEmParaFase } from './demandas'

/**
 * Ponte entre o presente aprovado e a trilha da Logística (ADR 0009).
 *
 * Com a trilha cadastrada aqui dentro, o presente não precisa virar tarefa no
 * ClickUp: a aprovação abre a demanda na própria trilha, na mesma transação
 * da mudança de status, e cada status seguinte move a fase. A Logística pode
 * editar a demanda como qualquer outra; o que a solicitação não diz, título
 * revisto, responsável, custo, fica como ela deixou.
 */

/**
 * Como o presente aparece na trilha. **Suposição**: subsidiária e
 * departamento da área de Relacionamento ainda não foram confirmados, e os
 * prazos são o ponto de partida. Ver docs/05-perguntas-em-aberto.md.
 */
export const PONTE = {
  subsidiaria: 'AUVP Consultoria',
  departamento: 'Relacionamento',
  produto: 'Presente para cliente',
  /** Da aprovação à entrega, com tudo em estoque. */
  diasSemCompra: 7,
  /** Da aprovação à entrega, quando o Financeiro ainda compra. */
  diasComCompra: 15,
} as const

/**
 * A fase da demanda para cada status do presente. `null` é "ainda não é da
 * Logística": antes da aprovação, nada entra na trilha. `arquivar` tira o
 * presente cancelado do dashboard sem apagar.
 */
export function faseDoPresente(status: StatusSolicitacao): FaseOperacional | 'arquivar' | null {
  switch (status) {
    // Ainda não aprovado não entra na trilha. Se já esteve nela, o Admin voltou
    // a solicitação para antes da aprovação: ela sai, e volta ao ser aprovada.
    case 'pendente':
    case 'aguardando_aprovacao':
      return 'arquivar'
    // Comprado não é chegado: até a Logística confirmar a chegada, a demanda
    // espera o item como esperava a compra. O "Chegou" a põe em execução.
    case 'aguardando_compra':
    case 'comprado':
      return 'aguardando_suprimentos'
    case 'organizando_envio':
      return 'em_execucao'
    case 'entregue':
    case 'cliente_confirmou':
      return 'concluido'
    // Devolvido é status final: o pacote voltou e o envio acabou. Em "Revisão"
    // ele ficaria para sempre na trilha como atrasado, sem nada que o movesse.
    // O reenvio, quando há, é outra solicitação, e outra demanda.
    case 'devolvido':
      return 'concluido'
    case 'deu_problema':
      return 'revisao'
    case 'cancelado':
      return 'arquivar'
  }
}

export type PresenteParaATrilha = {
  codigo: string
  clienteNome: string
  itens: { nome: string; quantidade: number }[]
}

/** A demanda que um presente recém-aprovado abre na trilha. */
export function demandaDoPresente(
  presente: PresenteParaATrilha,
  status: StatusSolicitacao,
  fase: FaseOperacional,
  agora: Date,
) {
  const dias = status === 'aguardando_compra' ? PONTE.diasComCompra : PONTE.diasSemCompra
  const itens = presente.itens.map((i) =>
    i.quantidade > 1 ? `${i.quantidade}× ${i.nome}` : i.nome,
  )
  const complexidade: ComplexidadeDemanda = itens.length > 1 ? 'media' : 'baixa'

  return {
    origem: 'solicitacao' as const,
    titulo: `Presente para ${presente.clienteNome} (${presente.codigo})`,
    subsidiaria: PONTE.subsidiaria,
    departamento: PONTE.departamento,
    produto: PONTE.produto,
    itens,
    fase,
    prioridade: 'normal' as const,
    complexidade,
    solicitadaEm: agora,
    previsaoConclusao: fimDoDiaLocal(formatarISO(new Date(agora.getTime() + dias * 86_400_000))),
    concluidaEm: concluidaEmParaFase(fase, null, agora),
  }
}

/**
 * O presente entregue já conta como despachado: a quantidade de peças do
 * pedido. O devolvido também saiu da Logística: hoje ele volta direto de
 * "Organizando envio", sem passar por "Entregue". Vindo de "Entregue", o
 * lançamento já existe e não se repete.
 */
export function despachoDoPresente(
  status: StatusSolicitacao,
  itens: readonly { quantidade: number }[],
): number | null {
  if (status !== 'entregue' && status !== 'cliente_confirmou' && status !== 'devolvido') return null
  const total = itens.reduce((soma, i) => soma + i.quantidade, 0)
  return total > 0 ? total : null
}

/**
 * Leva a mudança de status do presente para a trilha. Recebe a transação de
 * quem muda o status: a demanda nasce, anda ou é arquivada junto com o
 * histórico, ou nada acontece.
 *
 * Com `registradoPor`, o presente que chega a "Entregue" lança o envio, uma
 * vez só: se a demanda já tem envio que vale, nada é lançado de novo.
 */
export async function sincronizarDemandaDoPresente(
  tx: Prisma.TransactionClient,
  solicitacaoId: string,
  status: StatusSolicitacao,
  opcoes: { agora?: Date; registradoPor?: string } = {},
): Promise<void> {
  const agora = opcoes.agora ?? new Date()
  const destino = faseDoPresente(status)
  if (destino === null) return
  const lancar = (demandaId: string) =>
    lancarDespachoDoPresente(tx, demandaId, solicitacaoId, status, agora, opcoes.registradoPor)

  const existente = await tx.demandaLogistica.findUnique({
    where: { solicitacaoId },
    select: { id: true, concluidaEm: true },
  })

  // Teste não ocupa a trilha da Logística, que mede o trabalho de verdade; a
  // entrega direta não passa por ela, a loja leva ao cliente.
  const { teste, entregaDireta } = await tx.solicitacao.findUniqueOrThrow({
    where: { id: solicitacaoId },
    select: { teste: true, entregaDireta: true },
  })
  if (destino === 'arquivar' || teste || entregaDireta) {
    if (existente)
      await tx.demandaLogistica.update({ where: { id: existente.id }, data: { ativa: false } })
    return
  }

  if (existente) {
    await tx.demandaLogistica.update({
      where: { id: existente.id },
      data: {
        fase: destino,
        ativa: true,
        concluidaEm: concluidaEmParaFase(destino, existente.concluidaEm, agora),
      },
    })
    await lancar(existente.id)
    return
  }

  const solicitacao = await tx.solicitacao.findUniqueOrThrow({
    where: { id: solicitacaoId },
    select: {
      codigo: true,
      cliente: { select: { nome: true } },
      itens: {
        select: { quantidade: true, descricaoLivre: true, produto: { select: { nome: true } } },
      },
    },
  })

  const criada = await tx.demandaLogistica.create({
    select: { id: true },
    data: {
      ...demandaDoPresente(
        {
          codigo: solicitacao.codigo,
          clienteNome: solicitacao.cliente.nome,
          itens: solicitacao.itens.map((i) => ({
            nome: i.produto?.nome ?? i.descricaoLivre ?? 'Presente',
            quantidade: i.quantidade,
          })),
        },
        status,
        destino,
        agora,
      ),
      solicitacaoId,
    },
  })
  await lancar(criada.id)
}

async function lancarDespachoDoPresente(
  tx: Prisma.TransactionClient,
  demandaId: string,
  solicitacaoId: string,
  status: StatusSolicitacao,
  agora: Date,
  registradoPor: string | undefined,
) {
  if (!registradoPor) return
  const itens = await tx.solicitacaoItem.findMany({
    where: { solicitacaoId },
    select: { quantidade: true },
  })
  const quantidade = despachoDoPresente(status, itens)
  if (quantidade === null) return
  const jaLancado = await tx.envioDaDemanda.count({ where: { demandaId, anuladoEm: null } })
  if (jaLancado > 0) return
  await tx.envioDaDemanda.create({
    data: {
      demandaId,
      quantidade,
      enviadoEm: fimDoDiaLocal(formatarISO(agora))!,
      observacao:
        status === 'devolvido'
          ? 'Lançado ao marcar o presente como devolvido'
          : 'Lançado ao entregar o presente',
      registradoPor,
    },
  })
}
