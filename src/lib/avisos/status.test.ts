import { describe, expect, it } from 'vitest'
import { avisaOConsultor, avisoDeStatus } from './status'

const base = { codigo: 'SOL-2026-0009', destinatario: 'Ana Souza' }

describe('aviso de mudança de status ao consultor', () => {
  it('diz o status novo, para quem é o presente e o que acontece agora', () => {
    const a = avisoDeStatus({
      ...base,
      statusAnterior: 'pendente',
      statusNovo: 'aguardando_compra',
    })
    expect(a.tom).toBe('comum')
    expect(a.titulo).toBe('SOL-2026-0009: Aguardando compra')
    expect(a.texto).toContain('Presente para Ana Souza.')
    expect(a.texto).toContain('o Financeiro compra')
  })

  it('a entrega vem em verde', () => {
    expect(
      avisoDeStatus({ ...base, statusAnterior: 'organizando_envio', statusNovo: 'entregue' }).tom,
    ).toBe('entrega')
  })

  it('problema, devolução e cancelamento vêm em destaque, com o motivo', () => {
    const a = avisoDeStatus({
      ...base,
      statusAnterior: 'comprado',
      statusNovo: 'cancelado',
      motivo: ' Cliente mudou de endereço ',
    })
    expect(a.tom).toBe('alerta')
    expect(a.texto).toMatch(/Motivo: Cliente mudou de endereço$/)
  })

  it('a volta de etapa diz que voltou, e é destaque', () => {
    const a = avisoDeStatus({
      ...base,
      statusAnterior: 'comprado',
      statusNovo: 'aguardando_compra',
    })
    expect(a).toMatchObject({
      tom: 'alerta',
      titulo: 'SOL-2026-0009 voltou para "Aguardando compra"',
    })
  })

  it('quem mudou o próprio pedido não é avisado', () => {
    expect(avisaOConsultor('u1', 'u1')).toBe(false)
    expect(avisaOConsultor('u1', 'admin')).toBe(true)
  })
})
