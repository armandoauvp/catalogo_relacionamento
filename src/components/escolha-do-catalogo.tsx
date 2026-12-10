'use client'

import { useMemo, useSyncExternalStore } from 'react'
import Link from 'next/link'
import type { Route } from 'next'
import { ArrowRight, Check, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  CHAVE_DA_ESCOLHA,
  MAXIMO_DE_ESCOLHIDOS,
  alternarEscolhido,
  guardarEscolhidos,
  hrefDaSolicitacao,
  lerEscolhidos,
} from '@/lib/escolha-do-catalogo'
import { cn } from '@/lib/utils'

/*
 * O botão de cada cartão e a barra do rodapé leem a mesma escolha, guardada na
 * sessão. É um store externo, e não estado de tela: assim a escolha atravessa
 * a troca de categoria e a busca, e o servidor renderiza tudo desmarcado sem
 * divergir da hidratação.
 */
const ouvintes = new Set<() => void>()
// Sem armazenamento (aba anônima, bloqueio), a escolha fica na memória da tela.
let memoria = ''

function assinar(avisar: () => void) {
  ouvintes.add(avisar)
  return () => {
    ouvintes.delete(avisar)
  }
}

function retrato(): string {
  try {
    return window.sessionStorage.getItem(CHAVE_DA_ESCOLHA) ?? ''
  } catch {
    return memoria
  }
}

function gravar(ids: string[]) {
  memoria = ids.join(',')
  guardarEscolhidos(ids)
  ouvintes.forEach((avisar) => avisar())
}

function useEscolhidos(): string[] {
  const texto = useSyncExternalStore(assinar, retrato, () => '')
  return useMemo(() => lerEscolhidos(texto), [texto])
}

export function BotaoEscolher({ produtoId, nome }: { produtoId: string; nome: string }) {
  const escolhidos = useEscolhidos()
  const escolhido = escolhidos.includes(produtoId)
  const cheio = !escolhido && escolhidos.length >= MAXIMO_DE_ESCOLHIDOS
  return (
    <Button
      type="button"
      size="sm"
      variant={escolhido ? 'secondary' : 'outline'}
      aria-pressed={escolhido}
      aria-label={escolhido ? `Tirar ${nome} da solicitação` : `Adicionar ${nome} à solicitação`}
      disabled={cheio}
      title={cheio ? `Até ${MAXIMO_DE_ESCOLHIDOS} presentes por solicitação.` : undefined}
      onClick={() => gravar(alternarEscolhido(escolhidos, produtoId))}
      // Largura fixa: trocar "Adicionar" por "Escolhido" não mexe no cartão.
      className="w-32"
    >
      {escolhido ? <Check aria-hidden="true" /> : <Plus aria-hidden="true" />}
      {escolhido ? 'Escolhido' : 'Adicionar'}
    </Button>
  )
}

/**
 * A barra que leva a escolha à nova solicitação. Fica à esquerda da Caixinha,
 * que mora no canto direito, e só aparece com algo escolhido.
 */
export function BarraDaEscolha() {
  const escolhidos = useEscolhidos()
  if (!escolhidos.length) return null
  const quantos = escolhidos.length
  return (
    <div
      role="region"
      aria-label="Presentes escolhidos"
      className={cn(
        'bg-card fixed right-28 bottom-3 left-3 z-50 mx-auto flex max-w-xl flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border p-3 shadow-[0_24px_60px_-24px_rgba(11,41,5,0.45)]',
        'sm:right-32 sm:bottom-5 sm:left-6',
      )}
    >
      <p className="text-sm font-medium" aria-live="polite">
        {quantos} {quantos === 1 ? 'presente escolhido' : 'presentes escolhidos'}
      </p>
      <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={() => gravar([])}>
          Limpar
        </Button>
        <Button size="sm" asChild>
          <Link href={hrefDaSolicitacao(escolhidos) as Route}>
            Continuar<span className="max-sm:hidden"> na solicitação</span>
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </div>
  )
}

/** Chamado quando a solicitação foi criada: a escolha já virou pedido. */
export function esquecerEscolha() {
  gravar([])
}
