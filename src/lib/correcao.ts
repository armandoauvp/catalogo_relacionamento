import { type Perfil, StatusSolicitacao } from '@prisma/client'
import { linkDeCompraEditavel } from './compras'
import { formatarBRL } from './money'
import { pode } from './permissions'

/**
 * Correção do pedido pelo Admin, depois de criado.
 *
 * Vale até a compra, na mesma janela da troca de link, e em "Deu problema"
 * enquanto o pedido não foi ao Tiny. Item já marcado como comprado não muda
 * nem sai: o que foi comprado é o que vai.
 *
 * Cada campo que muda vira uma linha em `SolicitacaoAlteracao`, com o antes e
 * o depois em texto: a solicitação continua legível como foi pedida.
 */

export function correcaoCabe(status: StatusSolicitacao, foiAoTiny = false): boolean {
  if (linkDeCompraEditavel(status)) return true
  // "Deu problema" é justamente quando se corrige (trocar o vinho que acabou,
  // completar o endereço). Mas o pedido que já foi ao Tiny tem lá os itens e o
  // endereço de antes, e corrigir só aqui faria os dois divergirem.
  return status === StatusSolicitacao.deu_problema && !foiAoTiny
}

export type ItemComparavel = {
  /** Nulo no item que a correção acrescenta. */
  id: string | null
  nome: string
  produtoId: string | null
  urlExterna: string | null
  comoComprar: string | null
  valorUnitario: string
  quantidade: number
  doEstoque: boolean
}

export type DadosDaCorrecao = {
  /** O nome de quem responde pelo pedido. */
  consultor: string
  entregaDestinatario: string
  entregaCep: string
  entregaLogradouro: string
  entregaNumero: string
  entregaComplemento: string | null
  entregaBairro: string
  entregaCidade: string
  entregaUf: string
  /** O motivo já em texto, "Aniversário" ou o "outro" escrito. */
  motivo: string
  saudacaoCarta: string
  mensagemCarta: string
  observacoes: string | null
  /** "Sim" ou "Não": a linha do tempo mostra o texto. */
  entregaDireta: string
  itens: ItemComparavel[]
}

export type Alteracao = { campo: string; antes: string | null; depois: string | null }

const ROTULO_DO_CAMPO: Record<Exclude<keyof DadosDaCorrecao, 'itens'>, string> = {
  consultor: 'Consultor',
  entregaDestinatario: 'Quem recebe',
  entregaCep: 'CEP',
  entregaLogradouro: 'Logradouro',
  entregaNumero: 'Número',
  entregaComplemento: 'Complemento',
  entregaBairro: 'Bairro',
  entregaCidade: 'Cidade',
  entregaUf: 'UF',
  motivo: 'Motivo',
  saudacaoCarta: 'Saudação da carta',
  mensagemCarta: 'Carta',
  observacoes: 'Observações',
  entregaDireta: 'Entrega direta ao cliente',
}

/** O item numa linha, do jeito que a linha do tempo mostra. */
export function rotuloDoItem(item: ItemComparavel): string {
  const partes = [
    `${item.quantidade}× ${item.nome}`,
    formatarBRL(item.valorUnitario),
    item.doEstoque ? 'do estoque' : null,
    item.urlExterna,
    item.comoComprar ? `como comprar: ${item.comoComprar}` : null,
  ]
  return partes.filter(Boolean).join(' · ')
}

const vazioComoNulo = (v: string | null) => (v && v.trim() ? v.trim() : null)

/** O que mudou entre o pedido gravado e a correção, campo a campo e item a item. */
export function alteracoesDaCorrecao(antes: DadosDaCorrecao, depois: DadosDaCorrecao): Alteracao[] {
  const mudancas: Alteracao[] = []

  for (const campo of Object.keys(ROTULO_DO_CAMPO) as (keyof typeof ROTULO_DO_CAMPO)[]) {
    const a = vazioComoNulo(antes[campo])
    const d = vazioComoNulo(depois[campo])
    if (a !== d) mudancas.push({ campo: ROTULO_DO_CAMPO[campo], antes: a, depois: d })
  }

  const depoisPorId = new Map(depois.itens.filter((i) => i.id).map((i) => [i.id, i]))
  for (const item of antes.itens) {
    const novo = item.id ? depoisPorId.get(item.id) : undefined
    if (!novo) {
      mudancas.push({ campo: 'Item retirado', antes: rotuloDoItem(item), depois: null })
      continue
    }
    const a = rotuloDoItem(item)
    const d = rotuloDoItem(novo)
    if (a !== d) mudancas.push({ campo: 'Item corrigido', antes: a, depois: d })
  }
  for (const item of depois.itens.filter((i) => !i.id)) {
    mudancas.push({ campo: 'Item acrescentado', antes: null, depois: rotuloDoItem(item) })
  }

  return mudancas
}

/**
 * O item comprado ficou como estava? A tela já trava a linha; a action confere
 * de novo, porque o que foi comprado é o que vai.
 */
export function compradoIntacto(
  antes: ItemComparavel,
  depois: ItemComparavel | undefined,
): boolean {
  return depois !== undefined && rotuloDoItem(antes) === rotuloDoItem(depois)
}

/**
 * Quem pode ficar como consultor do pedido: quem está ativo e pode criar
 * solicitação. A troca serve ao pedido lançado no nome errado (Lilian,
 * 14/12/2026); o gasto do mês passa a contar para o novo dono.
 */
export function podeSerConsultor(usuario: { ativo: boolean; perfil: Perfil }): boolean {
  return usuario.ativo && pode(usuario.perfil, 'solicitacao.criar')
}
