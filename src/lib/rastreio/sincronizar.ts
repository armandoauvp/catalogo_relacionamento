import type { Prisma } from '@prisma/client'
import { db } from '@/lib/db'
import { correiosConfigurado } from '@/lib/env'
import { chaveDoEvento, eventosParaAvisar, textoDoAviso, tomDoEvento } from './avisos'
import { consultarObjeto, ErroDosCorreios } from './correios'
import {
  devolucaoEm,
  ehCodigoDosCorreios,
  ehDevolucao,
  ehEntrega,
  entregueEm,
  voltouEm,
  maisNovosPrimeiro,
  normalizarCodigo,
  type EventoLido,
} from './leitura'

/**
 * Traz dos Correios o histórico dos objetos que ainda andam e grava o que for
 * novo. Roda junto com a sincronização do Tiny (cron e botão "Atualizar
 * rastreios"). Rastreio não muda status: o evento de entrega só acende o aviso
 * para quem marca "entregue" aqui dentro.
 */

/** Consultar de novo o mesmo objeto só depois disto. */
export const INTERVALO_DE_CONSULTA_MS = 60 * 60_000
/** Objeto de pedido mais antigo que isto não é mais acompanhado. */
const DIAS_DE_ACOMPANHAMENTO = 90
/** Entre uma consulta e outra, para não esbarrar no limite do CWS. */
const INTERVALO_ENTRE_CHAMADAS_MS = 400

const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms))

export type ResultadoDoRastreio = {
  consultados: number
  novosEventos: number
  entregues: number
  /** Credencial recusada: nenhuma outra consulta adiantaria. */
  interrompida: string | null
}

/** Os códigos dos Correios que ainda andam, na solicitação e no pedido do Tiny. */
async function codigosEmAndamento(agora: Date): Promise<string[]> {
  const desde = new Date(agora.getTime() - DIAS_DE_ACOMPANHAMENTO * 86_400_000)
  const [solicitacoes, pedidos] = await Promise.all([
    db.solicitacao.findMany({
      where: {
        rastreio: { not: null },
        status: { not: 'cancelado' },
        atualizadoEm: { gte: desde },
      },
      select: { rastreio: true },
    }),
    db.pedidoTiny.findMany({
      where: { rastreio: { not: null }, enviadoEm: { gte: desde } },
      select: { rastreio: true },
    }),
  ])
  return [
    ...new Set(
      [...solicitacoes, ...pedidos]
        .map((r) => normalizarCodigo(r.rastreio))
        .filter(ehCodigoDosCorreios),
    ),
  ]
}

/** Grava a consulta de um objeto: só os eventos novos, e a entrega quando vier. */
export async function gravarConsulta(
  codigo: string,
  agora: Date,
): Promise<{ novos: number; entregue: boolean }> {
  const lido = await consultarObjeto(codigo)
  const entrega = entregueEm(lido.eventos)
  // Os Correios devolvem o histórico inteiro a cada consulta: as datas saem dele.
  const devolucao = devolucaoEm(lido.eventos)
  const volta = voltouEm(lido.eventos)
  return db.$transaction(async (tx) => {
    const ja = await tx.eventoDeRastreio.findMany({
      where: { codigoObjeto: codigo },
      select: { ocorridoEm: true, codigo: true, tipo: true },
    })
    const conhecidos = new Set(ja.map((e) => chaveDoEvento(codigo, e)))
    const novos = lido.eventos.filter((e) => !conhecidos.has(chaveDoEvento(codigo, e)))

    await tx.objetoRastreado.upsert({
      where: { codigo },
      create: {
        codigo,
        consultadoEm: agora,
        entregueEm: entrega,
        devolucaoEm: devolucao,
        voltouEm: volta,
        erro: lido.erro,
      },
      update: {
        consultadoEm: agora,
        erro: lido.erro,
        ...(entrega ? { entregueEm: entrega } : {}),
        ...(devolucao ? { devolucaoEm: devolucao } : {}),
        ...(volta ? { voltouEm: volta } : {}),
      },
    })
    const { count } = await tx.eventoDeRastreio.createMany({
      data: novos.map((e) => ({ ...e, codigoObjeto: codigo })),
      skipDuplicates: true,
    })
    // Na mesma transação: aviso de evento que não está na tela não existe.
    await avisarQuemPediu(tx, codigo, eventosParaAvisar(novos, ja.length === 0, agora))
    return { novos: count, entregue: Boolean(entrega) }
  })
}

/**
 * Cada evento novo avisa o consultor da solicitação com aquele código; o que
 * pede ação avisa também os Admins de Relacionamento ativos. A chave impede o
 * mesmo evento de avisar a mesma pessoa duas vezes.
 */
async function avisarQuemPediu(
  tx: Prisma.TransactionClient,
  codigo: string,
  eventos: readonly EventoLido[],
) {
  if (!eventos.length) return
  const solicitacoes = await tx.solicitacao.findMany({
    where: { rastreio: { equals: codigo, mode: 'insensitive' }, status: { not: 'cancelado' } },
    select: { id: true, codigo: true, consultorId: true, cliente: { select: { nome: true } } },
  })
  if (!solicitacoes.length) return
  const admins = eventos.some((e) => tomDoEvento(e) === 'alerta')
    ? await tx.usuario.findMany({
        where: { perfil: 'admin_relacionamento', ativo: true },
        select: { id: true },
      })
    : []

  await tx.notificacao.createMany({
    data: solicitacoes.flatMap((s) =>
      eventos.flatMap((e) => {
        const aviso = textoDoAviso(s.codigo, s.cliente.nome, e)
        const para = new Set([
          s.consultorId,
          ...(aviso.tom === 'alerta' ? admins.map((a) => a.id) : []),
        ])
        return [...para].map((usuarioId) => ({
          usuarioId,
          solicitacaoId: s.id,
          ...aviso,
          chave: chaveDoEvento(codigo, e),
        }))
      }),
    ),
    skipDuplicates: true,
  })
}

