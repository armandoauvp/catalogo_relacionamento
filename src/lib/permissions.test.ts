import { describe, expect, it } from 'vitest'
import { Perfil } from '@prisma/client'
import {
  ACOES,
  comecaNaLogistica,
  telaInicial,
  escopoDeDadosSensiveis,
  escopoDeSolicitacoes,
  filtroDeSolicitacoes,
  perfilEmVigor,
  perfisAoAlcance,
  trocaDePerfilLiberada,
  trocaOConsultor,
  chegaSemConferirSku,
  pode,
  problemaAoMudarPerfil,
} from './permissions'

describe('consultor', () => {
  it('vê o catálogo e cria solicitação', () => {
    expect(pode(Perfil.consultor, 'catalogo.ver')).toBe(true)
    expect(pode(Perfil.consultor, 'solicitacao.criar')).toBe(true)
  })

  it('só enxerga as próprias solicitações, critério de aceite da spec', () => {
    expect(escopoDeSolicitacoes(Perfil.consultor)).toBe('proprias')
    expect(filtroDeSolicitacoes(Perfil.consultor, 'u1')).toEqual({ consultorId: 'u1' })
  })

  it('não altera status, não gerencia catálogo e não exporta', () => {
    expect(pode(Perfil.consultor, 'solicitacao.alterarStatus')).toBe(false)
    expect(pode(Perfil.consultor, 'catalogo.gerenciar')).toBe(false)
    expect(pode(Perfil.consultor, 'carta.gerenciarModelos')).toBe(false)
    expect(pode(Perfil.consultor, 'usuario.gerenciar')).toBe(false)
    expect(pode(Perfil.consultor, 'exportar')).toBe(false)
  })

  it('vê dados sensíveis apenas dos próprios clientes', () => {
    expect(escopoDeDadosSensiveis(Perfil.consultor)).toBe('proprias')
  })
})

describe('admin', () => {
  it('pode tudo', () => {
    for (const acao of [
      'catalogo.gerenciar',
      'carta.gerenciarModelos',
      'solicitacao.alterarStatus',
      'solicitacao.editar',
      'usuario.gerenciar',
      'cliente.gerenciar',
      'exportar',
      'saldo.verTodos',
    ] as const) {
      expect(pode(Perfil.admin, acao)).toBe(true)
    }
  })

  it('enxerga todas as solicitações, sem filtro de consultor', () => {
    expect(escopoDeSolicitacoes(Perfil.admin)).toBe('todas')
    expect(filtroDeSolicitacoes(Perfil.admin, 'u1')).toEqual({})
  })
})

describe('financeiro: definição da área', () => {
  it('recebe a fila de compras', () => {
    expect(pode(Perfil.financeiro, 'compras.verFila')).toBe(true)
  })

  it('enxerga a fila de expedição, para exportar o pedido', () => {
    expect(pode(Perfil.financeiro, 'expedicao.verFila')).toBe(true)
    expect(pode(Perfil.admin, 'expedicao.verFila')).toBe(true)
    expect(pode(Perfil.consultor, 'expedicao.verFila')).toBe(false)
  })

  it('o consultor lê o rastreio, mas quem escreve é quem opera a expedição', () => {
    expect(pode(Perfil.admin, 'expedicao.registrarRastreio')).toBe(true)
    expect(pode(Perfil.financeiro, 'expedicao.registrarRastreio')).toBe(true)
    expect(pode(Perfil.consultor, 'expedicao.registrarRastreio')).toBe(false)
  })

  it('altera o status do pedido', () => {
    expect(pode(Perfil.financeiro, 'solicitacao.alterarStatus')).toBe(true)
  })

  it('vê todas as solicitações e exporta', () => {
    expect(escopoDeSolicitacoes(Perfil.financeiro)).toBe('todas')
    expect(pode(Perfil.financeiro, 'exportar')).toBe(true)
  })

  it('não cria solicitação nem gerencia catálogo e usuários', () => {
    expect(pode(Perfil.financeiro, 'solicitacao.criar')).toBe(false)
    expect(pode(Perfil.financeiro, 'catalogo.gerenciar')).toBe(false)
    expect(pode(Perfil.financeiro, 'usuario.gerenciar')).toBe(false)
    expect(pode(Perfil.financeiro, 'solicitacao.editar')).toBe(false)
  })
})

