/**
 * Edge Function reminder-email
 *
 * Envia con Resend el recordatorio de una semana antes a los invitados
 * confirmados que dejaron email. La invoca a diario el workflow
 * .github/workflows/reminder-email.yml (o a mano con { "force": true }).
 *
 * Desplegar sin verificacion JWT de Supabase:
 *   supabase functions deploy reminder-email --no-verify-jwt
 *
 * Secretos necesarios:
 *   CRON_SECRET            mismo valor que el secreto de GitHub Actions
 *   RESEND_API_KEY
 *   REMINDER_FROM_EMAIL    remitente verificado en Resend
 *   SITE_URL               opcional, enlace del email (por defecto el placeholder)
 *
 * La funcion solo envia cuando hoy cae dentro de los 7 dias previos a
 * wedding_config.wedding_date (salvo force = true), marca reminder_sent_at
 * para no repetir y responde 2xx con { sent, failed, skipped? }.
 */
// deno-lint-ignore no-import-prefix -- specifier npm: recomendado en Supabase Edge Functions
import { createClient } from 'npm:@supabase/supabase-js@2'
import { errorResponse, handleOptions, jsonResponse } from '../_shared/http.ts'
import { safeEqualText } from '../_shared/rsvp.ts'

// PLACEHOLDER: manten estos textos alineados con src/config/weddingConfig.ts.
const EMAIL_CONTENT = {
  couple: 'Isabel y Javi',
  subject: 'Ya falta una semana para nuestra boda',
  title: 'Ya queda muy poco',
  paragraphs: [
    'Dentro de una semana nos casamos y nos hace mucha ilusión recordarte que ya nos confirmaste tu asistencia.',
    'Si quieres revisar tus datos, consultar los horarios de los autobuses o proponer canciones para la fiesta, entra en nuestra web cuando quieras.',
  ],
  ctaLabel: 'Ver la web de la boda',
  closing: 'Con todo nuestro cariño,',
  signature: 'Isabel y Javi',
}

const DEFAULT_SITE_URL = 'https://brindis.example.com'
const REMINDER_DAYS_BEFORE = 7
const DAY_MS = 24 * 60 * 60 * 1000
/** Resend permite 2 peticiones por segundo en el plan gratuito. */
const SEND_INTERVAL_MS = 550
const RESEND_URL = 'https://api.resend.com/emails'

