import { describe, expect, it } from 'vitest'
import { StatusSolicitacao } from '@prisma/client'
import { demandaDoPresente, despachoDoPresente, faseDoPresente, PONTE } from './ponte'

describe('o presente entregue conta como despachado', () => {
  const itens = [{ quantidade: 2 }, { quantidade: 1 }]

  it('entregue lança a soma das peças do pedido', () => {
    expect(despachoDoPresente('entregue', itens)).toBe(3)
    expect(despachoDoPresente('cliente_confirmou', itens)).toBe(3)
  })

  it('devolvido também saiu: lança, e o banco impede lançar duas vezes', () => {
    expect(despachoDoPresente('devolvido', itens)).toBe(3)
  })

  it('nenhum outro status lança', () => {
    const lancam: StatusSolicitacao[] = ['entregue', 'cliente_confirmou', 'devolvido']
    const outros = Object.values(StatusSolicitacao).filter((s) => !lancam.includes(s))
    for (const status of outros) expect(despachoDoPresente(status, itens), status).toBeNull()
  })

  it('pedido sem peças não lança zero', () => {
    expect(despachoDoPresente('entregue', [])).toBeNull()
  })
})

const AGORA = new Date('2026-10-09T15:00:00Z')

describe('fase da demanda para cada status do presente', () => {
  it('antes da aprovação, o presente não é da Logística', () => {
    expect(faseDoPresente('pendente')).toBe('arquivar')
    expect(faseDoPresente('aguardando_aprovacao')).toBe('arquivar')
  })

  it('aprovado entra na trilha: esperando compra, ou já em execução com estoque', () => {
    expect(faseDoPresente('aguardando_compra')).toBe('aguardando_suprimentos')
    // Comprado ainda não chegou: só o "Chegou" põe a demanda em execução.
    expect(faseDoPresente('comprado')).toBe('aguardando_suprimentos')
    expect(faseDoPresente('organizando_envio')).toBe('em_execucao')
  })

  it('entregue conclui; problema volta para revisão; cancelado é arquivado', () => {
    expect(faseDoPresente('entregue')).toBe('concluido')
    expect(faseDoPresente('cliente_confirmou')).toBe('concluido')
    expect(faseDoPresente('deu_problema')).toBe('revisao')
    expect(faseDoPresente('cancelado')).toBe('arquivar')
  })

  it('devolvido também conclui: é final, e em revisão ficaria atrasado para sempre', () => {
    expect(faseDoPresente('devolvido')).toBe('concluido')
  })

  it('todo status tem destino definido', () => {
    for (const status of Object.values(StatusSolicitacao)) {
      expect(faseDoPresente(status)).not.toBeUndefined()
    }
  })
})

describe('a demanda que o presente abre', () => {
  const presente = {
    codigo: 'SOL-2026-0007',
    clienteNome: 'Marina Alves Pereira',
    itens: [
      { nome: 'Kit Café', quantidade: 1 },
      { nome: 'Caneca AUVP', quantidade: 2 },
    ],
  }

  it('leva o código e o cliente no título, e os itens com quantidade', () => {
    const d = demandaDoPresente(presente, 'organizando_envio', 'em_execucao', AGORA)
    expect(d.titulo).toBe('Presente para Marina Alves Pereira (SOL-2026-0007)')
    expect(d.itens).toEqual(['Kit Café', '2× Caneca AUVP'])
    expect(d.origem).toBe('solicitacao')
    expect(d.departamento).toBe(PONTE.departamento)
    expect(d.complexidade).toBe('media')
  })

  it('a previsão é mais longa quando ainda há compra, e vence no fim do dia', () => {
    const comEstoque = demandaDoPresente(presente, 'organizando_envio', 'em_execucao', AGORA)
    const comCompra = demandaDoPresente(
      presente,
      'aguardando_compra',
      'aguardando_suprimentos',
      AGORA,
    )
    // 09/10 + 7 dias = 16/10, até 23:59:59.999 em São Paulo.
    expect(comEstoque.previsaoConclusao?.toISOString()).toBe('2026-10-17T02:59:59.999Z')
    expect(comCompra.previsaoConclusao!.getTime()).toBeGreaterThan(
      comEstoque.previsaoConclusao!.getTime(),
    )
  })

  it('um item só é complexidade baixa', () => {
    const d = demandaDoPresente(
      { ...presente, itens: [{ nome: 'Livro AUVP', quantidade: 1 }] },
      'organizando_envio',
      'em_execucao',
      AGORA,
    )
    expect(d.complexidade).toBe('baixa')
    expect(d.concluidaEm).toBeNull()
  })
})
