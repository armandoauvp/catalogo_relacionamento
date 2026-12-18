import { OrigemProduto, StatusSolicitacao } from '@prisma/client'

/**
 * Máquina de estados do fluxo de solicitação (seção 5 da spec).
 *
 * O fluxo feliz é linear. Fora dele existem três regras:
 *
 * - `deu_problema` pode ser acionado a partir de qualquer status vivo;
 * - `devolvido` só depois que o pacote saiu: de `organizando_envio` (o que os
 *   Correios devolveram sem entregar) em diante;
 * - de `deu_problema` a solicitação volta para qualquer status anterior do
 *   fluxo linear, ou é cancelada;
 * - de qualquer etapa viva do fluxo linear o Admin volta direto para uma
 *   anterior (`ehVolta`), com motivo. Pedido da Lilian em 24/11/2026: antes era
 *   preciso passar por "Deu problema", e ninguém sabia disso.
 *
 * `cliente_confirmou`, `devolvido` e `cancelado` são terminais.
 */

/** Ordem do fluxo linear. O índice é o que define "status anterior". */
export const FLUXO_LINEAR: readonly StatusSolicitacao[] = [
  StatusSolicitacao.pendente,
  StatusSolicitacao.aguardando_aprovacao,
  StatusSolicitacao.aguardando_compra,
  StatusSolicitacao.comprado,
  StatusSolicitacao.organizando_envio,
  StatusSolicitacao.entregue,
  StatusSolicitacao.cliente_confirmou,
] as const

/**
 * Atalhos que saem do fluxo linear.
 *
 * Solicitação cujos itens já estão em estoque não passa pelo Financeiro: da
 * aprovação ela é liberada para envio.
 *
 * O atalho **parte de `aguardando_aprovacao`**, e é isso que importa: ele pula
 * o Financeiro, nunca a aprovação. Nada sai do pedido do consultor direto para
 * a expedição: alguém precisa dar o OK antes, e é esse OK que libera o envio.
 *
 * Quem decide se o atalho aparece é a tela, olhando os itens
 * (`precisaDeCompra`); aqui só se declara que ele é uma transição válida.
 */
const ATALHOS: Partial<Record<StatusSolicitacao, readonly StatusSolicitacao[]>> = {
  [StatusSolicitacao.aguardando_aprovacao]: [StatusSolicitacao.organizando_envio],
}

/**
 * Status a partir dos quais uma devolução faz sentido. O pacote que os
 * Correios devolvem quase nunca chegou a ser entregue: ele volta de
 * "Organizando envio" (Murilo, 10/12/2026).
 */
const A_PARTIR_DE_ENTREGUE: readonly StatusSolicitacao[] = [
  StatusSolicitacao.organizando_envio,
  StatusSolicitacao.entregue,
  StatusSolicitacao.cliente_confirmou,
] as const

export const STATUS_TERMINAIS: readonly StatusSolicitacao[] = [
  StatusSolicitacao.cliente_confirmou,
  StatusSolicitacao.devolvido,
  StatusSolicitacao.cancelado,
] as const

/** Status que exigem motivo preenchido, gravado no histórico. */
export const STATUS_QUE_EXIGEM_MOTIVO: readonly StatusSolicitacao[] = [
  StatusSolicitacao.deu_problema,
  StatusSolicitacao.devolvido,
  StatusSolicitacao.cancelado,
] as const

/**
 * Status que não contam para o saldo gasto no mês.
 *
 * Só o cancelado (área, 30/11/2026): ele não chegou a ir. O devolvido
 * continua contando, porque normalmente vira reenvio e o dinheiro segue
 * comprometido. Vale de uma vez para o saldo, o painel e o total do cliente.
 */
export const STATUS_FORA_DO_SALDO: readonly StatusSolicitacao[] = [
  StatusSolicitacao.cancelado,
] as const

