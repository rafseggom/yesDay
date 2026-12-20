import { ArrowLeft, Eye, EyeOff, LoaderCircle, LockKeyhole } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { weddingConfig } from '@/config/weddingConfig'
import { cn } from '@/lib/cn'
import { supabase } from '@/lib/supabase'

const { admin, site } = weddingConfig

const iconButtonClass =
  'absolute right-2 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-surface-muted hover:text-ink'

interface AuthErrorLike {
  status?: number
  code?: string
  message: string
}

/**
 * Traduce el error de Supabase Auth a un mensaje util. Un 422 no significa
 * contrasena incorrecta (eso es 400 invalid_credentials): suele indicar que el
 * proveedor Email esta desactivado, que el correo no tiene formato valido o
 * que la cuenta esta bloqueada.
 */
function resolveLoginError(error: AuthErrorLike): string {
  const errors = admin.login.errors
  const code = error.code ?? ''
  const message = error.message.toLowerCase()

  if (code === 'email_provider_disabled' || message.includes('email logins are disabled')) {
    return errors.emailProviderDisabled
  }
  if (code === 'email_not_confirmed' || message.includes('email not confirmed')) {
    return errors.emailNotConfirmed
  }
  if (code === 'user_banned' || message.includes('banned')) return errors.userBanned
  if (
    code === 'over_request_rate_limit' ||
    error.status === 429 ||
    message.includes('rate limit')
  ) {
    return errors.rateLimited
  }
  if (code === 'weak_password' || message.includes('weak')) return errors.weakPassword
  if (code === 'validation_failed' || error.status === 422) {
    if (
      message.includes('email') &&
      (message.includes('invalid') || message.includes('validate'))
    ) {
      return errors.invalidEmail
    }
    return errors.unprocessable
  }
  if (
    code === 'invalid_credentials' ||
    error.status === 400 ||
    message.includes('invalid login credentials')
  ) {
    return errors.invalidCredentials
  }
  return errors.generic
}

export function AdminLogin() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    setError(null)

    if (!supabase) {
      setError(admin.login.errors.notConfigured)
      return
    }

    setSubmitting(true)
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })

      if (signInError) {
        setError(resolveLoginError(signInError))
      }
    } catch {
      setError(admin.login.errors.generic)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="flex flex-1 items-center justify-center px-5 py-12">
      <div className="w-full max-w-md">
        <div className="card p-6 sm:p-8">
          <div className="flex flex-col items-center text-center">
            <img
              src="/favicon.svg"
              alt=""
              width={48}
              height={48}
              className="size-12 rounded-[0.95rem] shadow-soft"
            />
            <p className="eyebrow mt-4 justify-center">
              {site.name} · {admin.header.badge}
            </p>
            <h1 className="mt-3 font-display text-3xl font-medium leading-tight sm:text-4xl">
              {admin.login.title}
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-ink-soft">
              {admin.login.description}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-6">
            <div>
              <label htmlFor="admin-email" className="field-label">
                {admin.login.emailLabel}
              </label>
              <input
                id="admin-email"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                required
                placeholder={admin.login.emailPlaceholder}
                className="field-input"
                value={email}
                disabled={submitting}
                onChange={(event) => {
                  setEmail(event.target.value)
                  setError(null)
                }}
              />
            </div>

            <div className="mt-4">
              <label htmlFor="admin-password" className="field-label">
                {admin.login.passwordLabel}
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  placeholder={admin.login.passwordPlaceholder}
                  className="field-input pr-12"
                  value={password}
                  disabled={submitting}
                  onChange={(event) => {
                    setPassword(event.target.value)
                    setError(null)
                  }}
                />
                <button
                  type="button"
                  className={iconButtonClass}
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={
                    showPassword ? admin.login.hidePasswordLabel : admin.login.showPasswordLabel
                  }
                  title={
                    showPassword ? admin.login.hidePasswordLabel : admin.login.showPasswordLabel
                  }
                >
                  {showPassword ? (
                    <EyeOff className="size-4" aria-hidden />
                  ) : (
                    <Eye className="size-4" aria-hidden />
                  )}
                </button>
              </div>
            </div>

            {error ? (
              <p
                role="alert"
                className="mt-4 rounded-field border border-danger/25 bg-danger-soft px-4 py-3 text-sm leading-relaxed text-danger"
              >
                {error}
              </p>
            ) : null}

            <button
              type="submit"
              className={cn('btn btn-primary mt-6 min-h-12 w-full', submitting && 'cursor-wait')}
              disabled={submitting}
            >
              {submitting ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden />
              ) : (
                <LockKeyhole className="size-4" aria-hidden />
              )}
              {submitting ? admin.login.submittingLabel : admin.login.submitLabel}
            </button>
          </form>
        </div>

        <div className="mt-5 text-center">
          <Link to="/" className="btn btn-ghost min-h-10 text-xs">
            <ArrowLeft className="size-4" aria-hidden />
            {admin.login.backToSiteLabel}
          </Link>
        </div>
      </div>
    </main>
  )
}
