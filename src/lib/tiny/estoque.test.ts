import { describe, expect, it } from 'vitest'
import { Prisma } from '@prisma/client'
import { entradasDaChegada, observacaoDaChegada, semRespostaDoTiny } from './estoque'
import { ErroDoTiny } from './erros'
import { entradaNoEstoqueSchema } from '@/lib/validators/tiny'

const item = (sobrescritas: Partial<Parameters<typeof entradasDaChegada>[1][number]> = {}) => ({
  id: 'item-1',
  quantidade: 2,
  valorUnitario: new Prisma.Decimal('129.90'),
  doEstoque: false,
  chegouEm: new Date('2026-12-08T12:00:00Z') as Date | null,
  skuTiny: null,
  descricaoLivre: null,
  produto: { nome: "Whisky Buchanan's", skuTiny: 'CONS-0049-5' },
  ...sobrescritas,
})

describe('entrada no estoque quando o item chega', () => {
  const solicitacao = { codigo: 'SOL-2026-0025', teste: false }

  it('lança uma entrada por item, com SKU, quantidade e o valor congelado', () => {
    const [entrada] = entradasDaChegada(solicitacao, [item()])
    expect(entrada).toMatchObject({
      origem: 'chegada',
      solicitacaoItemId: 'item-1',
      sku: 'CONS-0049-5',
      descricao: "Whisky Buchanan's",
      quantidade: 2,
      observacao: 'Chegou · SOL-2026-0025 · Catálogo de Presentes',
    })
    expect(String(entrada!.precoUnitario)).toBe('129.9')
  })

  it('o item de fora do catálogo entra com o SKU informado no "Chegou"', () => {
    const externo = item({ produto: null, descricaoLivre: 'Perfume', skuTiny: ' CONS-0099 ' })
    expect(entradasDaChegada(solicitacao, [externo])[0]).toMatchObject({
      sku: 'CONS-0099',
      descricao: 'Perfume',
    })
  })

  it('o item que junta dois produtos entra como os dois, com o preço só na primeira', () => {
    const cuiaEVela = item({
      produto: null,
      descricaoLivre: 'Cuia + Vela',
      skuTiny: '020-1',
      skusExtrasTiny: ['VELA-07'],
    })
    const entradas = entradasDaChegada(solicitacao, [cuiaEVela])
    expect(entradas.map((e) => [e.sku, e.quantidade])).toEqual([
      ['020-1', 2],
      ['VELA-07', 2],
    ])
    expect(entradas[1]!.precoUnitario).toBeNull()
  })

  it('o específico da casa já estava na prateleira, e item sem SKU não tem como entrar', () => {
    const daCasa = item({ id: 'a', doEstoque: true })
    const semSku = item({ id: 'b', produto: { nome: 'Caneca', skuTiny: null } })
    expect(entradasDaChegada(solicitacao, [daCasa, semSku])).toEqual([])
  })

  it('o item que não chegou, como o de prateleira do mesmo pedido, não entra', () => {
    expect(entradasDaChegada(solicitacao, [item({ chegouEm: null })])).toEqual([])
  })

  it('o teste vai marcado, como no pedido', () => {
    expect(observacaoDaChegada('SOL-2026-0001', true)).toMatch(/^TESTE · Chegou/)
  })
})

describe('falha na entrada', () => {
  it('sem resposta do Tiny não tenta de novo sozinha: poderia somar duas vezes', () => {
    expect(semRespostaDoTiny(new ErroDoTiny('O Tiny não respondeu a tempo.', null))).toBe(true)
    expect(semRespostaDoTiny(new ErroDoTiny('Excesso de acessos.', 6))).toBe(false)
  })
})

describe('formulário de reposição', () => {
  const base = { conta: 'consultoria', tinyProdutoId: '123', quantidade: '10', observacao: '' }

  it('aceita o custo com vírgula, com ponto ou vazio', () => {
    const custo = (precoUnitario: string) =>
      entradaNoEstoqueSchema.parse({ ...base, precoUnitario }).precoUnitario
    expect(custo('1.234,56')).toBe('1234.56')
    expect(custo('12,5')).toBe('12.5')
    expect(custo('12.50')).toBe('12.50')
    expect(custo('')).toBeNull()
  })

  it('recusa quantidade zero ou quebrada', () => {
    const r = (quantidade: string) =>
      entradaNoEstoqueSchema.safeParse({ ...base, quantidade, precoUnitario: '' }).success
    expect(r('0')).toBe(false)
    expect(r('1,5')).toBe(false)
    expect(r('3')).toBe(true)
  })
})
