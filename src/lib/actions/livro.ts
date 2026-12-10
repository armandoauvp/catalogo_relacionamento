'use server'

import { revalidatePath, revalidateTag } from 'next/cache'
import { db } from '@/lib/db'
import { autorizarAction } from '@/lib/auth-guards'
import { salvarFoto } from '@/lib/arquivos'
import { ETIQUETA_DO_PUBLICO } from '@/lib/livro/painel'
import {
  configuracaoDoLivro,
  resincronizarTudo,
  sincronizarEstoque,
  sincronizarVendas,
} from '@/lib/livro/sincronizacao'
import {
  cancelamentoDeDoacaoSchema,
  configuracaoDoLivroSchema,
  doacaoSchema,
} from '@/lib/validators/livro'
import { comoErro, primeiroErro, type ResultadoDaAction } from './comuns'

/**
 * Ações da Iniciativa do Livro. Nada aqui apaga: doação errada se cancela com
 * motivo e autor, e a linha continua à vista.
 */

function revalidarLivro() {
  revalidatePath('/livro', 'layout')
  revalidateTag(ETIQUETA_DO_PUBLICO)
}

/** "Sincronizar agora": vendas e estoque, como o agendador faria. */
export async function sincronizarLivroAgora(): Promise<ResultadoDaAction<{ mensagem: string }>> {
  try {
    await autorizarAction('livro.gerenciar')
    const vendas = await sincronizarVendas({ prazoMs: 40_000 })
    if (!vendas.ok) return { ok: false, erro: vendas.mensagem }
    const estoque = await sincronizarEstoque()
    if (!estoque.ok) return { ok: false, erro: estoque.mensagem }
    revalidarLivro()
    return { ok: true, dados: { mensagem: `${vendas.mensagem} ${estoque.mensagem}` } }
  } catch (e) {
    return comoErro(e)
  }
}

/** Zera o cursor e relê a loja inteira: o conserto quando pedidos antigos mudam lá. */
export async function resincronizarLivroDoZero(): Promise<ResultadoDaAction<{ mensagem: string }>> {
  try {
    await autorizarAction('livro.gerenciar')
    await resincronizarTudo()
    const vendas = await sincronizarVendas({ prazoMs: 50_000 })
    revalidarLivro()
    if (!vendas.ok) return { ok: false, erro: vendas.mensagem }
    return { ok: true, dados: { mensagem: vendas.mensagem } }
  } catch (e) {
    return comoErro(e)
  }
}

/** O id do arquivo gravado, tirado da URL que `salvarFoto` devolve. */
const idDoArquivo = (url: string) => url.split('/').pop() ?? null

export async function registrarDoacao(dados: FormData): Promise<ResultadoDaAction> {
  try {
    const usuario = await autorizarAction('livro.registrarDoacao')

    const validado = doacaoSchema().safeParse({
      quantidade: dados.get('quantidade'),
      doadoEm: dados.get('doadoEm'),
      destino: dados.get('destino'),
      cidadeUf: dados.get('cidadeUf'),
      observacao: dados.get('observacao'),
    })
    if (!validado.success) return primeiroErro(validado.error)

    let comprovanteId: string | null = null
    const arquivo = dados.get('comprovante')
    if (arquivo instanceof File && arquivo.size > 0) {
      const salvo = await salvarFoto(arquivo, usuario.id)
      if (!salvo.ok) return { ok: false, erro: salvo.erro, campo: 'comprovante' }
      comprovanteId = idDoArquivo(salvo.url)
    }

    await db.doacaoDoLivro.create({
      data: { ...validado.data, comprovanteId, lancadoPorId: usuario.id },
    })
    revalidarLivro()
    return { ok: true, dados: undefined }
  } catch (e) {
    return comoErro(e)
  }
}

export async function cancelarDoacao(dados: FormData): Promise<ResultadoDaAction> {
  try {
    const usuario = await autorizarAction('livro.registrarDoacao')
    const validado = cancelamentoDeDoacaoSchema.safeParse({
      id: dados.get('id'),
      motivo: dados.get('motivo'),
    })
    if (!validado.success) return primeiroErro(validado.error)

    // Só cancela o que ainda não foi cancelado: o primeiro motivo fica.
    const { count } = await db.doacaoDoLivro.updateMany({
      where: { id: validado.data.id, canceladaEm: null },
      data: {
        canceladaEm: new Date(),
        canceladaPorId: usuario.id,
        motivoCancelamento: validado.data.motivo,
      },
    })
    if (count === 0) return { ok: false, erro: 'Esta doação já foi cancelada.' }
    revalidarLivro()
    return { ok: true, dados: undefined }
  } catch (e) {
    return comoErro(e)
  }
}

export async function salvarConfiguracaoDoLivro(dados: FormData): Promise<ResultadoDaAction> {
  try {
    await autorizarAction('livro.gerenciar')
    const validado = configuracaoDoLivroSchema.safeParse({
      produtosDaLoja: dados.get('produtosDaLoja') ?? '',
      nome: dados.get('nome'),
      doacoesPorVenda: dados.get('doacoesPorVenda'),
      estoqueCobreDoacao: dados.get('estoqueCobreDoacao'),
      limiteDeAlerta: dados.get('limiteDeAlerta'),
      vendasDesde: dados.get('vendasDesde'),
      publicoLigado: dados.get('publicoLigado'),
      textoPublico: dados.get('textoPublico'),
    })
    if (!validado.success) return primeiroErro(validado.error)

    const antes = await configuracaoDoLivro()
    const mudouProduto =
      [...antes.produtosDaLoja].sort().join(',') !==
      [...validado.data.produtosDaLoja].sort().join(',')

    await db.configuracaoDoLivro.update({
      where: { id: 'unica' },
      data: {
        ...validado.data,
        // Produto novo só aparece relendo a loja: as vendas antigas dele não
        // estão no espelho, e o estoque lido era o do produto anterior.
        ...(mudouProduto
          ? { sincronizadoAte: null, estoqueNaLoja: null, estoqueLidoEm: null }
          : {}),
      },
    })
    revalidarLivro()
    return { ok: true, dados: undefined }
  } catch (e) {
    return comoErro(e)
  }
}
