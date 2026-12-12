import { useParams } from 'react-router-dom'
import { db } from '../db/db'
import type { DiaryEntry } from '../db/types'
import { Empty, Group, Page, Row, Section } from '../components/ui'
import { MoodPicker } from '../components/MoodPicker'
import { MOOD_LABEL } from '../components/Face'
import { isoDate } from '../lib/dates'
import { useDiary, useDiaryEntry } from '../lib/hooks'
import { BODY_AREAS, DIARY_TAGS } from '../lib/labels'

const fmt = (d: string) =>
  new Date(d + 'T12:00').toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'short' })

export default function Diary() {
  const { date: param } = useParams()
  const date = param ?? isoDate()
  const isToday = date === isoDate()
  const entry = useDiaryEntry(date)
  const all = useDiary()

  const patch = (p: Partial<DiaryEntry>) => entry && db.diary.update(date, { ...p, updatedAt: Date.now() })
  const toggle = (key: 'areas' | 'tags', v: string) =>
    entry && patch({ [key]: entry[key].includes(v) ? entry[key].filter((x) => x !== v) : [...entry[key], v] })
  const history = (all ?? []).filter((e) => e.date !== date).slice(0, 60)

  return (
    <Page title={isToday ? 'Tagebuch' : fmt(date)} back={isToday ? undefined : '/tagebuch'} sub={!isToday}>
      <Section head={isToday ? 'Wie geht es dir heute?' : 'Wie ging es dir?'} big={isToday}>
        <Group><MoodPicker date={date} /></Group>
      </Section>

      {entry && (
        <>
          <Section head="Schmerz" foot="0 = kein Schmerz, 10 = stärkster vorstellbarer Schmerz">
            <Group>
              <div className="field">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                  <span className="field__label">Stärke</span>
                  <b className="num" style={{ fontSize: 22 }}>{entry.pain ?? '–'}</b>
                </div>
                <input type="range" min={0} max={10} step={1} value={entry.pain ?? 0} aria-label="Schmerzstärke"
                  onChange={(e) => patch({ pain: Number(e.target.value) })} />
              </div>
            </Group>
          </Section>

          <Section head="Wo?">
            <div className="chips">
              {BODY_AREAS.map((a) => <button key={a} className="chip" aria-pressed={entry.areas.includes(a)} onClick={() => toggle('areas', a)}>{a}</button>)}
            </div>
          </Section>

          <Section head="Was war heute?">
            <div className="chips">
              {DIARY_TAGS.map((t) => <button key={t} className="chip" aria-pressed={entry.tags.includes(t)} onClick={() => toggle('tags', t)}>{t}</button>)}
            </div>
          </Section>

          <Section head="Notiz">
            <Group>
              <label className="field">
                <textarea defaultValue={entry.note} key={date} rows={3} placeholder="Was ist dir aufgefallen?"
                  onBlur={(e) => patch({ note: e.target.value })} aria-label="Notiz" />
              </label>
            </Group>
          </Section>
        </>
      )}

      {isToday && (
        <Section head="Verlauf">
          {history.length === 0 ? (
            <Group><Empty icon="diary">Ab morgen siehst du hier deine Einträge.</Empty></Group>
          ) : (
            <Group>
              {history.map((e) => (
                <Row key={e.date} to={`/tagebuch/${e.date}`}
                  leading={<span className="dot" style={{ background: `var(--mood-${e.mood})` }} />}
                  title={fmt(e.date)}
                  sub={[MOOD_LABEL[e.mood], e.pain != null ? `Schmerz ${e.pain}` : '', e.areas.join(', ')].filter(Boolean).join(' · ')} />
              ))}
            </Group>
          )}
        </Section>
      )}
    </Page>
  )
}
