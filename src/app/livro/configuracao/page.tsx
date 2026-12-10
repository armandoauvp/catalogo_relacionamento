import Link from 'next/link'
import type { Route } from 'next'
import { ArrowLeft, ExternalLink } from 'lucide-react'
import { exigirPermissao } from '@/lib/auth-guards'
import { formatarISO } from '@/lib/datas'
import { configuracaoDoLivro } from '@/lib/livro/sincronizacao'
import { CabecalhoDaPagina } from '@/components/pagina'
import { Button } from '@/components/ui/button'
import { FormularioDaConfiguracao } from './formulario'

/** O que a Iniciativa do Livro é hoje: produto, regra da doação, alerta e página pública. */
export default async function ConfiguracaoDoLivroPage() {
  await exigirPermissao('livro.gerenciar')
  const config = await configuracaoDoLivro()

  return (
    <div className="max-w-3xl">
      <CabecalhoDaPagina
        titulo="Configuração do livro"
        descricao="Vale para o painel, os avisos e a página pública."
        acoes={
          <>
            <Button asChild variant="ghost">
              <Link href={'/livro' as Route}>
                <ArrowLeft aria-hidden="true" />
                Iniciativa do Livro
              </Link>
            </Button>
            {config.publicoLigado ? (
              <Button asChild variant="outline">
                <Link href={'/publico/livro' as Route} target="_blank">
                  <ExternalLink aria-hidden="true" />
                  Ver a página pública
                </Link>
              </Button>
            ) : null}
          </>
        }
      />
      <FormularioDaConfiguracao
        atual={{
          produtosDaLoja: config.produtosDaLoja.join(', '),
          nome: config.nome,
          doacoesPorVenda: config.doacoesPorVenda,
          estoqueCobreDoacao: config.estoqueCobreDoacao,
          limiteDeAlerta: config.limiteDeAlerta,
          vendasDesde: config.vendasDesde ? formatarISO(config.vendasDesde) : '',
          publicoLigado: config.publicoLigado,
          textoPublico: config.textoPublico ?? '',
        }}
      />
    </div>
  )
}
