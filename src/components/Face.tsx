import type { Mood } from '../db/types'

/** Gezeichnete Gesichter für die vier Stufen, von lächelnd bis traurig. */
const MOUTH: Record<Mood, string> = {
  1: 'M11.5 23.5c4 5.5 13 5.5 17 0',
  2: 'M12.5 25c3.8 2.6 11.2 2.6 15 0',
  3: 'M13 26h14',
  4: 'M12.5 28.5c3.8-4.6 11.2-4.6 15 0',
}

export function Face({ mood }: { mood: Mood }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true">
      <circle className="face-eye" cx="14" cy="16" r="2" />
      <circle className="face-eye" cx="26" cy="16" r="2" />
      <g className="face-ink" fill="none" strokeWidth="3" strokeLinecap="round">
        {mood === 4 && <path d="M10.5 12l4-1.4M29.5 12l-4-1.4" />}
        <path d={MOUTH[mood]} />
      </g>
    </svg>
  )
}

export const MOOD_LABEL: Record<Mood, string> = { 1: 'Gut', 2: 'Okay', 3: 'Mäßig', 4: 'Schlecht' }
export const MOODS: Mood[] = [1, 2, 3, 4]