describe('logística: dashboard e expedição', () => {
  it('todo perfil lê o Dashboard Logístico, como pede a proposta', () => {
    for (const perfil of Object.values(Perfil)) {
      expect(pode(perfil, 'logistica.ver')).toBe(true)
    }
  })

  it('só Logística e Admin definem o status da semana e cuidam de equipe e FAQ', () => {
    expect(pode(Perfil.logistica, 'logistica.gerenciar')).toBe(true)
    expect(pode(Perfil.admin, 'logistica.gerenciar')).toBe(true)
    expect(pode(Perfil.consultor, 'logistica.gerenciar')).toBe(false)
    expect(pode(Perfil.financeiro, 'logistica.gerenciar')).toBe(false)
  })

  it('só Logística e Admin importam lotes e operam o Tiny', () => {
    expect(pode(Perfil.logistica, 'tiny.operar')).toBe(true)
    expect(pode(Perfil.admin, 'tiny.operar')).toBe(true)
    expect(pode(Perfil.consultor, 'tiny.operar')).toBe(false)
    expect(pode(Perfil.financeiro, 'tiny.operar')).toBe(false)
  })

  it('as observações, onde aparece dado de cliente, ficam com Logística e Admin', () => {
    expect(pode(Perfil.logistica, 'logistica.verObservacoes')).toBe(true)
    expect(pode(Perfil.admin, 'logistica.verObservacoes')).toBe(true)
    expect(pode(Perfil.consultor, 'logistica.verObservacoes')).toBe(false)
    expect(pode(Perfil.financeiro, 'logistica.verObservacoes')).toBe(false)
  })

  it('opera a expedição: vê a fila, o endereço e registra o rastreio', () => {
    expect(pode(Perfil.logistica, 'expedicao.verFila')).toBe(true)
    expect(pode(Perfil.logistica, 'expedicao.registrarRastreio')).toBe(true)
  })

  it('confirmar que o item chegou é de quem recebe o pacote, e não do Financeiro', () => {
    expect(pode(Perfil.admin_relacionamento, 'expedicao.receberItem')).toBe(true)
    expect(pode(Perfil.logistica, 'expedicao.receberItem')).toBe(true)
    expect(pode(Perfil.admin_logistica, 'expedicao.receberItem')).toBe(true)
    expect(pode(Perfil.admin, 'expedicao.receberItem')).toBe(true)
    expect(pode(Perfil.financeiro, 'expedicao.receberItem')).toBe(false)
    expect(pode(Perfil.consultor, 'expedicao.receberItem')).toBe(false)
    expect(pode(Perfil.colaborador, 'expedicao.receberItem')).toBe(false)
    expect(escopoDeDadosSensiveis(Perfil.logistica)).toBe('todas')
  })

  it('não acompanha solicitação de presente: escopo nenhum, e não "todas"', () => {
    expect(pode(Perfil.logistica, 'solicitacao.criar')).toBe(false)
    expect(escopoDeSolicitacoes(Perfil.logistica)).toBe('nenhum')
    expect(filtroDeSolicitacoes(Perfil.logistica, 'u1')).toBeNull()
  })

  it('não mexe em catálogo, cliente, usuário nem status', () => {
    expect(pode(Perfil.logistica, 'catalogo.gerenciar')).toBe(false)
    expect(pode(Perfil.logistica, 'cliente.gerenciar')).toBe(false)
    expect(pode(Perfil.logistica, 'usuario.gerenciar')).toBe(false)
    expect(pode(Perfil.logistica, 'solicitacao.alterarStatus')).toBe(false)
  })
})