interface PendingGuest {
  id: string
  full_name: string
  email: string | null
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function buildHtml(guestName: string, siteUrl: string): string {
  const safeName = escapeHtml(guestName)
  const paragraphs = EMAIL_CONTENT.paragraphs
    .map(
      (paragraph) =>
        `<p style="margin:0 0 16px;font-family:Georgia,'Times New Roman',serif;font-size:17px;line-height:1.6;color:#4b4740;">${escapeHtml(paragraph)}</p>`,
    )
    .join('')

  return `<!doctype html>
<html lang="es">
  <body style="margin:0;padding:32px 16px;background-color:#f5f1ea;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;border-collapse:collapse;background-color:#fffdf9;border:1px solid #e5ded2;border-radius:20px;">
            <tr>
              <td style="padding:40px 32px 32px;text-align:center;">
                <p style="margin:0 0 20px;font-family:Arial,Helvetica,sans-serif;font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#6f7f63;">${escapeHtml(EMAIL_CONTENT.couple)}</p>
                <h1 style="margin:0 0 24px;font-family:Georgia,'Times New Roman',serif;font-size:36px;font-weight:normal;line-height:1.15;color:#2b2a27;">${escapeHtml(EMAIL_CONTENT.title)}</h1>
                <p style="margin:0 0 20px;font-family:Georgia,'Times New Roman',serif;font-size:20px;font-style:italic;color:#6c675f;">Hola, ${safeName}:</p>
                <div style="text-align:left;">${paragraphs}</div>
                <p style="margin:28px 0 0;">
                  <a href="${escapeHtml(siteUrl)}" style="display:inline-block;padding:14px 28px;border-radius:999px;background-color:#6f7f63;color:#fbfaf7;font-family:Arial,Helvetica,sans-serif;font-size:14px;letter-spacing:0.5px;text-decoration:none;">${escapeHtml(EMAIL_CONTENT.ctaLabel)}</a>
                </p>
                <p style="margin:32px 0 0;font-family:Georgia,'Times New Roman',serif;font-size:17px;font-style:italic;line-height:1.6;color:#6c675f;">${escapeHtml(EMAIL_CONTENT.closing)}<br />${escapeHtml(EMAIL_CONTENT.signature)}</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`
}

function buildText(guestName: string, siteUrl: string): string {
  return [
    `Hola, ${guestName}:`,
    '',
    ...EMAIL_CONTENT.paragraphs,
    '',
    `${EMAIL_CONTENT.ctaLabel}: ${siteUrl}`,
    '',
    EMAIL_CONTENT.closing,
    EMAIL_CONTENT.signature,
  ].join('\n')
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

Deno.serve(async (request) => {
  const preflight = handleOptions(request)
  if (preflight) return preflight

  if (request.method !== 'POST') return errorResponse('method_not_allowed', 405)

  const cronSecret = Deno.env.get('CRON_SECRET') ?? ''
  if (!cronSecret) {
    console.error('reminder-email: falta el secreto CRON_SECRET')
    return errorResponse('server_error', 500)
  }
  if (!safeEqualText(request.headers.get('x-cron-secret') ?? '', cronSecret)) {
    return errorResponse('unauthorized', 401)
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? ''
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  const resendKey = Deno.env.get('RESEND_API_KEY') ?? ''
  const from = Deno.env.get('REMINDER_FROM_EMAIL') ?? ''
  const siteUrl = (Deno.env.get('SITE_URL') ?? DEFAULT_SITE_URL).replace(/\/+$/, '')

  if (!supabaseUrl || !serviceRoleKey || !resendKey || !from) {
    console.error(
      'reminder-email: faltan SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, RESEND_API_KEY o REMINDER_FROM_EMAIL',
    )
    return errorResponse('server_error', 500)
  }

  let force = false
  const rawBody = await request.text()
  if (rawBody.trim().length > 0) {
    try {
      const parsed: unknown = JSON.parse(rawBody)
      force = Boolean(parsed && typeof parsed === 'object' && (parsed as { force?: unknown }).force === true)
    } catch {
      return errorResponse('invalid_payload', 400)
    }
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  const { data: config, error: configError } = await admin
    .from('wedding_config')
    .select('wedding_date')
    .eq('id', 1)
    .maybeSingle()

  if (configError || !config) {
    console.error('reminder-email: no se pudo leer wedding_config', configError?.message)
    return errorResponse('server_error', 500)
  }

  const now = Date.now()
  const weddingMs = new Date((config as { wedding_date: string }).wedding_date).getTime()
  const windowStart = weddingMs - REMINDER_DAYS_BEFORE * DAY_MS
  const due = now >= windowStart && now < weddingMs

  if (!force && !due) {
    return jsonResponse({ sent: 0, failed: 0, skipped: 'not_due' })
  }

  const { data: guestData, error: guestsError } = await admin
    .from('guests')
    .select('id, full_name, email')
    .eq('attending', true)
    .not('email', 'is', null)
    .is('reminder_sent_at', null)
    .order('created_at', { ascending: true })

  if (guestsError) {
    console.error('reminder-email: no se pudieron leer los invitados', guestsError.message)
    return errorResponse('server_error', 500)
  }

  const guests = ((guestData ?? []) as PendingGuest[]).filter(
    (guest) => typeof guest.email === 'string' && guest.email.trim().length > 0,
  )

  let sent = 0
  let failed = 0

  for (const guest of guests) {
    const email = (guest.email ?? '').trim()
    let ok = false

    try {
      const response = await fetch(RESEND_URL, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to: [email],
          subject: EMAIL_CONTENT.subject,
          html: buildHtml(guest.full_name, siteUrl),
          text: buildText(guest.full_name, siteUrl),
        }),
        signal: AbortSignal.timeout(15_000),
      })

      ok = response.ok
      if (!ok) console.error(`reminder-email: Resend respondio ${response.status}`)
    } catch (error) {
      console.error('reminder-email: fallo de red con Resend', error instanceof Error ? error.message : String(error))
    }

    if (ok) {
      const { error: markError } = await admin
        .from('guests')
        .update({ reminder_sent_at: new Date().toISOString() })
        .eq('id', guest.id)

      if (markError) {
        console.error('reminder-email: enviado pero no marcado', markError.message)
        failed += 1
      } else {
        sent += 1
      }
    } else {
      failed += 1
    }

    if (guest !== guests.at(-1)) await sleep(SEND_INTERVAL_MS)
  }

  if (failed > 0) return jsonResponse({ sent, failed }, 502)
  return jsonResponse({ sent, failed })
})
