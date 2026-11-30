'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, PackagePlus } from 'lucide-react'
import type { ContaTiny } from '@prisma/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { darEntradaNoEstoque } from '@/lib/actions/tiny'

/**
 * Compra de reposição, sem destinatário: soma ao estoque do Tiny sem criar
 * pedido. O que chega para um presente entra sozinho, pelo "Chegou".
 */
export function DarEntrada({
  conta,
  tinyProdutoId,
  unidade,
}: {
  conta: ContaTiny
  tinyProdutoId: string
  unidade: string
}) {
  const router = useRouter()
  const [enviando, iniciar] = useTransition()
  const [quantidade, setQuantidade] = useState('')
  const [custo, setCusto] = useState('')
  const [observacao, setObservacao] = useState('')
  const [aviso, setAviso] = useState<{ texto: string; erro: boolean } | null>(null)

  function enviar(e: React.FormEvent) {
    e.preventDefault()
    setAviso(null)
    iniciar(async () => {
      const r = await darEntradaNoEstoque({
        conta,
        tinyProdutoId,
        quantidade,
        precoUnitario: custo,
        observacao,
      })
      if (!r.ok) return setAviso({ texto: r.erro, erro: true })
      setAviso({
        texto: `Entrada de ${quantidade} ${unidade} na fila: vai ao Tiny em instantes.`,
        erro: false,
      })
      setQuantidade('')
      setCusto('')
      setObservacao('')
      router.refresh()
    })
  }

  return (
    <section className="bg-card rounded-lg border p-5 text-sm">
      <h2 className="font-display text-lg font-semibold">Dar entrada</h2>
      <p className="text-muted-foreground mt-1">
        Compra de reposição, sem destinatário: só soma ao estoque. O item de um presente entra
        sozinho, no &quot;Chegou&quot;.
      </p>
      <form onSubmit={enviar} className="mt-4 space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="entrada-quantidade">Quantidade</Label>
            <Input
              id="entrada-quantidade"
              inputMode="numeric"
              value={quantidade}
              onChange={(e) => setQuantidade(e.target.value)}
              placeholder="10"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="entrada-custo">Custo unitário (R$)</Label>
            <Input
              id="entrada-custo"
              inputMode="decimal"
              value={custo}
              onChange={(e) => setCusto(e.target.value)}
              placeholder="opcional"
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="entrada-observacao">Observação</Label>
          <Input
            id="entrada-observacao"
            value={observacao}
            maxLength={100}
            onChange={(e) => setObservacao(e.target.value)}
            placeholder="Reposição · Catálogo de Presentes"
          />
        </div>
        <Button type="submit" disabled={enviando || !quantidade.trim()} className="w-full">
          {enviando ? (
            <Loader2 className="animate-spin" aria-hidden="true" />
          ) : (
            <PackagePlus aria-hidden="true" />
          )}
          Dar entrada
        </Button>
        {aviso ? (
          <p role="status" className={aviso.erro ? 'text-destructive' : 'text-muted-foreground'}>
            {aviso.texto}
          </p>
        ) : null}
      </form>
    </section>
  )
}
