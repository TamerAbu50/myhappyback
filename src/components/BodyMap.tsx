import type { KeyboardEvent } from 'react'

/** Rücken von hinten. Links im Bild ist deine linke Seite. Zonen = BODY_AREAS. */
const ZONES: { id: string; d: string }[] = [
  { id: 'Nacken', d: 'M89 50h22v20H89z' },
  { id: 'Schulter links', d: 'M34 86c4-12 20-16 50-14v18c-22 0-36 2-50 6z' },
  { id: 'Schulter rechts', d: 'M166 86c-4-12-20-16-50-14v18c22 0 36 2 50 6z' },
  { id: 'Rippen links', d: 'M46 104c8-4 16-6 24-6v68c-8 0-15-2-21-6-3-18-4-38-3-56z' },
  { id: 'Rippen rechts', d: 'M154 104c-8-4-16-6-24-6v68c8 0 15-2 21-6 3-18 4-38 3-56z' },
  { id: 'BWS links', d: 'M74 94h23v58H74z' },
  { id: 'BWS rechts', d: 'M103 94h23v58h-23z' },
  { id: 'Übergang BWS/LWS links', d: 'M74 156h23v28H74z' },
  { id: 'Übergang BWS/LWS rechts', d: 'M103 156h23v28h-23z' },
  { id: 'LWS', d: 'M78 188h44v38H78z' },
  { id: 'Becken/Hüfte', d: 'M58 238c14-6 70-6 84 0l6 24H52z' },
]

export function BodyMap({ value, onToggle }: { value: string[]; onToggle: (area: string) => void }) {
  const key = (e: KeyboardEvent, id: string) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onToggle(id) }
  }
  return (
    <div className="bodymap">
      <svg viewBox="0 0 200 280" role="group" aria-label="Schmerzbereiche, Rücken von hinten gesehen">
        <circle className="body" cx="100" cy="28" r="18" />
        <path className="body" d="M88 48h24l2 16c16 4 38 6 48 18 4 10-4 22-8 30-4 28-8 56-14 84 8 24 12 48 10 74H50c-2-26 2-50 10-74-6-28-10-56-14-84-4-8-12-20-8-30 10-12 32-14 48-18z" />
        <path className="spine" d="M100 48v220" />
        {ZONES.map((z) => {
          const on = value.includes(z.id)
          return (
            <path key={z.id} d={z.d} className="zone" role="button" tabIndex={0} aria-pressed={on} aria-label={z.id}
              onClick={() => { onToggle(z.id); navigator.vibrate?.(8) }} onKeyDown={(e) => key(e, z.id)}>
              <title>{z.id}</title>
            </path>
          )
        })}
        <text x="14" y="120">L</text>
        <text x="180" y="120">R</text>
      </svg>
      <p className="bodymap__picked">{value.length ? value.join(' · ') : 'Tippe auf die Stellen, die weh tun.'}</p>
    </div>
  )
}
