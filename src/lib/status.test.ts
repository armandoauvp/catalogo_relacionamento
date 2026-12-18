import { describe, expect, it } from 'vitest'
import { OrigemProduto, StatusSolicitacao } from '@prisma/client'
import {
  jaFoiEntregue,
  problemaDaEntregaDireta,
  FLUXO_LINEAR,
  STATUS_PARA_APROVAR,
  caminhoDeEncaminhamento,
  chegadaCompleta,
  chegaPelaCompra,
  contaNoSaldo,
  desfazAoChegar,
  ehChegadaDoItem,
  ehVolta,
  ehPassoDeCompra,
  ehTerminal,
  motivosProntos,
  oQueAconteceAgora,
  podeConfirmarRecebimento,
  podeMarcarDevolvido,
  podeMarcarEntregue,
  precisaDeCompra,
  proximoDepoisDaAprovacao,
  proximoPasso,
  transicaoPermitida,
  transicoesPermitidas,
  validarMudancaDeStatus,
  saiuParaEntrega,
} from './status'

describe('fluxo linear', () => {
  it('avança uma etapa por vez', () => {
    for (let i = 0; i < FLUXO_LINEAR.length - 1; i++) {
      const atual = FLUXO_LINEAR[i]!
      const proximo = FLUXO_LINEAR[i + 1]!
      expect(transicaoPermitida(atual, proximo)).toBe(true)
    }
  })

  it('não deixa pular etapas, fora o atalho declarado para a expedição', () => {
    expect(transicaoPermitida(StatusSolicitacao.pendente, StatusSolicitacao.comprado)).toBe(false)
    expect(
      transicaoPermitida(StatusSolicitacao.aguardando_compra, StatusSolicitacao.entregue),
    ).toBe(false)
  })

  it('pula para a frente só pelo atalho, mas volta para qualquer etapa anterior', () => {
    // Pedido da Lilian: de "Comprado" ela não conseguia voltar para a aprovação.
    expect(transicoesPermitidas(StatusSolicitacao.comprado)).toEqual([
      StatusSolicitacao.organizando_envio,
      StatusSolicitacao.aguardando_compra,
      StatusSolicitacao.aguardando_aprovacao,
      StatusSolicitacao.pendente,
      StatusSolicitacao.deu_problema,
      StatusSolicitacao.cancelado,
    ])
    expect(transicoesPermitidas(StatusSolicitacao.pendente)).not.toContain(
      StatusSolicitacao.comprado,
    )
  })
})

describe('voltar uma etapa', () => {
  it('é volta só dentro do fluxo linear, para trás', () => {
    expect(ehVolta(StatusSolicitacao.comprado, StatusSolicitacao.aguardando_compra)).toBe(true)
    expect(ehVolta(StatusSolicitacao.comprado, StatusSolicitacao.organizando_envio)).toBe(false)
    // De "Deu problema" para trás é o caminho antigo, sem exigência nova.
    expect(ehVolta(StatusSolicitacao.deu_problema, StatusSolicitacao.pendente)).toBe(false)
  })

  it('exige o motivo', () => {
    expect(
      validarMudancaDeStatus(StatusSolicitacao.entregue, StatusSolicitacao.organizando_envio),
    ).toEqual({ ok: false, erro: 'Voltar para "Organizando envio" exige o motivo.' })
    expect(
      validarMudancaDeStatus(
        StatusSolicitacao.entregue,
        StatusSolicitacao.organizando_envio,
        'Marcado como entregue por engano',
      ),
    ).toEqual({ ok: true })
  })

  it('status final continua sem volta', () => {
    expect(
      validarMudancaDeStatus(
        StatusSolicitacao.cliente_confirmou,
        StatusSolicitacao.entregue,
        'qualquer',
      ).ok,
    ).toBe(false)
  })

  it('desfaz a compra antes de "Comprado" e o Tiny antes de "Organizando envio"', () => {
    expect(desfazAoChegar(StatusSolicitacao.aguardando_compra)).toEqual({
      compra: true,
      tiny: true,
      chegada: true,
    })
    expect(desfazAoChegar(StatusSolicitacao.comprado)).toEqual({
      compra: false,
      tiny: true,
      chegada: true,
    })
    expect(desfazAoChegar(StatusSolicitacao.organizando_envio)).toEqual({
      compra: false,
      tiny: false,
      chegada: false,
    })
    // Fora do fluxo linear não se desfaz nada.
    expect(desfazAoChegar(StatusSolicitacao.deu_problema)).toEqual({
      compra: false,
      tiny: false,
      chegada: false,
    })
  })

  it('o lote da gestão não volta: a volta pede motivo, e é pelo detalhe', () => {
    const caminho = caminhoDeEncaminhamento(
      StatusSolicitacao.organizando_envio,
      StatusSolicitacao.aguardando_aprovacao,
      [],
    )
    expect(caminho.ok).toBe(false)
    // Nem disfarçada de dois passos, passando pela aprovação.
    expect(
      caminhoDeEncaminhamento(StatusSolicitacao.comprado, StatusSolicitacao.aguardando_compra, [])
        .ok,
    ).toBe(false)
  })
})

