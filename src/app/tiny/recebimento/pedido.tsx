'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, PackageCheck, Save } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialogo } from '@/components/ui/dialogo'
import { Input } from '@/components/ui/input'
import { receberPedido, salvarSkusDoPedido } from '@/lib/actions/solicitacoes'
import type { AbaDoRecebimento, ItemDoRecebimento, PedidoACaminho } from '@/lib/expedicao'
import { cn } from '@/lib/utils'
import { Chegou } from './chegou'

/**
 * Um pedido comprado por cartão, com todos os itens e o SKU de cada um (Maria,
 * 18/12/2026). O SKU que falta se preenche ali mesmo, e o que veio do cadastro
 * aparece marcado para conferir. "Salvar SKUs" adianta o cadastro sem dar
 * chegada; "Chegou tudo" recebe o pedido inteiro de uma vez.
 */
export function CartaoDoPedido({
  pedido,
  aba,
  dias,
  semConferirSku,
}: {
  pedido: PedidoACaminho
  aba: AbaDoRecebimento
  dias: number
  semConferirSku: boolean
}) {
  const router = useRouter()
  const [skus, setSkus] = useState<Record<string, string>>({})
  const [trocando, setTrocando] = useState<Set<string>>(new Set())
  const [erro, setErro] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const [confirmando, setConfirmando] = useState(false)
  const [salvando, iniciar] = useTransition()

  const aCaminho = pedido.itens.filter((i) => i.situacao === 'a caminho')
  const digitados = Object.fromEntries(Object.entries(skus).filter(([, v]) => v.trim()))
  const faltando = aCaminho.filter((i) => i.origem === 'falta' && !digitados[i.id])

  function rodar(acao: () => Promise<{ ok: true } | { ok: false; erro: string }>, depois: string) {
    setErro(null)
    setAviso(null)
    iniciar(async () => {
      const r = await acao()
      if (!r.ok) return setErro(r.erro)
      setSkus({})
      setTrocando(new Set())
      setConfirmando(false)
      setAviso(depois)
      router.refresh()
    })
  }

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-col gap-1 border-b p-4 sm:flex-row sm:items-baseline sm:justify-between">
        <div>
          <p className="text-sm font-medium">
            <span className="tabular-nums">{pedido.codigo}</span> · para {pedido.destinatario},{' '}
            {pedido.cidade}/{pedido.uf}
            {pedido.teste ? (
              <Badge variant="warning" className="ml-2">
                teste
              </Badge>
            ) : null}
          </p>
          <p className="text-muted-foreground text-xs">Consultor: {pedido.consultor}</p>
        </div>
        <span className="text-muted-foreground text-xs whitespace-nowrap">
          {dias === 0 ? 'Comprado hoje' : `Comprado há ${dias} ${dias === 1 ? 'dia' : 'dias'}`}
        </span>
      </div>

      <ul className="divide-y">
        {pedido.itens.map((item) => (
          <LinhaDoItem
            key={item.id}
            item={item}
            emDestaque={aba !== 'todos' && item.situacao === 'a caminho' && item.origem === aba}
            valor={skus[item.id] ?? ''}
            aoMudar={(v) => setSkus((atuais) => ({ ...atuais, [item.id]: v }))}
            trocando={trocando.has(item.id)}
            aoTrocar={() => setTrocando((atuais) => new Set(atuais).add(item.id))}
            codigo={pedido.codigo}
            semConferirSku={semConferirSku}
          />
        ))}
      </ul>

      <div className="bg-muted/30 flex flex-col gap-2 border-t p-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-muted-foreground text-xs" aria-live="polite">
          {erro ? (
            <span role="alert" className="text-destructive">
              {erro}
            </span>
          ) : aviso ? (
            aviso
          ) : faltando.length ? (
            `${faltando.length} ${faltando.length === 1 ? 'item sem SKU' : 'itens sem SKU'}: cadastre no Tiny e informe aqui.`
          ) : (
            'Todos os itens a caminho têm SKU.'
          )}
        </p>
        <div className="flex shrink-0 flex-wrap justify-end gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={salvando || Object.keys(digitados).length === 0}
            onClick={() =>
              rodar(
                () => salvarSkusDoPedido(pedido.solicitacaoId, digitados),
                'SKUs conferidos no Tiny e salvos.',
              )
            }
          >
            <Save aria-hidden="true" />
            Salvar SKUs
          </Button>
          {aCaminho.length > 1 ? (
            <Button size="sm" disabled={salvando} onClick={() => setConfirmando(true)}>
              <PackageCheck aria-hidden="true" />
              Chegou tudo
            </Button>
          ) : null}
        </div>
      </div>

      <Dialogo
        aberto={confirmando}
        aoFechar={() => setConfirmando(false)}
        titulo="Chegou tudo?"
        descricao={`${aCaminho.length} itens · ${pedido.codigo}`}
      >
        <div className="text-left whitespace-normal">
          <p className="text-sm leading-relaxed">
            Os itens a caminho entram no estoque do Tiny, e o pedido vai para &quot;Pronto para
            processar&quot;, na Expedição. Confirme só com tudo na mão, conferido.
          </p>
          <ul className="text-muted-foreground mt-3 space-y-0.5 text-sm">
            {aCaminho.map((i) => (
              <li key={i.id}>
                <span className="tabular-nums">{i.quantidade}×</span> {i.produto}
                {' · '}
                <span className="tabular-nums">
                  {digitados[i.id] ??
                    ([i.sku, ...(i.extras ?? [])].filter(Boolean).join(', ') || 'sem SKU')}
                </span>
              </li>
            ))}
          </ul>
          {erro ? (
            <p role="alert" className="text-destructive mt-3 text-sm">
              {erro}
            </p>
          ) : null}
          {erro && semConferirSku ? (
            <div className="bg-muted mt-3 rounded-md p-3 text-sm leading-relaxed">
              <p>
                Dá para seguir com o pacote sem conferir o SKU. O pedido e as entradas no estoque
                ficam em Falhou na tela do Tiny até alguém acertar o cadastro e reenviar.
              </p>
              <Button
                className="mt-2"
                size="sm"
                variant="outline"
                disabled={salvando}
                onClick={() =>
                  rodar(
                    () => receberPedido(pedido.solicitacaoId, digitados, true),
                    'Pedido recebido.',
                  )
                }
              >
                Dar chegada mesmo assim
              </Button>
            </div>
          ) : null}
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <Button variant="ghost" onClick={() => setConfirmando(false)}>
              Voltar
            </Button>
            <Button
              disabled={salvando}
              onClick={() =>
                rodar(() => receberPedido(pedido.solicitacaoId, digitados), 'Pedido recebido.')
              }
            >
              {salvando ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
              {salvando ? 'Conferindo no Tiny…' : 'Confirmar chegada'}
            </Button>
          </div>
        </div>
      </Dialogo>
    </Card>
  )
}