/**
 * O presente já chegou ao cliente, ou voltou dele: não há mais o que mandar ao
 * Tiny. Pedido dele que nunca foi para lá não vai mais, e o reenvio é recusado,
 * senão o Tiny ganha um pedido de algo já entregue (Kits Mochila SOL-0058 a
 * 0062, reenviados em 10/12/2026 depois de entregues por fora).
 */
export const STATUS_JA_ENTREGUE: readonly StatusSolicitacao[] = [
  StatusSolicitacao.entregue,
  StatusSolicitacao.cliente_confirmou,
  StatusSolicitacao.devolvido,
] as const

export function jaFoiEntregue(status: StatusSolicitacao): boolean {
  return STATUS_JA_ENTREGUE.includes(status)
}

/** Situações do pedido no Tiny que dizem que o pacote já saiu da AUVP. */
const SITUACOES_QUE_SAIRAM = ['enviado', 'entregue'] as const

/**
 * O presente já saiu, embora siga em "Organizando envio" até alguém marcar a
 * entrega: tem rastreio, ou o Tiny diz "Enviado". Não muda o status; muda o
 * selo para "Enviado" e tira o pedido da pilha a separar da expedição.
 */
export function saiuParaEntrega(s: {
  status: StatusSolicitacao
  rastreio?: string | null
  tinyStatus?: string | null
}): boolean {
  if (s.status !== StatusSolicitacao.organizando_envio) return false
  if (s.rastreio?.trim()) return true
  return (SITUACOES_QUE_SAIRAM as readonly string[]).includes(s.tinyStatus ?? '')
}

export const ROTULO_ENVIADO = 'Enviado'

export const ROTULO_STATUS: Record<StatusSolicitacao, string> = {
  pendente: 'Pendente',
  aguardando_aprovacao: 'Aguardando aprovação',
  aguardando_compra: 'Aguardando compra',
  comprado: 'Comprado',
  organizando_envio: 'Organizando envio',
  entregue: 'Entregue / rastreio finalizado',
  cliente_confirmou: 'Cliente confirmou recebimento',
  deu_problema: 'Deu problema',
  devolvido: 'Devolvido',
  cancelado: 'Cancelado',
}

export function ehTerminal(status: StatusSolicitacao): boolean {
  return STATUS_TERMINAIS.includes(status)
}

export function exigeMotivo(status: StatusSolicitacao): boolean {
  return STATUS_QUE_EXIGEM_MOTIVO.includes(status)
}

/**
 * Os motivos que se repetem em "Deu problema", para o Financeiro marcar com um
 * clique em vez de escrever (pedido da área em 19/11/2026). O texto vai para o
 * histórico como o motivo escrito; "Outro" continua livre. Acrescente aqui.
 */
export const MOTIVOS_DE_PROBLEMA = ['Sem estoque', 'Não emite NF', 'Faltam informações'] as const

/** Os motivos prontos de cada status; vazio quando só há texto livre. */
export function motivosProntos(status: StatusSolicitacao): readonly string[] {
  return status === StatusSolicitacao.deu_problema ? MOTIVOS_DE_PROBLEMA : []
}

/** Voltar a uma etapa anterior do fluxo linear, saindo de uma etapa dele. */
export function ehVolta(atual: StatusSolicitacao, novo: StatusSolicitacao): boolean {
  const de = FLUXO_LINEAR.indexOf(atual)
  const para = FLUXO_LINEAR.indexOf(novo)
  return de >= 0 && para >= 0 && para < de
}

/** A volta pede motivo como os status de exceção: fica no histórico o porquê. */
export function exigeMotivoNaMudanca(atual: StatusSolicitacao, novo: StatusSolicitacao): boolean {
  return exigeMotivo(novo) || ehVolta(atual, novo)
}

const antes = (status: StatusSolicitacao, etapa: StatusSolicitacao) => {
  const i = FLUXO_LINEAR.indexOf(status)
  return i >= 0 && i < FLUXO_LINEAR.indexOf(etapa)
}

