import type { Prisma } from '@prisma/client'
import { db } from '@/lib/db'
import { fatiasDoPeriodo, type Periodo } from '@/lib/periodo'
import { calcularSaldo, type SaldoDoLivro } from './saldo'
import { configuracaoDoLivro } from './sincronizacao'

/**
 * Leituras da Iniciativa do Livro para as telas. A soma de vendas lê `conta`,
 * gravado pela sincronização: a regra de venda não é reaplicada aqui.
 */

/** Etiqueta do cache da página pública: quem muda número a invalida. */
export const ETIQUETA_DO_PUBLICO = 'livro-publico'

/** Venda que conta, respeitando a data de corte da configuração. */
function vendasQueContam(vendasDesde: Date | null): Prisma.VendaDoLivroWhereInput {
  return { conta: true, ...(vendasDesde ? { criadoNaLojaEm: { gte: vendasDesde } } : {}) }
}

const DOACAO_VALIDA: Prisma.DoacaoDoLivroWhereInput = { canceladaEm: null }

async function somaDeVendas(where: Prisma.VendaDoLivroWhereInput): Promise<number> {
  const r = await db.vendaDoLivro.aggregate({ where, _sum: { quantidade: true } })
  return r._sum.quantidade ?? 0
}

async function somaDeDoacoes(where: Prisma.DoacaoDoLivroWhereInput): Promise<number> {
  const r = await db.doacaoDoLivro.aggregate({ where, _sum: { quantidade: true } })
  return r._sum.quantidade ?? 0
}

/** O saldo acumulado, desde a data de corte. É o que a página pública mostra. */
export async function saldoDoLivro(): Promise<{
  config: Awaited<ReturnType<typeof configuracaoDoLivro>>
  saldo: SaldoDoLivro
}> {
  const config = await configuracaoDoLivro()
  const [vendidos, doados] = await Promise.all([
    somaDeVendas(vendasQueContam(config.vendasDesde)),
    somaDeDoacoes(DOACAO_VALIDA),
  ])
  const saldo = calcularSaldo({
    vendidos,
    doados,
    doacoesPorVenda: config.doacoesPorVenda,
    estoque: config.estoqueNaLoja,
    estoqueCobreDoacao: config.estoqueCobreDoacao,
    limiteDeAlerta: config.limiteDeAlerta,
  })
  return { config, saldo }
}

export type PontoDoLivro = { rotulo: string; rotuloLongo: string; vendidos: number; doados: number }

export const LIMITE_DE_DOACOES_NO_PAINEL = 5

/** Tudo o que `/livro` mostra: o acumulado, o período e as últimas doações. */
export async function painelDoLivro(periodo: Periodo) {
  const { config, saldo } = await saldoDoLivro()
  const noPeriodo = { gte: periodo.inicio, lt: periodo.fim }
  const fatias = fatiasDoPeriodo(periodo)
  const inicio = fatias[0]?.inicio ?? periodo.inicio
  const fim = fatias.at(-1)?.fim ?? periodo.fim

  const [vendidosNoPeriodo, doadosNoPeriodo, vendas, doacoes, ultimas] = await Promise.all([
    somaDeVendas({ ...vendasQueContam(config.vendasDesde), criadoNaLojaEm: noPeriodo }),
    somaDeDoacoes({ ...DOACAO_VALIDA, doadoEm: noPeriodo }),
    // Poucas linhas por período: somar em memória evita uma consulta por fatia.
    db.vendaDoLivro.findMany({
      where: {
        ...vendasQueContam(config.vendasDesde),
        criadoNaLojaEm: { gte: inicio, lt: fim },
      },
      select: { criadoNaLojaEm: true, quantidade: true },
    }),
    db.doacaoDoLivro.findMany({
      where: { ...DOACAO_VALIDA, doadoEm: { gte: inicio, lt: fim } },
      select: { doadoEm: true, quantidade: true },
    }),
    db.doacaoDoLivro.findMany({
      orderBy: [{ doadoEm: 'desc' }, { criadoEm: 'desc' }],
      take: LIMITE_DE_DOACOES_NO_PAINEL,
      select: {
        id: true,
        quantidade: true,
        destino: true,
        cidadeUf: true,
        doadoEm: true,
        canceladaEm: true,
      },
    }),
  ])

  const naFatia = (data: Date, f: { inicio: Date; fim: Date }) => data >= f.inicio && data < f.fim
  const evolucao: PontoDoLivro[] = fatias.map((f) => ({
    rotulo: f.rotulo,
    rotuloLongo: f.rotuloLongo,
    vendidos: vendas
      .filter((v) => naFatia(v.criadoNaLojaEm, f))
      .reduce((s, v) => s + v.quantidade, 0),
    doados: doacoes.filter((d) => naFatia(d.doadoEm, f)).reduce((s, d) => s + d.quantidade, 0),
  }))

  return { config, saldo, vendidosNoPeriodo, doadosNoPeriodo, evolucao, ultimas }
}
