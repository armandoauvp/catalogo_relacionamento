import { describe, expect, it } from 'vitest'
import { Prisma } from '@prisma/client'
import { linhasDoItem } from './fila'

const item = {
  skuTiny: null,
  descricaoLivre: null,
  quantidade: 1,
  valorUnitario: new Prisma.Decimal('180.00'),
  produto: { nome: 'Kit Mochila AUVP', skuTiny: 'CONS-0010' },
}

describe('linhas do pedido de um presente', () => {
  it('o item com um SKU é uma linha, com o valor dele', () => {
    expect(linhasDoItem(item)).toEqual([
      {
        codigo: 'CONS-0010',
        descricao: 'Kit Mochila AUVP',
        quantidade: 1,
        valorUnitario: '180.00',
      },
    ])
  })

  it('o item que junta dois produtos sai em duas linhas, e o total não muda', () => {
    const linhas = linhasDoItem({
      ...item,
      produto: null,
      descricaoLivre: 'Cuia + Vela',
      skuTiny: '020-1',
      skusExtrasTiny: ['VELA-07'],
    })
    expect(linhas.map((l) => [l.codigo, l.quantidade, l.valorUnitario])).toEqual([
      ['020-1', 1, '180.00'],
      ['VELA-07', 1, '0.00'],
    ])
  })
})
