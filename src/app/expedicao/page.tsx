import { exigirPermissao } from '@/lib/auth-guards'
import { chegaSemConferirSku, pode } from '@/lib/permissions'
import { AlertTriangle, ChevronRight, Undo2 } from 'lucide-react'
import {
  chegouAgora,
  diasDesde,
  filaDeExpedicao,
  pecasASeparar,
  itensACaminho,
  type SituacaoNoPedido,
  pendenciaDoEnvio,
  STATUS_DA_EXPEDICAO,
  type PendenciaDoEnvio,
  rastreioVeioDoTiny,
} from '@/lib/expedicao'
import { cn } from '@/lib/utils'
import { formatarBRL } from '@/lib/money'
import { formatarData } from '@/lib/datas'
import { ROTULO_STATUS, saiuParaEntrega } from '@/lib/status'
import type { Route } from 'next'
import { LinkDeFiltro } from '@/components/filtro-sem-piscar'
import { FiltroDoGrupo, FiltrosAtivos, type FiltroAtivo } from '@/components/filtro-por-grupo'
import { hrefDoGrupo, hrefSemFiltro, valorDoFiltro } from '@/lib/filtro-por-grupo'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { StatusBadge } from '@/components/status-badge'
import { Stat } from '@/components/stat'
import { CabecalhoDaPagina, EstadoVazio } from '@/components/pagina'
import type { EnvioTiny } from '@prisma/client'
import { db } from '@/lib/db'
import { passoPermitido, situacaoVigente } from '@/lib/tiny/ciclo'
import { codigoDaSituacao } from '@/lib/tiny/leitura'
import { BotaoConcluir, BotaoFecharExpedicao } from '@/app/tiny/acoes-da-fila'
import { SeloDoPedido } from '@/app/tiny/selo-do-pedido'
import { normalizarCodigo } from '@/lib/rastreio/leitura'
import { codigosEmDevolucao, devolucoesDe } from '@/lib/rastreio/sincronizar'
import { Rastreio } from './rastreio'
import { Chegou } from './chegou'
import { CartaDoPedido } from './carta-do-pedido'

/**
 * Fila de expedição: a planilha que a área monta à mão hoje.
 *
 * Duas portas levam uma solicitação até aqui: o caminho normal, quando o item
 * que o Financeiro comprou chega e a Logística confirma; e o atalho, quando os
 * itens já estão em estoque e não há o que comprar. Por isso a coluna "origem"
 * existe em cada item: quem separa precisa saber o que vem da prateleira e o
 * que chegou de uma compra.
 *
 * O que foi comprado e ainda não chegou fica "a caminho", no fim da tela, com o
 * "Chegou". O que acabou de ficar pronto ganha o selo "Novo": é o aviso de que
 * há o que voltar a olhar.
 *
 * O endereço aparece inteiro, e não atrás de um clique: a tela é usada com o
 * pacote na mão, e um dado de envio escondido é um dado redigitado errado.
 */
type PedidoNoTiny = {
  id: string
  envio: EnvioTiny
  situacao: string | null
  situacaoPendente: string | null
  tinyNumero: string | null
  erro: string | null
}

/** A situação do presente no Tiny e o "Concluir" da expedição, no topo do cartão. */
function NoTiny({ tiny, operaTiny }: { tiny: PedidoNoTiny | undefined; operaTiny: boolean }) {
  if (!tiny) return null
  const podeConcluir =
    operaTiny && tiny.envio !== 'falhou' && passoPermitido(situacaoVigente(tiny), 'concluir')
  return (
    <>
      <span className="flex flex-wrap items-center justify-end gap-2 text-xs">
        <span className="text-muted-foreground">Tiny</span>
        <SeloDoPedido pedido={tiny} />
      </span>
      {tiny.erro ? (
        <p className="text-destructive max-w-72 text-right text-xs">{tiny.erro}</p>
      ) : null}
      {podeConcluir ? <BotaoConcluir pedidoTinyId={tiny.id} /> : null}
    </>
  )
}

/** O que falta para o pacote sair, no topo do cartão, sem abrir o Tiny. */
function Pendencia({ pendencia }: { pendencia: PendenciaDoEnvio | null }) {
  if (!pendencia) return null
  return (
    <p
      className={cn(
        'flex max-w-72 items-start gap-1.5 text-right text-xs',
        pendencia.tom === 'error' ? 'text-destructive' : 'text-warning',
      )}
    >
      <AlertTriangle className="mt-px size-3.5 shrink-0" aria-hidden="true" />
      {pendencia.texto}
    </p>
  )
}

