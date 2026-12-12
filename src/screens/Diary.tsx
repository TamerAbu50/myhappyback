import { useLiveQuery } from 'dexie-react-hooks'
import { useParams } from 'react-router-dom'
import { db } from '../db/db'
import type { DiaryEntry } from '../db/types'
import { Card, Group, Page, Row, Section } from '../components/ui'
import { MoodPicker } from '../components/MoodPicker'
import { BodyMap } from '../components/BodyMap'
import { Calendar } from '../components/Calendar'
import { isoDate } from '../lib/dates'
import { useDiary, useDiaryEntry, useSetting } from '../lib/hooks'
import { DIARY_TAGS } from '../lib/labels'
import { apptLabel, useQuestions } from './Appointment'

const fmt = (d: string) =>
  new Date(d + 'T12:00').toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })
const PAIN_WORD = ['kein Schmerz', 'kaum spürbar', 'leicht', 'leicht', 'spürbar', 'deutlich', 'deutlich', 'stark', 'stark', 'sehr stark', 'unerträglich']

export default function Diary() {
  const { date: param } = useParams()
  const date = param ?? isoDate()
  const isToday = date === isoDate()
  const entry = useDiaryEntry(date)
  const all = useDiary()
  const questions = useQuestions()
  const appt = useSetting<string>('appointment')
  const openQ = questions?.filter((q) => !q.done).length ?? 0
  const trained = useLiveQuery(async () => new Set((await db.sessions.toArray()).filter((s) => s.finishedAt).map((s) => s.date)))

  const patch = (p: Partial<DiaryEntry>) => entry && db.diary.update(date, { ...p, updatedAt: Date.now() })
  const toggle = (key: 'areas' | 'tags', v: string) =>
    entry && patch({ [key]: entry[key].includes(v) ? entry[key].filter((x) => x !== v) : [...entry[key], v] })

  return (
    <Page title={isToday ? 'Tagebuch' : fmt(date)} back={isToday ? undefined : '/tagebuch'} sub={!isToday}>
      <Section>
        <Card>
          <MoodPicker date={date} title={isToday ? 'Wie geht es dir heute?' : 'Wie ging es dir?'} />
        </Card>
      </Section>

      {entry ? (
        <>
          <Section>
            <Card>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                <h2 className="section__head section__head--big" style={{ margin: 0 }}>Schmerz</h2>
                <span style={{ textAlign: 'right' }}>
                  {entry.pain != null && <span className="bignum">{entry.pain}</span>}
                  <span style={{ display: 'block', fontSize: 14, color: 'var(--ink-2)' }}>{entry.pain != null ? PAIN_WORD[entry.pain] : 'Regler ziehen zum Eintragen'}</span>
                </span>
              </div>
              <input className="range" type="range" min={0} max={10} step={1} value={entry.pain ?? 0} aria-label="Schmerzstärke von 0 bis 10"
                onChange={(e) => patch({ pain: Number(e.target.value) })} />
              <div className="painscale"><span>0 · kein</span><span>10 · stärkster</span></div>
            </Card>
          </Section>

          <Section head="Wo tut es weh?">
            <Card><BodyMap value={entry.areas} onToggle={(a) => toggle('areas', a)} /></Card>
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
      ) : (
        <Section foot="Wähle oben ein Gesicht. Danach kannst du Schmerz, Stellen und eine Notiz ergänzen."><span /></Section>
      )}

      {isToday && (
        <>
          <Section head="Dein Monat">
            <Card><Calendar diary={all ?? []} trained={trained ?? new Set()} /></Card>
          </Section>
          <Section>
            <Group>
              <Row to="/tagebuch/termin" icon="calendar" tone="mint" title="Nächster Termin"
                sub={[apptLabel(appt), openQ ? `${openQ} ${openQ === 1 ? 'Frage' : 'Fragen'} notiert` : 'Fragen sammeln, damit nichts vergessen wird'].filter(Boolean).join(' · ')} />
              <Row to="/tagebuch/verlauf" icon="chart" title="Verlauf und Zusammenhänge" sub="Befinden, Schmerz und Training im Zeitverlauf" />
              <Row to="/mehr/bericht" icon="print" tone="rose" title="Bericht für die Ärztin oder den Arzt" sub="Zum Drucken oder als PDF" />
            </Group>
          </Section>
        </>
      )}
    </Page>
  )
}