/**
 * O que precisa ser desfeito ao chegar a um status, venha de uma volta ou de
 * "Deu problema". Pelo destino, porque o que ele ainda não deveria ter é o que
 * se desfaz; numa ida para a frente não há nada disso, e nada muda.
 *
 * - `compra`: antes de "Comprado", os itens voltam para a fila do Financeiro.
 * - `tiny`: antes de "Organizando envio", o pedido do presente é cancelado lá
 *   enquanto não foi enviado; ao voltar à expedição, ele vai de novo.
 * - `chegada`: antes de "Organizando envio", os itens comprados voltam para
 *   "A caminho". A entrada no estoque do Tiny fica: é única por item, e o
 *   novo "Chegou" não a repete.
 *
 * A trilha da Logística se resolve em `faseDoPresente`: antes da aprovação, a
 * demanda sai dela.
 */
export function desfazAoChegar(status: StatusSolicitacao): {
  compra: boolean
  tiny: boolean
  chegada: boolean
} {
  return {
    compra: antes(status, StatusSolicitacao.comprado),
    tiny: antes(status, StatusSolicitacao.organizando_envio),
    chegada: antes(status, StatusSolicitacao.organizando_envio),
  }
}

export function contaNoSaldo(status: StatusSolicitacao): boolean {
  return !STATUS_FORA_DO_SALDO.includes(status)
}

/**
 * Lista os status para os quais uma solicitação pode ir a partir do atual.
 * É a fonte única: a tela do Admin monta o seletor com isso, e a action de
 * mudança de status valida com isso.
 */
export function transicoesPermitidas(
  atual: StatusSolicitacao,
  contexto: ContextoDoPedido = {},
): StatusSolicitacao[] {
  if (ehTerminal(atual)) return []
  // Entrega direta: comprado, a loja leva ao cliente. Não há chegada à
  // Logística, e o próximo passo é a entrega (ou a devolução).
  if (contexto.entregaDireta && atual === StatusSolicitacao.comprado) {
    return [
      StatusSolicitacao.entregue,
      StatusSolicitacao.aguardando_compra,
      StatusSolicitacao.aguardando_aprovacao,
      StatusSolicitacao.pendente,
      StatusSolicitacao.deu_problema,
      StatusSolicitacao.devolvido,
      StatusSolicitacao.cancelado,
    ]
  }

  // De "deu problema" volta-se para qualquer etapa anterior do fluxo linear,
  // ou cancela-se. Não se sabe de onde veio, então o fluxo inteiro é oferecido
  // e o Admin escolhe; o histórico registra a origem.
  if (atual === StatusSolicitacao.deu_problema) {
    return [...FLUXO_LINEAR, StatusSolicitacao.cancelado]
  }

  const indice = FLUXO_LINEAR.indexOf(atual)
  const proximos: StatusSolicitacao[] = []

  // Próxima etapa do fluxo linear.
  const proximo = indice >= 0 ? FLUXO_LINEAR[indice + 1] : undefined
  if (proximo) proximos.push(proximo)

  // Atalhos declarados: hoje, aprovação direto para expedição.
  for (const atalho of ATALHOS[atual] ?? []) {
    if (!proximos.includes(atalho)) proximos.push(atalho)
  }

  // Voltas, da etapa mais próxima para a mais distante.
  for (let i = indice - 1; i >= 0; i--) proximos.push(FLUXO_LINEAR[i]!)

  // "Deu problema" é acionável de qualquer status vivo.
  proximos.push(StatusSolicitacao.deu_problema)

  // "Devolvido" só depois que o pacote saiu.
  if (A_PARTIR_DE_ENTREGUE.includes(atual)) {
    proximos.push(StatusSolicitacao.devolvido)
  }

  proximos.push(StatusSolicitacao.cancelado)

  return proximos
}

export function transicaoPermitida(
  atual: StatusSolicitacao,
  novo: StatusSolicitacao,
  contexto: ContextoDoPedido = {},
): boolean {
  return transicoesPermitidas(atual, contexto).includes(novo)
}

