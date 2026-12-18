'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, PackageCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialogo } from '@/components/ui/dialogo'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { receberItem } from '@/lib/actions/solicitacoes'
import type { ItemNaChegada } from '@/lib/expedicao'
import { pedeSkuNaChegada } from '@/lib/status'

/**
 * "Chegou" de um item comprado: a Logística confirma que ele está com ela,
 * conferido e cadastrado no Tiny.
 *
 * É a entrada no estoque, como a Lobby fazia. O SKU vem preenchido com o do
 * cadastro e se corrige ali mesmo: o presente novo ainda não tem, e o
 * cadastrado pode não existir no Tiny (Murilo, 08/12/2026). Pede confirmação
 * porque, com o último item do pedido, é aqui que ele vai para o Tiny.
 */
export function Chegou({
  codigo,
  item,
  semConferirSku = false,
}: {
  codigo: string
  item: ItemNaChegada
  /** Liberado para esta pessoa: oferece seguir quando o SKU não confere. */
  semConferirSku?: boolean
}) {
  const router = useRouter()
  const [aberto, setAberto] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, iniciar] = useTransition()
  const doItem = [item.sku, ...(item.extras ?? [])].filter(Boolean).join(', ')
  const [sku, setSku] = useState(doItem)
  const semSku = pedeSkuNaChegada(item)

  // Abre com o que está no cartão agora, e não com o da primeira montagem.
  function abrir() {
    setSku(doItem)
    setErro(null)
    setAberto(true)
  }

  function confirmar(pularConferencia = false) {
    setErro(null)
    iniciar(async () => {
      const r = await receberItem(item.id, sku, pularConferencia)
      if (!r.ok) return setErro(r.erro)
      setAberto(false)
      router.refresh()
    })
  }

  return (
    <>
      <Button size="sm" variant="outline" onClick={abrir}>
        <PackageCheck aria-hidden="true" />
        Chegou
      </Button>
      <Dialogo
        aberto={aberto}
        aoFechar={() => setAberto(false)}
        titulo="O item chegou?"
        descricao={`${item.quantidade}× ${item.produto} · ${codigo}`}
      >
        <div className="text-left whitespace-normal">
          <p className="text-sm leading-relaxed">
            O item entra no estoque do Tiny. Se for o último comprado do pedido, o pedido vai para
            &quot;Pronto para processar&quot;, na Expedição, e vira pedido no Tiny. Confirme só com
            o item na mão, conferido.
          </p>

          <div className="mt-4 space-y-1.5">
            <Label htmlFor={`sku-${item.id}`}>
              {item.externo ? 'SKUs no Tiny' : 'SKU no Tiny'}
            </Label>
            <Input
              id={`sku-${item.id}`}
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              placeholder="SKU no Tiny"
              autoComplete="off"
              required={semSku}
            />
            <p className="text-muted-foreground text-xs leading-relaxed">
              {item.externo
                ? 'Cadastre no Tiny (Cadastros → Produtos) e informe o SKU de lá. Se o item junta mais de um produto, como cuia e vela, informe um SKU para cada, separados por vírgula.'
                : semSku
                  ? 'Chega pela primeira vez: cadastre no Tiny (Cadastros → Produtos) e informe o SKU de lá. O presente do catálogo guarda o SKU e não pede mais.'
                  : 'O do cadastro. Se o Tiny não tiver este código, troque pelo certo: o presente passa a usar o novo.'}
            </p>
          </div>

          {erro ? (
            <p role="alert" className="text-destructive mt-3 text-sm">
              {erro}
            </p>
          ) : null}
          {erro && semConferirSku ? (
            <div className="bg-muted mt-3 rounded-md p-3 text-sm leading-relaxed">
              <p>
                Dá para seguir com o pacote sem conferir o SKU. O pedido e a entrada no estoque
                ficam em Falhou na tela do Tiny até alguém acertar o cadastro e reenviar.
              </p>
              <Button
                className="mt-2"
                size="sm"
                variant="outline"
                disabled={salvando}
                onClick={() => confirmar(true)}
              >
                Dar chegada mesmo assim
              </Button>
            </div>
          ) : null}
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <Button variant="ghost" onClick={() => setAberto(false)}>
              Voltar
            </Button>
            <Button disabled={salvando} onClick={() => confirmar()}>
              {salvando ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
              {salvando ? 'Conferindo no Tiny…' : 'Confirmar chegada'}
            </Button>
          </div>
        </div>
      </Dialogo>
    </>
  )
}
