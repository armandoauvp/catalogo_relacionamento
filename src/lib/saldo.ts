import { Prisma, type Perfil } from '@prisma/client'
import { db } from './db'
import { fimDoDiaLocal, formatarISO, inicioDoDiaLocal, intervaloDoMes, partesLocais } from './datas'
import { STATUS_FORA_DO_SALDO } from './status'
import { ZERO, dinheiro, type Dinheiro } from './money'

/**
 * Saldo gasto no mês (seção 8 da spec).
 *
 * Soma do `valor_total` de **todas** as solicitações do consultor no mês
 * corrente, canceladas e devolvidas inclusive: a área reenvia, então o dinheiro
 * continua comprometido. Quem decide o que fica de fora é `STATUS_FORA_DO_SALDO`,
 * hoje vazia de propósito, ver `src/lib/status.ts`.
 *
 * Estourar o limite apenas sinaliza no V1. O bloqueio depende de decisão da
 * área, e por isso `estourou` é devolvido como informação, não como veto.
 */

export type ResumoDeSaldo = {
  gasto: Dinheiro
  limite: Dinheiro | null
  /** Percentual do limite consumido, ou null quando não há limite definido. */
  percentual: number | null
  estourou: boolean
  inicio: Date
  fim: Date
}

export async function saldoDoMes(
  consultorId: string,
  referencia: Date = new Date(),
): Promise<ResumoDeSaldo> {
  const { inicio, fim } = intervaloDoMes(referencia)

  const [agregado, usuario] = await Promise.all([
    db.solicitacao.aggregate({
      _sum: { valorTotal: true },
      where: {
        consultorId,
        dataSolicitacao: { gte: inicio, lt: fim },
        status: { notIn: [...STATUS_FORA_DO_SALDO] },
        // Teste não é presente de verdade: não gasta o limite de ninguém.
        teste: false,
      },
    }),
    db.usuario.findUnique({
      where: { id: consultorId },
      select: { limiteMensal: true },
    }),
  ])

  const gasto = agregado._sum.valorTotal ?? ZERO
  const limite = usuario?.limiteMensal ?? null

  return {
    gasto: dinheiro(gasto),
    limite: limite ? dinheiro(limite) : null,
    percentual:
      limite && !new Prisma.Decimal(limite).isZero()
        ? dinheiro(gasto).dividedBy(limite).times(100).toNumber()
        : null,
    estourou: limite ? dinheiro(gasto).greaterThan(limite) : false,
    inicio,
    fim,
  }
}

/** A data de referência do mês anterior ao de `referencia`, no fuso local. */
export function mesAnterior(referencia: Date = new Date()): Date {
  // Um instante antes do início do mês cai, por definição, no mês anterior.
  return new Date(intervaloDoMes(referencia).inicio.getTime() - 1)
}

/**
 * Saldo de todos os consultores no mês, visão de Admin e Financeiro.
 *
 * Passar do limite só sinaliza: quem gerencia é flexível e compensa no mês
 * seguinte, por isso a tela mostra também o mês anterior.
 */
export async function saldoDoMesPorConsultor(referencia: Date = new Date()) {
  const { inicio, fim } = intervaloDoMes(referencia)

  const [agrupado, usuarios] = await Promise.all([
    db.solicitacao.groupBy({
      by: ['consultorId'],
      _sum: { valorTotal: true },
      _count: { _all: true },
      where: {
        dataSolicitacao: { gte: inicio, lt: fim },
        status: { notIn: [...STATUS_FORA_DO_SALDO] },
        teste: false,
      },
    }),
    db.usuario.findMany({
      where: { ativo: true },
      select: { id: true, nome: true, email: true, perfil: true, limiteMensal: true },
      orderBy: { nome: 'asc' },
    }),
  ])

  const porConsultor = new Map(agrupado.map((g) => [g.consultorId, g]))

  return usuarios.map((u) => {
    const linha = porConsultor.get(u.id)
    const gasto = dinheiro(linha?._sum.valorTotal ?? ZERO)
    const limite = u.limiteMensal ? dinheiro(u.limiteMensal) : null

    return {
      usuarioId: u.id,
      nome: u.nome,
      email: u.email,
      perfil: u.perfil as Perfil,
      solicitacoes: linha?._count._all ?? 0,
      gasto,
      limite,
      estourou: limite ? gasto.greaterThan(limite) : false,
    }
  })
}

