import type { CSSProperties } from 'react'

/** Der leuchtende Atem-Ball. `breath` in Sekunden lässt ihn im Takt atmen. */
export function Orb({ size = 220, breath, paused, mint, className = '' }: {
  size?: number
  breath?: number
  paused?: boolean
  mint?: boolean
  className?: string
}) {
  const cls = ['orb', mint && 'orb--mint', breath && 'orb--breathe', paused && 'orb--paused', className].filter(Boolean).join(' ')
  return <div className={cls} aria-hidden="true" style={{ '--size': `${size}px`, '--breath': breath ? `${breath}s` : undefined } as CSSProperties} />
}

/** Fortschrittsring. Zeigt nur echte Daten (z. B. Trainings dieser Woche). */
export function Ring({ value, max, size = 92, stroke = 11, label, sub }: {
  value: number
  max: number
  size?: number
  stroke?: number
  label?: string
  sub?: string
}) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const p = max > 0 ? Math.min(1, value / max) : 0
  const id = `ring-${size}-${stroke}`
  return (
    <div className="ring" style={{ width: size, height: size }} role="img" aria-label={`${value} von ${max}${sub ? ` ${sub}` : ''}`}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#7ef0c8" />
            <stop offset="1" stopColor="#b9a2ff" />
          </linearGradient>
        </defs>
        <circle className="ring__track" cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} />
        {p > 0 && (
          <circle className="ring__fill" style={{ filter: 'drop-shadow(0 0 6px rgba(126, 240, 200, 0.7))' }} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={`url(#${id})`} strokeWidth={stroke}
            strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - p)} />
        )}
      </svg>
      <div className="ring__label">
        <b>{label ?? `${value}/${max}`}</b>
        {sub && <span>{sub}</span>}
      </div>
    </div>
  )
}
