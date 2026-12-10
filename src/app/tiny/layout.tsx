import { Suspense } from 'react'
import { contasLigadas } from '@/lib/env'
import { usuarioAtual } from '@/lib/auth-guards'
import { AbasDoTiny } from './abas'

export default async function TinyLayout({ children }: { children: React.ReactNode }) {
  // As abas mostram só o que o perfil abre; a guarda de cada página continua valendo.
  const perfil = (await usuarioAtual())?.perfil ?? null
  return (
    <>
      {/* As abas leem a conta da URL; sem o Suspense, a página inteira esperaria por elas. */}
      <Suspense fallback={<div className="mb-8 h-[41px] border-b" />}>
        <AbasDoTiny ligadas={contasLigadas()} perfil={perfil} />
      </Suspense>
      {children}
    </>
  )
}
