import { useState, type KeyboardEvent, type PointerEvent } from 'react'

export interface Point { date: string; value?: number; trained?: boolean }

const W = 340, H = 150, L = 58, R = 10, T = 10, B = 24

/**
 * Eine Linie, eine Achse. Lücken bleiben Lücken (keine erfundenen Werte).
 * Trainingstage als Striche unter der Achse. Antippen oder Pfeiltasten zeigen den Wert.
 */
export function TrendChart({ points, min, max, ticks, color, invert, label, format }: {
  points: Point[]
  min: number
  max: number
  ticks: { v: number; t: string }[]
  color: string
  /** true: kleiner Wert oben (Befinden 1 = gut). */
  invert?: boolean
  label: string
  format: (v: number) => string
}) {
  const [hi, setHi] = useState<number>()
  const n = points.length
  const x = (i: number) => L + (n <= 1 ? 0 : (i / (n - 1)) * (W - L - R))
  const y = (v: number) => {
    const p = (v - min) / (max - min)
    return T + (invert ? p : 1 - p) * (H - T - B)
  }
  const segs: string[] = []
  let cur = ''
  points.forEach((p, i) => {
    if (p.value == null) { if (cur) segs.push(cur); cur = ''; return }
    cur += `${cur ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`
  })
  if (cur) segs.push(cur)
  const solo = points.map((p, i) => ({ p, i })).filter(({ p, i }) => p.value != null && points[i - 1]?.value == null && points[i + 1]?.value == null)

  const pick = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const px = ((e.clientX - r.left) / r.width) * W
    setHi(Math.max(0, Math.min(n - 1, Math.round(((px - L) / (W - L - R)) * (n - 1)))))
  }
  const keys = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft') setHi((h) => Math.max(0, (h ?? n) - 1))
    if (e.key === 'ArrowRight') setHi((h) => Math.min(n - 1, (h ?? -1) + 1))
  }
  const h = hi != null ? points[hi] : undefined
  const fmtDate = (d: string) => new Date(d + 'T12:00').toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'short' })

  return (
    <div style={{ position: 'relative' }}>
      <svg className="chart" viewBox={`0 0 ${W} ${H + 12}`} role="img" aria-label={label} tabIndex={0}
        onPointerMove={pick} onPointerDown={pick} onPointerLeave={() => setHi(undefined)} onKeyDown={keys} onBlur={() => setHi(undefined)}
        style={{ touchAction: 'pan-y' }}>
        {ticks.map((t) => (
          <g key={t.v}>
            <line className="chart__grid" x1={L} x2={W - R} y1={y(t.v)} y2={y(t.v)} />
            <text x={L - 8} y={y(t.v) + 4} textAnchor="end">{t.t}</text>
          </g>
        ))}
        {segs.map((d, i) => <path key={i} className="chart__line" style={{ color }} d={d} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />)}
        {solo.map(({ p, i }) => <circle key={i} cx={x(i)} cy={y(p.value!)} r="3" fill={color} />)}
        {points.map((p, i) => p.trained && <rect key={i} x={x(i) - 1.5} y={H - B + 8} width="3" height="8" rx="1.5" fill="var(--action)" />)}
        <text x={L} y={H + 10}>{points[0] && fmtDate(points[0].date)}</text>
        <text x={W - R} y={H + 10} textAnchor="end">heute</text>
        {h && (
          <g>
            <line x1={x(hi!)} x2={x(hi!)} y1={T} y2={H - B} stroke="var(--ink-3)" strokeWidth="1" />
            {h.value != null && <circle cx={x(hi!)} cy={y(h.value)} r="5" fill={color} stroke="var(--surface-solid)" strokeWidth="2" />}
          </g>
        )}
      </svg>
      {h && (
        <div role="status" style={{
          position: 'absolute', top: -6, left: `${(x(hi!) / W) * 100}%`, transform: `translateX(${hi! > n / 2 ? '-105%' : '5%'})`,
          background: 'var(--surface-solid)', boxShadow: 'var(--shadow-lg)', borderRadius: 12, padding: '6px 10px', fontSize: 13, whiteSpace: 'nowrap', pointerEvents: 'none',
        }}>
          <b style={{ fontSize: 15 }}>{h.value != null ? format(h.value) : 'kein Eintrag'}</b>
          <div style={{ color: 'var(--ink-2)' }}>{fmtDate(h.date)}{h.trained ? ' · Training' : ''}</div>
        </div>
      )}
    </div>
  )
}
