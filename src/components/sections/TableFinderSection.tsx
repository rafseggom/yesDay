import { Armchair, LoaderCircle, Search } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { weddingConfig } from '@/config/weddingConfig'
import { SECTION_IDS } from '@/lib/sections'
import { Reveal } from '@/components/ui/Reveal'
import { SectionHeading } from '@/components/ui/SectionHeading'

const { tableFinder: copy } = weddingConfig

type FinderStatus = 'idle' | 'searching' | 'done' | 'error'

interface TableMatch {
  guest_name: string
  table_name: string
  table_shape: string
}

function shapeLabel(shape: string): string {
  return shape === 'rectangular' ? copy.shapeRectangular : copy.shapeRound
}

/**
 * Buscador publico de mesa. Solo se muestra con table_finder_enabled activo y
 * delega en la funcion RPC find_guest_table (SECURITY DEFINER, maximo 5
 * coincidencias de invitados confirmados con mesa).
 */
export function TableFinderSection() {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<FinderStatus>('idle')
  const [matches, setMatches] = useState<TableMatch[]>([])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = query.trim()
    if (!trimmed || status === 'searching') return

    setStatus('searching')
    setMatches([])

    try {
      const { supabase } = await import('@/lib/supabase')
      if (!supabase) throw new Error('not_configured')
      const { data, error } = await supabase.rpc('find_guest_table', { p_query: trimmed })
      if (error) throw error
      setMatches((data ?? []) as TableMatch[])
      setStatus('done')
    } catch {
      setStatus('error')
    }
  }

  return (
    <section
      id={SECTION_IDS.tableFinder}
      aria-labelledby="table-finder-title"
      className="section"
    >
      <div className="container-page">
        <SectionHeading
          titleId="table-finder-title"
          eyebrow={copy.section.eyebrow}
          title={copy.section.title}
          description={copy.section.description}
        />

        <Reveal className="mx-auto mt-9 max-w-xl sm:mt-10">
          <div className="card p-5 sm:p-7">
            <form onSubmit={handleSubmit}>
              <label htmlFor="table-finder-query" className="field-label">
                {copy.inputLabel}
              </label>
              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-ink-faint"
                    aria-hidden
                  />
                  <input
                    id="table-finder-query"
                    name="query"
                    type="text"
                    inputMode="search"
                    autoComplete="off"
                    enterKeyHint="search"
                    required
                    placeholder={copy.inputPlaceholder}
                    className="field-input pl-10"
                    value={query}
                    aria-describedby="table-finder-hint"
                    onChange={(event) => {
                      setQuery(event.target.value)
                      if (status === 'done' || status === 'error') setStatus('idle')
                    }}
                  />
                </div>
                <button
                  type="submit"
                  className="btn btn-primary min-h-12 shrink-0 px-6"
                  disabled={status === 'searching'}
                >
                  {status === 'searching' ? (
                    <LoaderCircle className="size-4 animate-spin" aria-hidden />
                  ) : (
                    <Armchair className="size-4" aria-hidden />
                  )}
                  {status === 'searching' ? copy.searchingLabel : copy.submitLabel}
                </button>
              </div>
              <p id="table-finder-hint" className="field-hint">
                {copy.hint}
              </p>
            </form>

            {status === 'error' ? (
              <p
                role="alert"
                className="mt-5 rounded-field border border-danger/25 bg-danger-soft px-4 py-3 text-sm leading-relaxed text-danger"
              >
                {copy.errorMessage}
              </p>
            ) : null}

            {status === 'done' && matches.length === 0 ? (
              <div
                role="status"
                className="mt-6 rounded-field border border-dashed border-line-strong bg-bg/60 px-5 py-6 text-center"
              >
                <h3 className="font-display text-2xl font-medium text-ink">
                  {copy.notFoundTitle}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
                  {copy.notFoundMessage}
                </p>
              </div>
            ) : null}

            {status === 'done' && matches.length > 0 ? (
              <div role="status" aria-live="polite" className="mt-6">
                {matches.length === 1 ? (
                  <p className="text-center text-xs font-medium uppercase tracking-[0.2em] text-accent">
                    {copy.foundLabel}
                  </p>
                ) : (
                  <p className="text-center text-sm leading-relaxed text-ink-soft">
                    {copy.multipleHint}
                  </p>
                )}

                <ul className="mt-3 space-y-3">
                  {matches.map((match, index) => (
                    <li
                      key={`${match.guest_name}-${index}`}
                      className="rounded-card border border-accent/30 bg-accent-soft/60 px-5 py-5 text-center sm:px-7"
                    >
                      <p className="text-xs font-medium uppercase tracking-[0.16em] text-ink-soft">
                        {match.guest_name}
                      </p>
                      <p className="mt-2.5 text-sm text-ink-soft">{copy.tableLabel}</p>
                      <p className="font-display text-4xl font-medium leading-tight text-ink sm:text-5xl">
                        {match.table_name}
                      </p>
                      <p className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-surface/80 px-3 py-1 text-xs text-ink-soft">
                        <Armchair className="size-3.5 text-accent-strong" aria-hidden />
                        {shapeLabel(match.table_shape)}
                      </p>
                    </li>
                  ))}
                </ul>

                <p className="mt-4 text-center text-xs leading-relaxed text-ink-soft">
                  {copy.companionsNote}
                </p>
              </div>
            ) : null}
          </div>
        </Reveal>
      </div>
    </section>
  )
}