describe('deu problema', () => {
  it('é acionável de qualquer status vivo', () => {
    for (const status of FLUXO_LINEAR) {
      if (ehTerminal(status)) continue
      expect(transicaoPermitida(status, StatusSolicitacao.deu_problema)).toBe(true)
    }
  })

  it('permite voltar para qualquer status anterior do fluxo', () => {
    const destinos = transicoesPermitidas(StatusSolicitacao.deu_problema)
    for (const status of FLUXO_LINEAR) {
      expect(destinos).toContain(status)
    }
  })

  it('permite cancelar', () => {
    expect(transicaoPermitida(StatusSolicitacao.deu_problema, StatusSolicitacao.cancelado)).toBe(
      true,
    )
  })

  it('é recusado sem motivo, critério de aceite da spec', () => {
    const semMotivo = validarMudancaDeStatus(
      StatusSolicitacao.comprado,
      StatusSolicitacao.deu_problema,
    )
    expect(semMotivo.ok).toBe(false)

    const soEspacos = validarMudancaDeStatus(
      StatusSolicitacao.comprado,
      StatusSolicitacao.deu_problema,
      '   ',
    )
    expect(soEspacos.ok).toBe(false)

    const comMotivo = validarMudancaDeStatus(
      StatusSolicitacao.comprado,
      StatusSolicitacao.deu_problema,
      'Fornecedor cancelou o pedido.',
    )
    expect(comMotivo.ok).toBe(true)
  })
})

describe('devolvido', () => {
  it('só é acionável depois que o pacote saiu', () => {
    expect(transicaoPermitida(StatusSolicitacao.entregue, StatusSolicitacao.devolvido)).toBe(true)
    // Os Correios devolvem o que nunca chegou a ser entregue (Murilo, 10/12/2026).
    expect(
      transicaoPermitida(StatusSolicitacao.organizando_envio, StatusSolicitacao.devolvido),
    ).toBe(true)
    expect(
      transicaoPermitida(StatusSolicitacao.cliente_confirmou, StatusSolicitacao.devolvido),
    ).toBe(false) // cliente_confirmou é terminal
    expect(transicaoPermitida(StatusSolicitacao.comprado, StatusSolicitacao.devolvido)).toBe(false)
    expect(transicaoPermitida(StatusSolicitacao.pendente, StatusSolicitacao.devolvido)).toBe(false)
  })

  it('exige motivo', () => {
    expect(validarMudancaDeStatus(StatusSolicitacao.entregue, StatusSolicitacao.devolvido).ok).toBe(
      false,
    )
  })

  it('a expedição marca só o que saiu, com rastreio', () => {
    expect(podeMarcarDevolvido('organizando_envio', 'AA123456789BR')).toBe(true)
    expect(podeMarcarDevolvido('entregue', 'AA123456789BR')).toBe(true)
    expect(podeMarcarDevolvido('organizando_envio', null)).toBe(false)
    expect(podeMarcarDevolvido('organizando_envio', '  ')).toBe(false)
    expect(podeMarcarDevolvido('comprado', 'AA123456789BR')).toBe(false)
    expect(podeMarcarDevolvido('devolvido', 'AA123456789BR')).toBe(false)
  })
})

