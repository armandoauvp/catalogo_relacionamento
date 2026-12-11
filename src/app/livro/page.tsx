import Link from 'next/link'
import type { Route } from 'next'
import { ArrowRight, HandHeart, Settings } from 'lucide-react'
import { exigirPermissao } from '@/lib/auth-guards'
import { pode } from '@/lib/permissions'
import { nuvemshopConfigurado } from '@/lib/env'
import { formatarData, formatarDataHora } from '@/lib/datas'
import { lerPeriodo, queryDoPeriodo } from '@/lib/periodo'
import { painelDoLivro } from '@/lib/livro/painel'
import { CabecalhoDaPagina } from '@/components/pagina'
import { Stat } from '@/components/stat'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { SeletorDePeriodo } from '../logistica/seletor-de-periodo'
import { AlertaDoEstoqueFaixa } from './alerta-do-estoque'
import { BotoesDeSincronizacao } from './botoes-de-sincronizacao'
import { EvolucaoDoLivro } from './evolucao-do-livro'

const APOIO_DA_EVOLUCAO = {
  semana: 'Por semana, nas oito semanas até a selecionada.',
  mes: 'Por semana dentro do mês.',
  ano: 'Por mês no ano.',
  personalizado: 'Ao longo do período escolhido.',
} as const

const numero = (n: number) => n.toLocaleString('pt-BR')

/**
 * Iniciativa do Livro: um livro doado para cada livro vendido.
 *
 * A venda vem da Nuvemshop, num espelho sincronizado a cada 30 minutos; a
 * doação é lançada aqui. Os números acumulados respondem "quanto falta doar";
 * o período mostra o ritmo. Ver docs/17-livro.md.
 */
export default async function LivroPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>
}) {
  const usuario = await exigirPermissao('livro.ver')
  const params = await searchParams
  const periodo = lerPeriodo(params)
  const podeGerenciar = pode(usuario.perfil, 'livro.gerenciar')
  const podeRegistrar = pode(usuario.perfil, 'livro.registrarDoacao')

  const { config, saldo, vendidosNoPeriodo, doadosNoPeriodo, evolucao, ultimas } =
    await painelDoLivro(periodo)

  const estoqueLido = config.estoqueLidoEm !== null
  const query = queryDoPeriodo(periodo.params)

  return (
    <>
      <CabecalhoDaPagina
        sobrancelha={config.nome}
        titulo="Iniciativa do Livro"
        descricao={`Para cada livro vendido na loja, a AUVP doa ${
          config.doacoesPorVenda === 1 ? 'um' : config.doacoesPorVenda
        }.`}
        acoes={
          <>
            {podeRegistrar ? (
              <Button asChild>
                <Link href={`/livro/doacoes?${query}` as Route} data-tour="doacoes-do-livro">
                  <HandHeart aria-hidden="true" />
                  Doações
                </Link>
              </Button>
            ) : null}
            {podeGerenciar ? (
              <Button asChild variant="outline">
                <Link href={'/livro/configuracao' as Route} data-tour="configuracao-do-livro">
                  <Settings aria-hidden="true" />
                  Configuração
                </Link>
              </Button>
            ) : null}
          </>
        }
      />

      {!nuvemshopConfigurado ? (
        <div
          role="status"
          className="bg-info text-info-foreground mb-6 rounded-lg px-4 py-3 text-sm"
        >
          <strong>A loja ainda não está ligada.</strong> Faltam o token e o ID da loja da Nuvemshop
          na Vercel; até lá, as vendas e o estoque não chegam aqui.
        </div>
      ) : null}

      <SeletorDePeriodo periodo={periodo} caminho="/livro" />

      {periodo.aviso ? (
        <p role="status" className="text-muted-foreground -mt-3 mb-6 text-sm">
          {periodo.aviso} Mostrando a semana atual.
        </p>
      ) : null}

      {saldo.alerta ? <AlertaDoEstoqueFaixa alerta={saldo.alerta} /> : null}

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4" data-tour="numeros-do-livro">
        <Stat
          destaque
          rotulo="Livros vendidos"
          valor={numero(saldo.vendidos)}
          apoio={`${numero(vendidosNoPeriodo)} no período${
            config.vendasDesde ? ` · desde ${formatarData(config.vendasDesde)}` : ''
          }`}
        />
        <Stat
          rotulo="Doados"
          valor={numero(saldo.doados)}
          apoio={`${numero(doadosNoPeriodo)} no período`}
        />
        <Stat
          rotulo="A doar"
          valor={numero(saldo.aDoar)}
          apoio={saldo.aDoar === 0 ? 'Compromisso em dia.' : 'O que a venda já prometeu.'}
        />
        <Stat
          rotulo="Estoque na loja"
          valor={
            !estoqueLido ? (
              <span className="text-muted-foreground text-xl">Ainda não lido</span>
            ) : saldo.estoque === null ? (
              <span className="text-xl">Sem controle de estoque na loja</span>
            ) : (
              numero(saldo.estoque)
            )
          }
          apoio={
            saldo.vendasQueOEstoqueAtende !== null
              ? `Atende mais ${numero(saldo.vendasQueOEstoqueAtende)} ${
                  saldo.vendasQueOEstoqueAtende === 1 ? 'venda' : 'vendas'
                }, já com a doação.`
              : undefined
          }
        />
      </div>

      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <EvolucaoDoLivro pontos={evolucao} apoio={APOIO_DA_EVOLUCAO[periodo.tipo]} />

        <section aria-labelledby="ultimas-doacoes" className="bg-card rounded-lg border p-5">
          <div className="flex items-start justify-between gap-2">
            <h2 id="ultimas-doacoes" className="font-display text-lg font-semibold">
              Últimas doações
            </h2>
            <Link
              href={`/livro/doacoes?${query}` as Route}
              className="text-muted-foreground hover:text-foreground flex items-center gap-1 text-sm"
            >
              Ver todas
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
          {ultimas.length === 0 ? (
            <p className="text-muted-foreground mt-4 text-sm">Nenhuma doação lançada ainda.</p>
          ) : (
            <ul className="mt-3 divide-y">
              {ultimas.map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <div className="min-w-0">
                    <p
                      className={
                        d.canceladaEm
                          ? 'text-muted-foreground truncate line-through'
                          : 'truncate font-medium'
                      }
                    >
                      {d.destino}
                    </p>
                    <p className="text-muted-foreground text-xs">
                      {formatarData(d.doadoEm)}
                      {d.cidadeUf ? ` · ${d.cidadeUf}` : ''}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {d.canceladaEm ? <Badge variant="muted">Cancelada</Badge> : null}
                    <span className="font-semibold tabular-nums">{numero(d.quantidade)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* No rodapé, ao lado da idade do número: nada acima dos números depende do perfil. */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <p className="text-muted-foreground text-xs">
          {config.estoqueLidoEm
            ? `Loja lida em ${formatarDataHora(config.estoqueLidoEm)}.`
            : 'A loja ainda não foi lida.'}{' '}
          As vendas vêm da Nuvemshop e são atualizadas a cada 30 minutos.
        </p>
        {podeGerenciar ? <BotoesDeSincronizacao desligado={!nuvemshopConfigurado} /> : null}
      </div>
    </>
  )
}
