import { StatusSolicitacao } from '@prisma/client'
import { db } from './db'
import { formatarCpf, formatarTelefone } from './cpf'
import { formatarCep } from './cep'
import { formatarData } from './datas'
import { totalDosItens, type Dinheiro } from './money'
import { ROTULO_MOTIVO } from './validators/solicitacao'
import { chegaPelaCompra, precisaDeCompra, saiuParaEntrega } from './status'
import type { ColunaExport } from './export/linhas'
import { separarSkus } from './tiny/skus'
import {
  previaDaCarta,
  situacaoDaCarta,
  textoDaCarta,
  type PreviaDaCarta,
  type SituacaoDaCarta,
} from './carta'

/**
 * Pedido de expedição.
 *
 * Hoje a área monta uma planilha à mão com estes dados e manda para a
 * expedição. O objetivo é que a solicitação do consultor já produza o pedido
 * pronto, sem redigitação. A carta que o consultor escreveu vem junto: quem
 * embala o presente é quem a põe na caixa (pedido da Maria, 25/11/2026).
 *
 * Duas coisas mandam uma solicitação para cá:
 *
 * - o caminho normal: o Financeiro compra, e a Logística confirma que o item
 *   chegou (`confirmarChegada`). Comprado não é chegado, e a Logística só
 *   processa o que está com ela, por isso o pedido só vai ao Tiny daí;
 * - o atalho: itens que já estão em estoque não passam pelo Financeiro, e a
 *   aprovação já os libera para envio.
 *
 * O que foi comprado e ainda não chegou fica "a caminho", na mesma tela, para a
 * Logística saber o que vem e ter onde voltar quando o pacote chegar.
 */

export type ItemDoPedido = {
  produto: string
  quantidade: number
  deCatalogo: boolean
  /** Do estoque ou comprado, a expedição precisa saber o que separar. */
  jaEmEstoque: boolean
}

export type PedidoDeExpedicao = {
  id: string
  codigo: string
  data: Date
  status: StatusSolicitacao

  consultor: string
  cliente: string
  clienteCpf: string
  clienteTelefone: string | null

  destinatario: string
  cep: string
  logradouro: string
  numero: string
  complemento: string | null
  bairro: string
  cidade: string
  uf: string
  /** Uma linha só, no formato que a planilha usa hoje. */
  enderecoCompleto: string

  motivo: string
  observacoes: string | null
  /** A folha como o consultor a viu na revisão. */
  carta: PreviaDaCarta
  /** Quem cuida das cartas já a marcou como feita: a caixa não fecha sem ela. */
  situacaoDaCarta: SituacaoDaCarta
  itens: ItemDoPedido[]
  valorTotal: Dinheiro

  /** Fase 2: preenchidos quando o pedido for criado no ERP. */
  rastreio: string | null
  transportadora: string | null
  /** Situação do pedido no Tiny: "enviado" diz que saiu, mesmo sem rastreio. */
  tinyStatus: string | null
  /** Quando entrou em "organizando envio": a base do "sem rastreio há N dias". */
  naExpedicaoDesde: Date
  /** Marcada pelo Admin: fica fora do saldo e aparece com o selo. */
  teste: boolean
}

export type PendenciaDoEnvio = { texto: string; tom: 'warning' | 'error' }

/** Sem rastreio depois disto, o pacote provavelmente ficou esquecido. */
const DIAS_PARA_COBRAR_RASTREIO = 2

/**
 * O que ainda falta para o pacote sair, na própria tela da expedição, sem
 * precisar abrir o Tiny para descobrir. O rastreio é o fim do trabalho dela:
 * com ele, não há pendência.
 */
export function pendenciaDoEnvio(
  pedido: Pick<PedidoDeExpedicao, 'status' | 'rastreio' | 'naExpedicaoDesde'> & {
    tinyStatus?: string | null
  },
  tiny: { envio: string; situacao: string | null } | null,
  agora: Date = new Date(),
): PendenciaDoEnvio | null {
  if (pedido.status !== StatusSolicitacao.organizando_envio || saiuParaEntrega(pedido)) return null
  if (tiny?.envio === 'falhou') {
    return { texto: 'Não foi ao Tiny: corrija e reenvie na tela do Tiny.', tom: 'error' }
  }
  const dias = Math.floor((agora.getTime() - pedido.naExpedicaoDesde.getTime()) / 86_400_000)
  const ha = dias >= 1 ? ` há ${dias} ${dias === 1 ? 'dia' : 'dias'}` : ''
  if (tiny?.situacao === 'pronto_envio') {
    return { texto: `Pronto para envio${ha}: falta postar e registrar o rastreio.`, tom: 'warning' }
  }
  if (dias >= DIAS_PARA_COBRAR_RASTREIO) {
    return { texto: `Na expedição${ha}, ainda sem rastreio.`, tom: 'warning' }
  }
  return null
}

