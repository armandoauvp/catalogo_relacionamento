import { afterEach, describe, expect, it, vi } from 'vitest'
import { dataDaLoja, lerPaginaDePedidos, lerProdutoDaLoja, proximaPagina } from './leitura'

vi.mock('@/lib/env', () => ({
  env: {
    NUVEMSHOP_ACCESS_TOKEN: 'token-de-teste',
    NUVEMSHOP_STORE_ID: '123',
    NUVEMSHOP_API_BASE_URL: 'https://api.exemplo.test/2025-03',
    NUVEMSHOP_USER_AGENT: 'Teste (teste@exemplo.test)',
  },
  nuvemshopConfigurado: true,
}))

describe('leitura da Nuvemshop', () => {
  it('lê a data com o fuso sem dois-pontos', () => {
    expect(dataDaLoja('2022-11-15T19:47:32+0000')?.toISOString()).toBe('2022-11-15T19:47:32.000Z')
    expect(dataDaLoja('2026-12-10T10:00:00-0300')?.toISOString()).toBe('2026-12-10T13:00:00.000Z')
    expect(dataDaLoja(null)).toBeNull()
    expect(dataDaLoja('não é data')).toBeNull()
  })

  it('traduz o pedido e as linhas, com o SKU vazio como nulo', () => {
    const [pedido] = lerPaginaDePedidos([
      {
        id: 871310835,
        number: 307,
        status: 'closed',
        payment_status: 'paid',
        created_at: '2022-11-15T19:47:32+0000',
        updated_at: '2022-11-16T10:00:00+0000',
        paid_at: '2022-11-15T19:47:32+0000',
        products: [
          { id: 1069079649, product_id: 377069238, variant_id: 194113141, quantity: 2, sku: null },
        ],
      },
    ])
    expect(pedido).toMatchObject({ id: '871310835', numero: 307, pagamento: 'paid' })
    expect(pedido!.linhas).toEqual([
      {
        id: '1069079649',
        produtoId: '377069238',
        varianteId: '194113141',
        sku: null,
        quantidade: 2,
      },
    ])
  })

  it('soma o estoque das variantes e lê o nome em português', () => {
    const produto = lerProdutoDaLoja({
      id: 377069238,
      name: { pt: 'O Homem Mais Rico da Babilônia (HQ)', es: 'El hombre' },
      variants: [
        { stock_management: true, stock: 446 },
        { stock_management: true, stock: 4 },
      ],
    })
    expect(produto).toEqual({
      id: '377069238',
      nome: 'O Homem Mais Rico da Babilônia (HQ)',
      estoque: 450,
    })
  })

  it('variante sem controle de estoque vira nulo, não zero', () => {
    const produto = lerProdutoDaLoja({
      id: 1,
      name: { es: 'Libro' },
      variants: [{ stock_management: false, stock: null }],
    })
    expect(produto.estoque).toBeNull()
    expect(produto.nome).toBe('Libro')
  })

  it('acha o rel="next" no cabeçalho Link', () => {
    const link =
      '<https://api.exemplo.test/123/orders?page=1>; rel="first", ' +
      '<https://api.exemplo.test/123/orders?page=3>; rel="next", ' +
      '<https://api.exemplo.test/123/orders?page=9>; rel="last"'
    expect(proximaPagina(link)).toBe('https://api.exemplo.test/123/orders?page=3')
    expect(proximaPagina('<https://x.test/?page=1>; rel="prev"')).toBeNull()
    expect(proximaPagina(null)).toBeNull()
  })
})

describe('paginação de pedidos', () => {
  afterEach(() => vi.unstubAllGlobals())

  const pedido = (id: number, atualizado: string) => ({
    id,
    number: id,
    status: 'open',
    payment_status: 'paid',
    created_at: atualizado,
    updated_at: atualizado,
    paid_at: atualizado,
    products: [],
  })

  const resposta = (corpo: unknown, link?: string) =>
    new Response(JSON.stringify(corpo), {
      status: 200,
      headers: {
        'x-rate-limit-remaining': '39',
        'x-rate-limit-reset': '0',
        ...(link ? { link } : {}),
      },
    })

  it('segue o Link com rel="next" até o fim, em vez de montar a URL', async () => {
    const proxima = 'https://api.exemplo.test/2025-03/123/orders?cursor=abc'
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(
        resposta([pedido(1, '2026-12-01T10:00:00+0000')], `<${proxima}>; rel="next"`),
      )
      .mockResolvedValueOnce(resposta([pedido(2, '2026-12-02T10:00:00+0000')]))
    vi.stubGlobal('fetch', fetch)

    const { lerPedidos } = await import('./api')
    const r = await lerPedidos({ prazoMs: 10_000 })

    expect(fetch).toHaveBeenCalledTimes(2)
    expect(fetch.mock.calls[1]![0]).toBe(proxima)
    expect(String(fetch.mock.calls[0]![0])).toContain('fields=')
    expect(r.completou).toBe(true)
    expect(r.pedidos.map((p) => p.id)).toEqual(['1', '2'])
    expect(r.ate.toISOString()).toBe('2026-12-02T10:00:00.000Z')
  })
})