describe('status terminais', () => {
  it('não admitem nenhuma transição', () => {
    for (const status of [
      StatusSolicitacao.cliente_confirmou,
      StatusSolicitacao.devolvido,
      StatusSolicitacao.cancelado,
    ]) {
      expect(transicoesPermitidas(status)).toEqual([])
      expect(validarMudancaDeStatus(status, StatusSolicitacao.pendente).ok).toBe(false)
    }
  })
})

describe('mudança para o mesmo status', () => {
  it('é recusada', () => {
    expect(validarMudancaDeStatus(StatusSolicitacao.pendente, StatusSolicitacao.pendente).ok).toBe(
      false,
    )
  })
})

describe('saldo do mês', () => {
  // Devolução normalmente vira reenvio, então o dinheiro segue comprometido;
  // o cancelado não chegou a ir (área, 30/11/2026).
  it('conta todos os status menos o cancelado, e o devolvido entra', () => {
    for (const status of Object.values(StatusSolicitacao)) {
      expect(contaNoSaldo(status)).toBe(status !== StatusSolicitacao.cancelado)
    }
    expect(contaNoSaldo(StatusSolicitacao.devolvido)).toBe(true)
  })
})

describe('atalho para a expedição', () => {
  it('permite ir da aprovação direto para organizando envio', () => {
    expect(
      transicaoPermitida(
        StatusSolicitacao.aguardando_aprovacao,
        StatusSolicitacao.organizando_envio,
      ),
    ).toBe(true)
  })

  it('mantém o caminho pelo Financeiro disponível', () => {
    expect(
      transicaoPermitida(
        StatusSolicitacao.aguardando_aprovacao,
        StatusSolicitacao.aguardando_compra,
      ),
    ).toBe(true)
  })

  it('não abre o atalho a partir de outros status', () => {
    expect(
      transicaoPermitida(StatusSolicitacao.pendente, StatusSolicitacao.organizando_envio),
    ).toBe(false)
  })
})

describe('precisa de compra', () => {
  const daPrateleira = {
    origem: OrigemProduto.estoque_interno,
    controlaEstoque: false,
    estoque: null,
  }
  const emEstoque = { origem: OrigemProduto.estoque_interno, controlaEstoque: true, estoque: 10 }
  const sobDemanda = {
    origem: OrigemProduto.mediante_pedido,
    controlaEstoque: false,
    estoque: null,
  }

  it('não precisa quando tudo é de catálogo e há estoque', () => {
    expect(precisaDeCompra([{ produtoId: 'p1', quantidade: 2, produto: emEstoque }])).toBe(false)
  })

  it('precisa quando o estoque não cobre a quantidade pedida', () => {
    expect(precisaDeCompra([{ produtoId: 'p1', quantidade: 20, produto: emEstoque }])).toBe(true)
  })

  it('precisa quando o produto é comprado sob demanda', () => {
    expect(precisaDeCompra([{ produtoId: 'p1', quantidade: 1, produto: sobDemanda }])).toBe(true)
  })

  it('precisa quando há presente específico', () => {
    expect(precisaDeCompra([{ produtoId: null, quantidade: 1 }])).toBe(true)
  })

  it('"Deu problema" tem motivos prontos; os outros status, só texto livre', () => {
    expect(motivosProntos(StatusSolicitacao.deu_problema)).toContain('Sem estoque')
    expect(motivosProntos(StatusSolicitacao.cancelado)).toEqual([])
  })

  it('não precisa quando o presente específico sai do estoque da AUVP', () => {
    expect(precisaDeCompra([{ produtoId: null, quantidade: 1, doEstoque: true }])).toBe(false)
  })

  it('um único item sem estoque leva a solicitação inteira ao Financeiro', () => {
    expect(
      precisaDeCompra([
        { produtoId: 'p1', quantidade: 1, produto: emEstoque },
        { produtoId: null, quantidade: 1 },
      ]),
    ).toBe(true)
  })

  it('prateleira sem contagem de peças não vai ao Financeiro', () => {
    // O caso da maioria do catálogo: a área sabe que tem, mas não conta as
    // peças. Antes isso mandava tudo para a compra.
    expect(precisaDeCompra([{ produtoId: 'p1', quantidade: 3, produto: daPrateleira }])).toBe(false)
  })

  it('sugere o próximo status conforme a necessidade de compra', () => {
    expect(proximoDepoisDaAprovacao([{ produtoId: 'p1', quantidade: 1, produto: emEstoque }])).toBe(
      StatusSolicitacao.organizando_envio,
    )
    expect(proximoDepoisDaAprovacao([{ produtoId: null, quantidade: 1 }])).toBe(
      StatusSolicitacao.aguardando_compra,
    )
    expect(
      proximoDepoisDaAprovacao([{ produtoId: 'p1', quantidade: 1, produto: sobDemanda }]),
    ).toBe(StatusSolicitacao.aguardando_compra)
  })
})

