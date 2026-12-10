import type { PontoDoLivro } from '@/lib/livro/painel'
import { cn } from '@/lib/utils'

/** Teto do eixo num número redondo, como no gráfico da Logística. */
function escala(maximo: number): { teto: number; passos: number[] } {
  if (maximo <= 0) return { teto: 4, passos: [0, 1, 2, 3, 4] }
  const bruto = maximo / 4
  const ordem = 10 ** Math.floor(Math.log10(bruto))
  const passo = Math.max(1, ([1, 2, 5, 10].find((m) => m * ordem >= bruto) ?? 10) * ordem)
  const teto = Math.ceil(maximo / passo) * passo
  return { teto, passos: Array.from({ length: teto / passo + 1 }, (_, i) => i * passo) }
}

/**
 * Vendidos × doados ao longo do período, em barras lado a lado.
 *
 * Duas séries da mesma cor em intensidades diferentes, com legenda: a doação
 * é o eco da venda, e a distância entre as duas barras é o "a doar". Altura
 * fixa, sem medir a tela, e a tabela embaixo leva os mesmos números.
 */
export function EvolucaoDoLivro({ pontos, apoio }: { pontos: PontoDoLivro[]; apoio: string }) {
  const { teto, passos } = escala(Math.max(0, ...pontos.flatMap((p) => [p.vendidos, p.doados])))
  const altura = (v: number) => `${(v / teto) * 100}%`
  const ultimo = pontos.length - 1

  return (
    <section aria-labelledby="evolucao-livro" className="bg-card rounded-lg border p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 id="evolucao-livro" className="font-display text-lg font-semibold">
            Vendidos e doados
          </h2>
          <p className="text-muted-foreground mt-0.5 text-sm">{apoio}</p>
        </div>
        <ul className="text-muted-foreground flex gap-4 text-xs" aria-label="Legenda">
          <li className="flex items-center gap-1.5">
            <span className="bg-serie size-2.5 rounded-sm" aria-hidden="true" />
            Vendidos
          </li>
          <li className="flex items-center gap-1.5">
            <span className="bg-serie/35 size-2.5 rounded-sm" aria-hidden="true" />
            Doados
          </li>
        </ul>
      </div>

      <div className="relative mt-4 h-[220px]" aria-hidden="true">
        {passos.map((v) => (
          <div
            key={v}
            className="absolute right-0 left-0 flex items-center"
            style={{ bottom: `calc(20px + (100% - 28px) * ${v / teto})` }}
          >
            <span className="text-muted-foreground w-7 shrink-0 translate-y-1/2 pr-1 text-right text-xs tabular-nums">
              {v}
            </span>
            <span className="border-border ml-2 flex-1 translate-y-1/2 border-t" />
          </div>
        ))}

        <div className="absolute top-2 right-0 bottom-5 left-10 flex items-end gap-1">
          {pontos.map((p) => (
            <div
              key={p.rotulo}
              className="flex h-full flex-1 items-end justify-center gap-0.5"
              title={`${p.rotuloLongo}: ${p.vendidos} vendidos, ${p.doados} doados`}
            >
              <span
                className="bg-serie w-full max-w-4 rounded-t-sm"
                style={{ height: altura(p.vendidos) }}
              />
              <span
                className="bg-serie/35 w-full max-w-4 rounded-t-sm"
                style={{ height: altura(p.doados) }}
              />
            </div>
          ))}
        </div>

        <div className="absolute right-0 bottom-0 left-10 flex h-4 gap-1">
          {pontos.map((p, i) => (
            <span
              key={p.rotulo}
              className={cn(
                'text-muted-foreground flex-1 truncate text-center text-xs tabular-nums',
                // No celular não cabem todos: um sim, outro não, terminando no último.
                (ultimo - i) % 2 !== 0 && 'max-sm:invisible',
              )}
            >
              {p.rotulo}
            </span>
          ))}
        </div>
      </div>

      <details className="mt-3 text-sm">
        <summary className="text-muted-foreground hover:text-foreground cursor-pointer text-xs">
          Ver em tabela
        </summary>
        <table className="mt-2 w-full text-left text-sm">
          <thead>
            <tr className="text-muted-foreground border-b text-xs">
              <th className="py-1.5 font-medium">Período</th>
              <th className="py-1.5 text-right font-medium">Vendidos</th>
              <th className="py-1.5 text-right font-medium">Doados</th>
            </tr>
          </thead>
          <tbody>
            {pontos.map((p) => (
              <tr key={p.rotulo} className="border-b last:border-0">
                <td className="py-1.5">{p.rotuloLongo}</td>
                <td className="py-1.5 text-right tabular-nums">{p.vendidos}</td>
                <td className="py-1.5 text-right tabular-nums">{p.doados}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  )
}
