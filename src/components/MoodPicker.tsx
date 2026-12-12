import { db } from '../db/db'
import type { Mood } from '../db/types'
import { isoDate } from '../lib/dates'
import { useDiaryEntry } from '../lib/hooks'
import { Face, MOOD_LABEL, MOODS } from './Face'

/** Die 4-Stufen-Abfrage. Speichert sofort beim Antippen. */
export function MoodPicker({ date = isoDate() }: { date?: string }) {
  const entry = useDiaryEntry(date)
  const pick = async (mood: Mood) => {
    const prev = await db.diary.get(date)
    await db.diary.put({ areas: [], tags: [], note: '', ...prev, date, mood, updatedAt: Date.now() })
    navigator.vibrate?.(10)
  }
  return (
    <div className="moods" role="group" aria-label="Wie geht es dir?">
      {MOODS.map((m) => (
        <button key={m} className="mood" data-m={m} aria-pressed={entry?.mood === m} onClick={() => pick(m)}>
          <Face mood={m} />
          {MOOD_LABEL[m]}
        </button>
      ))}
    </div>
  )
}