describe('admin de Relacionamento', () => {
  const perfil = Perfil.admin_relacionamento

  it('aprova e cuida do que é da área', () => {
    for (const acao of [
      'solicitacao.aprovar',
      'solicitacao.alterarStatus',
      'catalogo.gerenciar',
      'carta.gerenciarModelos',
      'cliente.gerenciar',
      'saldo.verTodos',
      'exportar',
    ] as const) {
      expect(pode(perfil, acao), acao).toBe(true)
    }
  })

  it('acompanha a compra e a expedição, sem marcar por quem compra e posta', () => {
    expect(pode(perfil, 'compras.verFila')).toBe(true)
    expect(pode(perfil, 'compras.operar')).toBe(false)
    expect(pode(perfil, 'expedicao.verFila')).toBe(true)
    expect(pode(perfil, 'expedicao.registrarRastreio')).toBe(false)
  })

  it('lê o painel da Logística, sem operar nem ler as observações', () => {
    expect(pode(perfil, 'logistica.ver')).toBe(true)
    expect(pode(perfil, 'logistica.gerenciar')).toBe(false)
    expect(pode(perfil, 'logistica.verObservacoes')).toBe(false)
    expect(pode(perfil, 'tiny.operar')).toBe(false)
  })
})

describe('admin de Logística', () => {
  const perfil = Perfil.admin_logistica

  it('opera como o time', () => {
    for (const acao of [
      'logistica.gerenciar',
      'logistica.verObservacoes',
      'expedicao.registrarRastreio',
      'tiny.operar',
    ] as const) {
      expect(pode(perfil, acao), acao).toBe(true)
    }
  })

  it('lê as solicitações, sem aprovar nem mudar status', () => {
    expect(escopoDeSolicitacoes(perfil)).toBe('todas')
    expect(pode(perfil, 'solicitacao.aprovar')).toBe(false)
    expect(pode(perfil, 'solicitacao.alterarStatus')).toBe(false)
    expect(pode(perfil, 'solicitacao.criar')).toBe(false)
  })

  it('não mexe no catálogo, nos clientes nem no saldo', () => {
    expect(pode(perfil, 'catalogo.gerenciar')).toBe(false)
    expect(pode(perfil, 'cliente.gerenciar')).toBe(false)
    expect(pode(perfil, 'saldo.verTodos')).toBe(false)
  })
})

describe('carta feita', () => {
  it('marca quem cuida das cartas e os admins que veem a gestão', () => {
    const marcam: Perfil[] = [Perfil.admin, Perfil.admin_relacionamento, Perfil.admin_logistica]
    for (const perfil of Object.values(Perfil)) {
      expect(pode(perfil, 'carta.marcarFeita'), perfil).toBe(marcam.includes(perfil))
    }
  })

  it('quem marca enxerga todas as solicitações, onde a caixa fica', () => {
    for (const perfil of Object.values(Perfil).filter((p) => pode(p, 'carta.marcarFeita'))) {
      expect(escopoDeSolicitacoes(perfil), perfil).toBe('todas')
    }
  })
})

describe('custo dos envios', () => {
  it('fica fora do alcance do consultor, que também lê o dashboard', () => {
    expect(pode(Perfil.consultor, 'logistica.ver')).toBe(true)
    expect(pode(Perfil.consultor, 'logistica.verCustos')).toBe(false)
  })

  it('o Colaborador AUVP também não, como o Consultor: é a empresa inteira', () => {
    expect(pode(Perfil.colaborador, 'logistica.verCustos')).toBe(false)
  })

  it('os demais perfis veem', () => {
    const semCusto: Perfil[] = [Perfil.consultor, Perfil.colaborador, Perfil.produto]
    for (const perfil of Object.values(Perfil).filter((p) => !semCusto.includes(p))) {
      expect(pode(perfil, 'logistica.verCustos'), perfil).toBe(true)
    }
  })

  it('quem lança o envio vê o custo que lançou', () => {
    for (const perfil of Object.values(Perfil)) {
      if (pode(perfil, 'logistica.gerenciar')) {
        expect(pode(perfil, 'logistica.verCustos'), perfil).toBe(true)
      }
    }
  })
})