describe('encaminhamento em lote', () => {
  const daPrateleira = {
    origem: OrigemProduto.estoque_interno,
    controlaEstoque: false,
    estoque: null,
  }
  const noCatalogo = [{ produtoId: 'p1', quantidade: 1, produto: daPrateleira }]
  const especifico = [{ produtoId: null, quantidade: 1 }]

  it('nada sai de pendente sem passar pela aprovação', () => {
    const caminho = caminhoDeEncaminhamento(
      StatusSolicitacao.pendente,
      StatusSolicitacao.organizando_envio,
      noCatalogo,
    )

    expect(caminho).toEqual({
      ok: true,
      passos: [StatusSolicitacao.aguardando_aprovacao, StatusSolicitacao.organizando_envio],
    })
  })

  it('o automático aprova e libera o envio quando está tudo em estoque', () => {
    expect(caminhoDeEncaminhamento(StatusSolicitacao.pendente, 'automatico', noCatalogo)).toEqual({
      ok: true,
      passos: [StatusSolicitacao.aguardando_aprovacao, StatusSolicitacao.organizando_envio],
    })
  })

  it('o automático manda ao Financeiro quando há o que comprar', () => {
    expect(caminhoDeEncaminhamento(StatusSolicitacao.pendente, 'automatico', especifico)).toEqual({
      ok: true,
      passos: [StatusSolicitacao.aguardando_aprovacao, StatusSolicitacao.aguardando_compra],
    })
  })

  it('já aprovada anda um passo só', () => {
    expect(
      caminhoDeEncaminhamento(StatusSolicitacao.aguardando_aprovacao, 'automatico', noCatalogo),
    ).toEqual({ ok: true, passos: [StatusSolicitacao.organizando_envio] })
  })

  it('o Admin pode contrariar a sugestão e mandar comprar mesmo com estoque', () => {
    expect(
      caminhoDeEncaminhamento(
        StatusSolicitacao.aguardando_aprovacao,
        StatusSolicitacao.aguardando_compra,
        noCatalogo,
      ),
    ).toEqual({ ok: true, passos: [StatusSolicitacao.aguardando_compra] })
  })

  it('não inventa transição: de comprado não se volta para a compra', () => {
    const caminho = caminhoDeEncaminhamento(
      StatusSolicitacao.comprado,
      StatusSolicitacao.aguardando_compra,
      especifico,
    )

    expect(caminho.ok).toBe(false)
  })

  it('recusa o automático a partir de status que não é de aprovação', () => {
    const caminho = caminhoDeEncaminhamento(StatusSolicitacao.comprado, 'automatico', especifico)

    expect(caminho).toEqual({
      ok: false,
      erro: '"Comprado" não tem encaminhamento automático: escolha o destino.',
    })
  })

  it('status final não anda', () => {
    expect(
      caminhoDeEncaminhamento(
        StatusSolicitacao.cancelado,
        StatusSolicitacao.organizando_envio,
        noCatalogo,
      ).ok,
    ).toBe(false)
  })

  it('não repete o que já está feito', () => {
    expect(
      caminhoDeEncaminhamento(
        StatusSolicitacao.organizando_envio,
        StatusSolicitacao.organizando_envio,
        noCatalogo,
      ),
    ).toEqual({ ok: false, erro: 'Já está em "Organizando envio".' })
  })
})