/** O que muda o caminho do pedido além do status. */
export type ContextoDoPedido = {
  /** O fornecedor entrega direto ao cliente: não passa pela Logística. */
  entregaDireta?: boolean
}

/**
 * Pedido com entrega direta é todo comprado e levado pela loja: item que sai
 * do estoque da AUVP precisaria da Logística, o que a entrega direta pula
 * (Daniela, 18/12/2026). Devolve o problema, ou null.
 */
export function problemaDaEntregaDireta(
  itens: readonly (ItemParaDecisao & { nome?: string })[],
): string | null {
  const daCasa = itens.find((i) => !precisaDeCompra([i]))
  if (!daCasa) return null
  return `${daCasa.nome ?? 'Um item'} sai do estoque da AUVP: na entrega direta, todos os itens são comprados e a loja leva ao cliente.`
}

/**
 * O passo de quem compra, que pede `compras.operar`: marcar como comprado. A
 * saída direta da aprovação para a expedição não está aqui, porque o que está
 * em estoque não passa pela compra.
 */
export function ehPassoDeCompra(atual: StatusSolicitacao, novo: StatusSolicitacao): boolean {
  return atual === StatusSolicitacao.aguardando_compra && novo === StatusSolicitacao.comprado
}

/**
 * O passo de quem recebe o pacote, que pede `expedicao.receberItem`: o item
 * comprado chegou à Logística. Comprado não é chegado, e a Logística só
 * processa o que está com ela: é aqui, e não na compra, que o presente vai para
 * a expedição e vira pedido no Tiny. Antes, o pedido entrava no Tiny sem o
 * item, e ninguém sabia quando voltar nele.
 */
export function ehChegadaDoItem(atual: StatusSolicitacao, novo: StatusSolicitacao): boolean {
  return atual === StatusSolicitacao.comprado && novo === StatusSolicitacao.organizando_envio
}

/**
 * Quando a expedição pode dar o pedido como entregue. Sem rastreio não há o que
 * acompanhar: quem marca precisa ter visto o pedido sair.
 */
export function podeMarcarEntregue(
  status: StatusSolicitacao,
  rastreio: string | null,
  contexto: ContextoDoPedido = {},
): boolean {
  return emEnvio(status, contexto) && Boolean(rastreio)
}

/** Saiu ou está para sair: na expedição, ou comprado com entrega direta. */
function emEnvio(status: StatusSolicitacao, contexto: ContextoDoPedido): boolean {
  return (
    status === StatusSolicitacao.organizando_envio ||
    (Boolean(contexto.entregaDireta) && status === StatusSolicitacao.comprado)
  )
}

/**
 * Quando a expedição pode dar o pacote como devolvido: depois que saiu, com
 * rastreio para dizer que saiu, e antes de alguém já ter marcado.
 */
export function podeMarcarDevolvido(
  status: StatusSolicitacao,
  rastreio: string | null,
  contexto: ContextoDoPedido = {},
): boolean {
  return (
    (emEnvio(status, contexto) || status === StatusSolicitacao.entregue) &&
    Boolean(rastreio?.trim())
  )
}

/**
 * Quando quem acompanha pode dar o recebimento como confirmado. Só depois de
 * entregue: antes disso não há o que o cliente confirmar.
 */
export function podeConfirmarRecebimento(status: StatusSolicitacao): boolean {
  return status === StatusSolicitacao.entregue
}

export type ResultadoValidacao = { ok: true } | { ok: false; erro: string }

/**
 * Valida uma mudança de status completa, motivo incluído.
 * Chamada pela server action antes de qualquer escrita.
 */