const SITUACAO: Record<ItemDoRecebimento['situacao'], string> = {
  'a caminho': 'a caminho',
  chegou: 'já chegou',
  estoque: 'do estoque',
}

function LinhaDoItem({
  item,
  emDestaque,
  valor,
  aoMudar,
  trocando,
  aoTrocar,
  codigo,
  semConferirSku,
}: {
  item: ItemDoRecebimento
  emDestaque: boolean
  valor: string
  aoMudar: (valor: string) => void
  trocando: boolean
  aoTrocar: () => void
  codigo: string
  semConferirSku: boolean
}) {
  const aCaminho = item.situacao === 'a caminho'
  const atuais = [item.sku, ...(item.extras ?? [])].filter(Boolean).join(', ')
  const pedeCampo = aCaminho && (item.origem === 'falta' || trocando)

  return (
    <li
      className={cn(
        'grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,16rem)_auto] sm:items-center',
        emDestaque && 'bg-warning/10',
        !aCaminho && 'text-muted-foreground',
      )}
    >
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
          <span>
            <span className="tabular-nums">{item.quantidade}×</span> {item.produto}
          </span>
          {item.externo ? <Badge variant="muted">fora do catálogo</Badge> : null}
        </p>
        <p className="text-xs">{SITUACAO[item.situacao]}</p>
      </div>

      <div className="min-w-0 text-sm">
        {pedeCampo ? (
          <>
            <Input
              value={valor}
              onChange={(e) => aoMudar(e.target.value)}
              placeholder={item.externo ? 'SKUs no Tiny, separados por vírgula' : 'SKU no Tiny'}
              aria-label={`SKU de ${item.produto}`}
              autoComplete="off"
              className="h-9"
            />
            {item.skuRecusado ? (
              <p className="text-destructive mt-1 text-xs" title={item.skuRecusado.erro}>
                O do cadastro,{' '}
                <span className="tabular-nums line-through">{item.skuRecusado.sku}</span>, não
                existe no Tiny. Informe o certo: o presente passa a usar.
              </p>
            ) : item.externo ? (
              <p className="text-muted-foreground mt-1 text-xs">
                Junta mais de um produto? Um SKU para cada, como 020-1, 033-3.
              </p>
            ) : null}
          </>
        ) : atuais ? (
          <span className="flex flex-wrap items-center gap-2">
            <span className="tabular-nums">{atuais}</span>
            {aCaminho ? (
              <>
                <Badge
                  variant={item.origem === 'cadastro' ? 'info' : 'muted'}
                  title={
                    item.origem === 'cadastro'
                      ? 'Veio do cadastro do presente e existe no Tiny'
                      : 'Informado num "Chegou" ou aqui, e conferido no Tiny'
                  }
                >
                  {item.origem === 'cadastro' ? 'automático' : 'informado'}
                </Badge>
                <button
                  type="button"
                  onClick={aoTrocar}
                  className="text-muted-foreground hover:text-foreground text-xs underline underline-offset-4"
                >
                  trocar
                </button>
              </>
            ) : null}
          </span>
        ) : (
          <span className="text-muted-foreground">-</span>
        )}
      </div>

      <div className="flex justify-end">
        {aCaminho ? (
          <Chegou
            codigo={codigo}
            item={{
              ...item,
              sku: valor.trim() || item.sku,
              extras: valor.trim() ? [] : item.extras,
            }}
            semConferirSku={semConferirSku}
          />
        ) : null}
      </div>
    </li>
  )
}