/** Por quanto tempo um pedido pronto aparece como "Novo" na fila. */
const HORAS_DE_NOVO = 24

/**
 * O pedido acabou de ficar pronto para processar? É o aviso de que há algo para
 * voltar a olhar: um presente de estoque recém-aprovado, ou um comprado que
 * acabou de chegar.
 */
export function chegouAgora(
  pedido: Pick<PedidoDeExpedicao, 'status' | 'rastreio' | 'naExpedicaoDesde'> & {
    tinyStatus?: string | null
  },
  agora: Date = new Date(),
): boolean {
  if (pedido.status !== StatusSolicitacao.organizando_envio || saiuParaEntrega(pedido)) return false
  return agora.getTime() - pedido.naExpedicaoDesde.getTime() < HORAS_DE_NOVO * 3_600_000
}

/**
 * O rastreio da solicitação é o que o Tiny devolveu? Então só se corrige lá: a
 * sincronização reescreve o daqui, e uma troca à mão divergiria do Tiny (João,
 * 09/12/2026).
 */
export function rastreioVeioDoTiny(
  daSolicitacao: string | null | undefined,
  doTiny: string | null | undefined,
): boolean {
  const codigo = daSolicitacao?.trim()
  return !!codigo && codigo === doTiny?.trim()
}

/** Dias inteiros entre a data e agora. */
export function diasDesde(data: Date, agora: Date = new Date()): number {
  return Math.max(0, Math.floor((agora.getTime() - data.getTime()) / 86_400_000))
}

/** Um item do pedido que está chegando, como o "Chegou" o confere. */
export type ItemNaChegada = {
  id: string
  produto: string
  quantidade: number
  /** Fora do catálogo: a Logística cadastra no Tiny e informa o SKU. */
  externo: boolean
  /** O do catálogo, ou o já informado numa chegada anterior que não andou. */
  sku: string | null
  /** Os outros SKUs do item fora do catálogo que junta mais de um produto. */
  extras?: readonly string[]
}

export type SkuDaChegada = {
  itemId: string
  sku: string
  /** Os demais SKUs do item que junta mais de um produto do Tiny. */
  extras: string[]
  externo: boolean
  /** Informado agora: fica gravado no item e, se for do catálogo, no presente. */
  informado: boolean
}

/**
 * O SKU de cada item na chegada, como a Lobby fazia: só existe para a
 * Logística o que chegou, foi conferido e está cadastrado no Tiny (Armando,
 * 27/11/2026). Vale o que a Logística digitar; sem isso, o do cadastro. O de
 * fora do catálogo e o presente novo, ainda sem SKU, precisam do digitado, e
 * o do cadastro errado se corrige digitando o certo (Murilo, 08/12/2026).
 * Faltando algum, a chegada não anda.
 */
export function skusDaChegada(
  itens: readonly Pick<ItemNaChegada, 'id' | 'produto' | 'externo' | 'sku' | 'extras'>[],
  informados: Readonly<Record<string, string | undefined>>,
): { ok: true; skus: SkuDaChegada[] } | { ok: false; erro: string } {
  const semSku: string[] = []
  const variosNoCatalogo: string[] = []
  const skus: SkuDaChegada[] = []
  for (const item of itens) {
    const digitados = separarSkus(informados[item.id])
    const atuais = separarSkus([item.sku ?? '', ...(item.extras ?? [])].join(','))
    const lista = digitados.length ? digitados : atuais
    if (!lista.length) {
      semSku.push(item.produto)
      continue
    }
    // O do catálogo é um presente, com um SKU: só o de fora junta vários.
    if (!item.externo && lista.length > 1) {
      variosNoCatalogo.push(item.produto)
      continue
    }
    // Digitar os mesmos SKUs do cadastro não é informar outros.
    const informado =
      digitados.length > 0 && digitados.join('|').toLowerCase() !== atuais.join('|').toLowerCase()
    const [sku, ...extras] = lista
    skus.push({ itemId: item.id, sku: sku!, extras, externo: item.externo, informado })
  }
  if (variosNoCatalogo.length) {
    return {
      ok: false,
      erro: `Só o presente fora do catálogo leva mais de um SKU: ${variosNoCatalogo.join(', ')}.`,
    }
  }
  if (semSku.length) {
    return { ok: false, erro: `Cadastre no Tiny e informe o SKU de: ${semSku.join(', ')}.` }
  }
  return { ok: true, skus }
}

