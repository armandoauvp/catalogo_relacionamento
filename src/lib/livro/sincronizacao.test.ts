import { describe, expect, it, vi } from 'vitest'
import type { PedidoDaLoja } from './nuvemshop/leitura'
import {
  JANELA_DE_RELEITURA_MS,
  sincronizarVendas,
  type Dependencias,
  type LinhaDoEspelho,
} from './sincronizacao'

const HQ = '377069238'

function pedido(
  id: string,
  pagamento: string,
  atualizado: string,
  situacao = 'open',
): PedidoDaLoja {
  const data = new Date(atualizado)
  return {
    id,
    numero: Number(id),
    situacao,
    pagamento,
    criadoEm: data,
    atualizadoEm: data,
    pagoEm: pagamento === 'paid' ? data : null,
    linhas: [
      { id: `${id}1`, produtoId: HQ, varianteId: '9', sku: null, quantidade: 1 },
      // O "Exclusivo Piratas" fica de fora.
      { id: `${id}2`, produtoId: '999', varianteId: '8', sku: null, quantidade: 3 },
    ],
  }
}

/** Banco em memória com a mesma regra do upsert de verdade. */
function bancoFalso(cursor: Date | null = null) {
  const vendas = new Map<string, LinhaDoEspelho>()
  const estado = { cursor }
  const repositorio: Dependencias['repositorio'] = {
    lerConfiguracao: async () => ({ produtosDaLoja: [HQ], sincronizadoAte: estado.cursor }),
    gravarVendas: async (linhas) => {
      for (const l of linhas) {
        const antes = vendas.get(l.chave)
        if (!antes || l.atualizadoNaLojaEm >= antes.atualizadoNaLojaEm) vendas.set(l.chave, l)
      }
    },
    gravarCursor: async (ate) => {
      estado.cursor = ate
    },
    gravarEstoque: async () => {},
  }
  return { vendas, estado, repositorio }
}

function deps(
  banco: ReturnType<typeof bancoFalso>,
  lerPedidos: Dependencias['lerPedidos'],
): Dependencias {
  return { repositorio: banco.repositorio, lerPedidos, lerProduto: vi.fn(), configurado: true }
}

describe('sincronização das vendas do livro', () => {
  it('grava só as linhas do livro, com o conta já decidido', async () => {
    const banco = bancoFalso()
    const ler = vi.fn(async () => ({
      pedidos: [
        pedido('1', 'paid', '2026-12-01T10:00:00Z'),
        pedido('2', 'pending', '2026-12-01T11:00:00Z'),
      ],
      completou: true,
      ate: new Date('2026-12-01T11:00:00Z'),
    }))
    const r = await sincronizarVendas({ prazoMs: 1000 }, deps(banco, ler))

    expect(r.ok).toBe(true)
    expect([...banco.vendas.keys()]).toEqual(['1:11', '2:21'])
    expect(banco.vendas.get('1:11')!.conta).toBe(true)
    expect(banco.vendas.get('2:21')!.conta).toBe(false)
    expect(banco.estado.cursor?.toISOString()).toBe('2026-12-01T11:00:00.000Z')
  })

  it('o cursor não avança quando o prazo estoura', async () => {
    const cursor = new Date('2026-12-01T00:00:00Z')
    const banco = bancoFalso(cursor)
    const ler = vi.fn(async () => ({
      pedidos: [pedido('1', 'paid', '2026-12-05T10:00:00Z')],
      completou: false,
      ate: new Date('2026-12-05T10:00:00Z'),
    }))
    const r = await sincronizarVendas({ prazoMs: 1000 }, deps(banco, ler))

    expect(r.completou).toBe(false)
    expect(banco.estado.cursor).toBe(cursor)
    // O que foi lido já fica gravado.
    expect(banco.vendas.size).toBe(1)
  })

  it('relê 48 h antes do cursor', async () => {
    const cursor = new Date('2026-12-05T00:00:00Z')
    const banco = bancoFalso(cursor)
    const ler = vi
      .fn<Dependencias['lerPedidos']>()
      .mockResolvedValue({ pedidos: [], completou: true, ate: new Date() })
    await sincronizarVendas({ prazoMs: 1000 }, deps(banco, ler))

    expect(ler.mock.calls[0]![0].desde!.getTime()).toBe(cursor.getTime() - JANELA_DE_RELEITURA_MS)
  })

  it('a mesma página reimportada não duplica', async () => {
    const banco = bancoFalso()
    const pagina = {
      pedidos: [pedido('1', 'paid', '2026-12-01T10:00:00Z')],
      completou: true,
      ate: new Date('2026-12-01T10:00:00Z'),
    }
    const ler = vi.fn(async () => pagina)
    await sincronizarVendas({ prazoMs: 1000 }, deps(banco, ler))
    await sincronizarVendas({ prazoMs: 1000 }, deps(banco, ler))

    expect(banco.vendas.size).toBe(1)
  })

  it('a situação nova sobrescreve a antiga: cancelado depois de pago deixa de contar', async () => {
    const banco = bancoFalso()
    const pago = pedido('1', 'paid', '2026-12-01T10:00:00Z')
    const cancelado = pedido('1', 'paid', '2026-12-02T10:00:00Z', 'cancelled')
    const ler = vi
      .fn<Dependencias['lerPedidos']>()
      .mockResolvedValueOnce({ pedidos: [pago], completou: true, ate: pago.atualizadoEm })
      .mockResolvedValueOnce({ pedidos: [cancelado], completou: true, ate: cancelado.atualizadoEm })

    await sincronizarVendas({ prazoMs: 1000 }, deps(banco, ler))
    expect(banco.vendas.get('1:11')!.conta).toBe(true)
    await sincronizarVendas({ prazoMs: 1000 }, deps(banco, ler))
    expect(banco.vendas.get('1:11')).toMatchObject({ situacao: 'cancelled', conta: false })
  })

  it('sem a Nuvemshop configurada, diz o que falta e não chama a loja', async () => {
    const banco = bancoFalso()
    const ler = vi.fn()
    const r = await sincronizarVendas(
      { prazoMs: 1000 },
      { ...deps(banco, ler), configurado: false },
    )
    expect(r.ok).toBe(false)
    expect(r.mensagem).toContain('NUVEMSHOP_ACCESS_TOKEN')
    expect(ler).not.toHaveBeenCalled()
  })
})
