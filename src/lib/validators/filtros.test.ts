import { describe, expect, it } from 'vitest'
import { filtroSolicitacoesSchema, whereDeSolicitacoes } from './filtros'

describe('filtro da gestão', () => {
  it('status em texto, como a exportação lê a URL, vira lista', () => {
    const f = filtroSolicitacoesSchema.parse({ status: 'comprado' })
    expect(f.status).toEqual(['comprado'])
    expect(whereDeSolicitacoes(f)).toEqual({ status: { in: ['comprado'] } })
  })

  it('status repetido na URL continua lista, e vazio é sem filtro', () => {
    expect(filtroSolicitacoesSchema.parse({ status: ['pendente', 'comprado'] }).status).toEqual([
      'pendente',
      'comprado',
    ])
    expect(filtroSolicitacoesSchema.parse({ status: '' }).status).toBeUndefined()
  })

  it('carta pendente soma ao status pedido, sem trocá-lo', () => {
    const f = filtroSolicitacoesSchema.parse({ carta: 'pendente', status: 'comprado' })
    expect(whereDeSolicitacoes(f)).toEqual({
      status: { in: ['comprado'] },
      cartaFeitaEm: null,
      mensagemCarta: { not: '' },
      AND: [{ status: { not: 'cancelado' } }],
    })
    expect(filtroSolicitacoesSchema.parse({ carta: 'outra' }).carta).toBeUndefined()
  })

  it('rota desconhecida é ignorada, e não erro', () => {
    expect(filtroSolicitacoesSchema.parse({ rota: 'compra' }).rota).toBe('compra')
    expect(filtroSolicitacoesSchema.parse({ rota: 'qualquer' }).rota).toBeUndefined()
  })
})

describe('período da gestão', () => {
  it('o dia final entra inteiro, no fuso de São Paulo', () => {
    const f = filtroSolicitacoesSchema.parse({ de: '2026-11-01', ate: '2026-11-30' })
    expect(f.de?.toISOString()).toBe('2026-11-01T03:00:00.000Z')
    expect(f.ate?.toISOString()).toBe('2026-12-01T02:59:59.999Z')
  })

  it('data inválida vira sem filtro, e não erro', () => {
    expect(filtroSolicitacoesSchema.parse({ de: 'ontem', ate: '' }).de).toBeUndefined()
  })
})