describe('próximo passo', () => {
  const emEstoque = [
    {
      produtoId: 'p1',
      quantidade: 1,
      produto: { origem: OrigemProduto.estoque_interno, controlaEstoque: false, estoque: null },
    },
  ]
  const sobPedido = [
    {
      produtoId: 'p2',
      quantidade: 1,
      produto: { origem: OrigemProduto.mediante_pedido, controlaEstoque: false, estoque: null },
    },
  ]

  it('aprovar manda para onde os itens pedem, nos dois status de espera', () => {
    for (const status of STATUS_PARA_APROVAR) {
      expect(proximoPasso(status, sobPedido)).toMatchObject({
        destino: StatusSolicitacao.aguardando_compra,
        rotulo: 'Aprovar e mandar para Aguardando compra',
        aprovacao: true,
      })
      expect(proximoPasso(status, emEstoque)?.destino).toBe(StatusSolicitacao.organizando_envio)
    }
  })

  it('todo passo é uma transição que o servidor aceita', () => {
    for (const status of Object.values(StatusSolicitacao)) {
      const passo = proximoPasso(status, sobPedido)
      if (!passo) continue
      // Aprovar de `pendente` anda dois status, pelo caminho do lote.
      const caminho = caminhoDeEncaminhamento(status, passo.destino, sobPedido)
      expect(caminho.ok, status).toBe(true)
    }
  })

  it('segue o fluxo depois da aprovação', () => {
    expect(proximoPasso(StatusSolicitacao.aguardando_compra, [])?.rotulo).toBe(
      'Marcar como comprado',
    )
    expect(proximoPasso(StatusSolicitacao.comprado, [])?.rotulo).toBe('Confirmar que chegou')
    expect(proximoPasso(StatusSolicitacao.organizando_envio, [])?.destino).toBe(
      StatusSolicitacao.entregue,
    )
    expect(proximoPasso(StatusSolicitacao.entregue, [])?.destino).toBe(
      StatusSolicitacao.cliente_confirmou,
    )
  })

  it('fora do fluxo feliz não sugere nada: é decisão de quem opera', () => {
    for (const status of [
      StatusSolicitacao.deu_problema,
      StatusSolicitacao.cancelado,
      StatusSolicitacao.devolvido,
      StatusSolicitacao.cliente_confirmou,
    ]) {
      expect(proximoPasso(status, [])).toBeNull()
    }
  })

  it('todo status tem a frase para quem pediu', () => {
    for (const status of Object.values(StatusSolicitacao)) {
      expect(oQueAconteceAgora(status).length).toBeGreaterThan(10)
    }
  })
})

describe('marcar como entregue pela expedição', () => {
  it('vale para o pedido em organizando envio que já tem rastreio', () => {
    expect(podeMarcarEntregue('organizando_envio', 'AA123456789BR')).toBe(true)
    expect(transicaoPermitida('organizando_envio', 'entregue')).toBe(true)
  })

  it('sem rastreio não há o que acompanhar', () => {
    expect(podeMarcarEntregue('organizando_envio', null)).toBe(false)
    expect(podeMarcarEntregue('organizando_envio', '')).toBe(false)
  })

  it('nenhum outro status serve, mesmo com rastreio', () => {
    const outros = Object.values(StatusSolicitacao).filter((s) => s !== 'organizando_envio')
    for (const status of outros) {
      expect(podeMarcarEntregue(status, 'AA123456789BR'), status).toBe(false)
    }
  })
})

