import { z } from 'zod'
import { inicioDoDiaLocal } from '@/lib/datas'

/**
 * Formulários da Iniciativa do Livro: a doação, o cancelamento dela e a
 * configuração.
 */

/** Ausente, vazio ou só espaços viram `null`. */
const vazioViraNulo = (v: unknown) =>
  typeof v === 'string' && v.trim().length > 0 ? v.trim() : null

const inteiro = (v: unknown) => (v === '' || v === null || v === undefined ? undefined : Number(v))

/** Checkbox de formulário: presente é verdadeiro, ausente é falso. */
const marcado = z.preprocess((v) => v === 'on' || v === 'true' || v === true, z.boolean())

const textoOpcional = (maximo: number) =>
  z.preprocess(vazioViraNulo, z.string().max(maximo, `Use até ${maximo} caracteres.`).nullable())

/** `AAAA-MM-DD` do `<input type="date">`, lido no calendário de São Paulo. */
const diaLocal = z.string({ required_error: 'Informe a data.' }).transform((v, ctx) => {
  const data = inicioDoDiaLocal(v)
  if (!data) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Data inválida.' })
    return z.NEVER
  }
  return data
})

export const doacaoSchema = (agora: Date = new Date()) =>
  z.object({
    quantidade: z.preprocess(
      inteiro,
      z
        .number({
          required_error: 'Informe quantos livros.',
          invalid_type_error: 'Informe quantos livros.',
        })
        .int('Use um número inteiro.')
        .min(1, 'Ao menos um livro.')
        .max(100_000, 'Quantidade alta demais; confira.'),
    ),
    doadoEm: diaLocal.refine((d) => d <= agora, 'A data da doação não pode estar no futuro.'),
    destino: z
      .string({ required_error: 'Diga para quem foi.' })
      .trim()
      .min(2, 'Diga para quem foi: escola, biblioteca, projeto.')
      .max(200, 'Use até 200 caracteres.'),
    cidadeUf: textoOpcional(80),
    observacao: textoOpcional(500),
  })

export const cancelamentoDeDoacaoSchema = z.object({
  id: z.string().min(1),
  motivo: z
    .string({ required_error: 'Diga por que a doação está sendo cancelada.' })
    .trim()
    .min(5, 'Diga por que a doação está sendo cancelada.')
    .max(280, 'Use até 280 caracteres.'),
})

export const configuracaoDoLivroSchema = z.object({
  /** Ids de produto da Nuvemshop, separados por vírgula. */
  produtosDaLoja: z
    .string()
    .transform((v) =>
      v
        .split(/[,\s]+/)
        .map((id) => id.trim())
        .filter(Boolean),
    )
    .pipe(
      z
        .array(z.string().regex(/^\d+$/, 'O id do produto na Nuvemshop é só número.'))
        .min(1, 'Informe ao menos um produto da loja.'),
    ),
  nome: z.string().trim().min(2, 'Dê um nome ao livro.').max(200, 'Use até 200 caracteres.'),
  doacoesPorVenda: z.preprocess(
    inteiro,
    z
      .number({ invalid_type_error: 'Informe um número.' })
      .int('Use um número inteiro.')
      .min(1, 'Ao menos uma doação por venda.')
      .max(10, 'Até 10 por venda.'),
  ),
  estoqueCobreDoacao: marcado,
  limiteDeAlerta: z.preprocess(
    inteiro,
    z
      .number({ invalid_type_error: 'Informe um número.' })
      .int('Use um número inteiro.')
      .min(0, 'O limite não pode ser negativo.')
      .max(100_000, 'Limite alto demais; confira.'),
  ),
  vendasDesde: z.preprocess(vazioViraNulo, diaLocal.nullable()),
  publicoLigado: marcado,
  textoPublico: textoOpcional(1000),
})
