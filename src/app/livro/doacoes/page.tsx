import Link from 'next/link'
import type { Route } from 'next'
import { ArrowLeft } from 'lucide-react'
import { exigirPermissao } from '@/lib/auth-guards'
import { pode } from '@/lib/permissions'
import { db } from '@/lib/db'
import { formatarData, formatarISO } from '@/lib/datas'
import { lerPeriodo, queryDoPeriodo } from '@/lib/periodo'
import { CabecalhoDaPagina, EstadoVazio } from '@/components/pagina'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { SeletorDePeriodo } from '../../logistica/seletor-de-periodo'
import { CancelarDoacao, NovaDoacao } from './formularios'

const numero = (n: number) => n.toLocaleString('pt-BR')

/**
 * As doações do período, as canceladas inclusive: lançamento não se apaga, e
 * a linha cancelada continua à vista com o motivo.
 */
export default async function DoacoesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>
}) {
  const usuario = await exigirPermissao('livro.ver')
  const params = await searchParams
  const periodo = lerPeriodo(params)
  const podeRegistrar = pode(usuario.perfil, 'livro.registrarDoacao')

  const doacoes = await db.doacaoDoLivro.findMany({
    where: { doadoEm: { gte: periodo.inicio, lt: periodo.fim } },
    orderBy: [{ doadoEm: 'desc' }, { criadoEm: 'desc' }],
    select: {
      id: true,
      quantidade: true,
      destino: true,
      cidadeUf: true,
      doadoEm: true,
      observacao: true,
      comprovanteId: true,
      canceladaEm: true,
      motivoCancelamento: true,
      lancadoPor: { select: { nome: true } },
      canceladaPor: { select: { nome: true } },
    },
  })
  const total = doacoes.filter((d) => !d.canceladaEm).reduce((s, d) => s + d.quantidade, 0)

  return (
    <>
      <CabecalhoDaPagina
        titulo="Doações do livro"
        descricao={`${numero(total)} ${total === 1 ? 'livro doado' : 'livros doados'} no período, sem contar os lançamentos cancelados.`}
        acoes={
          <>
            <Button asChild variant="ghost">
              <Link href={`/livro?${queryDoPeriodo(periodo.params)}` as Route}>
                <ArrowLeft aria-hidden="true" />
                Iniciativa do Livro
              </Link>
            </Button>
            {podeRegistrar ? <NovaDoacao hoje={formatarISO(new Date())} /> : null}
          </>
        }
      />

      <SeletorDePeriodo periodo={periodo} caminho="/livro/doacoes" />

      {doacoes.length === 0 ? (
        <EstadoVazio
          titulo="Nenhuma doação neste período"
          descricao="Troque o período acima ou lance a primeira doação."
        />
      ) : (
        <div className="bg-card rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Para quem</TableHead>
                <TableHead className="text-right">Livros</TableHead>
                <TableHead>Lançada por</TableHead>
                <TableHead>Comprovante</TableHead>
                {podeRegistrar ? <TableHead className="sr-only">Ações</TableHead> : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {doacoes.map((d) => (
                <TableRow key={d.id}>
                  <TableCell className="whitespace-nowrap tabular-nums">
                    {formatarData(d.doadoEm)}
                  </TableCell>
                  <TableCell>
                    <p
                      className={
                        d.canceladaEm ? 'text-muted-foreground line-through' : 'font-medium'
                      }
                    >
                      {d.destino}
                    </p>
                    {d.cidadeUf ? (
                      <p className="text-muted-foreground text-xs">{d.cidadeUf}</p>
                    ) : null}
                    {d.observacao ? (
                      <p className="text-muted-foreground mt-1 text-xs">{d.observacao}</p>
                    ) : null}
                    {d.canceladaEm ? (
                      <p className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                        <Badge variant="muted">Cancelada</Badge>
                        <span className="text-muted-foreground">
                          {formatarData(d.canceladaEm)}
                          {d.canceladaPor ? `, por ${d.canceladaPor.nome}` : ''}:{' '}
                          {d.motivoCancelamento}
                        </span>
                      </p>
                    ) : null}
                  </TableCell>
                  <TableCell className="text-right font-semibold tabular-nums">
                    {numero(d.quantidade)}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {d.lancadoPor?.nome ?? '—'}
                  </TableCell>
                  <TableCell>
                    {d.comprovanteId ? (
                      <a
                        href={`/api/arquivos/${d.comprovanteId}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-sm underline underline-offset-4"
                      >
                        Ver
                      </a>
                    ) : (
                      <span className="text-muted-foreground text-sm">—</span>
                    )}
                  </TableCell>
                  {podeRegistrar ? (
                    <TableCell className="text-right">
                      {d.canceladaEm ? null : (
                        <CancelarDoacao
                          id={d.id}
                          resumo={`${numero(d.quantidade)} para ${d.destino}, em ${formatarData(d.doadoEm)}`}
                        />
                      )}
                    </TableCell>
                  ) : null}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  )
}
