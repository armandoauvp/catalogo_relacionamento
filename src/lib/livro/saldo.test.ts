import { describe, expect, it } from 'vitest'
import { calcularSaldo } from './saldo'

const base = {
  vendidos: 0,
  doados: 0,
  doacoesPorVenda: 1,
  estoque: 446 as number | null,
  estoqueCobreDoacao: true,
  limiteDeAlerta: 100,
}

describe('saldo da Iniciativa do Livro', () => {
  it('a doar é vendido × doações por venda − doado', () => {
    expect(calcularSaldo({ ...base, vendidos: 30, doados: 10 }).aDoar).toBe(20)
    expect(calcularSaldo({ ...base, vendidos: 30, doados: 10, doacoesPorVenda: 2 }).aDoar).toBe(50)
  })

  it('a doar nunca é negativo, mesmo com doação antecipada', () => {
    expect(calcularSaldo({ ...base, vendidos: 5, doados: 20 }).aDoar).toBe(0)
  })

  it('reserva o a doar e divide o resto por venda + doação', () => {
    const saldo = calcularSaldo({ ...base, vendidos: 46, doados: 0, estoque: 446 })
    // 446 − 46 = 400 livres; cada venda nova leva 2.
    expect(saldo.vendasQueOEstoqueAtende).toBe(200)
    expect(saldo.alerta).toBeNull()
  })

  it('o alerta de compromisso vence o de estoque baixo', () => {
    const saldo = calcularSaldo({ ...base, vendidos: 60, doados: 0, estoque: 50 })
    expect(saldo.alerta).toEqual({ tipo: 'compromisso', faltam: 10 })
    expect(saldo.vendasQueOEstoqueAtende).toBe(0)
  })

  it('estoque livre abaixo do limite é aviso de estoque baixo', () => {
    const saldo = calcularSaldo({ ...base, vendidos: 20, doados: 0, estoque: 100 })
    expect(saldo.alerta).toEqual({ tipo: 'baixo', restam: 80 })
  })

  it('estoque infinito não gera aviso e não vira zero', () => {
    const saldo = calcularSaldo({ ...base, vendidos: 500, estoque: null })
    expect(saldo.estoque).toBeNull()
    expect(saldo.vendasQueOEstoqueAtende).toBeNull()
    expect(saldo.alerta).toBeNull()
  })

  it('com a doação vindo de outro lote, a loja só atende a venda', () => {
    const cobre = calcularSaldo({ ...base, vendidos: 46, estoque: 446 })
    const naoCobre = calcularSaldo({
      ...base,
      vendidos: 46,
      estoque: 446,
      estoqueCobreDoacao: false,
    })
    expect(cobre.vendasQueOEstoqueAtende).toBe(200)
    expect(naoCobre.vendasQueOEstoqueAtende).toBe(446)
    // Sem reserva, o estoque baixo não dispara compromisso.
    const pouco = calcularSaldo({ ...base, vendidos: 60, estoque: 50, estoqueCobreDoacao: false })
    expect(pouco.alerta).toEqual({ tipo: 'baixo', restam: 50 })
  })
})
