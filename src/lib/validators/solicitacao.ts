import { z } from 'zod'
import { MotivoEnvio, StatusSolicitacao } from '@prisma/client'
import { cepSchema, textoOpcional, ufSchema, urlOpcional, valorSchema } from './comuns'
import { LIMITE_DA_SAUDACAO } from '@/lib/carta'

/**
 * Troca do link de compra de um item. Vazio volta ao link original. Só http e
 * https: o link vira um `<a href>` na tela do Financeiro, e `javascript:` passa
 * no `url()` do zod.
 */
export const linkDeCompraSchema = z.object({
  itemId: z.string().min(1),
  link: urlOpcional.refine((v) => v === null || /^https?:\/\//i.test(v), {
    message: 'O link precisa começar com http:// ou https://.',
  }),
})

/**
 * Um item é de catálogo ou é específico, nunca os dois nem nenhum.
 * A mesma regra existe como CHECK constraint no banco; aqui ela existe para
 * que o consultor receba uma mensagem em vez de um erro de constraint.
 */
const camposDoItem = z.object({
  produtoId: z.preprocess(
    (v) => (typeof v === 'string' && v.trim().length > 0 ? v.trim() : null),
    z.string().nullable(),
  ),
  descricaoLivre: textoOpcional,
  urlExterna: urlOpcional,
  // Sem link (o Kit Private), diz como o Financeiro compra.
  comoComprar: textoOpcional.refine((v) => !v || v.length <= 500, {
    message: 'Use até 500 caracteres.',
  }),
  valorUnitario: valorSchema,
  quantidade: z.coerce.number().int().min(1, 'Quantidade mínima é 1.').default(1),
})

export const itemSchema = camposDoItem.superRefine(conferirItem)

function conferirItem(
  item: {
    produtoId: string | null
    descricaoLivre: string | null
    urlExterna: string | null
    comoComprar: string | null
  },
  ctx: z.RefinementCtx,
) {
  {
    const deCatalogo = Boolean(item.produtoId)
    const especifico = Boolean(item.descricaoLivre)

    if (deCatalogo && especifico) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Um item é do catálogo ou é específico, não os dois.',
        path: ['produtoId'],
      })
      return
    }

    if (!deCatalogo && !especifico) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Escolha um produto do catálogo ou descreva o presente específico.',
        path: ['descricaoLivre'],
      })
      return
    }

    if (especifico && !item.urlExterna && !item.comoComprar) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Informe o link onde comprar ou, sem link, como o Financeiro compra.',
        path: ['urlExterna'],
      })
    }
    if (deCatalogo && item.comoComprar) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Item do catálogo já diz onde comprar.',
        path: ['comoComprar'],
      })
    }
  }
}

export const enderecoEntregaSchema = z.object({
  entregaCep: cepSchema,
  entregaLogradouro: z.string().trim().min(2, 'Informe o logradouro.'),
  entregaNumero: z.string().trim().min(1, 'Informe o número.'),
  entregaComplemento: textoOpcional,
  entregaBairro: z.string().trim().min(2, 'Informe o bairro.'),
  entregaCidade: z.string().trim().min(2, 'Informe a cidade.'),
  entregaUf: ufSchema,
  entregaDestinatario: z.string().trim().min(2, 'Informe quem recebe o presente.'),
})

export const solicitacaoSchema = enderecoEntregaSchema
  .extend({
    clienteId: z.string().min(1, 'Selecione o cliente.'),
    motivo: z.nativeEnum(MotivoEnvio),
    motivoOutro: textoOpcional,
    mensagemCarta: z.string().trim().min(1, 'Escreva a mensagem da carta.').max(5000),
    // Vazia vale: é carta sem saudação.
    saudacaoCarta: z
      .string()
      .trim()
      .max(LIMITE_DA_SAUDACAO, `Use até ${LIMITE_DA_SAUDACAO} caracteres na saudação.`)
      .default(''),
    observacoes: textoOpcional,
    entregaDireta: z.boolean().default(false),
    itens: z.array(itemSchema).min(1, 'Adicione pelo menos um item.'),
  })
  .refine((d) => d.motivo !== MotivoEnvio.outro || Boolean(d.motivoOutro), {
    message: 'Descreva o motivo quando escolher "outro".',
    path: ['motivoOutro'],
  })

/**
 * Correção do pedido pelo Admin (`corrigirSolicitacao`). O item que já existe
 * traz o `id`; o novo vem sem. O valor de item do catálogo que chega aqui não é
 * usado: a action relê o preço no banco.
 */
export const correcaoSchema = enderecoEntregaSchema
  .extend({
    solicitacaoId: z.string().min(1),
    consultorId: z.string().min(1, 'Escolha o consultor.'),
    motivo: z.nativeEnum(MotivoEnvio),
    motivoOutro: textoOpcional,
    mensagemCarta: z.string().trim().min(1, 'Escreva a mensagem da carta.').max(5000),
    saudacaoCarta: z
      .string()
      .trim()
      .max(LIMITE_DA_SAUDACAO, `Use até ${LIMITE_DA_SAUDACAO} caracteres na saudação.`)
      .default(''),
    observacoes: textoOpcional,
    entregaDireta: z.boolean().default(false),
    itens: z
      .array(
        camposDoItem
          .extend({
            id: z.string().min(1).nullable().default(null),
            doEstoque: z.boolean().default(false),
          })
          .superRefine(conferirItem)
          .refine((i) => !i.doEstoque || !i.produtoId, {
            message: 'Item do catálogo segue a origem do produto.',
            path: ['doEstoque'],
          }),
      )
      .min(1, 'O pedido precisa de pelo menos um item.'),
  })
  .refine((d) => d.motivo !== MotivoEnvio.outro || Boolean(d.motivoOutro), {
    message: 'Descreva o motivo quando escolher "outro".',
    path: ['motivoOutro'],
  })

export type CorrecaoInput = z.input<typeof correcaoSchema>

export type SolicitacaoInput = z.input<typeof solicitacaoSchema>
export type SolicitacaoValidada = z.output<typeof solicitacaoSchema>

/**
 * Mudança de status. A checagem de motivo obrigatório também vive em
 * `validarMudancaDeStatus`, que conhece o status atual; aqui garante-se apenas
 * que o campo chegou em formato utilizável.
 */
export const mudancaDeStatusSchema = z.object({
  solicitacaoId: z.string().min(1),
  statusNovo: z.nativeEnum(StatusSolicitacao),
  motivo: textoOpcional,
})

/**
 * Código de rastreio e transportadora.
 *
 * Os dois são opcionais porque apagar também é uma operação: rastreio digitado
 * errado precisa poder ser limpo, e não corrigido para outro número errado.
 */
export const rastreioSchema = z.object({
  solicitacaoId: z.string().min(1),
  rastreio: textoOpcional,
  transportadora: textoOpcional,
})

export const ROTULO_MOTIVO: Record<MotivoEnvio, string> = {
  aniversario: 'Aniversário',
  casamento: 'Casamento',
  nascimento: 'Nascimento',
  reforco_relacionamento: 'Reforço de relacionamento',
  primeiro_milhao: 'Primeiro milhão',
  outro: 'Outro',
}
