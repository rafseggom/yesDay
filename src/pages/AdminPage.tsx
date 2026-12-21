import type { Session } from '@supabase/supabase-js'
import { LoaderCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { weddingConfig } from '@/config/weddingConfig'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { supabase } from '@/lib/supabase'
import { AdminLogin } from '@/components/admin/AdminLogin'
import { AdminShell } from '@/components/admin/AdminShell'

const { admin, common, site } = weddingConfig

export function AdminPage() {
  useDocumentMeta({ title: `${admin.appName} · ${site.name}` })

  const navigate = useNavigate()
  const [session, setSession] = useState<Session | null>(null)
  const [checking, setChecking] = useState(() => Boolean(supabase))

  useEffect(() => {
    if (!supabase) return

    let active = true
    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return
      setSession(data.session)
      setChecking(false)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return
      setSession(nextSession)
      setChecking(false)
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  function handleSignOut() {
    // Al cerrar sesion se vuelve a la web publica (el acceso al panel es privado).
    if (!supabase) {
      navigate('/', { replace: true })
      return
    }
    void supabase.auth.signOut().finally(() => navigate('/', { replace: true }))
  }

  return (
    <div className="flex min-h-dvh flex-1 flex-col bg-bg text-ink">
      {!supabase ? (
        <AdminLogin />
      ) : checking ? (
        <main className="flex flex-1 items-center justify-center px-5 py-12">
          <p
            role="status"
            className="flex items-center gap-2.5 text-sm text-ink-soft"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden />
            {common.loading}
          </p>
        </main>
      ) : session ? (
        <AdminShell session={session} onSignOut={handleSignOut} />
      ) : (
        <AdminLogin />
      )}
    </div>
  )
}
