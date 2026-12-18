import { describe, expect, it } from 'vitest'
import { StatusSolicitacao } from '@prisma/client'
import { Prisma } from '@prisma/client'
import {
  rastreioVeioDoTiny,
  aplicarConferenciaDoTiny,
  entraNaAba,
  skusParaConferir,
  type ItemDoRecebimento,
  type PedidoACaminho,
  skusDaChegada,
  chegouAgora,
  diasDesde,
  pendenciaDoEnvio,
  pecasASeparar,
  linhasDaExpedicao,
  COLUNAS_DA_EXPEDICAO,
  type PedidoDeExpedicao,
} from './expedicao'

function pedido(sobrescritas: Partial<PedidoDeExpedicao> = {}): PedidoDeExpedicao {
  return {
    id: 'p1',
    codigo: 'SOL-2026-0001',
    data: new Date('2026-03-10T12:00:00Z'),
    status: StatusSolicitacao.organizando_envio,
    consultor: 'Ana',
    cliente: 'Cliente Um',
    clienteCpf: '123.456.789-09',
    clienteTelefone: '(11) 98888-7777',
    destinatario: 'Cliente Um',
    cep: '01310-100',
    logradouro: 'Av. Paulista',
    numero: '1000',
    complemento: null,
    bairro: 'Bela Vista',
    cidade: 'São Paulo',
    uf: 'SP',
    enderecoCompleto: 'Av. Paulista, 1000 - Bela Vista - São Paulo/SP - CEP 01310-100',
    naExpedicaoDesde: new Date('2026-03-10T12:00:00Z'),
    teste: false,
    motivo: 'Aniversário',
    observacoes: null,
    carta: {
      saudacao: 'Olá, Cliente,',
      corpo: 'Feliz aniversário!',
      assinatura: 'Ana',
      ocasiao: 'Aniversário',
    },
    situacaoDaCarta: 'pendente',
    itens: [{ produto: 'Caneca', quantidade: 2, deCatalogo: true, jaEmEstoque: true }],
    valorTotal: new Prisma.Decimal('100.00'),
    rastreio: null,
    tinyStatus: null,
    transportadora: null,
    ...sobrescritas,
  }
}

describe('peças a separar', () => {
  it('soma as quantidades, e não os pedidos', () => {
    const fila = [
      pedido({
        itens: [
          { produto: 'Caneca', quantidade: 2, deCatalogo: true, jaEmEstoque: true },
          { produto: 'Vinho', quantidade: 1, deCatalogo: false, jaEmEstoque: false },
        ],
      }),
      pedido({ id: 'p2' }),
    ]

    expect(pecasASeparar(fila)).toBe(5)
  })

  it('fila vazia não quebra a conta', () => {
    expect(pecasASeparar([])).toBe(0)
  })
})

describe('linhas da planilha de expedição', () => {
  it('gera uma linha por item, não por pedido', () => {
    const linhas = linhasDaExpedicao([
      pedido({
        itens: [
          { produto: 'Caneca', quantidade: 2, deCatalogo: true, jaEmEstoque: true },
          { produto: 'Vinho', quantidade: 1, deCatalogo: false, jaEmEstoque: false },
        ],
      }),
    ])

    expect(linhas).toHaveLength(2)
    expect(linhas.map((l) => l.produto)).toEqual(['Caneca', 'Vinho'])
  })

  it('marca a origem do item: da prateleira ou de uma compra', () => {
    const linhas = linhasDaExpedicao([
      pedido({
        itens: [
          { produto: 'Caneca', quantidade: 1, deCatalogo: true, jaEmEstoque: true },
          { produto: 'Vinho', quantidade: 1, deCatalogo: false, jaEmEstoque: false },
        ],
      }),
    ])

    expect(linhas.map((l) => l.origem)).toEqual(['Estoque', 'Compra'])
  })

  it('repete o endereço em cada linha, quem separa lê item a item', () => {
    const linhas = linhasDaExpedicao([
      pedido({
        itens: [
          { produto: 'Caneca', quantidade: 1, deCatalogo: true, jaEmEstoque: true },
          { produto: 'Vinho', quantidade: 1, deCatalogo: false, jaEmEstoque: false },
        ],
      }),
    ])

    expect(linhas.every((l) => l.cep === '01310-100' && l.cidade === 'São Paulo')).toBe(true)
  })

  it('a carta vai uma vez por pedido, na linha do primeiro item', () => {
    const [primeira, segunda] = linhasDaExpedicao([
      pedido({
        itens: [
          { produto: 'Caneca', quantidade: 1, deCatalogo: true, jaEmEstoque: true },
          { produto: 'Vinho', quantidade: 1, deCatalogo: true, jaEmEstoque: false },
        ],
      }),
    ])
    expect(primeira!.carta).toBe('Olá, Cliente,\n\nFeliz aniversário!\n\nAna')
    expect(segunda!.carta).toBeNull()
  })

  it('preenche exatamente as colunas declaradas, sem sobra nem falta', () => {
    const [linha] = linhasDaExpedicao([pedido()])
    expect(Object.keys(linha!).sort()).toEqual(COLUNAS_DA_EXPEDICAO.map((c) => c.chave).sort())
  })
})