describe('passo de compra', () => {
  it('quem compra só marca como comprado', () => {
    expect(ehPassoDeCompra('aguardando_compra', 'comprado')).toBe(true)
    // Comprado não é chegado: mandar para a expedição deixou de ser da compra.
    expect(ehPassoDeCompra('comprado', 'organizando_envio')).toBe(false)
  })

  it('a aprovação não é passo de compra, nem quando já sai para a expedição', () => {
    expect(ehPassoDeCompra('aguardando_aprovacao', 'aguardando_compra')).toBe(false)
    expect(ehPassoDeCompra('aguardando_aprovacao', 'organizando_envio')).toBe(false)
  })

  it('cancelar e registrar problema seguem fora, em qualquer etapa da compra', () => {
    expect(ehPassoDeCompra('aguardando_compra', 'cancelado')).toBe(false)
    expect(ehPassoDeCompra('comprado', 'deu_problema')).toBe(false)
  })

  it('voltar de um problema para a expedição não é passo de compra', () => {
    expect(ehPassoDeCompra('deu_problema', 'organizando_envio')).toBe(false)
  })
})

describe('chegada do item à Logística', () => {
  it('é o passo de comprado para a expedição, e só ele', () => {
    expect(ehChegadaDoItem('comprado', 'organizando_envio')).toBe(true)
    expect(transicaoPermitida('comprado', 'organizando_envio')).toBe(true)
  })

  it('o atalho do estoque não é chegada: o item já estava com a Logística', () => {
    expect(ehChegadaDoItem('aguardando_aprovacao', 'organizando_envio')).toBe(false)
  })

  it('marcar como comprado, cancelar ou registrar problema não é chegada', () => {
    expect(ehChegadaDoItem('aguardando_compra', 'comprado')).toBe(false)
    expect(ehChegadaDoItem('comprado', 'cancelado')).toBe(false)
    expect(ehChegadaDoItem('comprado', 'deu_problema')).toBe(false)
  })

  it('a frase de "comprado" diz que falta chegar', () => {
    expect(oQueAconteceAgora('comprado')).toMatch(/chegarem à Logística/)
  })
})

describe('confirmar o recebimento', () => {
  it('vale só para o pedido entregue', () => {
    expect(podeConfirmarRecebimento('entregue')).toBe(true)
    expect(transicaoPermitida('entregue', 'cliente_confirmou')).toBe(true)
  })

  it('nenhum outro status serve', () => {
    const outros = Object.values(StatusSolicitacao).filter((s) => s !== 'entregue')
    for (const status of outros) {
      expect(podeConfirmarRecebimento(status), status).toBe(false)
    }
  })
})

describe('enviado sem mudar o status', () => {
  const envio = StatusSolicitacao.organizando_envio

  it('saiu com rastreio ou com o Tiny em "Enviado"', () => {
    expect(saiuParaEntrega({ status: envio, rastreio: 'AA123456789BR' })).toBe(true)
    expect(saiuParaEntrega({ status: envio, tinyStatus: 'enviado' })).toBe(true)
    expect(saiuParaEntrega({ status: envio, tinyStatus: 'entregue' })).toBe(true)
  })

  it('não saiu enquanto o Tiny ainda prepara, nem fora da expedição', () => {
    expect(saiuParaEntrega({ status: envio, rastreio: null, tinyStatus: 'pronto_envio' })).toBe(
      false,
    )
    expect(saiuParaEntrega({ status: envio, rastreio: '  ', tinyStatus: null })).toBe(false)
    expect(saiuParaEntrega({ status: StatusSolicitacao.entregue, tinyStatus: 'enviado' })).toBe(
      false,
    )
  })
})

