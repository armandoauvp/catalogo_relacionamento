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
export function Chegou({ codigo, item }: { codigo: string; item: ItemNaChegada }) {
  const router = useRouter()
  const [aberto, setAberto] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, iniciar] = useTransition()
  const [sku, setSku] = useState(item.sku ?? '')
  const semSku = pedeSkuNaChegada(item)

  function confirmar() {
    setErro(null)
    iniciar(async () => {
      const r = await receberItem(item.id, sku)
      if (!r.ok) return setErro(r.erro)
      setAberto(false)
      router.refresh()
    })
  }

  return (
    <>
      <Button size="sm" variant="outline" onClick={() => setAberto(true)}>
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
            &quot;Pronto para processar&quot;, aqui na Expedição, e vira pedido no Tiny. Confirme só
            com o item na mão, conferido.
          </p>

          <div className="mt-4 space-y-1.5">
            <Label htmlFor={`sku-${item.id}`}>SKU no Tiny</Label>
            <Input
              id={`sku-${item.id}`}
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              placeholder="SKU no Tiny"
              autoComplete="off"
              required={semSku}
            />
            <p className="text-muted-foreground text-xs leading-relaxed">
              {semSku
                ? 'Chega pela primeira vez: cadastre no Tiny (Cadastros → Produtos) e informe o SKU de lá. O presente do catálogo guarda o SKU e não pede mais.'
                : 'O do cadastro. Se o Tiny não tiver este código, troque pelo certo: o presente passa a usar o novo.'}
            </p>
          </div>

          {erro ? (
            <p role="alert" className="text-destructive mt-3 text-sm">
              {erro}
            </p>
          ) : null}
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setAberto(false)}>
              Voltar
            </Button>
            <Button disabled={salvando} onClick={confirmar}>
              {salvando ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
              {salvando ? 'Conferindo no Tiny…' : 'Confirmar chegada'}
            </Button>
          </div>
        </div>
      </Dialogo>
    </>
  )
}
