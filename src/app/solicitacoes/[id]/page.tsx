import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { db } from '@/lib/db'
import { exigirUsuario } from '@/lib/auth-guards'
import { filtroDeSolicitacoes, pode } from '@/lib/permissions'
import { formatarData } from '@/lib/datas'
import { oQueAconteceAgora, podeConfirmarRecebimento } from '@/lib/status'
import { ConfirmarRecebimento } from '@/components/confirmar-recebimento'
import { StatusBadge } from '@/components/status-badge'
import { CabecalhoDaPagina } from '@/components/pagina'
import { DetalheDaSolicitacao } from '@/components/detalhe-da-solicitacao'

/**
 * Detalhe da solicitação para quem a fez.
 *
 * Existe por uma pergunta só: "já foi?". Sem esta tela, o consultor volta a
 * perguntar por mensagem: que é o trabalho que a ferramenta deveria ter
 * tirado do caminho.
 *
 * O escopo vem de `filtroDeSolicitacoes` e entra no `where`, não numa
 * comparação depois da consulta: uma solicitação de outra pessoa não é
 * carregada e depois escondida, ela simplesmente não é encontrada.
 */
export default async function MinhaSolicitacaoPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const usuario = await exigirUsuario()
  const { id } = await params

  // O consultor manda o link desta tela para o Admin. Quem vê todas abre a da
  // gestão, que tem status, correção e volta; aqui só cabe o "já foi?".
  if (pode(usuario.perfil, 'solicitacao.verTodas')) redirect(`/admin/solicitacoes/${id}`)

  const escopo = filtroDeSolicitacoes(usuario.perfil, usuario.id)
  if (!escopo) notFound()

  const solicitacao = await db.solicitacao.findFirst({
    where: { id, ...escopo },
    include: {
      cliente: true,
      consultor: { select: { nome: true } },
      itens: {
        include: { produto: { select: { nome: true, urlCompra: true, notaDeCompra: true } } },
      },
      historico: {
        include: { usuario: { select: { nome: true } } },
        orderBy: { criadoEm: 'desc' },
      },
      alteracoes: {
        include: { usuario: { select: { nome: true } } },
        orderBy: { criadoEm: 'desc' },
      },
    },
  })

  if (!solicitacao) notFound()

  const podeConfirmar =
    pode(usuario.perfil, 'solicitacao.confirmarRecebimento') &&
    podeConfirmarRecebimento(solicitacao.status)

  return (
    <>
      <Link
        href="/solicitacoes"
        className="text-muted-foreground hover:text-foreground mb-4 inline-flex items-center gap-1.5 text-sm transition-colors"
      >
        <span aria-hidden="true">←</span> Voltar para as minhas solicitações
      </Link>

      <CabecalhoDaPagina
        sobrancelha={`${formatarData(solicitacao.dataSolicitacao)} · para ${solicitacao.cliente.nome}`}
        titulo={solicitacao.codigo}
        acoes={
          <StatusBadge
            status={solicitacao.status}
            rastreio={solicitacao.rastreio}
            tinyStatus={solicitacao.tinyStatus}
          />
        }
      />

      {/* "Pendente" sozinho não diz nada a quem pediu: esta frase é a resposta
          ao "e agora, o que falta?". */}
      <div
        className="bg-muted/40 mb-6 space-y-3 rounded-lg border px-4 py-3 text-sm"
        data-tour="o-que-acontece"
      >
        <p>{oQueAconteceAgora(solicitacao.status, solicitacao)}</p>
        {podeConfirmar ? <ConfirmarRecebimento solicitacaoId={solicitacao.id} /> : null}
      </div>

      <DetalheDaSolicitacao
        solicitacao={solicitacao}
        verDadosSensiveis={pode(usuario.perfil, 'cliente.verDadosSensiveis')}
      />
    </>
  )
}