describe('pendenciaDoEnvio', () => {
  const agora = new Date('2026-03-13T15:00:00Z')

  it('com rastreio não há pendência', () => {
    expect(pendenciaDoEnvio(pedido({ rastreio: 'AP1BR' }), null, agora)).toBeNull()
    expect(pendenciaDoEnvio(pedido({ tinyStatus: 'enviado' }), null, agora)).toBeNull()
  })

  it('pedido que não foi ao Tiny aparece como erro', () => {
    expect(pendenciaDoEnvio(pedido(), { envio: 'falhou', situacao: null }, agora)?.tom).toBe(
      'error',
    )
  })

  it('pronto para envio sem rastreio diz o que falta e há quanto tempo', () => {
    expect(
      pendenciaDoEnvio(pedido(), { envio: 'enviado', situacao: 'pronto_envio' }, agora)?.texto,
    ).toBe('Pronto para envio há 3 dias: falta postar e registrar o rastreio.')
  })

  it('cobra o rastreio só depois de dois dias na expedição', () => {
    const recente = pedido({ naExpedicaoDesde: new Date('2026-03-12T15:00:00Z') })
    expect(pendenciaDoEnvio(recente, { envio: 'enviado', situacao: 'aberto' }, agora)).toBeNull()
    expect(pendenciaDoEnvio(pedido(), { envio: 'enviado', situacao: 'aberto' }, agora)?.texto).toBe(
      'Na expedição há 3 dias, ainda sem rastreio.',
    )
  })
})

describe('o que acabou de ficar pronto', () => {
  const agora = new Date('2026-11-18T15:00:00Z')
  const pronto = (horas: number, rastreio: string | null = null) => ({
    status: StatusSolicitacao.organizando_envio,
    rastreio,
    naExpedicaoDesde: new Date(agora.getTime() - horas * 3_600_000),
  })

  it('é novo nas primeiras 24 horas, até ganhar rastreio', () => {
    expect(chegouAgora(pronto(1), agora)).toBe(true)
    expect(chegouAgora(pronto(23), agora)).toBe(true)
    expect(chegouAgora(pronto(25), agora)).toBe(false)
    expect(chegouAgora(pronto(1, 'AA123456789BR'), agora)).toBe(false)
    expect(chegouAgora({ ...pronto(1), tinyStatus: 'enviado' }, agora)).toBe(false)
  })

  it('só o que está na expedição conta como novo', () => {
    expect(chegouAgora({ ...pronto(1), status: StatusSolicitacao.comprado }, agora)).toBe(false)
    expect(chegouAgora({ ...pronto(1), status: StatusSolicitacao.entregue }, agora)).toBe(false)
  })

  it('conta os dias inteiros desde a compra', () => {
    expect(diasDesde(new Date(agora.getTime() - 3_600_000), agora)).toBe(0)
    expect(diasDesde(new Date(agora.getTime() - 50 * 3_600_000), agora)).toBe(2)
    expect(diasDesde(new Date(agora.getTime() + 3_600_000), agora)).toBe(0)
  })
})

