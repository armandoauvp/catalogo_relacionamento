import { describe, expect, it } from 'vitest'
import { intervaloDoMes } from './datas'
import { atalhosDoGasto, mesAnterior, periodoDoGasto } from './saldo'

/** O mês de uma data no calendário de São Paulo, como "2026-11". */
const mesLocal = (d: Date) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
  }).format(d)

describe('mês anterior', () => {
  it('volta um mês no calendário de São Paulo', () => {
    expect(mesLocal(mesAnterior(new Date('2026-11-16T15:00:00Z')))).toBe('2026-10')
  })

  it('janeiro volta para dezembro do ano anterior', () => {
    expect(mesLocal(mesAnterior(new Date('2027-01-10T15:00:00Z')))).toBe('2026-12')
  })

  it('no primeiro instante do mês já conta o mês certo, e não o fuso UTC', () => {
    // 1º de novembro, 00:30 em São Paulo: o mês anterior a ele é outubro.
    const inicioDeNovembro = intervaloDoMes(new Date('2026-11-16T15:00:00Z')).inicio
    expect(mesLocal(mesAnterior(new Date(inicioDeNovembro.getTime() + 30 * 60_000)))).toBe(
      '2026-10',
    )
    // Um instante antes de novembro começar ainda é outubro, e o anterior é setembro.
    expect(mesLocal(mesAnterior(new Date(inicioDeNovembro.getTime() - 1)))).toBe('2026-09')
  })
})

describe('período do gasto por consultor', () => {
  it('sem datas é desde o início', () => {
    expect(periodoDoGasto({})).toEqual({
      de: undefined,
      ate: undefined,
      inicio: undefined,
      fim: undefined,
    })
  })

  it('os dias valem inteiros, no calendário de São Paulo', () => {
    const p = periodoDoGasto({ de: '2026-11-01', ate: '2026-11-30' })
    expect(p.inicio?.toISOString()).toBe('2026-11-01T03:00:00.000Z')
    // Um pedido às 22h do dia 30 em São Paulo ainda entra.
    expect(p.fim! >= new Date('2026-12-01T01:00:00Z')).toBe(true)
    expect(p.fim! < new Date('2026-12-01T03:00:00Z')).toBe(true)
  })

  it('data inválida é ignorada, e a final antes da inicial avisa', () => {
    expect(periodoDoGasto({ de: '2026-02-31' }).inicio).toBeUndefined()
    const invertido = periodoDoGasto({ de: '2026-11-30', ate: '2026-11-01' })
    expect(invertido.inicio).toBeUndefined()
    expect(invertido.aviso).toContain('antes da inicial')
  })

  it('os atalhos cobrem o mês e o ano locais', () => {
    // 1º de dezembro, 01h em São Paulo: ainda é dezembro, e o mês passado é novembro.
    const atalhos = atalhosDoGasto(new Date('2026-12-01T04:00:00Z'))
    expect(atalhos.map((a) => [a.de, a.ate])).toEqual([
      [undefined, undefined],
      ['2026-01-01', '2026-12-31'],
      ['2026-12-01', '2026-12-31'],
      ['2026-11-01', '2026-11-30'],
    ])
  })
})