describe('tela inicial', () => {
  it('quem opera a Logística e não pede presente começa pelo painel', () => {
    expect(comecaNaLogistica(Perfil.logistica)).toBe(true)
    expect(comecaNaLogistica(Perfil.admin_logistica)).toBe(true)
  })

  it('os demais começam pelo resumo', () => {
    for (const perfil of [
      Perfil.admin,
      Perfil.admin_relacionamento,
      Perfil.consultor,
      Perfil.financeiro,
    ]) {
      expect(comecaNaLogistica(perfil), perfil).toBe(false)
    }
  })
  it('o Colaborador começa pelo catálogo, que ele só consulta', () => {
    expect(telaInicial(Perfil.colaborador)).toBe('/catalogo')
    expect(pode(Perfil.colaborador, 'catalogo.ver')).toBe(true)
    expect(pode(Perfil.colaborador, 'solicitacao.criar')).toBe(false)
  })

  it('o Produto começa pelo Livro, a Logística pelo painel, e quem acompanha solicitações pelo resumo', () => {
    expect(telaInicial(Perfil.produto)).toBe('/livro')
    expect(telaInicial(Perfil.logistica)).toBe('/logistica')
    expect(telaInicial(Perfil.admin_logistica)).toBe('/logistica')
    for (const perfil of [
      Perfil.admin,
      Perfil.admin_relacionamento,
      Perfil.consultor,
      Perfil.financeiro,
    ]) {
      expect(telaInicial(perfil), perfil).toBeNull()
    }
  })
})

describe('quem cada admin alcança em Usuários', () => {
  it('só os admins gerenciam usuários, e cada perfil que gerencia tem alcance', () => {
    for (const perfil of Object.values(Perfil)) {
      expect(perfisAoAlcance(perfil).length > 0, perfil).toBe(pode(perfil, 'usuario.gerenciar'))
    }
  })

  it('o Admin geral alcança todos', () => {
    expect(perfisAoAlcance(Perfil.admin)).toEqual(Object.values(Perfil))
    expect(problemaAoMudarPerfil(Perfil.admin, Perfil.consultor, Perfil.admin)).toBeNull()
    expect(problemaAoMudarPerfil(Perfil.admin, Perfil.admin, Perfil.financeiro)).toBeNull()
  })

  it('o de Relacionamento gerencia consultores e traz o Colaborador para o time', () => {
    expect(perfisAoAlcance(Perfil.admin_relacionamento)).toEqual([
      Perfil.consultor,
      Perfil.colaborador,
    ])
    expect(
      problemaAoMudarPerfil(Perfil.admin_relacionamento, Perfil.consultor, Perfil.consultor),
    ).toBeNull()
    // Quem entra pela primeira vez é Colaborador: é assim que vira Consultor.
    expect(
      problemaAoMudarPerfil(Perfil.admin_relacionamento, Perfil.colaborador, Perfil.consultor),
    ).toBeNull()
    expect(
      problemaAoMudarPerfil(Perfil.admin_relacionamento, Perfil.colaborador, Perfil.financeiro),
    ).not.toBeNull()
    expect(
      problemaAoMudarPerfil(Perfil.admin_relacionamento, Perfil.consultor, Perfil.logistica),
    ).not.toBeNull()
    expect(
      problemaAoMudarPerfil(Perfil.admin_relacionamento, Perfil.logistica, Perfil.logistica),
    ).not.toBeNull()
  })

  it('o de Logística só transforma em Consultor ou Logística', () => {
    expect(
      problemaAoMudarPerfil(Perfil.admin_logistica, Perfil.consultor, Perfil.logistica),
    ).toBeNull()
    expect(
      problemaAoMudarPerfil(Perfil.admin_logistica, Perfil.logistica, Perfil.consultor),
    ).toBeNull()
    for (const novo of [
      Perfil.admin,
      Perfil.admin_relacionamento,
      Perfil.admin_logistica,
      Perfil.financeiro,
    ]) {
      expect(problemaAoMudarPerfil(Perfil.admin_logistica, Perfil.consultor, novo), novo).toMatch(
        /transformar/,
      )
    }
  })

  it('o de Logística não rebaixa admin nem tira ninguém do Financeiro', () => {
    for (const atual of [
      Perfil.admin,
      Perfil.admin_relacionamento,
      Perfil.admin_logistica,
      Perfil.financeiro,
    ]) {
      expect(problemaAoMudarPerfil(Perfil.admin_logistica, atual, Perfil.consultor), atual).toMatch(
        /não gerencia/,
      )
    }
  })

  it('o limite mensal fica com o Admin geral e o de Relacionamento', () => {
    expect(pode(Perfil.admin, 'usuario.definirLimite')).toBe(true)
    expect(pode(Perfil.admin_relacionamento, 'usuario.definirLimite')).toBe(true)
    expect(pode(Perfil.admin_logistica, 'usuario.definirLimite')).toBe(false)
  })
})

