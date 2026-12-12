import type { Mood } from '../db/types'

/** Gezeichnete Gesichter für die vier Stufen. Mund-Kurven von lächelnd bis traurig. */
const MOUTH: Record<Mood, string> = {
  1: 'M15 27c2.6 3.6 7.4 3.6 10 0',
  2: 'M15.5 27.5c2.4 1.6 6.6 1.6 9 0',
  3: 'M15.5 28h9',
  4: 'M15 30c2.6-3.4 7.4-3.4 10 0',
}

export function Face({ mood }: { mood: Mood }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true">
      <circle className="face-bg" cx="20" cy="20" r="19" />
      <g className="face-ink" fill="none" strokeWidth="2.2" strokeLinecap="round">
        <path d="M14.5 16.5v1.6M25.5 16.5v1.6" />
        {mood === 4 && <path d="M12.5 13.5l3.5-1.2M27.5 13.5 24 12.3" />}
        <path d={MOUTH[mood]} />
      </g>
    </svg>
  )
}

export const MOOD_LABEL: Record<Mood, string> = { 1: 'Gut', 2: 'Okay', 3: 'Mäßig', 4: 'Schlecht' }
export const MOODS: Mood[] = [1, 2, 3, 4]
