import { Skeleton } from '@/components/ui/skeleton'
import { nuvemshopConfigurado } from '@/lib/env'
import { cn } from '@/lib/utils'

/**
 * Esqueleto da Iniciativa do Livro, nas medidas do conteúdo real, medidas no
 * navegador em 1280 px e em 375 px: cabeçalho, aviso da loja (enquanto ela não
 * está ligada), seletor, números e os dois blocos. A faixa de alerta depende
 * do estoque e não entra: ela fica abaixo do seletor, que já ocupa a dobra.
 */
export default function Carregando() {
  return (
    <>
      <Skeleton className="mb-8 h-[144px] rounded-lg sm:h-[88px]" />
      {!nuvemshopConfigurado ? <Skeleton className="mb-6 h-[84px] rounded-lg sm:h-[44px]" /> : null}
      <Skeleton className="mb-6 h-[202px] rounded-lg sm:h-[66px]" />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* No celular o primeiro, em destaque, é mais alto. */}
        {[134, 130, 130, 130].map((altura, i) => (
          <Skeleton
            key={i}
            className={cn('rounded-lg sm:h-[150px]', altura === 134 ? 'h-[134px]' : 'h-[130px]')}
          />
        ))}
      </div>
      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-[400px] rounded-lg lg:h-[386px]" />
        <Skeleton className="h-[386px] rounded-lg" />
      </div>
    </>
  )
}
