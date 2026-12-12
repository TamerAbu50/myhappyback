import type { CSSProperties, ReactNode } from 'react'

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

const R = 46
const C = 2 * Math.PI * R

/**
 * Umlaufbahn um den Orb: ein Lichtpunkt kreist einmal über die ganze Dauer und zieht
 * eine Lichtspur hinter sich her. Punkte auf der Bahn markieren die Atemzüge.
 * Läuft per CSS, damit die Bewegung weich ist; `runKey` startet sie neu.
 */
export function Orbit({ duration, paused, ticks = 0, lit = 0, warm, runKey, children }: {
  duration: number
  paused?: boolean
  ticks?: number
  lit?: number
  warm?: boolean
  runKey: string
  children: ReactNode
}) {
  const cls = ['orbit', warm && 'orbit--warm', paused && 'orbit--paused'].filter(Boolean).join(' ')
  return (
    <div className={cls} style={{ '--dur': `${duration}s`, '--c': C } as CSSProperties}>
      <svg viewBox="0 0 100 100" className="orbit__svg" aria-hidden="true">
        <defs>
          <linearGradient id="orbit-cool" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffffff" /><stop offset="0.5" stopColor="#dccbff" /><stop offset="1" stopColor="#f6a8d2" />
          </linearGradient>
          <linearGradient id="orbit-warm" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff3ea" /><stop offset="1" stopColor="#ffab8a" />
          </linearGradient>
        </defs>
        <circle className="orbit__track" cx="50" cy="50" r={R} />
        <circle key={`a${runKey}`} className="orbit__arc" cx="50" cy="50" r={R} stroke={`url(#orbit-${warm ? 'warm' : 'cool'})`} transform="rotate(-90 50 50)" />
        {Array.from({ length: ticks }, (_, i) => {
          const a = ((i + 1) / ticks) * 2 * Math.PI
          return <circle key={i} className={`orbit__tick${i < lit ? ' orbit__tick--on' : ''}`} cx={50 + R * Math.sin(a)} cy={50 - R * Math.cos(a)} r="1.3" />
        })}
      </svg>
      <div key={`c${runKey}`} className="orbit__comet" aria-hidden="true"><i /></div>
      {children}
    </div>
  )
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
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="0.55" stopColor="#d2bcff" />
            <stop offset="1" stopColor="#f4a0c8" />
          </linearGradient>
        </defs>
        <circle className="ring__track" cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} />
        {p > 0 && (
          <circle className="ring__fill" style={{ filter: 'drop-shadow(0 0 6px rgba(220, 200, 255, 0.75))' }} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={`url(#${id})`} strokeWidth={stroke}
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
