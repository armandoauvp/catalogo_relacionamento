import { PackageCheck } from 'lucide-react'
import { exigirPermissao } from '@/lib/auth-guards'
import { chegaSemConferirSku } from '@/lib/permissions'
import { diasDesde, itensACaminho, type SituacaoNoPedido } from '@/lib/expedicao'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { CabecalhoDaPagina, EstadoVazio } from '@/components/pagina'
import { Chegou } from './chegou'

/**
 * Recebimento: o que o Financeiro comprou e ainda não chegou, um item por
 * linha, com o "Chegou".
 *
 * Mora no Tiny, e não na Expedição, porque é a entrada no estoque de lá: o
 * "Chegou" confere o SKU no Tiny e lança a entrada. A Expedição fica só com o
 * que está pronto para separar (João e Murilo, 10/12/2026). Quem confirma
 * chegada sem operar o Tiny, como o Admin de Relacionamento, vê só esta aba.
 */
export default async function RecebimentoPage() {
  const usuario = await exigirPermissao('expedicao.receberItem')
  const semConferirSku = chegaSemConferirSku(usuario.email)
  const aCaminho = await itensACaminho()
  const agora = new Date()

  return (
    <>
      <CabecalhoDaPagina
        titulo="Recebimento"
        descricao="Cada item que o Financeiro comprou e ainda não chegou. Com o item na mão e conferido, clique em Chegou: ele entra no estoque do Tiny e, quando chega o último item do pedido, o pedido vai para a Expedição."
      />

      {aCaminho.length === 0 ? (
        <EstadoVazio
          titulo="Nada a caminho"
          descricao="Os itens aparecem aqui quando o Financeiro marca a compra. O de estoque não passa por aqui: já está na prateleira."
        />
      ) : (
        <>
          <p className="text-muted-foreground mb-4 flex items-center gap-2 text-sm">
            <PackageCheck className="size-4" aria-hidden="true" />
            <span className="tabular-nums">
              {aCaminho.length} {aCaminho.length === 1 ? 'item a caminho' : 'itens a caminho'}
            </span>
          </p>
          <Card className="divide-y" data-tour="recebimento">
            {aCaminho.map((item) => {
              const dias = diasDesde(item.compradoEm, agora)
              return (
                // O lado direito não quebra: com um nome longo, o "Chegou"
                // ficava solto embaixo, fora do alinhamento das outras.
                <div
                  key={item.id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 sm:flex-1">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                      <span>
                        <span className="tabular-nums">{item.quantidade}×</span> {item.produto}
                      </span>
                      {item.externo ? <Badge variant="muted">fora do catálogo</Badge> : null}
                      {item.teste ? <Badge variant="warning">teste</Badge> : null}
                    </p>
                    <p className="text-muted-foreground mt-0.5 text-sm">
                      <span className="tabular-nums">{item.codigo}</span> · para {item.destinatario}
                      , {item.cidade}/{item.uf}
                    </p>
                    {item.junto.length ? (
                      <p className="text-muted-foreground mt-0.5 text-xs">
                        Junto no pedido:{' '}
                        {item.junto
                          .map(
                            (j) => `${j.quantidade}× ${j.produto} (${ROTULO_DO_JUNTO[j.situacao]})`,
                          )
                          .join(', ')}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="text-muted-foreground text-xs whitespace-nowrap">
                      {dias === 0
                        ? 'Comprado hoje'
                        : `Comprado há ${dias} ${dias === 1 ? 'dia' : 'dias'}`}
                    </span>
                    <Chegou codigo={item.codigo} item={item} semConferirSku={semConferirSku} />
                  </div>
                </div>
              )
            })}
          </Card>
        </>
      )}
    </>
  )
}

const ROTULO_DO_JUNTO: Record<SituacaoNoPedido, string> = {
  estoque: 'do estoque',
  chegou: 'já chegou',
  'a caminho': 'também a caminho',
}
