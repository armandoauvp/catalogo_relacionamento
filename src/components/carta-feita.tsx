'use client'

import { useOptimistic, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { marcarCartaFeita } from '@/lib/actions/solicitacoes'
import { cn } from '@/lib/utils'

/**
 * A caixa de "carta feita", como a coluna da planilha da área (Maria,
 * 18/12/2026). Marca na hora e confirma no servidor: quem passa por uma pilha
 * de cartas não espera cada clique voltar. Se o servidor recusar, a caixa
 * volta ao que era e o motivo aparece embaixo.
 */
export function CaixaDaCarta({
  solicitacaoId,
  codigo,
  feita,
  podeMarcar,
  rotulo,
}: {
  solicitacaoId: string
  codigo: string
  feita: boolean
  podeMarcar: boolean
  /** Texto ao lado da caixa, no detalhe. Na tabela fica só a caixa. */
  rotulo?: string
}) {
  const router = useRouter()
  const [marcada, marcarJa] = useOptimistic(feita)
  const [salvando, iniciar] = useTransition()
  const [erro, setErro] = useState<string | null>(null)

  function alternar(nova: boolean) {
    setErro(null)
    iniciar(async () => {
      marcarJa(nova)
      const r = await marcarCartaFeita(solicitacaoId, nova)
      if (!r.ok) setErro(r.erro)
      router.refresh()
    })
  }

  return (
    <span className="inline-flex flex-col gap-1">
      <label
        className={cn(
          'inline-flex items-center gap-2 text-sm',
          podeMarcar ? 'cursor-pointer' : 'cursor-default',
        )}
      >
        <input
          type="checkbox"
          className="accent-primary size-4"
          checked={marcada}
          disabled={!podeMarcar || salvando}
          onChange={(e) => alternar(e.target.checked)}
          aria-label={rotulo ? undefined : `Carta de ${codigo} feita`}
        />
        {rotulo ? <span>{rotulo}</span> : null}
      </label>
      {erro ? (
        <span role="alert" className="text-destructive text-xs">
          {erro}
        </span>
      ) : null}
    </span>
  )
}
