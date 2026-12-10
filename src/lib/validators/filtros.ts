import { z } from 'zod'
import { StatusSolicitacao } from '@prisma/client'
import { STATUS_PARA_APROVAR } from '@/lib/status'
import { fimDoDiaLocal, inicioDoDiaLocal } from '@/lib/datas'

/**
 * Filtros do painel de gestão.
 *
 * O mesmo schema alimenta a tabela e a exportação, é o que garante o critério
 * de aceite "a exportação respeita os filtros da tela".
 */
/**
 * Dia do `<input type="date">` no calendário de São Paulo. Com `z.coerce.date`
 * o "Até" virava meia-noite UTC, e o próprio dia final ficava fora do recorte.
 */
const diaLocal = (paraInstante: (dia: string) => Date | null) =>
  z
    .string()
    .optional()
    .transform((v) => (v ? (paraInstante(v) ?? undefined) : undefined))
    .catch(undefined)

export const filtroSolicitacoesSchema = z.object({
  de: diaLocal(inicioDoDiaLocal),
  ate: diaLocal(fimDoDiaLocal),
  consultorId: z.string().optional(),
  clienteId: z.string().optional(),
  produtoId: z.string().optional(),
  // A URL traz um valor só (`?status=aprovado`) ou vários repetidos; a
  // exportação lê a query com `Object.fromEntries`, que entrega texto.
  status: z.preprocess(
    (v) => (v === undefined || v === '' ? undefined : [v].flat()),
    z.array(z.nativeEnum(StatusSolicitacao)).optional(),
  ),
  /** O que espera o OK do Admin. Um parâmetro só, porque a exportação lê texto. */
  fila: z.enum(['aprovar']).optional().catch(undefined),
  /** Só para pendente e aguardando aprovação: tem o que comprar, ou sai do estoque. */
  rota: z.enum(['compra', 'estoque']).optional().catch(undefined),
  /** Os Correios contam devolução e ninguém marcou ainda. Ver `whereDaGestao`. */
  devolucao: z.enum(['1']).optional().catch(undefined),
  busca: z.string().trim().optional(),
  pagina: z.coerce.number().int().min(1).default(1),
  porPagina: z.coerce.number().int().min(1).max(200).default(50),
})

export type FiltroSolicitacoes = z.output<typeof filtroSolicitacoesSchema>

/** Traduz o filtro para o `where` do Prisma. Um lugar só, sem duplicar lógica. */
export function whereDeSolicitacoes(filtro: FiltroSolicitacoes) {
  const where: Record<string, unknown> = {}

  if (filtro.de || filtro.ate) {
    where.dataSolicitacao = {
      ...(filtro.de ? { gte: filtro.de } : {}),
      ...(filtro.ate ? { lte: filtro.ate } : {}),
    }
  }

  if (filtro.consultorId) where.consultorId = filtro.consultorId
  if (filtro.clienteId) where.clienteId = filtro.clienteId
  if (filtro.status?.length) where.status = { in: filtro.status }
  if (filtro.fila === 'aprovar') where.status = { in: [...STATUS_PARA_APROVAR] }

  // Filtrar por produto significa "solicitações que contêm este produto".
  if (filtro.produtoId) {
    where.itens = { some: { produtoId: filtro.produtoId } }
  }

  if (filtro.busca) {
    where.OR = [
      { codigo: { contains: filtro.busca, mode: 'insensitive' } },
      { cliente: { nome: { contains: filtro.busca, mode: 'insensitive' } } },
      { consultor: { nome: { contains: filtro.busca, mode: 'insensitive' } } },
    ]
  }

  return where
}
