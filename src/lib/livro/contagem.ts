/**
 * O que conta como livro vendido na Iniciativa do Livro.
 *
 * Um livro conta quando o dinheiro entrou e o pedido não foi cancelado.
 * O compromisso de doar nasce da venda paga, não do carrinho: pendente e
 * abandonado ficam de fora, estornado sai da conta quando o estorno chega.
 *
 * O estorno parcial conta: o livro saiu (suposição registrada em
 * docs/05-perguntas-em-aberto.md). Mudar aqui, e em nenhum outro lugar.
 */
export const PAGAMENTOS_QUE_CONTAM = ['paid', 'partially_refunded'] as const
export const SITUACOES_FORA = ['cancelled'] as const

export function contaComoVenda(linha: { situacao: string; pagamento: string }): boolean {
  const pagamento = linha.pagamento.trim().toLowerCase()
  const situacao = linha.situacao.trim().toLowerCase()
  return (
    (PAGAMENTOS_QUE_CONTAM as readonly string[]).includes(pagamento) &&
    !(SITUACOES_FORA as readonly string[]).includes(situacao)
  )
}

/** Chave do espelho: pedido + linha. A mesma dupla produto/variante repete no pedido. */
export function chaveDaVenda(pedidoId: string, linhaId: string): string {
  return `${pedidoId}:${linhaId}`
}
