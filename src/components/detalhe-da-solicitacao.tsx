import type { ReactNode } from 'react'
import type { Prisma } from '@prisma/client'
import { formatarBRL, subtotal } from '@/lib/money'
import { linkDoItem } from '@/lib/compras'
import { LinkDeCompra } from '@/components/link-de-compra'
import { formatarCpf, formatarTelefone } from '@/lib/cpf'
import { formatarCep } from '@/lib/cep'
import { formatarDataHora } from '@/lib/datas'
import { ROTULO_MOTIVO } from '@/lib/validators/solicitacao'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { LinhaDoTempo } from '@/components/linha-do-tempo'
import { HistoricoDoRastreio } from '@/components/historico-do-rastreio'
import { SeloEntregaDireta } from '@/components/selo-entrega-direta'

/**
 * Corpo do detalhe de uma solicitação.
 *
 * Compartilhado pelo Admin e pelo consultor. O consultor não é um visitante de
 * segunda classe aqui: ele vê os mesmos itens, a mesma carta e o mesmo
 * histórico: é a solicitação dele. O que muda é o que fica na coluna da
 * direita, que entra por `acoes`, e os dados sensíveis do cliente, que seguem
 * a matriz de permissões.
 */

export type SolicitacaoDetalhada = Prisma.SolicitacaoGetPayload<{
  include: {
    cliente: true
    consultor: { select: { nome: true } }
    itens: { include: { produto: { select: { nome: true; urlCompra: true; notaDeCompra: true } } } }
    historico: { include: { usuario: { select: { nome: true } } } }
    alteracoes: { include: { usuario: { select: { nome: true } } } }
  }
}>