export type SituacaoNoPedido = 'estoque' | 'chegou' | 'a caminho'

/** Um item comprado que ainda não chegou, com o pedido de onde ele é. */
export type ItemACaminho = ItemNaChegada & {
  solicitacaoId: string
  codigo: string
  consultor: string
  destinatario: string
  cidade: string
  uf: string
  teste: boolean
  /** Quando o Financeiro comprou este item: a base do "comprado há N dias". */
  compradoEm: Date
  /** O resto do pedido, para quem recebe saber o que vai junto. */
  junto: { produto: string; quantidade: number; situacao: SituacaoNoPedido }[]
}

/** O que o Recebimento lê de cada pedido comprado. */
const PEDIDO_COMPRADO = {
  id: true,
  codigo: true,
  dataSolicitacao: true,
  entregaDestinatario: true,
  entregaCidade: true,
  entregaUf: true,
  teste: true,
  consultor: { select: { nome: true } },
  itens: {
    select: {
      id: true,
      quantidade: true,
      descricaoLivre: true,
      produtoId: true,
      skuTiny: true,
      skusExtrasTiny: true,
      doEstoque: true,
      compradoEm: true,
      chegouEm: true,
      produto: {
        select: {
          nome: true,
          skuTiny: true,
          origem: true,
          controlaEstoque: true,
          estoque: true,
        },
      },
    },
  },
  historico: {
    where: { statusNovo: StatusSolicitacao.comprado },
    orderBy: { criadoEm: 'desc' },
    take: 1,
    select: { criadoEm: true },
  },
} as const

/**
 * O que o Financeiro comprou e ainda não chegou à Logística, item a item e
 * mais antigo primeiro. O de estoque do mesmo pedido não está aqui: já está
 * na prateleira, e aparece só como o que vai junto.
 */
export async function itensACaminho(): Promise<ItemACaminho[]> {
  const solicitacoes = await db.solicitacao.findMany({
    // A entrega direta não chega: a loja leva ao cliente.
    where: { status: StatusSolicitacao.comprado, entregaDireta: false },
    select: PEDIDO_COMPRADO,
  })
  const nome = (i: { produto: { nome: string } | null; descricaoLivre: string | null }) =>
    i.produto?.nome ?? i.descricaoLivre ?? '-'
  return solicitacoes
    .flatMap((s) => {
      const situacao = (i: (typeof s.itens)[number]): SituacaoNoPedido =>
        !chegaPelaCompra(i) ? 'estoque' : i.chegouEm ? 'chegou' : 'a caminho'
      return s.itens
        .filter((i) => situacao(i) === 'a caminho')
        .map((i) => ({
          id: i.id,
          produto: nome(i),
          quantidade: i.quantidade,
          externo: !i.produtoId,
          sku: i.skuTiny?.trim() || i.produto?.skuTiny?.trim() || null,
          extras: i.skusExtrasTiny,
          solicitacaoId: s.id,
          codigo: s.codigo,
          consultor: s.consultor.nome,
          destinatario: s.entregaDestinatario,
          cidade: s.entregaCidade,
          uf: s.entregaUf,
          teste: s.teste,
          compradoEm: i.compradoEm ?? s.historico[0]?.criadoEm ?? s.dataSolicitacao,
          junto: s.itens
            .filter((outro) => outro.id !== i.id)
            .map((outro) => ({
              produto: nome(outro),
              quantidade: outro.quantidade,
              situacao: situacao(outro),
            })),
        }))
    })
    .sort((a, b) => a.compradoEm.getTime() - b.compradoEm.getTime())
}

/**
 * Os números do aviso no menu e no painel: o que está pronto para a Logística
 * processar (na expedição, ainda sem rastreio) e o que está a caminho.
 */
