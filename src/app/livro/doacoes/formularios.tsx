'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { HandHeart, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialogo } from '@/components/ui/dialogo'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { cancelarDoacao, registrarDoacao } from '@/lib/actions/livro'
import { prepararFoto } from '@/lib/arquivos-no-navegador'

function Erro({ texto }: { texto: string | null }) {
  return texto ? (
    <p role="alert" className="text-destructive text-sm">
      {texto}
    </p>
  ) : null
}

/** Lançamento de um lote doado, com o comprovante reduzido no navegador. */
export function NovaDoacao({ hoje }: { hoje: string }) {
  const router = useRouter()
  const [aberto, setAberto] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, iniciar] = useTransition()

  function enviar(dados: FormData) {
    setErro(null)
    iniciar(async () => {
      await prepararFoto(dados, 'comprovante')
      const r = await registrarDoacao(dados)
      if (!r.ok) return setErro(r.erro)
      setAberto(false)
      router.refresh()
    })
  }

  return (
    <>
      <Button onClick={() => setAberto(true)}>
        <HandHeart aria-hidden="true" />
        Lançar doação
      </Button>
      <Dialogo
        aberto={aberto}
        aoFechar={() => setAberto(false)}
        titulo="Lançar doação"
        descricao="Um lote entregue. Lançamento não se apaga: se errar, cancele com o motivo e lance de novo."
      >
        <form action={enviar} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="doacao-quantidade">Livros</Label>
              <Input id="doacao-quantidade" name="quantidade" type="number" min={1} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="doacao-data">Data da doação</Label>
              <Input
                id="doacao-data"
                name="doadoEm"
                type="date"
                max={hoje}
                defaultValue={hoje}
                required
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="doacao-destino">Para quem</Label>
            <Input
              id="doacao-destino"
              name="destino"
              required
              maxLength={200}
              placeholder="Ex.: Biblioteca Comunitária do Jardim Ângela"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="doacao-cidade">Cidade/UF (opcional)</Label>
            <Input id="doacao-cidade" name="cidadeUf" maxLength={80} placeholder="São Paulo/SP" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="doacao-observacao">Observação (opcional)</Label>
            <Textarea id="doacao-observacao" name="observacao" maxLength={500} rows={2} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="doacao-comprovante">Comprovante (opcional)</Label>
            <Input
              id="doacao-comprovante"
              name="comprovante"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
            />
            <p className="text-muted-foreground text-xs">
              Foto do recibo ou da entrega. Fica visível para quem abre a Iniciativa.
            </p>
          </div>
          <Erro texto={erro} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setAberto(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={salvando}>
              {salvando ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
              Lançar
            </Button>
          </div>
        </form>
      </Dialogo>
    </>
  )
}

/** Cancelar mantém a linha à vista, com quem cancelou e por quê. */
export function CancelarDoacao({ id, resumo }: { id: string; resumo: string }) {
  const router = useRouter()
  const [aberto, setAberto] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, iniciar] = useTransition()

  function enviar(dados: FormData) {
    setErro(null)
    iniciar(async () => {
      const r = await cancelarDoacao(dados)
      if (!r.ok) return setErro(r.erro)
      setAberto(false)
      router.refresh()
    })
  }

  return (
    <>
      <Button variant="ghost" size="sm" onClick={() => setAberto(true)}>
        Cancelar
      </Button>
      <Dialogo
        aberto={aberto}
        aoFechar={() => setAberto(false)}
        titulo="Cancelar doação"
        descricao={`${resumo}. A linha continua na lista, marcada como cancelada, e sai da soma.`}
      >
        <form action={enviar} className="space-y-4">
          <input type="hidden" name="id" value={id} />
          <div className="space-y-1.5">
            <Label htmlFor={`motivo-${id}`}>Por quê</Label>
            <Textarea
              id={`motivo-${id}`}
              name="motivo"
              required
              minLength={5}
              maxLength={280}
              rows={2}
              placeholder="Ex.: lançada em dobro."
            />
          </div>
          <Erro texto={erro} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setAberto(false)}>
              Voltar
            </Button>
            <Button type="submit" variant="destructive" disabled={salvando}>
              {salvando ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
              Cancelar doação
            </Button>
          </div>
        </form>
      </Dialogo>
    </>
  )
}