export function DetalheDaSolicitacao({
  solicitacao,
  verDadosSensiveis,
  acoes,
  trocarLink = false,
}: {
  solicitacao: SolicitacaoDetalhada
  verDadosSensiveis: boolean
  /** Cartões extras da coluna da direita, a mudança de status, no Admin. */
  acoes?: ReactNode
  /** Quem aprova pode trocar o link de compra agora (`correcaoCabe`); a ação confere de novo. */
  trocarLink?: boolean
}) {
  // A janela é a da correção do pedido, "Deu problema" inclusive; quem chama já
  // sabe se o pedido foi ao Tiny, e a action confere de novo.
  const podeTrocarLink = trocarLink
  // Na entrega direta, quem posta é a loja, e o pedido sai já de "Comprado".
  const emEnvio =
    solicitacao.status === 'organizando_envio' ||
    (solicitacao.entregaDireta && solicitacao.status === 'comprado')

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {solicitacao.entregaDireta ? <SeloEntregaDireta className="lg:col-span-3" /> : null}
      <div className="space-y-6 lg:col-span-2">
        <Card className="overflow-hidden">
          <CardHeader className="pb-4">
            <CardTitle className="text-base">Itens</CardTitle>
          </CardHeader>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Item</TableHead>
                <TableHead className="text-right">Qtd.</TableHead>
                <TableHead className="text-right">Unitário</TableHead>
                <TableHead className="text-right">Subtotal</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {solicitacao.itens.map((item) => {
                const site = linkDoItem(item)
                return (
                  <TableRow key={item.id}>
                    {/* `max-w-0` deixa o link longo truncar: sem ele a célula cresce
                        até o tamanho do link e empurra quantidade e valor para fora. */}
                    <TableCell className="w-full max-w-0">
                      <span className="font-medium">
                        {item.produto?.nome ?? item.descricaoLivre}
                      </span>
                      {podeTrocarLink ? (
                        <LinkDeCompra
                          itemId={item.id}
                          site={site}
                          trocado={item.linkDeCompra !== null}
                          editavel
                        />
                      ) : site ? (
                        <a
                          href={site}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-muted-foreground hover:text-primary-emphasis mt-0.5 block truncate text-xs underline-offset-4 hover:underline"
                        >
                          {site.replace(/^https?:\/\//, '')}
                        </a>
                      ) : null}
                      {/* Kit encomendado direto: sem isso, o detalhe não diz de onde ele vem. */}
                      {item.produto?.notaDeCompra ? (
                        <span className="text-muted-foreground mt-0.5 block truncate text-xs">
                          {item.produto.notaDeCompra}
                        </span>
                      ) : null}
                      {item.comoComprar ? (
                        <span className="text-muted-foreground mt-0.5 block text-xs">
                          Como comprar: {item.comoComprar}
                        </span>
                      ) : null}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{item.quantidade}</TableCell>
                    <TableCell className="text-right whitespace-nowrap tabular-nums">
                      {formatarBRL(item.valorUnitario)}
                    </TableCell>
                    <TableCell className="text-right font-medium whitespace-nowrap tabular-nums">
                      {formatarBRL(subtotal(item.valorUnitario, item.quantidade))}
                    </TableCell>
                  </TableRow>
                )
              })}
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableCell colSpan={3} className="text-right font-medium">
                  Total
                </TableCell>
                <TableCell className="text-right text-base font-semibold whitespace-nowrap tabular-nums">
                  {formatarBRL(solicitacao.valorTotal)}
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </Card>

        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-base">Carta</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-muted-foreground text-sm">
              Motivo do envio:{' '}
              <span className="text-foreground font-medium">
                {solicitacao.motivo === 'outro'
                  ? (solicitacao.motivoOutro ?? 'Outro')
                  : ROTULO_MOTIVO[solicitacao.motivo]}
              </span>
            </p>

            {/* A carta é o texto que chega ao cliente: tratada como citação,
                e não como mais um campo do formulário. */}
            <blockquote className="border-primary/25 bg-muted/40 rounded-r-md border-l-2 py-3 pr-4 pl-4 text-sm leading-relaxed whitespace-pre-wrap">
              {solicitacao.saudacaoCarta ? (
                <span className="mb-2 block">{solicitacao.saudacaoCarta}</span>
              ) : null}
              {solicitacao.mensagemCarta}
            </blockquote>

            {solicitacao.observacoes ? (
              <div className="border-t pt-4">
                <p className="text-muted-foreground font-ui mb-1.5 text-xs font-semibold tracking-[0.1em] uppercase">
                  Observações internas
                </p>
                <p className="text-sm wrap-anywhere whitespace-pre-wrap">
                  {solicitacao.observacoes}
                </p>
              </div>
            ) : null}
          </CardContent>
        </Card>

        {solicitacao.alteracoes.length > 0 ? (
          <Correcoes alteracoes={solicitacao.alteracoes} />
        ) : null}

        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-base">Histórico</CardTitle>
          </CardHeader>
          <CardContent>
            <LinhaDoTempo
              linhas={solicitacao.historico.map((h) => ({
                id: h.id,
                statusAnterior: h.statusAnterior,
                statusNovo: h.statusNovo,
                motivo: h.motivo,
                criadoEm: h.criadoEm,
                autor: h.usuario?.nome ?? 'sistema',
              }))}
            />
          </CardContent>
        </Card>
      </div>

      <div className="space-y-6">
        <CartaoDeRastreio
          rastreio={solicitacao.rastreio}
          transportadora={solicitacao.transportadora}
          aindaNaoEntregue={emEnvio}
          aindaNaoDevolvido={emEnvio || solicitacao.status === 'entregue'}
          entregaDireta={solicitacao.entregaDireta}
        />

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Cliente</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            <p className="font-medium">{solicitacao.cliente.nome}</p>
            {verDadosSensiveis ? (
              <>
                <p className="text-muted-foreground tabular-nums">
                  {formatarCpf(solicitacao.cliente.cpf)}
                </p>
                {solicitacao.cliente.telefone ? (
                  <p className="text-muted-foreground tabular-nums">
                    {formatarTelefone(solicitacao.cliente.telefone)}
                  </p>
                ) : null}
              </>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Entrega</CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground space-y-1 text-sm">
            <p className="text-foreground font-medium">{solicitacao.entregaDestinatario}</p>
            <p>
              {solicitacao.entregaLogradouro}, {solicitacao.entregaNumero}
              {solicitacao.entregaComplemento ? `, ${solicitacao.entregaComplemento}` : ''}
            </p>
            <p>{solicitacao.entregaBairro}</p>
            <p>
              {solicitacao.entregaCidade}/{solicitacao.entregaUf} ·{' '}
              <span className="tabular-nums">{formatarCep(solicitacao.entregaCep)}</span>
            </p>
            <p className="border-t pt-2 text-xs">
              Endereço gravado na criação. Se o cliente se mudar, esta solicitação continua
              mostrando para onde o presente foi.
            </p>
          </CardContent>
        </Card>

        {acoes}
      </div>
    </div>
  )
}

/**
 * O que o Admin corrigiu depois de o pedido ser criado. O consultor vê também:
 * é o pedido dele, e o "antes" mostra o que ele tinha pedido.
 */
function Correcoes({ alteracoes }: { alteracoes: SolicitacaoDetalhada['alteracoes'] }) {
  return (
    <Card>
      <CardHeader className="pb-4">
        <CardTitle className="text-base">Correções do pedido</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="divide-border divide-y text-sm">
          {alteracoes.map((a) => (
            <li key={a.id} className="space-y-1 py-3 first:pt-0 last:pb-0">
              <p>
                <span className="font-medium">{a.campo}</span>{' '}
                <span className="text-muted-foreground text-xs">
                  · {a.usuario?.nome ?? 'sistema'} · {formatarDataHora(a.criadoEm)}
                </span>
              </p>
              {a.antes ? (
                <p className="text-muted-foreground line-clamp-3 whitespace-pre-wrap line-through decoration-1">
                  {a.antes}
                </p>
              ) : null}
              {a.depois ? <p className="line-clamp-3 whitespace-pre-wrap">{a.depois}</p> : null}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}

/**
 * Rastreio, do lado de quem lê.
 *
 * Fica no topo da coluna, e não no fim: é a pergunta que traz o consultor a
 * esta tela. Sem código, o cartão diz em que pé está em vez de sumir, um
 * espaço vazio faria a pessoa procurar o que não existe.
 */
function CartaoDeRastreio({
  rastreio,
  transportadora,
  aindaNaoEntregue,
  aindaNaoDevolvido,
  entregaDireta,
}: {
  rastreio: string | null
  transportadora: string | null
  /** O status ainda não diz entregue: a entrega dos Correios vira aviso. */
  aindaNaoEntregue: boolean
  /** O pacote saiu e ninguém marcou a devolução: a dos Correios vira aviso. */
  aindaNaoDevolvido: boolean
  entregaDireta: boolean
}) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Rastreio</CardTitle>
      </CardHeader>
      <CardContent className="text-sm">
        {rastreio ? (
          <>
            {/* `select-all`: o código é copiado para o site da transportadora. */}
            <p className="font-medium tracking-wide tabular-nums select-all">{rastreio}</p>
            {transportadora ? <p className="text-muted-foreground mt-1">{transportadora}</p> : null}
            <HistoricoDoRastreio
              codigo={rastreio}
              avisarEntrega={aindaNaoEntregue}
              avisarDevolucao={aindaNaoDevolvido}
            />
            <p className="text-muted-foreground mt-3 border-t pt-3 text-xs">
              O status desta tela muda quando alguém confirma a entrega aqui dentro.
            </p>
          </>
        ) : (
          <p className="text-muted-foreground">
            {entregaDireta
              ? 'Ainda sem código. Ele aparece aqui quando a loja informar o envio.'
              : 'Ainda sem código. Ele aparece aqui quando a expedição posta o presente.'}
          </p>
        )}
      </CardContent>
    </Card>
  )
}
