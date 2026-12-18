'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import type { StatusSolicitacao } from '@prisma/client'
import { Check, Loader2, Undo2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { marcarDevolvido, marcarEntregue, registrarRastreio } from '@/lib/actions/solicitacoes'
import { formatarDataHora } from '@/lib/datas'
import { podeMarcarDevolvido, podeMarcarEntregue } from '@/lib/status'

/**
 * Rastreio do pedido.
 *
 * É a pergunta que o consultor faz por mensagem hoje, "já foi?", e a razão
 * de ela existir é não ter onde olhar. Preenchido aqui, aparece na tela dele.
 *
 * Salvar o rastreio **não** muda o status: pôr o código é dizer que saiu, e
 * "entregue" é outra coisa, decidida por quem acompanha. Por isso são dois
 * botões, e o de entregue só aparece depois que há o que acompanhar.
 *
 * Quando a integração com o sistema da expedição existir, ela escreve nestes
 * mesmos campos e este formulário vira o caminho manual de exceção.
 */
export function Rastreio({
  solicitacaoId,
  status,
  rastreio,
  transportadora,
  entregueNosCorreiosEm = null,
  devolucao = null,
  doTiny = false,
  entregaDireta = false,
}: {
  solicitacaoId: string
  status: StatusSolicitacao
  rastreio: string | null
  transportadora: string | null
  /** A entrega que os Correios registraram, em ISO; só um aviso para quem marca. */
  entregueNosCorreiosEm?: string | null
  /** A devolução que os Correios registraram, em ISO; também só um aviso. */
  devolucao?: { desde: string; voltouEm: string | null } | null
  /** O código veio do Tiny: fica só para leitura, e se corrige lá. */
  doTiny?: boolean
  /** A loja entrega direto ao cliente: entregue já a partir de "Comprado". */
  entregaDireta?: boolean
}) {
  const router = useRouter()
  const [salvando, iniciar] = useTransition()
  const [erro, setErro] = useState<string | null>(null)
  const [salvo, setSalvo] = useState(false)

  const [codigo, setCodigo] = useState(rastreio ?? '')
  const [transporte, setTransporte] = useState(transportadora ?? '')

  const mudou = codigo !== (rastreio ?? '') || transporte !== (transportadora ?? '')
  // Em devolução, o botão de entregue some: o pacote está voltando.
  const podeDevolver =
    Boolean(devolucao) && podeMarcarDevolvido(status, rastreio, { entregaDireta })
  const podeEntregar = !devolucao && podeMarcarEntregue(status, rastreio, { entregaDireta })

  function salvar() {
    setErro(null)
    iniciar(async () => {
      const r = await registrarRastreio({
        solicitacaoId,
        rastreio: codigo,
        transportadora: transporte,
      })
      if (!r.ok) return setErro(r.erro)
      setSalvo(true)
      router.refresh()
    })
  }

  function devolver() {
    setErro(null)
    iniciar(async () => {
      const r = await marcarDevolvido(solicitacaoId)
      if (!r.ok) return setErro(r.erro)
      router.refresh()
    })
  }

  function entregar() {
    setErro(null)
    iniciar(async () => {
      const r = await marcarEntregue(solicitacaoId)
      if (!r.ok) return setErro(r.erro)
      router.refresh()
    })
  }

  return (
    <div className="mt-4 border-t pt-4">
      <p className="text-muted-foreground font-ui mb-2 text-xs font-semibold tracking-[0.1em] uppercase">
        Rastreio
      </p>

      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-44 flex-1 space-y-1.5">
          <Label htmlFor={`rastreio-${solicitacaoId}`}>Código</Label>
          <Input
            id={`rastreio-${solicitacaoId}`}
            value={codigo}
            onChange={(e) => {
              setCodigo(e.target.value)
              setSalvo(false)
            }}
            placeholder="AA123456789BR"
            className="tabular-nums"
            readOnly={doTiny}
          />
        </div>

        <div className="min-w-36 flex-1 space-y-1.5">
          <Label htmlFor={`transportadora-${solicitacaoId}`}>Transportadora</Label>
          <Input
            id={`transportadora-${solicitacaoId}`}
            value={transporte}
            onChange={(e) => {
              setTransporte(e.target.value)
              setSalvo(false)
            }}
            placeholder="Correios"
            readOnly={doTiny}
          />
        </div>

        {doTiny ? null : (
          <Button variant="outline" onClick={salvar} disabled={salvando || !mudou}>
            {salvando ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
            {salvo && !mudou ? 'Salvo' : 'Salvar'}
          </Button>
        )}

        {podeEntregar ? (
          <Button onClick={entregar} disabled={salvando}>
            <Check aria-hidden="true" />
            Marcar como entregue
          </Button>
        ) : null}

        {podeDevolver ? (
          <Button variant="outline" onClick={devolver} disabled={salvando}>
            <Undo2 aria-hidden="true" />
            Marcar como devolvido
          </Button>
        ) : null}
      </div>

      {devolucao ? (
        <p
          role="status"
          className="border-error/40 bg-error/10 mt-2 rounded-md border px-3 py-2 text-sm"
        >
          {devolucao.voltouEm ? (
            <>
              <span className="font-medium">Os Correios entregaram de volta ao remetente</span> em{' '}
              {formatarDataHora(new Date(devolucao.voltouEm))}.
            </>
          ) : (
            <>
              <span className="font-medium">Os Correios estão devolvendo ao remetente</span> desde{' '}
              {formatarDataHora(new Date(devolucao.desde))}.
            </>
          )}{' '}
          {podeDevolver ? 'O status muda quando alguém marcar como devolvido.' : null}
        </p>
      ) : null}

      {podeEntregar && entregueNosCorreiosEm ? (
        <p role="status" className="text-success mt-2 text-sm font-medium">
          Os Correios registraram a entrega em {formatarDataHora(new Date(entregueNosCorreiosEm))}.
        </p>
      ) : null}

      {erro ? (
        <p role="alert" className="text-destructive mt-2 text-sm">
          {erro}
        </p>
      ) : null}

      <p className="text-muted-foreground mt-2 text-xs">
        {doTiny
          ? 'Veio do Tiny e só se corrige lá: a próxima sincronização traz o novo. O consultor já vê este código.'
          : rastreio
            ? 'O consultor já vê este código na tela dele.'
            : 'Sem código, o consultor não tem como acompanhar o envio sozinho.'}
      </p>
    </div>
  )
}