export default async function ExpedicaoPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>
}) {
  const usuario = await exigirPermissao('expedicao.verFila')
  const podeRegistrarRastreio = pode(usuario.perfil, 'expedicao.registrarRastreio')
  const recebeItem = pode(usuario.perfil, 'expedicao.receberItem')
  const semConferirSku = recebeItem && chegaSemConferirSku(usuario.email)
  const operaTiny = pode(usuario.perfil, 'tiny.operar')
  const params = await searchParams
  // O que os Correios devolveram já saiu: o recorte precisa dos enviados.
  const soDevolucao = params.devolucao === '1'
  const incluirEnviadas = params.enviadas === '1' || soDevolucao
  const caminho = '/expedicao'

  // O clique no status, no consultor ou na origem do item recorta os cartões;
  // os números de cima e o "Fechar expedição" continuam valendo para a fila toda.
  const status = STATUS_DA_EXPEDICAO.find((s) => s === params.status)
  const consultor = params.consultor || undefined
  const item = (['estoque', 'compra'] as const).find((i) => i === params.item)
  const grupo = (chave: string, valor: string) => ({
    href: hrefDoGrupo(caminho, params, chave, valor),
    ativo: valorDoFiltro(params, chave) === valor,
  })

  const [pedidos, aCaminho, emDevolucao] = await Promise.all([
    filaDeExpedicao({ incluirEnviadas }),
    itensACaminho(),
    // Conta à parte: o botão aparece mesmo com a fila mostrando só o que falta enviar.
    codigosEmDevolucao().then((codigos) =>
      codigos.length
        ? db.solicitacao.count({
            where: {
              status: { in: ['organizando_envio', 'entregue'] },
              rastreio: { in: codigos, mode: 'insensitive' },
            },
          })
        : 0,
    ),
  ])
  // A devolução que os Correios contam vira selo e aviso; quem marca é uma pessoa.
  const devolucoes = await devolucoesDe(pedidos.map((p) => p.rastreio))
  const devolucaoDe = (rastreio: string | null) => devolucoes.get(normalizarCodigo(rastreio))
  const agora = new Date()
  const aSeparar = pedidos.filter((p) => p.status !== 'entregue' && !saiuParaEntrega(p))
  const pecas = pecasASeparar(aSeparar)
  const novos = aSeparar.filter((p) => chegouAgora(p, agora)).length

  // O pedido de cada presente no Tiny: a situação de lá e os passos da
  // expedição (pauta de 22/10/2026): fechar a lista e concluir o pacote.
  const noTiny = new Map(
    (
      await db.pedidoTiny.findMany({
        where: { solicitacaoId: { in: pedidos.map((p) => p.id) } },
        select: {
          id: true,
          solicitacaoId: true,
          envio: true,
          situacao: true,
          situacaoPendente: true,
          tinyNumero: true,
          erro: true,
          rastreio: true,
        },
      })
    ).map((t) => [t.solicitacaoId!, t]),
  )
  // A entrega que os Correios já registraram vira aviso ao lado do botão; quem marca é uma pessoa.
  const entreguesNosCorreios = new Map(
    (
      await db.objetoRastreado.findMany({
        where: {
          entregueEm: { not: null },
          codigo: { in: pedidos.map((p) => normalizarCodigo(p.rastreio)).filter(Boolean) },
        },
        select: { codigo: true, entregueEm: true },
      })
    ).map((o) => [o.codigo, o.entregueEm!]),
  )
  const fechaveis = aSeparar
    .filter((p) => {
      const t = noTiny.get(p.id)
      return t && t.envio !== 'falhou' && passoPermitido(situacaoVigente(t), 'fechar')
    })
    .map((p) => p.id)

  // A situação que vale para a pendência: o passo já pedido conta, mesmo a caminho.
  const tiny = (id: string) => {
    const t = noTiny.get(id)
    const vigente = t ? situacaoVigente(t) : null
    return t ? { envio: t.envio, situacao: vigente ? codigoDaSituacao(vigente) : null } : null
  }

  const query = incluirEnviadas ? '?enviadas=1' : ''

  const listados = pedidos.filter(
    (p) =>
      (!soDevolucao || devolucaoDe(p.rastreio)) &&
      (!status || p.status === status) &&
      (!consultor || p.consultor === consultor) &&
      (!item || p.itens.some((i) => i.jaEmEstoque === (item === 'estoque'))),
  )
  const filtrosAtivos: FiltroAtivo[] = [
    soDevolucao && {
      coluna: 'Correios',
      valor: 'em devolução',
      semEle: hrefSemFiltro(caminho, params, 'devolucao'),
    },
    status && {
      coluna: 'Status',
      valor: ROTULO_STATUS[status],
      semEle: hrefSemFiltro(caminho, params, 'status'),
    },
    consultor && {
      coluna: 'Consultor',
      valor: consultor,
      semEle: hrefSemFiltro(caminho, params, 'consultor'),
    },
    item && {
      coluna: 'Tem item de',
      valor: item,
      semEle: hrefSemFiltro(caminho, params, 'item'),
    },
  ].filter((f): f is FiltroAtivo => Boolean(f))

  return (
    <>
      <CabecalhoDaPagina
        titulo="Pedidos para separar"
        descricao="Tudo o que a expedição precisa para embalar e postar, em ordem de chegada, com a carta que vai na caixa."
        acoes={
          <>
            {operaTiny ? <BotaoFecharExpedicao solicitacaoIds={fechaveis} /> : null}
            <Button variant="outline" asChild>
              <a href={`/api/expedicao/export${query ? `${query}&` : '?'}formato=csv`} download>
                Baixar CSV
              </a>
            </Button>
            <Button variant="outline" asChild>
              <a href={`/api/expedicao/export${query ? `${query}&` : '?'}formato=xlsx`} download>
                Baixar planilha
              </a>
            </Button>
          </>
        }
      />

      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Stat
          destaque
          rotulo="Peças a separar"
          valor={pecas}
          apoio={`Em ${aSeparar.length} ${aSeparar.length === 1 ? 'pedido' : 'pedidos'}.`}
        />
        <Stat
          rotulo="Novos nas últimas 24 h"
          valor={novos}
          apoio="Acabaram de ficar prontos para processar."
        />
        <Stat
          rotulo="A caminho"
          valor={aCaminho.length}
          apoio="Itens comprados que ainda não chegaram à Logística."
        />
      </div>

      <div className="mb-6 flex flex-wrap items-center gap-2">
        {/* Âncora crua recarregava o documento inteiro a cada troca, e a fila
            piscava em branco. É filtro da mesma tela, não navegação. */}
        <Button variant={incluirEnviadas ? 'outline' : 'secondary'} asChild>
          <LinkDeFiltro
            href={hrefSemFiltro(caminho, { ...params, devolucao: undefined }, 'enviadas') as Route}
          >
            Só o que falta enviar
          </LinkDeFiltro>
        </Button>
        <Button variant={incluirEnviadas && !soDevolucao ? 'secondary' : 'outline'} asChild>
          <LinkDeFiltro
            href={
              hrefDoGrupo(
                caminho,
                { ...params, enviadas: undefined, devolucao: undefined },
                'enviadas',
                '1',
              ) as Route
            }
          >
            Incluir já enviados
          </LinkDeFiltro>
        </Button>
        {emDevolucao > 0 || soDevolucao ? (
          <Button variant={soDevolucao ? 'secondary' : 'outline'} asChild>
            <LinkDeFiltro
              href={
                hrefDoGrupo(
                  caminho,
                  { ...params, enviadas: undefined, devolucao: undefined },
                  'devolucao',
                  '1',
                ) as Route
              }
            >
              <Undo2 aria-hidden="true" />
              Em devolução
              <span className="tabular-nums">({emDevolucao})</span>
            </LinkDeFiltro>
          </Button>
        ) : null}
      </div>

      <FiltrosAtivos
        filtros={filtrosAtivos}
        limpar={incluirEnviadas ? '/expedicao?enviadas=1' : caminho}
      />

      {pedidos.length === 0 ? (
        <EstadoVazio
          titulo="Nada para separar agora"
          descricao="Os pedidos aparecem aqui quando ficam prontos para processar: direto da aprovação, quando já há estoque, ou quando o item comprado chega e alguém confirma."
        />
      ) : listados.length === 0 ? (
        <EstadoVazio
          titulo="Nenhum pedido neste filtro"
          descricao="Tire um dos filtros acima para ver os outros pedidos."
        />
      ) : (
        <div className="space-y-4" data-tour="lista-expedicao">
          {listados.map((pedido) => (
            <Card key={pedido.id}>
              <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 space-y-0 pb-4">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base tabular-nums">
                    {pedido.codigo}
                    {pedido.teste ? <Badge variant="warning">teste</Badge> : null}
                    {chegouAgora(pedido, agora) ? <Badge variant="info">Novo</Badge> : null}
                    {devolucaoDe(pedido.rastreio) ? (
                      <Badge variant="error">
                        {devolucaoDe(pedido.rastreio)!.voltouEm
                          ? 'Voltou ao remetente'
                          : 'Em devolução'}
                      </Badge>
                    ) : null}
                  </CardTitle>
                  <p className="text-muted-foreground mt-1 text-sm">
                    {formatarData(pedido.data)} ·{' '}
                    <FiltroDoGrupo
                      {...grupo('consultor', pedido.consultor)}
                      rotulo={`consultor ${pedido.consultor}`}
                      texto
                    >
                      {pedido.consultor}
                    </FiltroDoGrupo>{' '}
                    · {pedido.motivo}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <FiltroDoGrupo
                    {...grupo('status', pedido.status)}
                    rotulo={`status ${ROTULO_STATUS[pedido.status]}`}
                  >
                    <StatusBadge
                      status={pedido.status}
                      rastreio={pedido.rastreio}
                      tinyStatus={pedido.tinyStatus}
                    />
                  </FiltroDoGrupo>
                  <NoTiny tiny={noTiny.get(pedido.id)} operaTiny={operaTiny} />
                  <Pendencia pendencia={pendenciaDoEnvio(pedido, tiny(pedido.id))} />
                </div>
              </CardHeader>

              <CardContent className="grid gap-6 md:grid-cols-2">
                <div>
                  <p className="text-muted-foreground font-ui mb-2 text-xs font-semibold tracking-[0.1em] uppercase">
                    Separar
                  </p>
                  <ul className="space-y-1.5 text-sm">
                    {pedido.itens.map((item, indice) => (
                      <li
                        key={`${pedido.id}-${indice}`}
                        className="flex items-baseline justify-between gap-3"
                      >
                        <span>
                          <span className="tabular-nums">{item.quantidade}×</span> {item.produto}
                        </span>
                        <FiltroDoGrupo
                          {...grupo('item', item.jaEmEstoque ? 'estoque' : 'compra')}
                          rotulo={
                            item.jaEmEstoque
                              ? 'pedidos com item do estoque'
                              : 'pedidos com item comprado'
                          }
                        >
                          <Badge variant={item.jaEmEstoque ? 'secondary' : 'outline'}>
                            {item.jaEmEstoque ? 'estoque' : 'compra'}
                          </Badge>
                        </FiltroDoGrupo>
                      </li>
                    ))}
                  </ul>
                  <p className="text-muted-foreground mt-3 border-t pt-3 text-xs">
                    Valor da solicitação: {formatarBRL(pedido.valorTotal)}
                  </p>
                </div>

                <div>
                  <p className="text-muted-foreground font-ui mb-2 text-xs font-semibold tracking-[0.1em] uppercase">
                    Enviar para
                  </p>
                  {/* `select-all` porque enquanto a integração não existe estes
                      dados são copiados para o sistema da transportadora. */}
                  <address className="text-sm leading-relaxed not-italic select-all">
                    <span className="font-medium">{pedido.destinatario}</span>
                    <br />
                    {pedido.logradouro}, {pedido.numero}
                    {pedido.complemento ? `, ${pedido.complemento}` : ''}
                    <br />
                    {pedido.bairro}
                    <br />
                    {pedido.cidade}/{pedido.uf} · <span className="tabular-nums">{pedido.cep}</span>
                    {pedido.clienteTelefone ? (
                      <>
                        <br />
                        <span className="tabular-nums">{pedido.clienteTelefone}</span>
                      </>
                    ) : null}
                  </address>

                  {pedido.observacoes ? (
                    <p className="text-muted-foreground mt-3 border-t pt-3 text-xs wrap-anywhere whitespace-pre-wrap">
                      {pedido.observacoes}
                    </p>
                  ) : null}
                </div>

                <div className="md:col-span-2">
                  <CartaDoPedido carta={pedido.carta} />
                </div>

                {podeRegistrarRastreio ? (
                  <div className="md:col-span-2">
                    <Rastreio
                      solicitacaoId={pedido.id}
                      status={pedido.status}
                      rastreio={pedido.rastreio}
                      entregueNosCorreiosEm={
                        entreguesNosCorreios
                          .get(normalizarCodigo(pedido.rastreio))
                          ?.toISOString() ?? null
                      }
                      transportadora={pedido.transportadora}
                      devolucao={
                        devolucaoDe(pedido.rastreio)
                          ? {
                              desde: devolucaoDe(pedido.rastreio)!.desde.toISOString(),
                              voltouEm:
                                devolucaoDe(pedido.rastreio)!.voltouEm?.toISOString() ?? null,
                            }
                          : null
                      }
                      doTiny={rastreioVeioDoTiny(pedido.rastreio, noTiny.get(pedido.id)?.rastreio)}
                    />
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {aCaminho.length > 0 ? (
        // Recolhida de saída: com a lista longa, a fila de cima sumia de vista
        // (Murilo, 08/12/2026). Um clique no título abre.
        <details id="a-caminho" className="group mt-10">
          <summary className="flex cursor-pointer list-none items-center gap-2 [&::-webkit-details-marker]:hidden">
            <ChevronRight
              className="text-muted-foreground size-4 transition-transform group-open:rotate-90"
              aria-hidden="true"
            />
            <h2 className="font-display text-lg font-semibold">A caminho</h2>
            <span className="text-muted-foreground text-sm tabular-nums">
              {aCaminho.length} {aCaminho.length === 1 ? 'item' : 'itens'}
            </span>
          </summary>
          <p className="text-muted-foreground mt-1 mb-4 text-sm text-pretty">
            Um por linha, cada item que o Financeiro comprou e ainda não chegou. O de estoque do
            mesmo pedido não está aqui: já está na prateleira. Quando chegar o último item comprado,
            o pedido vai para a fila acima e para o Tiny.
          </p>
          <Card className="divide-y">
            {aCaminho.map((item) => {
              const dias = diasDesde(item.compradoEm, agora)
              return (
                // O lado direito não quebra: com um nome longo, o "Chegou"
                // ficava solto embaixo, fora do alinhamento das outras.
                <div
                  key={item.id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 sm:flex-1">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                      <span>
                        <span className="tabular-nums">{item.quantidade}×</span> {item.produto}
                      </span>
                      {item.externo ? <Badge variant="muted">fora do catálogo</Badge> : null}
                      {item.teste ? <Badge variant="warning">teste</Badge> : null}
                    </p>
                    <p className="text-muted-foreground mt-0.5 text-sm">
                      <span className="tabular-nums">{item.codigo}</span> · para {item.destinatario}
                      , {item.cidade}/{item.uf}
                    </p>
                    {item.junto.length ? (
                      <p className="text-muted-foreground mt-0.5 text-xs">
                        Junto no pedido:{' '}
                        {item.junto
                          .map(
                            (j) => `${j.quantidade}× ${j.produto} (${ROTULO_DO_JUNTO[j.situacao]})`,
                          )
                          .join(', ')}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="text-muted-foreground text-xs whitespace-nowrap">
                      {dias === 0
                        ? 'Comprado hoje'
                        : `Comprado há ${dias} ${dias === 1 ? 'dia' : 'dias'}`}
                    </span>
                    {recebeItem ? (
                      <Chegou codigo={item.codigo} item={item} semConferirSku={semConferirSku} />
                    ) : null}
                  </div>
                </div>
              )
            })}
          </Card>
        </details>
      ) : null}

      <p className="text-muted-foreground mt-6 text-xs">
        A fila mostra as solicitações em{' '}
        {STATUS_DA_EXPEDICAO.map((s) => ROTULO_STATUS[s].toLowerCase()).join(' e ')}. A carta de
        cada pedido abre em “Carta”, e a planilha a leva na linha do primeiro item.
      </p>
    </>
  )
}

const ROTULO_DO_JUNTO: Record<SituacaoNoPedido, string> = {
  estoque: 'do estoque',
  chegou: 'já chegou',
  'a caminho': 'também a caminho',
}
