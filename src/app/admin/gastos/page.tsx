import Link from 'next/link'
import type { Route } from 'next'
import { exigirPermissao } from '@/lib/auth-guards'
import { ROTULO_PERFIL } from '@/lib/permissions'
import { formatarBRL, somar } from '@/lib/money'
import { atalhosDoGasto, gastoPorConsultor, periodoDoGasto } from '@/lib/saldo'
import { BotaoDeFiltro, FormDeFiltro, LinkDeFiltro } from '@/components/filtro-sem-piscar'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Stat } from '@/components/stat'
import { CabecalhoDaPagina } from '@/components/pagina'
import { cn } from '@/lib/utils'

const CAMINHO = '/admin/gastos' as Route

/** A query de um período, sem chaves vazias. */
function query(de?: string, ate?: string) {
  const busca = new URLSearchParams()
  if (de) busca.set('de', de)
  if (ate) busca.set('ate', ate)
  return busca.toString()
}

const diaBr = (iso: string) => iso.split('-').reverse().join('/')

/**
 * Quanto cada consultor gastou num período qualquer. Usuários mostra só o mês
 * contra o limite; a área queria o acumulado (Lilian, 30/11/2026).
 */
export default async function GastosPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>
}) {
  await exigirPermissao('saldo.verTodos')
  const params = await searchParams
  const periodo = periodoDoGasto(params)
  const linhas = await gastoPorConsultor(periodo)

  const total = somar(linhas.map((l) => l.gasto))
  const pedidos = linhas.reduce((soma, l) => soma + l.solicitacoes, 0)
  const comGasto = linhas.filter((l) => !l.gasto.isZero()).length
  const recorte =
    periodo.de && periodo.ate
      ? `de ${diaBr(periodo.de)} a ${diaBr(periodo.ate)}`
      : periodo.de
        ? `desde ${diaBr(periodo.de)}`
        : periodo.ate
          ? `até ${diaBr(periodo.ate)}`
          : 'desde o início'

  return (
    <>
      <CabecalhoDaPagina
        titulo="Gasto por consultor"
        descricao="O acumulado de cada um no período, pela mesma conta do saldo do mês: todos os status entram, cancelados e devolvidos inclusive, e o teste fica de fora."
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        {atalhosDoGasto().map((a) => {
          const ativo = a.de === periodo.de && a.ate === periodo.ate
          const q = query(a.de, a.ate)
          return (
            <LinkDeFiltro
              key={a.rotulo}
              href={(q ? `${CAMINHO}?${q}` : CAMINHO) as Route}
              aria-current={ativo ? 'true' : undefined}
              className={cn(
                'rounded-full border px-3 py-1 text-sm transition-colors',
                ativo
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'hover:bg-muted text-muted-foreground',
              )}
            >
              {a.rotulo}
            </LinkDeFiltro>
          )
        })}
      </div>

      <FormDeFiltro acao={CAMINHO} className="mb-6 flex flex-wrap items-center gap-2">
        <Input
          name="de"
          type="date"
          defaultValue={periodo.de}
          aria-label="Data inicial"
          className="w-40"
        />
        <Input
          name="ate"
          type="date"
          defaultValue={periodo.ate}
          aria-label="Data final"
          className="w-40"
        />
        <BotaoDeFiltro>Ver período</BotaoDeFiltro>
      </FormDeFiltro>

      {periodo.aviso ? <p className="text-error mb-4 text-sm">{periodo.aviso}</p> : null}

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Stat rotulo={`Gasto ${recorte}`} valor={formatarBRL(total)} destaque />
        <Stat rotulo="Solicitações" valor={pedidos} />
        <Stat
          rotulo="Consultores com gasto"
          valor={comGasto}
          apoio="Consultor ativo sem pedido no período aparece com zero."
        />
      </div>

      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Consultor</TableHead>
              <TableHead className="text-right">Solicitações</TableHead>
              <TableHead className="text-right">Gasto</TableHead>
              <TableHead className="text-right">Do total</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {linhas.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-muted-foreground py-10 text-center">
                  Nenhum consultor ainda.
                </TableCell>
              </TableRow>
            ) : (
              linhas.map((l) => {
                const naGestao = `/admin/solicitacoes?${query(periodo.de, periodo.ate)}${
                  periodo.de || periodo.ate ? '&' : ''
                }consultorId=${l.usuarioId}`
                return (
                  <TableRow key={l.usuarioId}>
                    <TableCell>
                      <div className="flex flex-wrap items-center gap-2">
                        {l.solicitacoes ? (
                          <Link
                            href={naGestao as Route}
                            className="font-medium underline-offset-4 hover:underline"
                            title="Ver as solicitações deste período na Gestão"
                          >
                            {l.nome}
                          </Link>
                        ) : (
                          <span className="font-medium">{l.nome}</span>
                        )}
                        {l.perfil !== 'consultor' ? (
                          <Badge variant="secondary">{ROTULO_PERFIL[l.perfil]}</Badge>
                        ) : null}
                        {l.ativo ? null : <Badge variant="muted">desativado</Badge>}
                      </div>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{l.solicitacoes}</TableCell>
                    <TableCell
                      className={cn(
                        'text-right whitespace-nowrap tabular-nums',
                        l.gasto.isZero() && 'text-muted-foreground',
                      )}
                    >
                      {formatarBRL(l.gasto)}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-right tabular-nums">
                      {total.isZero()
                        ? '-'
                        : `${l.gasto.dividedBy(total).times(100).toFixed(1).replace('.', ',')}%`}
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </Card>
    </>
  )
}