describe('perfil livre, fase de testes', () => {
  it('vale o escolhido enquanto a fase está ligada', () => {
    expect(perfilEmVigor(Perfil.consultor, Perfil.admin, true)).toBe(Perfil.admin)
  })

  it('desligada a fase, volta o cadastrado mesmo com escolha no token', () => {
    expect(perfilEmVigor(Perfil.consultor, Perfil.admin, false)).toBe(Perfil.consultor)
  })

  it('escolha que não é perfil é ignorada', () => {
    expect(perfilEmVigor(Perfil.financeiro, 'root', true)).toBe(Perfil.financeiro)
    expect(perfilEmVigor(Perfil.financeiro, undefined, true)).toBe(Perfil.financeiro)
  })
})

describe('quem troca de perfil livremente', () => {
  it('ninguém, desde 14/12/2026: vale o perfil gravado', () => {
    expect(trocaDePerfilLiberada('lilian.araujo@auvpconsultoria.com.br', true)).toBe(false)
    expect(trocaDePerfilLiberada(' Armando.Custodio@auvp.com.br ', true)).toBe(false)
    expect(trocaDePerfilLiberada('armando.custodio@auvp.com.br', false)).toBe(false)
  })

  it('os demais ficam no perfil gravado', () => {
    expect(trocaDePerfilLiberada('daniela@auvp.com.br', true)).toBe(false)
    expect(trocaDePerfilLiberada(undefined, true)).toBe(false)
  })
})

describe('fila de aprovação', () => {
  it('é do Admin: o Financeiro compra o que já foi aprovado', () => {
    expect(pode(Perfil.admin, 'solicitacao.aprovar')).toBe(true)
    expect(pode(Perfil.financeiro, 'solicitacao.aprovar')).toBe(false)
    expect(pode(Perfil.consultor, 'solicitacao.aprovar')).toBe(false)
    expect(pode(Perfil.logistica, 'solicitacao.aprovar')).toBe(false)
  })
})

describe('modelos de carta', () => {
  it('só o Admin muda as sugestões, que valem para todos os consultores', () => {
    expect(pode(Perfil.admin, 'carta.gerenciarModelos')).toBe(true)
    expect(pode(Perfil.consultor, 'carta.gerenciarModelos')).toBe(false)
    expect(pode(Perfil.financeiro, 'carta.gerenciarModelos')).toBe(false)
    expect(pode(Perfil.logistica, 'carta.gerenciarModelos')).toBe(false)
  })
})

describe('confirmar o recebimento', () => {
  it('o consultor confirma, sem passar a alterar status', () => {
    expect(pode(Perfil.consultor, 'solicitacao.confirmarRecebimento')).toBe(true)
    expect(pode(Perfil.consultor, 'solicitacao.alterarStatus')).toBe(false)
  })

  it('quem já alterava status continua podendo', () => {
    for (const perfil of [Perfil.admin, Perfil.admin_relacionamento, Perfil.financeiro]) {
      expect(pode(perfil, 'solicitacao.confirmarRecebimento'), perfil).toBe(true)
    }
  })

  it('a Logística marca entregue, mas não fala pelo cliente', () => {
    for (const perfil of [Perfil.logistica, Perfil.admin_logistica]) {
      expect(pode(perfil, 'solicitacao.confirmarRecebimento'), perfil).toBe(false)
    }
  })
})