/**
 * Gasto do time no mês.
 *
 * Para Admin e Financeiro, o próprio gasto costuma ser zero, eles não criam
 * solicitações. O número que interessa a esses perfis é o do time inteiro.
 */
export async function saldoDoMesDoTime(referencia: Date = new Date()) {
  const { inicio, fim } = intervaloDoMes(referencia)

  const agregado = await db.solicitacao.aggregate({
    _sum: { valorTotal: true },
    _count: { _all: true },
    where: {
      dataSolicitacao: { gte: inicio, lt: fim },
      status: { notIn: [...STATUS_FORA_DO_SALDO] },
      // Igual à conta de cada consultor: teste não gasta, senão a soma não fecha.
      teste: false,
    },
  })

  return {
    gasto: dinheiro(agregado._sum.valorTotal ?? ZERO),
    solicitacoes: agregado._count._all,
    inicio,
    fim,
  }
}

/**
 * Recorte do "Gasto por consultor": dias do calendário de São Paulo, como o
 * `<input type="date">` os manda. Sem datas é desde o início, que é a pergunta
 * da área ("o acumulado de cada consultor"). Data inválida é ignorada, e a
 * final antes da inicial vira aviso em vez de tabela vazia.
 */
export type PeriodoDoGasto = {
  de?: string
  ate?: string
  inicio?: Date
  fim?: Date
  aviso?: string
}

export function periodoDoGasto(params: { de?: string; ate?: string }): PeriodoDoGasto {
  const inicio = inicioDoDiaLocal(params.de) ?? undefined
  const fim = fimDoDiaLocal(params.ate) ?? undefined
  if (inicio && fim && fim < inicio) {
    return { aviso: 'A data final vem antes da inicial: mostrando desde o início.' }
  }
  return {
    de: inicio ? params.de : undefined,
    ate: fim ? params.ate : undefined,
    inicio,
    fim,
  }
}

/** Os atalhos de período da tela, em dias `AAAA-MM-DD` de São Paulo. */
export function atalhosDoGasto(hoje: Date = new Date()) {
  const atual = intervaloDoMes(hoje)
  const anterior = intervaloDoMes(mesAnterior(hoje))
  const ultimoDia = (fim: Date) => formatarISO(new Date(fim.getTime() - 1))
  const { ano } = partesLocais(hoje)
  return [
    { rotulo: 'Desde o início', de: undefined, ate: undefined },
    { rotulo: 'Este ano', de: `${ano}-01-01`, ate: `${ano}-12-31` },
    { rotulo: 'Este mês', de: formatarISO(atual.inicio), ate: ultimoDia(atual.fim) },
    { rotulo: 'Mês passado', de: formatarISO(anterior.inicio), ate: ultimoDia(anterior.fim) },
  ] as const
}

/**
 * Quanto cada consultor gastou num período, pela mesma regra do saldo do mês:
 * todos os status, sem o teste. Entra quem gastou no período, ativo ou não, e
 * todo consultor ativo, com zero quando não pediu nada.
 */
export async function gastoPorConsultor(periodo: { inicio?: Date; fim?: Date }) {
  const data =
    periodo.inicio || periodo.fim
      ? {
          ...(periodo.inicio ? { gte: periodo.inicio } : {}),
          ...(periodo.fim ? { lte: periodo.fim } : {}),
        }
      : undefined

  const agrupado = await db.solicitacao.groupBy({
    by: ['consultorId'],
    _sum: { valorTotal: true },
    _count: { _all: true },
    where: {
      ...(data ? { dataSolicitacao: data } : {}),
      status: { notIn: [...STATUS_FORA_DO_SALDO] },
      teste: false,
    },
  })
  const usuarios = await db.usuario.findMany({
    where: {
      OR: [
        { id: { in: agrupado.map((g) => g.consultorId) } },
        { ativo: true, perfil: 'consultor' },
      ],
    },
    select: { id: true, nome: true, perfil: true, ativo: true },
  })

  const porConsultor = new Map(agrupado.map((g) => [g.consultorId, g]))
  return usuarios
    .map((u) => ({
      usuarioId: u.id,
      nome: u.nome,
      perfil: u.perfil as Perfil,
      ativo: u.ativo,
      solicitacoes: porConsultor.get(u.id)?._count._all ?? 0,
      gasto: dinheiro(porConsultor.get(u.id)?._sum.valorTotal ?? ZERO),
    }))
    .sort((a, b) => b.gasto.comparedTo(a.gasto) || a.nome.localeCompare(b.nome, 'pt-BR'))
}
