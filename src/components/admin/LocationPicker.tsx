import { ExternalLink, LoaderCircle, LocateFixed, MapPin, Search } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { weddingConfig } from '@/config/weddingConfig'
import { cn } from '@/lib/cn'
import {
  currentBrowserLocation,
  hasCoordinates,
  locationText,
  mapsUrlFor,
  normalizeLocation,
  reverseGeocode,
  searchPlaces,
} from '@/lib/places'
import type { BusLocation, PlaceSuggestion } from '@/lib/places'

const copy = weddingConfig.admin.buses.location

interface LocationPickerProps {
  id: string
  label: string
  value: BusLocation
  onChange: (next: BusLocation) => void
  placeholder: string
  disabled?: boolean
}

/**
 * Campo de ubicación con sugerencias gratuitas (Photon/OpenStreetMap),
 * botón "Usar mi ubicación" y enlace a Google Maps cuando hay coordenadas.
 * Si se escribe a mano, guarda el texto sin coordenadas.
 */
export function LocationPicker({
  id,
  label,
  value,
  onChange,
  placeholder,
  disabled = false,
}: LocationPickerProps) {
  const [focused, setFocused] = useState(false)
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([])
  const [searching, setSearching] = useState(false)
  const [searchError, setSearchError] = useState(false)
  const [locating, setLocating] = useState(false)
  const [geoError, setGeoError] = useState(false)
  const [bias, setBias] = useState<{ lat: number; lng: number } | null>(null)
  const listId = useId()
  const wrapperRef = useRef<HTMLDivElement>(null)

  const query = locationText(value)
  const hasSelection = hasCoordinates(value)
  const canSearch = !disabled && !hasSelection && query.trim().length >= 2
  const open = focused && canSearch

  useEffect(() => {
    if (!open) return

    let controller: AbortController | null = null
    const timer = window.setTimeout(() => {
      controller = new AbortController()
      setSearching(true)
      setSearchError(false)
      searchPlaces(query, {
        lat: bias?.lat,
        lng: bias?.lng,
        signal: controller.signal,
      })
        .then((results) => {
          if (controller?.signal.aborted) return
          setSuggestions(results)
          setSearching(false)
        })
        .catch((caught: unknown) => {
          if (caught instanceof DOMException && caught.name === 'AbortError') return
          setSuggestions([])
          setSearching(false)
          setSearchError(true)
        })
    }, 350)

    return () => {
      window.clearTimeout(timer)
      controller?.abort()
    }
  }, [open, query, bias])

  useEffect(() => {
    const handleOutside = (event: Event) => {
      const wrapper = wrapperRef.current
      if (wrapper && event.target instanceof Node && !wrapper.contains(event.target)) {
        setFocused(false)
      }
    }
    document.addEventListener('pointerdown', handleOutside)
    document.addEventListener('focusin', handleOutside)
    return () => {
      document.removeEventListener('pointerdown', handleOutside)
      document.removeEventListener('focusin', handleOutside)
    }
  }, [])

  function selectSuggestion(place: PlaceSuggestion) {
    onChange(normalizeLocation(place))
    setSuggestions([])
    setFocused(false)
    setSearchError(false)
  }

  async function handleUseMyLocation() {
    if (disabled || locating) return
    setLocating(true)
    setGeoError(false)
    try {
      const position = await currentBrowserLocation()
      setBias(position)
      let place: PlaceSuggestion | null = null
      try {
        place = await reverseGeocode(position.lat, position.lng)
      } catch {
        place = null
      }
      if (place) {
        onChange(normalizeLocation(place))
      } else {
        onChange({
          name: `${position.lat.toFixed(5)}, ${position.lng.toFixed(5)}`,
          address: null,
          lat: position.lat,
          lng: position.lng,
        })
      }
      setSuggestions([])
      setFocused(false)
    } catch {
      setGeoError(true)
    } finally {
      setLocating(false)
    }
  }

  return (
    <div ref={wrapperRef} className="relative">
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      <div className="flex gap-2">
        <div className="relative min-w-0 flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-faint"
            aria-hidden
          />
          <input
            id={id}
            type="text"
            role="combobox"
            aria-expanded={open}
            aria-controls={open ? listId : undefined}
            aria-autocomplete="list"
            autoComplete="off"
            placeholder={placeholder}
            className="field-input pl-10"
            value={query}
            disabled={disabled}
            onFocus={() => setFocused(true)}
            onChange={(event) => {
              setGeoError(false)
              setSearchError(false)
              onChange({
                name: event.target.value,
                address: null,
                lat: null,
                lng: null,
              })
              setFocused(true)
            }}
            onKeyDown={(event) => {
              if (event.key === 'Escape') setFocused(false)
            }}
          />
        </div>

        <button
          type="button"
          className="btn btn-secondary min-h-11 shrink-0 gap-1.5 px-3 text-xs"
          onClick={() => void handleUseMyLocation()}
          disabled={disabled || locating}
          title={copy.useMyLocationLabel}
        >
          {locating ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden />
          ) : (
            <LocateFixed className="size-4" aria-hidden />
          )}
          <span className="hidden sm:inline">
            {locating ? copy.locatingLabel : copy.useMyLocationLabel}
          </span>
        </button>
      </div>

      {hasSelection ? (
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-soft">
          <span className="inline-flex items-center gap-1 text-success">
            <MapPin className="size-3.5 shrink-0" aria-hidden />
            {value.lat?.toFixed(5)}, {value.lng?.toFixed(5)}
          </span>
          <a
            href={mapsUrlFor(value)}
            target="_blank"
            rel="noopener noreferrer"
            className="link inline-flex items-center gap-1"
          >
            <ExternalLink className="size-3 shrink-0" aria-hidden />
            {copy.openInMapsLabel}
          </a>
        </div>
      ) : null}

      {open ? (
        <div className="absolute left-0 right-0 z-30 mt-1.5 overflow-hidden rounded-field border border-line bg-surface shadow-card">
          {searching ? (
            <p
              role="status"
              className="flex items-center gap-2 px-4 py-3 text-sm text-ink-soft"
            >
              <LoaderCircle className="size-4 animate-spin" aria-hidden />
              {copy.searchingLabel}
            </p>
          ) : searchError ? (
            <p role="alert" className="px-4 py-3 text-xs leading-relaxed text-danger">
              {copy.searchErrorLabel}
            </p>
          ) : suggestions.length === 0 ? (
            <p className="px-4 py-3 text-xs leading-relaxed text-ink-soft">
              {copy.noResultsLabel}
            </p>
          ) : (
            <ul id={listId} aria-label={copy.suggestionsLabel}>
              {suggestions.map((place) => (
                <li key={place.id} className="border-b border-line last:border-b-0">
                  <button
                    type="button"
                    className={cn(
                      'flex w-full flex-col items-start gap-0.5 px-4 py-2.5 text-left transition-colors hover:bg-accent-soft',
                    )}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => selectSuggestion(place)}
                  >
                    <span className="flex items-center gap-1.5 text-sm font-medium text-ink">
                      <MapPin className="size-3.5 shrink-0 text-gold" aria-hidden />
                      {place.name}
                    </span>
                    {place.address ? (
                      <span className="pl-5 text-xs leading-relaxed text-ink-soft">
                        {place.address}
                      </span>
                    ) : null}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}

      {geoError ? (
        <p role="alert" className="field-hint text-danger">
          {copy.geoErrorLabel}
        </p>
      ) : null}
    </div>
  )
}