export function validarMudancaDeStatus(
  atual: StatusSolicitacao,
  novo: StatusSolicitacao,
  motivo?: string | null,
  contexto: ContextoDoPedido = {},
): ResultadoValidacao {
  if (atual === novo) {
    return { ok: false, erro: 'A solicitação já está nesse status.' }
  }

  if (ehTerminal(atual)) {
    return {
      ok: false,
      erro: `"${ROTULO_STATUS[atual]}" é um status final e não admite mudança.`,
    }
  }

  if (contexto.entregaDireta && ehChegadaDoItem(atual, novo)) {
    return {
      ok: false,
      erro: 'Entrega direta não passa pela Logística: a loja leva ao cliente, e o próximo passo é marcar a entrega.',
    }
  }

  if (!transicaoPermitida(atual, novo, contexto)) {
    return {
      ok: false,
      erro: `Não é possível ir de "${ROTULO_STATUS[atual]}" para "${ROTULO_STATUS[novo]}".`,
    }
  }

  if (exigeMotivoNaMudanca(atual, novo) && !motivo?.trim()) {
    return {
      ok: false,
      erro: ehVolta(atual, novo)
        ? `Voltar para "${ROTULO_STATUS[novo]}" exige o motivo.`
        : `"${ROTULO_STATUS[novo]}" exige o preenchimento do motivo.`,
    }
  }

  return { ok: true }
}

/**
 * Uma solicitação precisa passar pelo Financeiro?
 *
 * Quem responde é a **origem do produto**, que na planilha do catálogo é a
 * coluna "Estoque": "Estoque interno" já está na prateleira, "Mediante pedido"
 * é comprado quando alguém pede.
 *
 * A quantidade em estoque é um refinamento opcional, e não o critério: a área
 * não conta peça a peça hoje. Um produto de prateleira que *também* controle
 * quantidade e esteja sem saldo vai ao Financeiro; sem controle de quantidade,
 * prateleira significa prateleira.
 *
 * Precisa de compra:
 * - presente específico (é comprado num site, por definição);
 * - produto comprado sob demanda;
 * - produto de prateleira que controla quantidade e está sem saldo.
 */
export type ItemParaDecisao = {
  produtoId: string | null
  quantidade: number
  /** Presente específico que sai do estoque da AUVP: não se compra. */
  doEstoque?: boolean
  produto?: {
    origem: OrigemProduto
    controlaEstoque: boolean
    estoque: number | null
  } | null
}

export function precisaDeCompra(itens: readonly ItemParaDecisao[]): boolean {
  return itens.some((item) => {
    if (!item.produtoId || !item.produto) return !item.doEstoque
    if (item.produto.origem === OrigemProduto.mediante_pedido) return true
    if (!item.produto.controlaEstoque) return false
    return (item.produto.estoque ?? 0) < item.quantidade
  })
}

/**
 * Próximo status sugerido depois da aprovação: expedição quando está tudo em
 * estoque, Financeiro quando há o que comprar.
 */
export function proximoDepoisDaAprovacao(itens: readonly ItemParaDecisao[]): StatusSolicitacao {
  return precisaDeCompra(itens)
    ? StatusSolicitacao.aguardando_compra
    : StatusSolicitacao.organizando_envio
}

/**
 * Caminho até o encaminhamento pedido, em um ou dois passos.
 *
 * O Admin trabalha por pilha: chegam vinte pedidos e ele decide de uma vez
 * quais vão comprar e quais já podem ser separados. Só que "pendente" não vira
 * "organizando envio" num salto, a aprovação é justamente o OK que falta, e
 * ela precisa aparecer no histórico.
 *
 * Então esta função devolve os passos a percorrer, e cada passo vira uma linha
 * de histórico. Nunca inventa uma transição: cada salto passa por
 * `transicaoPermitida`, a mesma função que a tela do detalhe usa.
 *
 * `automatico` significa "aprove e mande para onde tiver de ir": expedição
 * quando está tudo em estoque, Financeiro quando há o que comprar.
 */
export type Encaminhamento = StatusSolicitacao | 'automatico'

export type CaminhoDeEncaminhamento =
  { ok: true; passos: StatusSolicitacao[] } | { ok: false; erro: string }

