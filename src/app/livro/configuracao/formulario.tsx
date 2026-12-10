'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { salvarConfiguracaoDoLivro } from '@/lib/actions/livro'

export type ConfiguracaoEditavel = {
  produtosDaLoja: string
  nome: string
  doacoesPorVenda: number
  estoqueCobreDoacao: boolean
  limiteDeAlerta: number
  vendasDesde: string
  publicoLigado: boolean
  textoPublico: string
}

function Campo({
  id,
  rotulo,
  ajuda,
  children,
}: {
  id: string
  rotulo: string
  ajuda?: string
  children: React.ReactNode
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{rotulo}</Label>
      {children}
      {ajuda ? <p className="text-muted-foreground text-xs">{ajuda}</p> : null}
    </div>
  )
}

export function FormularioDaConfiguracao({ atual }: { atual: ConfiguracaoEditavel }) {
  const router = useRouter()
  const [erro, setErro] = useState<string | null>(null)
  const [salvo, setSalvo] = useState(false)
  const [salvando, iniciar] = useTransition()

  function enviar(dados: FormData) {
    setErro(null)
    setSalvo(false)
    iniciar(async () => {
      const r = await salvarConfiguracaoDoLivro(dados)
      if (!r.ok) return setErro(r.erro)
      setSalvo(true)
      router.refresh()
    })
  }

  return (
    <form action={enviar} className="space-y-8">
      <section className="bg-card space-y-5 rounded-lg border p-5">
        <h2 className="font-display text-lg font-semibold">O livro</h2>
        <Campo
          id="cfg-nome"
          rotulo="Nome"
          ajuda="Como o livro aparece no painel e na página pública."
        >
          <Input id="cfg-nome" name="nome" defaultValue={atual.nome} required maxLength={200} />
        </Campo>
        <Campo
          id="cfg-produtos"
          rotulo="Produtos da Nuvemshop que contam"
          ajuda="O id do produto na loja (não o SKU), separados por vírgula. Trocar a lista relê a loja inteira na próxima sincronização."
        >
          <Input
            id="cfg-produtos"
            name="produtosDaLoja"
            defaultValue={atual.produtosDaLoja}
            required
            inputMode="numeric"
          />
        </Campo>
        <Campo
          id="cfg-desde"
          rotulo="Contar vendas a partir de"
          ajuda="Em branco, conta a loja inteira."
        >
          <Input
            id="cfg-desde"
            name="vendasDesde"
            type="date"
            defaultValue={atual.vendasDesde}
            className="w-48"
          />
        </Campo>
      </section>

      <section className="bg-card space-y-5 rounded-lg border p-5">
        <h2 className="font-display text-lg font-semibold">Doação e estoque</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <Campo id="cfg-por-venda" rotulo="Livros doados por livro vendido">
            <Input
              id="cfg-por-venda"
              name="doacoesPorVenda"
              type="number"
              min={1}
              max={10}
              defaultValue={atual.doacoesPorVenda}
              required
            />
          </Campo>
          <Campo
            id="cfg-limite"
            rotulo="Avisar abaixo de"
            ajuda="Livros que sobram na loja depois de reservar a doação."
          >
            <Input
              id="cfg-limite"
              name="limiteDeAlerta"
              type="number"
              min={0}
              defaultValue={atual.limiteDeAlerta}
              required
            />
          </Campo>
        </div>
        <label className="flex items-start gap-3 text-sm">
          <input
            type="checkbox"
            name="estoqueCobreDoacao"
            defaultChecked={atual.estoqueCobreDoacao}
            className="accent-primary mt-0.5 size-4"
          />
          <span>
            <span className="font-medium">O estoque da loja também atende as doações</span>
            <span className="text-muted-foreground block text-xs">
              Mesmo lote físico: cada venda consome o livro vendido e o doado.
            </span>
          </span>
        </label>
      </section>

      <section className="bg-card space-y-5 rounded-lg border p-5">
        <h2 className="font-display text-lg font-semibold">Página pública</h2>
        <label className="flex items-start gap-3 text-sm">
          <input
            type="checkbox"
            name="publicoLigado"
            defaultChecked={atual.publicoLigado}
            className="accent-primary mt-0.5 size-4"
          />
          <span>
            <span className="font-medium">Publicar a prestação de contas</span>
            <span className="text-muted-foreground block text-xs">
              Em /publico/livro, sem login: só vendidos, doados e a doar. Nada de pedido nem de
              cliente.
            </span>
          </span>
        </label>
        <Campo id="cfg-texto" rotulo="Texto da página pública (opcional)">
          <Textarea
            id="cfg-texto"
            name="textoPublico"
            defaultValue={atual.textoPublico}
            maxLength={1000}
            rows={4}
          />
        </Campo>
      </section>

      {erro ? (
        <p role="alert" className="text-destructive text-sm">
          {erro}
        </p>
      ) : null}
      {salvo ? (
        <p role="status" className="text-success text-sm">
          Configuração salva.
        </p>
      ) : null}

      <div className="flex justify-end">
        <Button type="submit" disabled={salvando}>
          {salvando ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
          Salvar
        </Button>
      </div>
    </form>
  )
}
