import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { unstable_cache } from 'next/cache'
import { formatarData } from '@/lib/datas'
import { ETIQUETA_DO_PUBLICO, saldoDoLivro } from '@/lib/livro/painel'

/**
 * Prestação de contas pública da Iniciativa do Livro.
 *
 * Publica contagem, nunca pedido: vendidos, doados, a doar e a data da
 * apuração. Nada de faturamento nem de cliente. Só existe com `publicoLigado`;
 * desligada, é 404, e não uma página vazia. Sem a navegação da ferramenta
 * para quem não tem sessão, que é quem a vê embutida no site da AUVP.
 */

export const revalidate = 300

export const metadata: Metadata = {
  title: 'Iniciativa do Livro · AUVP',
  description: 'Para cada livro vendido, a AUVP doa um livro.',
}

// O layout lê a sessão e torna a rota dinâmica; o cache dos números é o que
// impede a divulgação de virar carga no banco.
const numerosPublicos = unstable_cache(
  async () => {
    const { config, saldo } = await saldoDoLivro()
    return {
      ligado: config.publicoLigado,
      nome: config.nome,
      texto: config.textoPublico,
      doacoesPorVenda: config.doacoesPorVenda,
      vendidos: saldo.vendidos,
      doados: saldo.doados,
      aDoar: saldo.aDoar,
      apuradoEm: new Date().toISOString(),
    }
  },
  ['livro-publico'],
  { revalidate: 300, tags: [ETIQUETA_DO_PUBLICO] },
)

const numero = (n: number) => n.toLocaleString('pt-BR')

export default async function LivroPublicoPage() {
  const n = await numerosPublicos()
  if (!n.ligado) notFound()

  return (
    <article className="mx-auto max-w-3xl">
      <p className="text-muted-foreground font-ui text-xs font-semibold tracking-[0.14em] uppercase">
        Iniciativa do Livro
      </p>
      <h1 className="font-display mt-2 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
        {n.nome}
      </h1>
      <p className="text-muted-foreground mt-3 max-w-prose">
        Para cada livro vendido, a AUVP doa{' '}
        {n.doacoesPorVenda === 1 ? 'um livro' : `${n.doacoesPorVenda} livros`}.
      </p>
      {n.texto ? <p className="mt-4 max-w-prose whitespace-pre-line">{n.texto}</p> : null}

      <dl className="mt-8 grid gap-4 sm:grid-cols-3">
        {[
          { rotulo: 'Livros vendidos', valor: n.vendidos },
          { rotulo: 'Livros doados', valor: n.doados },
          { rotulo: 'A doar', valor: n.aDoar },
        ].map((item) => (
          <div key={item.rotulo} className="bg-card rounded-lg border p-5">
            <dt className="text-muted-foreground text-sm">{item.rotulo}</dt>
            <dd className="font-body mt-1.5 text-4xl font-semibold tracking-tight">
              {numero(item.valor)}
            </dd>
          </div>
        ))}
      </dl>

      <p className="text-muted-foreground mt-6 text-xs">
        Números apurados em {formatarData(new Date(n.apuradoEm))}.
      </p>
    </article>
  )
}
