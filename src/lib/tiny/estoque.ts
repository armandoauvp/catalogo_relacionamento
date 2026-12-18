import { Prisma, type ContaTiny, type EntradaEstoqueTiny } from '@prisma/client'
import { db } from '@/lib/db'
import { lancarEntradaNoEstoque, pesquisarProdutos } from './api'
import { conferirSku, skusDoItem } from './skus'
import {
  classificarErro,
  ErroDoTiny,
  MAX_TENTATIVAS,
  PRODUTO_FORA_DO_CADASTRO,
  proximaTentativa,
} from './erros'

/**
 * Entrada no estoque do Tiny (pedido do Murilo, 30/11/2026). O "Chegou" lança
 * a entrada de cada item e o pedido do presente dá a saída, então o controle
 * de estoque de lá mostra os dois lados. A compra de reposição, sem
 * destinatário, só entra. Tudo pela fila (ADR 0009), antes dos pedidos.
 */

type Banco = Prisma.TransactionClient

export type ItemQueChegou = {
  id: string
  quantidade: number
  valorUnitario: Prisma.Decimal
  doEstoque: boolean
  /** Só o item recebido entra no estoque: o de prateleira já estava lá. */
  chegouEm: Date | null
  skuTiny: string | null
  /** Os outros SKUs do item que junta mais de um produto do Tiny. */
  skusExtrasTiny?: readonly string[] | null
  descricaoLivre: string | null
  produto: { nome: string; skuTiny: string | null } | null
}

/** A observação do lançamento, que o Tiny limita a 100 caracteres. */
export function observacaoDaChegada(codigo: string, teste: boolean): string {
  return `${teste ? 'TESTE · ' : ''}Chegou · ${codigo} · Catálogo de Presentes`.slice(0, 100)
}

/**
 * Uma entrada por SKU de cada item que chegou: o item que junta dois produtos
 * do Tiny ("Cuia + Vela") entra como os dois, e o preço fica na primeira, como
 * no pedido. O específico da casa (`doEstoque`) já estava
 * na prateleira, então não entra de novo; item sem SKU não tem como entrar, e
 * o "Chegou" já barra esse caso antes.
 */
export function entradasDaChegada(
  solicitacao: { codigo: string; teste: boolean },
  itens: readonly ItemQueChegou[],
): Prisma.EntradaEstoqueTinyCreateManyInput[] {
  const observacao = observacaoDaChegada(solicitacao.codigo, solicitacao.teste)
  return itens.flatMap((item) => {
    const skus = skusDoItem(item)
    if (item.doEstoque || !item.chegouEm || !skus.length || item.quantidade <= 0) return []
    return skus.map((sku, n) => ({
      origem: 'chegada' as const,
      solicitacaoItemId: item.id,
      sku,
      descricao: item.produto?.nome ?? item.descricaoLivre ?? 'Presente',
      quantidade: item.quantidade,
      precoUnitario: n === 0 ? item.valorUnitario : null,
      observacao,
    }))
  })
}

/** Grava as entradas do que chegou. Chegar de novo depois de uma volta não duplica. */
export async function gravarEntradasDaChegada(
  tx: Banco,
  solicitacaoId: string,
  usuarioId: string | null,
): Promise<number> {
  const s = await tx.solicitacao.findUniqueOrThrow({
    where: { id: solicitacaoId },
    select: {
      codigo: true,
      teste: true,
      itens: {
        select: {
          id: true,
          quantidade: true,
          valorUnitario: true,
          doEstoque: true,
          chegouEm: true,
          skuTiny: true,
          skusExtrasTiny: true,
          descricaoLivre: true,
          produto: { select: { nome: true, skuTiny: true } },
        },
      },
    },
  })
  const entradas = entradasDaChegada(s, s.itens)
  if (!entradas.length) return 0
  const { count } = await tx.entradaEstoqueTiny.createMany({
    data: entradas.map((e) => ({ ...e, criadoPorId: usuarioId })),
    skipDuplicates: true,
  })
  return count
}

export type Reposicao = {
  conta: ContaTiny
  tinyProdutoId: string
  sku: string
  descricao: string
  quantidade: number
  precoUnitario: string | null
  observacao: string
}

/** A compra de reposição: entra no estoque, sem pedido nem destinatário. */
export async function gravarReposicao(r: Reposicao, usuario: { id: string; nome: string }) {
  return db.$transaction(async (tx) => {
    const entrada = await tx.entradaEstoqueTiny.create({
      data: {
        conta: r.conta,
        origem: 'reposicao',
        sku: r.sku,
        tinyProdutoId: r.tinyProdutoId,
        descricao: r.descricao,
        quantidade: r.quantidade,
        precoUnitario: r.precoUnitario ? new Prisma.Decimal(r.precoUnitario) : null,
        observacao: r.observacao.slice(0, 100),
        criadoPorId: usuario.id,
      },
    })
    await tx.eventoTiny.create({
      data: {
        tipo: 'estoque',
        mensagem: `${usuario.nome} lançou a entrada de ${r.quantidade}× ${r.descricao} (${r.sku}).`,
        usuarioId: usuario.id,
      },
    })
    return entrada
  })
}