describe('skusDaChegada', () => {
  const catalogo = {
    id: 'c',
    produto: 'Vinho Alma Negra',
    externo: false,
    sku: 'AUVP-BEBIDAS-VINHO',
  }
  const externo = { id: 'e', produto: 'Luminária de mesa', externo: true, sku: null }

  it('o item de fora do catálogo leva o SKU que a Logística informa', () => {
    expect(skusDaChegada([catalogo, externo], { e: ' LUM-01 ' })).toEqual({
      ok: true,
      skus: [
        { itemId: 'c', sku: 'AUVP-BEBIDAS-VINHO', extras: [], externo: false, informado: false },
        { itemId: 'e', sku: 'LUM-01', extras: [], externo: true, informado: true },
      ],
    })
  })

  it('sem o SKU do item de fora, a chegada não anda e diz qual falta', () => {
    const r = skusDaChegada([catalogo, externo], { e: '  ' })
    expect(r.ok).toBe(false)
    expect(!r.ok && r.erro).toContain('Luminária de mesa')
  })

  it('aproveita o SKU informado numa chegada anterior', () => {
    expect(skusDaChegada([{ ...externo, sku: 'LUM-01' }], {}).ok).toBe(true)
  })

  it('presente novo, sem SKU no catálogo, pede o SKU na chegada', () => {
    const r = skusDaChegada([{ ...catalogo, sku: null }], {})
    expect(!r.ok && r.erro).toContain('Vinho Alma Negra')
  })

  it('o SKU informado do presente novo volta marcado para gravar no catálogo', () => {
    const r = skusDaChegada([{ ...catalogo, sku: null }], { c: ' CONS-0099 ' })
    expect(r).toEqual({
      ok: true,
      skus: [{ itemId: 'c', sku: 'CONS-0099', extras: [], externo: false, informado: true }],
    })
  })

  it('o SKU digitado corrige o do cadastro, que o Tiny pode não ter', () => {
    const r = skusDaChegada([catalogo], { c: ' CONS-0031 ' })
    expect(r.ok && r.skus[0]).toMatchObject({ sku: 'CONS-0031', informado: true })
  })

  it('digitar o mesmo SKU do cadastro não é informar outro', () => {
    const r = skusDaChegada([catalogo], { c: 'AUVP-BEBIDAS-VINHO' })
    expect(r.ok && r.skus[0]!.informado).toBe(false)
  })

  it('o item de fora que junta dois produtos ("Cuia + Vela") leva um SKU por produto', () => {
    const cuiaEVela = { ...externo, produto: 'Cuia AUVP + Vela artesanal' }
    expect(skusDaChegada([cuiaEVela], { e: '020-1, VELA-07' })).toEqual({
      ok: true,
      skus: [{ itemId: 'e', sku: '020-1', extras: ['VELA-07'], externo: true, informado: true }],
    })
  })

  it('os SKUs já gravados no item voltam juntos, sem pedir de novo', () => {
    const r = skusDaChegada([{ ...externo, sku: '020-1', extras: ['VELA-07'] }], {})
    expect(r.ok && r.skus[0]).toMatchObject({ sku: '020-1', extras: ['VELA-07'], informado: false })
  })

  it('o presente do catálogo não junta outro SKU', () => {
    const r = skusDaChegada([catalogo], { c: 'AUVP-BEBIDAS-VINHO; OUTRO-1' })
    expect(!r.ok && r.erro).toContain('Vinho Alma Negra')
  })
})

describe('rastreio que veio do Tiny', () => {
  it('trava quando o código da solicitação é o que o Tiny devolveu', () => {
    expect(rastreioVeioDoTiny('AA123456789BR', ' AA123456789BR ')).toBe(true)
  })

  it('o digitado à mão, ou sem pedido no Tiny, continua editável', () => {
    expect(rastreioVeioDoTiny('AA123456789BR', 'BB987654321BR')).toBe(false)
    expect(rastreioVeioDoTiny('AA123456789BR', null)).toBe(false)
    expect(rastreioVeioDoTiny(null, null)).toBe(false)
    expect(rastreioVeioDoTiny('', '')).toBe(false)
  })
})

describe('SKU do cadastro conferido no Tiny, no Recebimento', () => {
  const item = (sobre: Partial<ItemDoRecebimento> = {}): ItemDoRecebimento => ({
    id: 'i1',
    produto: 'Livro - A Psicologia Financeira',
    quantidade: 1,
    externo: false,
    sku: 'AUVP-LIVROS',
    extras: [],
    situacao: 'a caminho',
    origem: 'cadastro',
    compradoEm: null,
    ...sobre,
  })
  const pedido = (itens: ItemDoRecebimento[]): PedidoACaminho => ({
    solicitacaoId: 's1',
    codigo: 'SOL-2026-0009',
    consultor: 'Carla',
    destinatario: 'Ana',
    cidade: 'São Paulo',
    uf: 'SP',
    teste: false,
    compradoEm: new Date('2026-12-01'),
    itens,
  })

  it('confere só o SKU do cadastro dos itens a caminho, um por código', () => {
    const p = pedido([
      item(),
      item({ id: 'i2' }),
      item({ id: 'i3', origem: 'informado', sku: 'CONS-0025-1' }),
      item({ id: 'i4', situacao: 'chegou', sku: 'OUTRO' }),
    ])
    expect(skusParaConferir([p])).toEqual(['AUVP-LIVROS'])
  })

  it('o que o Tiny recusa volta a faltar, com o código antigo à vista', () => {
    const [p] = aplicarConferenciaDoTiny(
      [pedido([item()])],
      new Map([['AUVP-LIVROS', 'O Tiny não tem produto com o SKU "AUVP-LIVROS".']]),
    )
    expect(p!.itens[0]).toMatchObject({
      origem: 'falta',
      sku: null,
      skuRecusado: { sku: 'AUVP-LIVROS' },
    })
    expect(entraNaAba(p!.itens[0]!, 'falta')).toBe(true)
  })

  it('o que o Tiny tem, ou não deu para conferir, continua automático', () => {
    const [p] = aplicarConferenciaDoTiny([pedido([item()])], new Map())
    expect(p!.itens[0]).toMatchObject({ origem: 'cadastro', sku: 'AUVP-LIVROS' })
  })
})