export function caminhoDeEncaminhamento(
  atual: StatusSolicitacao,
  destino: Encaminhamento,
  itens: readonly ItemParaDecisao[],
  contexto: ContextoDoPedido = {},
): CaminhoDeEncaminhamento {
  const alvo =
    destino === 'automatico'
      ? atual === StatusSolicitacao.pendente || atual === StatusSolicitacao.aguardando_aprovacao
        ? proximoDepoisDaAprovacao(itens)
        : null
      : destino

  if (!alvo) {
    return {
      ok: false,
      erro: `"${ROTULO_STATUS[atual]}" não tem encaminhamento automático: escolha o destino.`,
    }
  }

  if (atual === alvo) {
    return { ok: false, erro: `Já está em "${ROTULO_STATUS[alvo]}".` }
  }

  // A volta pede motivo, e o lote não tem onde escrever: ela é pelo detalhe.
  if (ehVolta(atual, alvo)) {
    return {
      ok: false,
      erro: `Voltar para "${ROTULO_STATUS[alvo]}" é pelo detalhe da solicitação, com o motivo.`,
    }
  }

  if (contexto.entregaDireta && ehChegadaDoItem(atual, alvo)) {
    return { ok: false, erro: 'Entrega direta não passa pela Logística.' }
  }

  if (transicaoPermitida(atual, alvo, contexto)) {
    return { ok: true, passos: [alvo] }
  }

  // O caso que dá o segundo passo: falta a aprovação no meio. É o OK do Admin,
  // e ele fica registrado como uma linha própria do histórico.
  const aprovacao = StatusSolicitacao.aguardando_aprovacao
  if (
    !ehVolta(atual, aprovacao) &&
    transicaoPermitida(atual, aprovacao) &&
    transicaoPermitida(aprovacao, alvo)
  ) {
    return { ok: true, passos: [aprovacao, alvo] }
  }

  return {
    ok: false,
    erro: `Não é possível ir de "${ROTULO_STATUS[atual]}" para "${ROTULO_STATUS[alvo]}".`,
  }
}

/**
 * O que está esperando o OK do Admin. Os dois status dizem a mesma coisa para
 * quem usa, e toda solicitação nasce em `pendente`; aprovar anda pelos dois.
 */
export const STATUS_PARA_APROVAR: readonly StatusSolicitacao[] = [
  StatusSolicitacao.pendente,
  StatusSolicitacao.aguardando_aprovacao,
] as const

export type ProximoPasso = {
  destino: StatusSolicitacao
  /** O texto do botão: diz o que aconteceu, e não o nome do status. */
  rotulo: string
  explicacao: string
  /** Aprovar anda um ou dois status de uma vez, pelo caminho do lote. */
  aprovacao: boolean
}

/**
 * O passo natural de quem opera a solicitação, para virar um botão em vez de
 * uma escolha numa lista de status. Fora do fluxo feliz não há passo natural:
 * "deu problema" e os finais pedem decisão, e seguem na lista.
 */
