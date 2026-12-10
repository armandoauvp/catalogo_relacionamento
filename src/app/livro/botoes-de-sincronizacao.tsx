'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialogo } from '@/components/ui/dialogo'
import { resincronizarLivroDoZero, sincronizarLivroAgora } from '@/lib/actions/livro'

/**
 * "Sincronizar agora" e o conserto "Resincronizar tudo", só para quem
 * gerencia. A mensagem fica abaixo do cabeçalho até a próxima ação.
 */
export function BotoesDeSincronizacao({ desligado }: { desligado: boolean }) {
  const router = useRouter()
  const [pendente, iniciar] = useTransition()
  const [mensagem, setMensagem] = useState<{ ok: boolean; texto: string } | null>(null)
  const [confirmando, setConfirmando] = useState(false)

  function rodar(acao: typeof sincronizarLivroAgora) {
    setMensagem(null)
    iniciar(async () => {
      const r = await acao()
      setMensagem(r.ok ? { ok: true, texto: r.dados.mensagem } : { ok: false, texto: r.erro })
      router.refresh()
    })
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          disabled={desligado || pendente}
          onClick={() => rodar(sincronizarLivroAgora)}
        >
          {pendente ? (
            <Loader2 className="animate-spin" aria-hidden="true" />
          ) : (
            <RefreshCw aria-hidden="true" />
          )}
          Sincronizar agora
        </Button>
        <Button
          variant="ghost"
          disabled={desligado || pendente}
          onClick={() => setConfirmando(true)}
        >
          Resincronizar tudo
        </Button>
      </div>
      {mensagem ? (
        <p
          role="status"
          className={mensagem.ok ? 'text-muted-foreground text-xs' : 'text-destructive text-xs'}
        >
          {mensagem.texto}
        </p>
      ) : null}

      <Dialogo
        aberto={confirmando}
        aoFechar={() => setConfirmando(false)}
        titulo="Resincronizar tudo?"
        descricao="Relê todos os pedidos da loja, não só os recentes. É o conserto para quando pedidos antigos foram corrigidos na Nuvemshop. Nada é apagado: cada linha é reescrita como a loja a mostra hoje."
      >
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setConfirmando(false)}>
            Voltar
          </Button>
          <Button
            onClick={() => {
              setConfirmando(false)
              rodar(resincronizarLivroDoZero)
            }}
          >
            Resincronizar
          </Button>
        </div>
      </Dialogo>
    </div>
  )
}
