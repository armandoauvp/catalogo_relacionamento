import { EsqueletoDeCabecalho } from '@/components/esqueletos'
import { Skeleton } from '@/components/ui/skeleton'

export default function Carregando() {
  return (
    <>
      <EsqueletoDeCabecalho />
      <div className="mb-4 flex gap-2">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-8 w-28 rounded-full" />
        ))}
      </div>
      <Skeleton className="mb-4 h-5 w-40" />
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="rounded-lg border">
            <div className="space-y-2 border-b p-4">
              <Skeleton className="h-4 w-72 max-w-full" />
              <Skeleton className="h-3 w-40 max-w-full" />
            </div>
            {Array.from({ length: 2 }).map((_, j) => (
              <div key={j} className="flex items-center justify-between gap-3 border-b p-4">
                <Skeleton className="h-4 w-56 max-w-full" />
                <Skeleton className="h-9 w-48" />
                <Skeleton className="h-9 w-28" />
              </div>
            ))}
            <div className="flex justify-end gap-2 p-3">
              <Skeleton className="h-9 w-32" />
            </div>
          </div>
        ))}
      </div>
    </>
  )
}
