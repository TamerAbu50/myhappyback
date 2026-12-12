import { useState, type ReactNode } from 'react'
import { db } from '../db/db'
import type { Mood } from '../db/types'
import { isoDate } from '../lib/dates'
import { useDiaryEntry } from '../lib/hooks'
import { Face, MOOD_LABEL, MOODS } from './Face'

const THANKS: Record<Mood, string[]> = {
  1: ['Schön zu hören.', 'Das freut mich.', 'Wunderbar, halt das fest.'],
  2: ['Danke dir, ist notiert.', 'Okay ist ein guter Tag.', 'Notiert.'],
  3: ['Danke für deine Ehrlichkeit.', 'Notiert. Sei heute sanft zu dir.', 'Danke, ist festgehalten.'],
  4: ['Das tut mir leid. Sei heute sanft zu dir.', 'Danke, dass du es festhältst. Schonen ist heute erlaubt.', 'Notiert. Ein Schmerztag bricht keine Serie.'],
}

/** Die 4-Stufen-Abfrage. Speichert sofort beim Antippen, mit Rückmeldung. */
export function MoodPicker({ date = isoDate(), onPick, value, title, extra }: {
  date?: string
  /** Statt ins Tagebuch zu schreiben (z. B. „nach dem Training“). */
  onPick?: (m: Mood) => void
  value?: Mood
  /** Überschrift der Karte; nach dem Antippen steht dort die Rückmeldung. */
  title: string
  /** Kleiner Link rechts in der Kopfzeile. */
  extra?: ReactNode
}) {
  const entry = useDiaryEntry(date)
  const [tapped, setTapped] = useState<{ m: Mood; n: number }>()
  const current = onPick ? value : entry?.mood
  const pick = async (mood: Mood) => {
    setTapped((t) => ({ m: mood, n: (t?.n ?? 0) + 1 }))
    navigator.vibrate?.(mood === 1 ? [8, 40, 8] : 10)
    if (onPick) return onPick(mood)
    const prev = await db.diary.get(date)
    await db.diary.put({ areas: [], tags: [], note: '', ...prev, date, mood, updatedAt: Date.now() })
  }
  const line = tapped && THANKS[tapped.m][tapped.n % THANKS[tapped.m].length]
  return (
    <div>
      <div className="cardhead">
        <h2 key={tapped?.n ?? 0} className="section__head section__head--big" role="status">{line ?? title}</h2>
        {extra}
      </div>
      <div className="moods" role="group" aria-label={title}>
        {MOODS.map((m) => (
          <button key={m} className="mood" data-m={m} aria-pressed={current === m} onClick={() => pick(m)}>
            <span className="mood__ball">
              <Face mood={m} />
              {tapped?.m === m && <span key={tapped.n} className="mood__ripple" />}
            </span>
            {MOOD_LABEL[m]}
          </button>
        ))}
      </div>
    </div>
  )
}