export async function avisosDaExpedicao(): Promise<{ prontos: number; aCaminho: number }> {
  const [prontos, aCaminho] = await Promise.all([
    db.solicitacao.count({
      // A mesma conta de `saiuParaEntrega`: sem rastreio e sem "Enviado" no Tiny.
      where: {
        status: StatusSolicitacao.organizando_envio,
        rastreio: null,
        OR: [{ tinyStatus: null }, { tinyStatus: { notIn: ['enviado', 'entregue'] } }],
      },
    }),
    db.solicitacao.count({ where: { status: StatusSolicitacao.comprado, entregaDireta: false } }),
  ])
  return { prontos, aCaminho }
}

/**
 * De onde veio o SKU de um item, para quem recebe conferir (Maria, 18/12/2026):
 * do cadastro do presente, preenchido sozinho; informado por alguém no item,
 * no "Chegou" ou no Recebimento; ou ainda faltando.
 */
export type OrigemDoSku = 'cadastro' | 'informado' | 'falta'

export function origemDoSku(item: {
  skuTiny: string | null
  produto: { skuTiny: string | null } | null
}): OrigemDoSku {
  if (item.skuTiny?.trim()) return 'informado'
  if (item.produto?.skuTiny?.trim()) return 'cadastro'
  return 'falta'
}

/** Um item no cartão do pedido, inclusive o de estoque e o que já chegou. */
export type ItemDoRecebimento = ItemNaChegada & {
  situacao: SituacaoNoPedido
  origem: OrigemDoSku
  compradoEm: Date | null
  /** O SKU do cadastro que o Tiny não tem: aparece riscado, para trocar. */
  skuRecusado?: { sku: string; erro: string }
}

/**
 * O SKU do cadastro só é "automático" se o Tiny o tem (Maria, 18/12/2026): o
 * catálogo trazia códigos AUVP-... que nunca foram para lá, e a tela os dava
 * como certos. O que o Tiny recusa volta a faltar, com o código antigo à vista.
 * SKU fora do mapa (Tiny desligado, limite de chamadas) fica como estava.
 */
export function aplicarConferenciaDoTiny(
  pedidos: readonly PedidoACaminho[],
  recusados: ReadonlyMap<string, string>,
): PedidoACaminho[] {
  return pedidos.map((p) => ({
    ...p,
    itens: p.itens.map((i) => {
      const erro = i.origem === 'cadastro' && i.sku ? recusados.get(i.sku) : undefined
      if (!erro || !i.sku) return i
      return { ...i, origem: 'falta' as const, sku: null, skuRecusado: { sku: i.sku, erro } }
    }),
  }))
}

/** Os SKUs do cadastro que o Recebimento confere no Tiny: um por código. */
export function skusParaConferir(pedidos: readonly PedidoACaminho[]): string[] {
  const skus = pedidos.flatMap((p) =>
    p.itens.filter((i) => i.situacao === 'a caminho' && i.origem === 'cadastro').map((i) => i.sku),
  )
  return [...new Set(skus.filter((s): s is string => Boolean(s)))]
}

/** O pedido comprado, com todos os itens: o Recebimento mostra um por cartão. */
export type PedidoACaminho = {
  solicitacaoId: string
  codigo: string
  consultor: string
  destinatario: string
  cidade: string
  uf: string
  teste: boolean
  /** A compra mais antiga dos itens a caminho: a base do "comprado há N dias". */
  compradoEm: Date
  itens: ItemDoRecebimento[]
}

/** As abas do Recebimento: tudo, o que falta SKU e o que veio do cadastro. */
export type AbaDoRecebimento = 'todos' | 'falta' | 'cadastro'

/** O item a caminho que a aba mostra: é nele que alguém preenche ou confere. */
export function entraNaAba(item: ItemDoRecebimento, aba: AbaDoRecebimento): boolean {
  if (item.situacao !== 'a caminho') return false
  return aba === 'todos' || item.origem === aba
}

/**
 * Os pedidos comprados, um por cartão e mais antigo primeiro, com todos os
 * itens (Maria, 18/12/2026): em linhas soltas, o mesmo pedido aparecia duas
 * vezes, e o SKU só se via abrindo o "Chegou".
 */