export function proximoPasso(
  status: StatusSolicitacao,
  itens: readonly ItemParaDecisao[],
  contexto: ContextoDoPedido = {},
): ProximoPasso | null {
  if (contexto.entregaDireta && status === StatusSolicitacao.comprado) {
    return {
      destino: StatusSolicitacao.entregue,
      rotulo: 'Marcar como entregue',
      explicacao:
        'Entrega direta: a loja leva ao cliente, sem passar pela Logística nem pelo Tiny.',
      aprovacao: false,
    }
  }
  switch (status) {
    case StatusSolicitacao.pendente:
    case StatusSolicitacao.aguardando_aprovacao: {
      const destino = proximoDepoisDaAprovacao(itens)
      return {
        destino,
        rotulo: `Aprovar e mandar para ${ROTULO_STATUS[destino]}`,
        explicacao:
          destino === StatusSolicitacao.organizando_envio
            ? 'Tudo em estoque: vai direto para a expedição, sem passar pelo Financeiro.'
            : 'Há o que comprar: vai para a fila do Financeiro antes da expedição.',
        aprovacao: true,
      }
    }
    case StatusSolicitacao.aguardando_compra:
      return {
        destino: StatusSolicitacao.comprado,
        rotulo: 'Marcar como comprado',
        explicacao: 'Todos os itens desta solicitação foram comprados.',
        aprovacao: false,
      }
    case StatusSolicitacao.comprado:
      return {
        destino: StatusSolicitacao.organizando_envio,
        rotulo: 'Confirmar que chegou',
        explicacao:
          'O item está com a Logística: vai para a fila da expedição e vira pedido no Tiny.',
        aprovacao: false,
      }
    case StatusSolicitacao.organizando_envio:
      return {
        destino: StatusSolicitacao.entregue,
        rotulo: 'Marcar como entregue',
        explicacao: 'O rastreio não muda o status: entregue é decisão de quem acompanha.',
        aprovacao: false,
      }
    case StatusSolicitacao.entregue:
      return {
        destino: StatusSolicitacao.cliente_confirmou,
        rotulo: 'Cliente confirmou o recebimento',
        explicacao: 'Encerra a solicitação.',
        aprovacao: false,
      }
    default:
      return null
  }
}

/** A frase de cada status para quem pediu: quem age agora, e o que vem depois. */
const O_QUE_ACONTECE_AGORA: Record<StatusSolicitacao, string> = {
  pendente: 'Aguardando a aprovação do Relacionamento. Nada foi comprado nem enviado ainda.',
  aguardando_aprovacao:
    'Aguardando a aprovação do Relacionamento. Nada foi comprado nem enviado ainda.',
  aguardando_compra: 'Aprovada. Agora o Financeiro compra os itens.',
  comprado: 'Itens comprados. Falta chegarem à Logística, que confirma o recebimento.',
  organizando_envio:
    'Na expedição: a Logística separa e posta. O rastreio aparece aqui quando sair.',
  entregue: 'Entregue. Falta confirmar o recebimento com o cliente.',
  cliente_confirmou: 'Concluída: o cliente confirmou o recebimento.',
  deu_problema:
    'Deu problema no caminho. O motivo está no histórico, e o Relacionamento decide como segue.',
  devolvido: 'Devolvida. O motivo está no histórico.',
  cancelado: 'Cancelada. O motivo está no histórico.',
}

export function oQueAconteceAgora(
  status: StatusSolicitacao,
  contexto: ContextoDoPedido = {},
): string {
  if (contexto.entregaDireta && status === StatusSolicitacao.comprado) {
    return 'Comprado com entrega direta: a loja leva ao cliente. O rastreio aparece aqui quando a loja informar.'
  }
  return O_QUE_ACONTECE_AGORA[status]
}

/**
 * O item cujo SKU é pedido no "Chegou": o de fora do catálogo e o presente
 * sob encomenda que nunca foi comprado, cadastrado sem SKU (Murilo, 03/12/2026).
 */
export function pedeSkuNaChegada(item: { externo: boolean; sku: string | null }): boolean {
  return item.externo || !item.sku?.trim()
}

/**
 * O item que passa pelo "Chegou": o que o Financeiro comprou. O de estoque já
 * está na prateleira, não chega, não pede SKU e não entra de novo no estoque
 * do Tiny (Murilo, 08/12/2026). Item de pedido anterior à compra por item,
 * sem data de compra, vale pela regra da rota.
 */
export function chegaPelaCompra(item: ItemParaDecisao & { compradoEm: Date | null }): boolean {
  return item.compradoEm !== null || precisaDeCompra([item])
}

/** Chegou o último item comprado: a solicitação vai à expedição e ao Tiny. */
export function chegadaCompleta(
  itens: readonly (ItemParaDecisao & { compradoEm: Date | null; chegouEm: Date | null })[],
): boolean {
  return itens.every((i) => !chegaPelaCompra(i) || i.chegouEm !== null)
}
