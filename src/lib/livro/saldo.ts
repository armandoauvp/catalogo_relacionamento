/**
 * O saldo da Iniciativa do Livro: quanto foi vendido, doado, quanto falta doar
 * e se o estoque da loja ainda cobre o compromisso. Função pura, para a tela,
 * a página pública e os testes contarem do mesmo jeito.
 */

export type AlertaDoEstoque =
  /** O estoque não cobre nem a doação já prometida. */
  | { tipo: 'compromisso'; faltam: number }
  /** O que sobra depois de reservar a doação está abaixo do limite. */
  | { tipo: 'baixo'; restam: number }

export type SaldoDoLivro = {
  vendidos: number
  doados: number
  /** vendidos × doacoesPorVenda − doados. Nunca negativo. */
  aDoar: number
  /** Nulo é estoque infinito na loja, que não é zero. */
  estoque: number | null
  /** Quantas vendas novas o estoque ainda atende, já reservando o aDoar. */
  vendasQueOEstoqueAtende: number | null
  alerta: AlertaDoEstoque | null
}

export function calcularSaldo(entrada: {
  vendidos: number
  doados: number
  doacoesPorVenda: number
  estoque: number | null
  /** O mesmo lote atende venda e doação: cada venda consome 1 + doacoesPorVenda. */
  estoqueCobreDoacao: boolean
  limiteDeAlerta: number
}): SaldoDoLivro {
  const { vendidos, doados, doacoesPorVenda, estoque, estoqueCobreDoacao, limiteDeAlerta } = entrada
  // Doar além do devido é possível (doação antecipada); não vira saldo negativo.
  const aDoar = Math.max(0, vendidos * doacoesPorVenda - doados)
  const base = { vendidos, doados, aDoar, estoque }

  if (estoque === null) return { ...base, vendasQueOEstoqueAtende: null, alerta: null }

  // Doação de outro lote não sai da loja: nada a reservar no estoque dela.
  const porVenda = estoqueCobreDoacao ? 1 + doacoesPorVenda : 1
  const reserva = estoqueCobreDoacao ? aDoar : 0
  const estoqueLivre = estoque - reserva
  const vendasQueOEstoqueAtende = Math.max(0, Math.floor(estoqueLivre / porVenda))

  const alerta: AlertaDoEstoque | null =
    estoqueLivre < 0
      ? { tipo: 'compromisso', faltam: -estoqueLivre }
      : estoqueLivre < limiteDeAlerta
        ? { tipo: 'baixo', restam: estoqueLivre }
        : null

  return { ...base, vendasQueOEstoqueAtende, alerta }
}