export async function sincronizarRastreios({
  prazoMs = 20_000,
  agora = () => new Date(),
}: { prazoMs?: number; agora?: () => Date } = {}): Promise<ResultadoDoRastreio> {
  const resultado: ResultadoDoRastreio = {
    consultados: 0,
    novosEventos: 0,
    entregues: 0,
    interrompida: null,
  }
  if (!correiosConfigurado) return resultado
  const fim = Date.now() + prazoMs

  const codigos = await codigosEmAndamento(agora())
  const conhecidos = new Map(
    (
      await db.objetoRastreado.findMany({
        where: { codigo: { in: codigos } },
        select: { codigo: true, entregueEm: true, voltouEm: true, consultadoEm: true },
      })
    ).map((o) => [o.codigo, o]),
  )
  const limite = agora().getTime() - INTERVALO_DE_CONSULTA_MS
  // Nunca consultado primeiro; entregue, ou de volta a quem postou, não é mais consultado.
  const fila = codigos
    .filter((c) => {
      const o = conhecidos.get(c)
      if (!o) return true
      if (o.entregueEm || o.voltouEm) return false
      return !o.consultadoEm || o.consultadoEm.getTime() < limite
    })
    .sort(
      (a, b) =>
        (conhecidos.get(a)?.consultadoEm?.getTime() ?? 0) -
        (conhecidos.get(b)?.consultadoEm?.getTime() ?? 0),
    )

  for (const [i, codigo] of fila.entries()) {
    if (Date.now() >= fim) break
    if (i > 0) await esperar(INTERVALO_ENTRE_CHAMADAS_MS)
    try {
      const { novos, entregue } = await gravarConsulta(codigo, agora())
      resultado.consultados++
      resultado.novosEventos += novos
      if (entregue) resultado.entregues++
    } catch (erro) {
      if (!(erro instanceof ErroDosCorreios)) throw erro
      if (erro.status === 401 || erro.status === 403) {
        resultado.interrompida = erro.message
        break
      }
      // Queda dos Correios: tenta de novo na próxima rodada.
      await db.objetoRastreado.upsert({
        where: { codigo },
        create: { codigo, consultadoEm: agora(), erro: erro.message },
        update: { consultadoEm: agora(), erro: erro.message },
      })
    }
  }
  return resultado
}

export type Rastreamento = {
  codigo: string
  entregueEm: Date | null
  devolucaoEm: Date | null
  voltouEm: Date | null
  consultadoEm: Date | null
  erro: string | null
  eventos: {
    id: string
    ocorridoEm: Date
    descricao: string
    local: string | null
    destino: string | null
    entrega: boolean
    devolucao: boolean
  }[]
}

/** O histórico gravado de um código, para a tela. Nulo se não é dos Correios. */
export async function rastreamentoDe(
  codigo: string | null | undefined,
): Promise<Rastreamento | null> {
  if (!ehCodigoDosCorreios(codigo)) return null
  const alvo = normalizarCodigo(codigo)
  const objeto = await db.objetoRastreado.findUnique({
    where: { codigo: alvo },
    include: { eventos: true },
  })
  return {
    codigo: alvo,
    entregueEm: objeto?.entregueEm ?? null,
    devolucaoEm: objeto?.devolucaoEm ?? null,
    voltouEm: objeto?.voltouEm ?? null,
    consultadoEm: objeto?.consultadoEm ?? null,
    erro: objeto?.erro ?? null,
    eventos: maisNovosPrimeiro(objeto?.eventos ?? []).map((e) => ({
      id: e.id,
      ocorridoEm: e.ocorridoEm,
      descricao: e.descricao,
      local: e.local,
      destino: e.destino,
      entrega: ehEntrega(e),
      devolucao: ehDevolucao(e),
    })),
  }
}

/**
 * Quem abre a tela vê o histórico gravado na hora, e a consulta, se estiver
 * velha, roda depois da resposta: a próxima visita já vem atualizada, sem a
 * tela esperar os Correios.
 */
export async function atualizarSeVelho(r: Rastreamento | null, agora = new Date()) {
  if (!r || !correiosConfigurado || r.entregueEm || r.voltouEm) return
  if (r.consultadoEm && r.consultadoEm.getTime() > agora.getTime() - INTERVALO_DE_CONSULTA_MS)
    return
  await gravarConsulta(r.codigo, agora).catch(() => null)
}

/**
 * Dos códigos dados, os que os Correios contam como devolução, com as datas.
 * A chave é o código normalizado, como `normalizarCodigo` devolve.
 */
export async function devolucoesDe(
  codigos: readonly (string | null | undefined)[],
): Promise<Map<string, { desde: Date; voltouEm: Date | null }>> {
  const alvos = [...new Set(codigos.map(normalizarCodigo).filter(ehCodigoDosCorreios))]
  if (!alvos.length) return new Map()
  const objetos = await db.objetoRastreado.findMany({
    where: { codigo: { in: alvos }, devolucaoEm: { not: null } },
    select: { codigo: true, devolucaoEm: true, voltouEm: true },
  })
  return new Map(objetos.map((o) => [o.codigo, { desde: o.devolucaoEm!, voltouEm: o.voltouEm }]))
}

/** Todos os códigos em devolução, para o filtro da Gestão. */
export async function codigosEmDevolucao(): Promise<string[]> {
  const objetos = await db.objetoRastreado.findMany({
    where: { devolucaoEm: { not: null } },
    select: { codigo: true },
  })
  return objetos.map((o) => o.codigo)
}