export async function pedidosACaminho(): Promise<PedidoACaminho[]> {
  const solicitacoes = await db.solicitacao.findMany({
    // A entrega direta não chega: a loja leva ao cliente.
    where: { status: StatusSolicitacao.comprado, entregaDireta: false },
    select: PEDIDO_COMPRADO,
  })
  return solicitacoes
    .map((s) => {
      const itens: ItemDoRecebimento[] = s.itens.map((i) => ({
        id: i.id,
        produto: i.produto?.nome ?? i.descricaoLivre ?? '-',
        quantidade: i.quantidade,
        externo: !i.produtoId,
        sku: i.skuTiny?.trim() || i.produto?.skuTiny?.trim() || null,
        extras: i.skusExtrasTiny,
        situacao: !chegaPelaCompra(i) ? 'estoque' : i.chegouEm ? 'chegou' : 'a caminho',
        origem: origemDoSku(i),
        compradoEm: i.compradoEm,
      }))
      const compras = itens
        .filter((i) => i.situacao === 'a caminho')
        .map((i) => (i.compradoEm ?? s.historico[0]?.criadoEm ?? s.dataSolicitacao).getTime())
      return {
        solicitacaoId: s.id,
        codigo: s.codigo,
        consultor: s.consultor.nome,
        destinatario: s.entregaDestinatario,
        cidade: s.entregaCidade,
        uf: s.entregaUf,
        teste: s.teste,
        compradoEm: new Date(compras.length ? Math.min(...compras) : s.dataSolicitacao.getTime()),
        itens,
      }
    })
    .filter((p) => p.itens.some((i) => i.situacao === 'a caminho'))
    .sort((a, b) => a.compradoEm.getTime() - b.compradoEm.getTime())
}

/** Status em que a solicitação está sob responsabilidade da expedição. */
export const STATUS_DA_EXPEDICAO: readonly StatusSolicitacao[] = [
  StatusSolicitacao.organizando_envio,
] as const

export type FiltroDaExpedicao = {
  incluirEnviadas?: boolean
  de?: Date
  ate?: Date
}

export async function filaDeExpedicao(
  filtro: FiltroDaExpedicao = {},
): Promise<PedidoDeExpedicao[]> {
  const status = filtro.incluirEnviadas
    ? [...STATUS_DA_EXPEDICAO, StatusSolicitacao.entregue]
    : [...STATUS_DA_EXPEDICAO]

  const solicitacoes = await db.solicitacao.findMany({
    where: {
      status: { in: status },
      ...(filtro.de || filtro.ate
        ? {
            dataSolicitacao: {
              ...(filtro.de ? { gte: filtro.de } : {}),
              ...(filtro.ate ? { lte: filtro.ate } : {}),
            },
          }
        : {}),
    },
    include: {
      consultor: { select: { nome: true } },
      cliente: { select: { nome: true, cpf: true, telefone: true } },
      itens: {
        include: {
          produto: {
            select: { nome: true, origem: true, controlaEstoque: true, estoque: true },
          },
        },
      },
      historico: {
        where: { statusNovo: StatusSolicitacao.organizando_envio },
        orderBy: { criadoEm: 'desc' },
        take: 1,
        select: { criadoEm: true },
      },
    },
    // Mais antigas primeiro: a expedição trabalha por ordem de chegada.
    orderBy: { dataSolicitacao: 'asc' },
  })

  return solicitacoes.map((s) => ({
    id: s.id,
    codigo: s.codigo,
    data: s.dataSolicitacao,
    status: s.status,

    consultor: s.consultor.nome,
    cliente: s.cliente.nome,
    clienteCpf: formatarCpf(s.cliente.cpf),
    clienteTelefone: s.cliente.telefone ? formatarTelefone(s.cliente.telefone) : null,

    destinatario: s.entregaDestinatario,
    cep: formatarCep(s.entregaCep),
    logradouro: s.entregaLogradouro,
    numero: s.entregaNumero,
    complemento: s.entregaComplemento,
    bairro: s.entregaBairro,
    cidade: s.entregaCidade,
    uf: s.entregaUf,
    enderecoCompleto: [
      `${s.entregaLogradouro}, ${s.entregaNumero}`,
      s.entregaComplemento,
      s.entregaBairro,
      `${s.entregaCidade}/${s.entregaUf}`,
      `CEP ${formatarCep(s.entregaCep)}`,
    ]
      .filter(Boolean)
      .join(' - '),

    motivo: s.motivo === 'outro' ? (s.motivoOutro ?? 'Outro') : ROTULO_MOTIVO[s.motivo],
    observacoes: s.observacoes,
    carta: previaDaCarta({
      destinatario: s.entregaDestinatario,
      motivo: s.motivo,
      motivoOutro: s.motivoOutro ?? '',
      mensagem: s.mensagemCarta,
      remetente: s.consultor.nome,
      saudacao: s.saudacaoCarta,
    }),
    situacaoDaCarta: situacaoDaCarta(s),
    itens: s.itens.map((item) => ({
      produto: item.produto?.nome ?? item.descricaoLivre ?? '-',
      quantidade: item.quantidade,
      deCatalogo: item.produtoId !== null,
      // A mesma regra que decidiu a rota na aprovação: pela origem do produto,
      // e não pela contagem de peças, que a área não mantém.
      jaEmEstoque: !precisaDeCompra([item]),
    })),
    valorTotal: totalDosItens(
      s.itens.map((i) => ({ valorUnitario: i.valorUnitario, quantidade: i.quantidade })),
    ),

    rastreio: s.rastreio,
    transportadora: s.transportadora,
    tinyStatus: s.tinyStatus,
    naExpedicaoDesde: s.historico[0]?.criadoEm ?? s.dataSolicitacao,
    teste: s.teste,
  }))
}

