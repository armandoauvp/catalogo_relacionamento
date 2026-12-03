import { z } from 'zod'
import { OrigemProduto, TipoValor } from '@prisma/client'
import {
  inteiroOpcional,
  rotuloOpcional,
  textoOpcional,
  urlOpcional,
  valorOpcional,
} from './comuns'

/**
 * O CRUD de catálogo é operado pela própria área de Relacionamento, sem apoio
 * técnico. As mensagens de erro são escritas para essa leitora.
 */

export const produtoSchema = z
  .object({
    nome: z.string().trim().min(2, 'Informe o nome do produto.').max(200),
    descricao: textoOpcional,
    categoriaId: z.string().min(1, 'Escolha uma categoria.'),
    fotoUrl: urlOpcional,
    /** Vazio é permitido: parte do catálogo veio da área sem preço. */
    valor: valorOpcional,
    tipoValor: z.nativeEnum(TipoValor).default(TipoValor.exato),
    origem: z.nativeEnum(OrigemProduto).default(OrigemProduto.mediante_pedido),
    controlaEstoque: z.boolean().default(false),
    estoque: inteiroOpcional,
    urlCompra: urlOpcional,
    notaDeCompra: textoOpcional,
    /** O que este presente precisa levar junto, como `vinho`. */
    exigeAcompanhamento: rotuloOpcional,
    /** O que este presente satisfaz quando entra junto de um kit. */
    serveComoAcompanhamento: rotuloOpcional,
    ativo: z.boolean().default(true),
    // Vazio é presente sob encomenda que nunca foi comprado: o SKU nasce no
    // primeiro "Chegou", e não antes (Murilo, 03/12/2026).
    skuTiny: z
      .string()
      .trim()
      .max(60, 'SKU com mais de 60 caracteres.')
      .nullish()
      .transform((v) => v || null),
  })
  // O de estoque vai direto ao envio na aprovação, sem "Chegou" para pedir o
  // SKU: sem ele, o pedido pararia na fila do Tiny.
  .refine((d) => d.origem !== OrigemProduto.estoque_interno || d.skuTiny !== null, {
    message: 'Presente em estoque precisa do SKU no Tiny.',
    path: ['skuTiny'],
  })
  .refine((d) => !d.controlaEstoque || d.estoque !== null, {
    message: 'Produto que controla estoque precisa da quantidade em estoque.',
    path: ['estoque'],
  })
  // O banco tem a mesma trava como CHECK. Aqui ela vira frase, porque quem
  // erra isso é a área cadastrando, e não um script.
  .refine(
    (d) =>
      !d.exigeAcompanhamento ||
      !d.serveComoAcompanhamento ||
      d.exigeAcompanhamento !== d.serveComoAcompanhamento,
    {
      message: 'Um presente não pode ser o próprio acompanhamento que exige.',
      path: ['serveComoAcompanhamento'],
    },
  )

export type ProdutoInput = z.input<typeof produtoSchema>
export type ProdutoValidado = z.output<typeof produtoSchema>

export const categoriaSchema = z.object({
  nome: z.string().trim().min(2, 'Informe o nome da categoria.').max(100),
  ativo: z.boolean().default(true),
})
