'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, PencilLine } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialogo } from '@/components/ui/dialogo'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { corrigirSkuEReenviar } from '@/lib/actions/tiny'

export type ItemParaCorrigir = { id: string; nome: string; quantidade: number; sku: string | null }

/**
 * O presente que falhou por SKU se corrige aqui mesmo, sem passar pelo
 * cadastro: cada item mostra o SKU que vai hoje, e o digitado é conferido no
 * Tiny antes de o pedido voltar para a fila (João, 09/12/2026).
 */
export function CorrigirSku({
  id,
  codigo,
  itens,
}: {
  id: string
  codigo: string
  itens: ItemParaCorrigir[]
}) {
  const router = useRouter()
  const [aberto, setAberto] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, iniciar] = useTransition()
  const [skus, setSkus] = useState<Record<string, string>>(() =>
    Object.fromEntries(itens.map((i) => [i.id, i.sku ?? ''])),
  )

  function confirmar() {
    setErro(null)
    iniciar(async () => {
      const r = await corrigirSkuEReenviar(id, skus)
      if (!r.ok) return setErro(r.erro)
      setAberto(false)
      router.refresh()
    })
  }

  return (
    <>
      <Button size="sm" variant="ghost" onClick={() => setAberto(true)}>
        <PencilLine aria-hidden="true" />
        Corrigir SKU
      </Button>
      <Dialogo
        aberto={aberto}
        aoFechar={() => setAberto(false)}
        titulo="Corrigir SKU e reenviar"
        descricao={codigo}
      >
        <div className="text-left whitespace-normal">
          <p className="text-sm leading-relaxed">
            Troque o SKU que o Tiny não tem pelo código de lá (Cadastros → Produtos). Produto com
            variações usa o SKU da variação. O presente do catálogo também passa a usar o novo
            código, se o dele não existir no Tiny.
          </p>

          <ul className="mt-4 space-y-3">
            {itens.map((item) => (
              <li key={item.id} className="space-y-1.5">
                <Label htmlFor={`sku-${item.id}`}>
                  {item.quantidade}× {item.nome}
                </Label>
                <Input
                  id={`sku-${item.id}`}
                  value={skus[item.id] ?? ''}
                  onChange={(e) => setSkus((atuais) => ({ ...atuais, [item.id]: e.target.value }))}
                  placeholder="SKU no Tiny"
                  autoComplete="off"
                />
              </li>
            ))}
          </ul>

          {erro ? (
            <p role="alert" className="text-destructive mt-3 text-sm">
              {erro}
            </p>
          ) : null}
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <Button variant="ghost" onClick={() => setAberto(false)}>
              Voltar
            </Button>
            <Button disabled={salvando} onClick={confirmar}>
              {salvando ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
              {salvando ? 'Conferindo no Tiny…' : 'Salvar e reenviar'}
            </Button>
          </div>
        </div>
      </Dialogo>
    </>
  )
}