/** Total de peças a separar, o número que a expedição olha primeiro. */
export function pecasASeparar(pedidos: readonly PedidoDeExpedicao[]): number {
  return pedidos.reduce((acc, p) => acc + p.itens.reduce((soma, i) => soma + i.quantidade, 0), 0)
}

/**
 * Linhas da planilha de expedição.
 *
 * Uma linha por item, como na planilha que a área monta hoje, a expedição
 * separa item a item, não pedido a pedido.
 */
export const COLUNAS_DA_EXPEDICAO = [
  { chave: 'codigo', titulo: 'Código', largura: 16, tipo: 'texto' },
  { chave: 'data', titulo: 'Data da solicitação', largura: 14, tipo: 'data' },
  { chave: 'destinatario', titulo: 'Destinatário', largura: 28, tipo: 'texto' },
  { chave: 'produto', titulo: 'Produto', largura: 36, tipo: 'texto' },
  { chave: 'quantidade', titulo: 'Quantidade', largura: 11, tipo: 'numero' },
  { chave: 'origem', titulo: 'Origem', largura: 14, tipo: 'texto' },
  { chave: 'cep', titulo: 'CEP', largura: 12, tipo: 'texto' },
  { chave: 'logradouro', titulo: 'Logradouro', largura: 30, tipo: 'texto' },
  { chave: 'numero', titulo: 'Número', largura: 10, tipo: 'texto' },
  { chave: 'complemento', titulo: 'Complemento', largura: 18, tipo: 'texto' },
  { chave: 'bairro', titulo: 'Bairro', largura: 20, tipo: 'texto' },
  { chave: 'cidade', titulo: 'Cidade', largura: 20, tipo: 'texto' },
  { chave: 'uf', titulo: 'UF', largura: 6, tipo: 'texto' },
  { chave: 'telefone', titulo: 'Telefone', largura: 16, tipo: 'texto' },
  { chave: 'cpf', titulo: 'CPF do cliente', largura: 16, tipo: 'texto' },
  { chave: 'motivo', titulo: 'Motivo do envio', largura: 22, tipo: 'texto' },
  { chave: 'observacoes', titulo: 'Observações', largura: 32, tipo: 'texto' },
  { chave: 'carta', titulo: 'Carta', largura: 60, tipo: 'texto' },
] as const satisfies readonly ColunaExport[]

export type LinhaDaExpedicao = Record<
  (typeof COLUNAS_DA_EXPEDICAO)[number]['chave'],
  string | number | null
>

export function linhasDaExpedicao(pedidos: readonly PedidoDeExpedicao[]): LinhaDaExpedicao[] {
  return pedidos.flatMap((p) =>
    p.itens.map<LinhaDaExpedicao>((item, indice) => ({
      codigo: p.codigo,
      data: formatarData(p.data),
      destinatario: p.destinatario,
      produto: item.produto,
      quantidade: item.quantidade,
      origem: item.jaEmEstoque ? 'Estoque' : 'Compra',
      cep: p.cep,
      logradouro: p.logradouro,
      numero: p.numero,
      complemento: p.complemento,
      bairro: p.bairro,
      cidade: p.cidade,
      uf: p.uf,
      telefone: p.clienteTelefone,
      cpf: p.clienteCpf,
      motivo: p.motivo,
      observacoes: p.observacoes,
      // Uma carta por pedido: repetida em cada item, pareceria uma carta por peça.
      carta: indice === 0 ? textoDaCarta(p.carta) : null,
    })),
  )
}
