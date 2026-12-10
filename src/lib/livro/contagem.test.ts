import { describe, expect, it } from 'vitest'
import { chaveDaVenda, contaComoVenda } from './contagem'

describe('o que conta como livro vendido', () => {
  it('pago conta', () => {
    expect(contaComoVenda({ situacao: 'open', pagamento: 'paid' })).toBe(true)
    expect(contaComoVenda({ situacao: 'closed', pagamento: 'paid' })).toBe(true)
  })

  it('pendente, autorizado e abandonado não contam', () => {
    expect(contaComoVenda({ situacao: 'open', pagamento: 'pending' })).toBe(false)
    expect(contaComoVenda({ situacao: 'open', pagamento: 'authorized' })).toBe(false)
    expect(contaComoVenda({ situacao: 'open', pagamento: 'abandoned' })).toBe(false)
  })

  it('cancelado não conta', () => {
    expect(contaComoVenda({ situacao: 'cancelled', pagamento: 'voided' })).toBe(false)
  })

  it('estornado sai da conta; o estorno parcial continua, o livro saiu', () => {
    expect(contaComoVenda({ situacao: 'closed', pagamento: 'refunded' })).toBe(false)
    expect(contaComoVenda({ situacao: 'closed', pagamento: 'partially_refunded' })).toBe(true)
  })

  it('cancelado depois de pago deixa de contar', () => {
    const antes = { situacao: 'open', pagamento: 'paid' }
    const depois = { ...antes, situacao: 'cancelled' }
    expect(contaComoVenda(antes)).toBe(true)
    expect(contaComoVenda(depois)).toBe(false)
  })

  it('a chave é pedido + linha, para unidades repetidas no mesmo pedido', () => {
    expect(chaveDaVenda('871310835', '1069079649')).toBe('871310835:1069079649')
    expect(chaveDaVenda('1', '2')).not.toBe(chaveDaVenda('1', '3'))
  })
})