describe('chegada por item', () => {
  const sobPedido = {
    produtoId: 'vinho',
    quantidade: 1,
    produto: { origem: OrigemProduto.mediante_pedido, controlaEstoque: false, estoque: null },
  }
  const daPrateleira = {
    produtoId: 'bone',
    quantidade: 1,
    produto: { origem: OrigemProduto.estoque_interno, controlaEstoque: false, estoque: null },
  }
  const comprado = new Date('2026-12-01T12:00:00Z')

  it('só o comprado passa pelo "Chegou": o de estoque já está na prateleira', () => {
    expect(chegaPelaCompra({ ...sobPedido, compradoEm: comprado })).toBe(true)
    expect(chegaPelaCompra({ ...daPrateleira, compradoEm: null })).toBe(false)
    expect(
      chegaPelaCompra({ produtoId: null, quantidade: 1, doEstoque: true, compradoEm: null }),
    ).toBe(false)
  })

  it('pedido anterior à compra por item, sem data de compra, vale pela rota', () => {
    expect(chegaPelaCompra({ ...sobPedido, compradoEm: null })).toBe(true)
  })

  it('o pedido anda quando chega o último comprado, sem esperar o de estoque', () => {
    const vinho = { ...sobPedido, compradoEm: comprado, chegouEm: null }
    const bone = { ...daPrateleira, compradoEm: null, chegouEm: null }
    expect(chegadaCompleta([vinho, bone])).toBe(false)
    expect(chegadaCompleta([{ ...vinho, chegouEm: new Date() }, bone])).toBe(true)
  })
})

describe('presente já entregue não volta ao Tiny', () => {
  it('entregue, confirmado e devolvido contam como entregues', () => {
    for (const s of [
      StatusSolicitacao.entregue,
      StatusSolicitacao.cliente_confirmou,
      StatusSolicitacao.devolvido,
    ]) {
      expect(jaFoiEntregue(s), s).toBe(true)
    }
  })

  it('quem ainda está a caminho do cliente pode ir ao Tiny', () => {
    for (const s of [
      StatusSolicitacao.organizando_envio,
      StatusSolicitacao.comprado,
      StatusSolicitacao.deu_problema,
      StatusSolicitacao.cancelado,
    ]) {
      expect(jaFoiEntregue(s), s).toBe(false)
    }
  })
})

describe('entrega direta ao cliente', () => {
  const direta = { entregaDireta: true }
  const comprado = StatusSolicitacao.comprado

  it('comprado não vai à Logística: o próximo passo é a entrega', () => {
    expect(transicaoPermitida(comprado, StatusSolicitacao.organizando_envio, direta)).toBe(false)
    expect(transicaoPermitida(comprado, StatusSolicitacao.entregue, direta)).toBe(true)
    expect(
      validarMudancaDeStatus(comprado, StatusSolicitacao.organizando_envio, null, direta).ok,
    ).toBe(false)
    expect(proximoPasso(comprado, [], direta)?.destino).toBe(StatusSolicitacao.entregue)
  })

  it('o pedido comum segue pela chegada', () => {
    expect(transicaoPermitida(comprado, StatusSolicitacao.organizando_envio)).toBe(true)
    expect(transicaoPermitida(comprado, StatusSolicitacao.entregue)).toBe(false)
  })

  it('entregue e devolvido se marcam do comprado, com o rastreio da loja', () => {
    expect(podeMarcarEntregue(comprado, 'AA123456789BR', direta)).toBe(true)
    expect(podeMarcarEntregue(comprado, null, direta)).toBe(false)
    expect(podeMarcarEntregue(comprado, 'AA123456789BR')).toBe(false)
    expect(podeMarcarDevolvido(comprado, 'AA123456789BR', direta)).toBe(true)
  })

  it('o lote não manda para a expedição', () => {
    const r = caminhoDeEncaminhamento(comprado, StatusSolicitacao.organizando_envio, [], direta)
    expect(r.ok).toBe(false)
  })

  it('só vale com todos os itens comprados', () => {
    const especifico = { produtoId: null, quantidade: 1 }
    const daCasa = { produtoId: null, quantidade: 1, doEstoque: true, nome: 'Cuia' }
    expect(problemaDaEntregaDireta([especifico])).toBeNull()
    expect(problemaDaEntregaDireta([especifico, daCasa])).toContain('Cuia')
  })

  it('o consultor lê que a loja leva', () => {
    expect(oQueAconteceAgora(comprado, direta)).toContain('loja leva ao cliente')
  })
})