/**
 * Sem resposta do Tiny não dá para saber se a entrada entrou: tentar de novo
 * sozinho poderia somar duas vezes. Esse caso para e espera alguém conferir.
 * O "excesso de acessos" é recusa explícita, e esse sim tenta de novo.
 */
export function semRespostaDoTiny(erro: unknown): boolean {
  return erro instanceof ErroDoTiny && erro.codigo === null
}

export type ResultadoDasEntradas = { enviadas: number; falhas: number; adiadas: number }

/** Leva ao Tiny as entradas pendentes da conta, uma chamada por vez. */
export async function processarEntradas(
  conta: ContaTiny,
  fim: number,
  antesDeChamar: () => Promise<void>,
  agora: () => Date,
): Promise<ResultadoDasEntradas & { interrompida: string | null }> {
  const resultado = { enviadas: 0, falhas: 0, adiadas: 0, interrompida: null as string | null }
  while (Date.now() < fim) {
    const proxima = await db.entradaEstoqueTiny.findFirst({
      where: { conta, envio: 'pendente', proximaTentativaEm: { lte: agora() } },
      orderBy: { criadoEm: 'asc' },
      select: { id: true },
    })
    if (!proxima) break

    const reservada = await db.entradaEstoqueTiny.updateMany({
      where: { id: proxima.id, envio: 'pendente' },
      data: { envio: 'processando', tentativas: { increment: 1 } },
    })
    if (reservada.count === 0) continue

    const entrada = await db.entradaEstoqueTiny.findUniqueOrThrow({ where: { id: proxima.id } })
    try {
      const idProduto = entrada.tinyProdutoId ?? (await acharProduto(conta, entrada, antesDeChamar))
      await antesDeChamar()
      const lancado = await lancarEntradaNoEstoque(conta, {
        idProduto,
        quantidade: entrada.quantidade,
        precoUnitario: entrada.precoUnitario?.toFixed(2) ?? null,
        observacoes: entrada.observacao,
      })
      await db.$transaction(async (tx) => {
        await tx.entradaEstoqueTiny.update({
          where: { id: entrada.id },
          data: {
            envio: 'enviado',
            enviadoEm: agora(),
            tinyProdutoId: idProduto,
            tinyLancamentoId: lancado.id || null,
            saldoDepois: lancado.saldo || null,
            erro: null,
          },
        })
        await tx.eventoTiny.create({
          data: {
            tipo: 'estoque',
            mensagem: `Entrada de ${entrada.quantidade}× ${entrada.descricao} (${entrada.sku}) lançada no estoque${lancado.saldo ? `; saldo ${lancado.saldo}` : ''}.`,
          },
        })
      })
      resultado.enviadas++
    } catch (erro) {
      const tipo = classificarErro(erro)
      const mensagem = erro instanceof Error ? erro.message : 'Erro desconhecido.'
      const conferir = semRespostaDoTiny(erro)
      const desiste =
        conferir ||
        tipo === 'recusado' ||
        tipo === 'duplicidade' ||
        entrada.tentativas >= MAX_TENTATIVAS
      const texto = conferir
        ? `${mensagem} Confira no Tiny se a entrada foi lançada antes de reenviar.`
        : mensagem
      await db.entradaEstoqueTiny.update({
        where: { id: entrada.id },
        data: {
          envio: desiste ? 'falhou' : 'pendente',
          erro: texto,
          proximaTentativaEm: proximaTentativa(entrada.tentativas, agora()),
        },
      })
      await db.eventoTiny.create({
        data: {
          tipo: 'estoque',
          mensagem:
            `Entrada de ${entrada.descricao} (${entrada.sku}) ${desiste ? 'parou' : 'adiada'}: ${texto}`.slice(
              0,
              500,
            ),
        },
      })
      if (desiste) resultado.falhas++
      else resultado.adiadas++
      if (tipo === 'configuracao') {
        resultado.interrompida = mensagem
        break
      }
    }
  }
  return resultado
}

async function acharProduto(
  conta: ContaTiny,
  entrada: EntradaEstoqueTiny,
  antesDeChamar: () => Promise<void>,
): Promise<string> {
  await antesDeChamar()
  const conferencia = conferirSku(entrada.sku, await pesquisarProdutos(conta, entrada.sku))
  if (!conferencia.ok || !conferencia.produto?.id) {
    throw new ErroDoTiny(
      conferencia.ok ? `O Tiny não informou o produto de "${entrada.sku}".` : conferencia.erro,
      PRODUTO_FORA_DO_CADASTRO,
    )
  }
  return conferencia.produto.id
}

/** Volta a entrada parada para a fila, depois de alguém conferir no Tiny. */
export async function reabrirEntrada(id: string, usuario: { id: string; nome: string }) {
  return db.$transaction(async (tx) => {
    const { count } = await tx.entradaEstoqueTiny.updateMany({
      where: { id, envio: 'falhou' },
      data: { envio: 'pendente', tentativas: 0, erro: null, proximaTentativaEm: new Date() },
    })
    if (count) {
      await tx.eventoTiny.create({
        data: {
          tipo: 'estoque',
          mensagem: `${usuario.nome} reenviou uma entrada no estoque.`,
          usuarioId: usuario.id,
        },
      })
    }
    return count > 0
  })
}
