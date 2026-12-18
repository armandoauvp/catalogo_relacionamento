import { describe, expect, it } from 'vitest'
import { conferirSku, lerPlanilhaDeSkus, separarSkus, skusACorrigir, skusDoItem } from './skus'

const doTiny = [
  { codigo: 'PRES-VINHO-01', nome: 'Vinho El Enemigo', tipoVariacao: 'N' },
  { codigo: 'PRES-VINHO-010', nome: 'Vinho Alma Negra', tipoVariacao: 'N' },
  { codigo: 'BEBIDAS', nome: 'Bebidas', tipoVariacao: 'P' },
]

describe('conferirSku', () => {
  it('aceita o código exato, sem diferença de caixa nem espaço', () => {
    expect(conferirSku(' pres-vinho-01 ', doTiny)).toMatchObject({
      ok: true,
      nomeNoTiny: 'Vinho El Enemigo',
    })
  })

  it('não aceita o código que a busca trouxe só por conter o texto', () => {
    expect(conferirSku('PRES-VINHO-0', doTiny).ok).toBe(false)
  })

  it('recusa o produto-pai de variações, que o Tiny não vende', () => {
    const r = conferirSku('BEBIDAS', doTiny)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.erro).toMatch(/variações/)
  })
})

describe('lerPlanilhaDeSkus', () => {
  const catalogo = [
    { id: 'p1', nome: 'Vinho El Enemigo', skuTiny: null },
    { id: 'p2', nome: 'Caneca AUVP', skuTiny: 'CANECA-ANTIGA' },
  ]

  it('acha as colunas pelo nome, depois de linhas de título, e casa o presente sem acento', () => {
    const r = lerPlanilhaDeSkus(
      [
        ['Correspondência de SKUs'],
        ['Presente', 'Código atual no Olist', 'SKU no Tiny'],
        ['vinho el enemigo', '', 'PRES-VINHO-01'],
        ['Caneca AUVP', 'X', 'PRES-CANECA'],
      ],
      catalogo,
    )
    expect(r.faltando).toEqual([])
    expect(r.linhas).toEqual([
      {
        linha: 3,
        presente: 'vinho el enemigo',
        sku: 'PRES-VINHO-01',
        produtoId: 'p1',
        skuAtual: null,
        erro: null,
      },
      {
        linha: 4,
        presente: 'Caneca AUVP',
        sku: 'PRES-CANECA',
        produtoId: 'p2',
        skuAtual: 'CANECA-ANTIGA',
        erro: null,
      },
    ])
  })

  it('pula a linha sem SKU e aponta presente desconhecido ou repetido', () => {
    const r = lerPlanilhaDeSkus(
      [
        ['Presente', 'SKU'],
        ['Vinho El Enemigo', ''],
        ['Vinho Inexistente', 'X1'],
        ['Caneca AUVP', 'A'],
        ['Caneca AUVP', 'B'],
      ],
      catalogo,
    )
    expect(r.linhas.map((l) => [l.linha, l.erro])).toEqual([
      [3, 'Presente não encontrado no catálogo: confira o nome.'],
      [4, null],
      [5, 'Presente repetido (também na linha 4).'],
    ])
  })

  it('diz quais colunas faltam quando não acha o cabeçalho', () => {
    expect(lerPlanilhaDeSkus([['Nome', 'Preço']], catalogo).faltando).toEqual([
      'Presente',
      'SKU no Tiny',
    ])
  })
})

describe('corrigir SKU no reenvio', () => {
  const itens = [
    { id: 'a', nome: 'Kit Caneca', sku: 'AUVP-BRINDES-CONSULTORIA' },
    { id: 'b', nome: 'Cerveja IPA', sku: 'CONS-0021-3' },
    { id: 'c', nome: 'Kit Mochila', sku: null },
  ]

  it('só o SKU que mudou é correção', () => {
    expect(skusACorrigir(itens, { a: ' CONS-0015-2 ', b: 'CONS-0021-3', c: 'CONS-0040' })).toEqual([
      { itemId: 'a', nome: 'Kit Caneca', sku: 'CONS-0015-2' },
      { itemId: 'c', nome: 'Kit Mochila', sku: 'CONS-0040' },
    ])
  })

  it('campo vazio deixa o item como está', () => {
    expect(skusACorrigir(itens, { a: '  ', c: '' })).toEqual([])
  })
})

describe('vários SKUs num item', () => {
  it('separa por vírgula, ponto e vírgula ou linha, sem vazio nem repetido', () => {
    expect(separarSkus(' 020-1 ;VELA-07,\n020-1, ')).toEqual(['020-1', 'VELA-07'])
    expect(separarSkus(undefined)).toEqual([])
  })

  it('o SKU do item vale antes do presente, e os extras vêm depois', () => {
    expect(skusDoItem({ skuTiny: '020-1', skusExtrasTiny: ['VELA-07'], produto: null })).toEqual([
      '020-1',
      'VELA-07',
    ])
    expect(skusDoItem({ skuTiny: null, produto: { skuTiny: 'CONS-1' } })).toEqual(['CONS-1'])
  })

  it('sem o primeiro, o item ainda não tem SKU, mesmo com extras', () => {
    expect(skusDoItem({ skuTiny: null, skusExtrasTiny: ['VELA-07'], produto: null })).toEqual([])
  })
})