describe('Colaborador AUVP', () => {
  it('só pede à Logística, lê os painéis e consulta o catálogo', () => {
    const permitidas = ACOES.filter((acao) => pode(Perfil.colaborador, acao))
    // As observações seguem a decisão pendente que vale para todos os leitores.
    expect(permitidas.filter((a) => a !== 'logistica.verObservacoes')).toEqual([
      'catalogo.ver',
      'logistica.ver',
      'logistica.pedir',
    ])
  })

  it('não enxerga solicitação de presente nenhuma', () => {
    expect(filtroDeSolicitacoes(Perfil.colaborador, 'u1')).toBeNull()
    expect(escopoDeDadosSensiveis(Perfil.colaborador)).toBe('nenhum')
  })

  it('todos os perfis podem pedir trabalho à Logística', () => {
    for (const perfil of Object.values(Perfil)) {
      expect(pode(perfil, 'logistica.pedir'), perfil).toBe(true)
    }
  })

  it('o admin de cada área traz o Colaborador para o próprio time', () => {
    expect(
      problemaAoMudarPerfil(Perfil.admin_logistica, Perfil.colaborador, Perfil.logistica),
    ).toBeNull()
    expect(
      problemaAoMudarPerfil(Perfil.admin_logistica, Perfil.colaborador, Perfil.admin),
    ).not.toBeNull()
  })
})

describe('chegada sem conferir o SKU no Tiny', () => {
  it('só para quem a Logística escolheu', () => {
    expect(chegaSemConferirSku('joao.paulo@auvp.com.br')).toBe(true)
    expect(chegaSemConferirSku(' Murilo.Lopes@auvp.com.br ')).toBe(true)
    expect(chegaSemConferirSku('maria.siqueira@auvp.com.br')).toBe(true)
  })

  it('os demais continuam com a conferência', () => {
    expect(chegaSemConferirSku('armando.custodio@auvp.com.br')).toBe(false)
    expect(chegaSemConferirSku(null)).toBe(false)
    expect(chegaSemConferirSku('')).toBe(false)
  })
})

describe('Iniciativa do Livro', () => {
  const todos = Object.values(Perfil)

  it('é do perfil Produto e do Admin geral, e de mais ninguém', () => {
    for (const acao of ['livro.ver', 'livro.registrarDoacao', 'livro.gerenciar'] as const) {
      const comAcesso = todos.filter((p) => pode(p, acao)).sort()
      expect(comAcesso, acao).toEqual([Perfil.admin, Perfil.produto].sort())
    }
  })

  it('o Produto vê catálogo, Logística, os próprios pedidos e o livro, sem mexer em presente', () => {
    const permitidas = ACOES.filter((acao) => pode(Perfil.produto, acao))
    expect(permitidas.filter((a) => a !== 'logistica.verObservacoes')).toEqual([
      'catalogo.ver',
      'logistica.ver',
      'logistica.pedir',
      'livro.ver',
      'livro.registrarDoacao',
      'livro.gerenciar',
    ])
    expect(filtroDeSolicitacoes(Perfil.produto, 'u1')).toBeNull()
  })

  it('só o Admin geral põe alguém no Produto', () => {
    const alcancam = todos.filter((p) => perfisAoAlcance(p).includes(Perfil.produto))
    expect(alcancam).toEqual([Perfil.admin])
  })
})

describe('quem troca o consultor do pedido', () => {
  it('só a Lilian', () => {
    expect(trocaOConsultor(' Lilian@auvp.com.br ')).toBe(true)
    expect(trocaOConsultor('lilian.araujo@auvpconsultoria.com.br')).toBe(false)
    expect(trocaOConsultor('armando.custodio@auvp.com.br')).toBe(false)
    expect(trocaOConsultor(undefined)).toBe(false)
  })
})
