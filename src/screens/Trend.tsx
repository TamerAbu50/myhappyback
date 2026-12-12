import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { db } from '../db/db'
import { Card, Group, Page, Row, Section } from '../components/ui'
import { TrendChart, type Point } from '../components/TrendChart'
import { MOOD_LABEL } from '../components/Face'
import { insights, rangeDays } from '../lib/insights'
import type { Mood } from '../db/types'

export const MOOD_TICKS = [1, 2, 3, 4].map((v) => ({ v, t: MOOD_LABEL[v as Mood] }))
export const PAIN_TICKS = [0, 5, 10].map((v) => ({ v, t: String(v) }))
export const MOOD_COLOR = '#7ef0c8'
export const PAIN_COLOR = '#ffa58c'

export function useSeries(days: number) {
  return useLiveQuery(async () => {
    const [diary, sessions] = await Promise.all([db.diary.toArray(), db.sessions.toArray()])
    const by = new Map(diary.map((e) => [e.date, e]))
    const trained = new Set(sessions.filter((s) => s.finishedAt).map((s) => s.date))
    const dates = rangeDays(days)
    const mood: Point[] = dates.map((d) => ({ date: d, value: by.get(d)?.mood, trained: trained.has(d) }))
    const pain: Point[] = dates.map((d) => ({ date: d, value: by.get(d)?.pain, trained: trained.has(d) }))
    return { mood, pain, diary, sessions, found: dates.filter((d) => by.has(d)).length, trainings: dates.filter((d) => trained.has(d)).length }
  }, [days])
}

export default function Trend() {
  const [days, setDays] = useState(30)
  const s = useSeries(days)
  const list = s ? insights(s.diary, s.sessions, days) : []

  return (
    <Page title="Verlauf" back="/tagebuch" sub>
      <Section>
        <div className="segmented" role="group" aria-label="Zeitraum">
          {[14, 30, 90].map((d) => <button key={d} aria-pressed={days === d} onClick={() => setDays(d)}>{d} Tage</button>)}
        </div>
      </Section>

      {s && (
        <>
          <Section>
            <div className="stat-row">
              <div className="fact"><b>{s.found}</b><span>Tage notiert</span></div>
              <div className="fact"><b>{s.trainings}</b><span>Trainings</span></div>
              <div className="fact"><b>{s.pain.some((p) => p.value != null) ? (s.pain.filter((p) => p.value != null).reduce((t, p) => t + p.value!, 0) / s.pain.filter((p) => p.value != null).length).toLocaleString('de-DE', { maximumFractionDigits: 1 }) : '–'}</b><span>Schmerz Ø</span></div>
            </div>
          </Section>

          <Section head="Befinden">
            <Card>
              <TrendChart points={s.mood} min={1} max={4} invert ticks={MOOD_TICKS} color={MOOD_COLOR}
                label={`Befinden der letzten ${days} Tage`} format={(v) => MOOD_LABEL[v as Mood]} />
              <ChartKey />
            </Card>
          </Section>

          <Section head="Schmerz">
            <Card>
              <TrendChart points={s.pain} min={0} max={10} ticks={PAIN_TICKS} color={PAIN_COLOR}
                label={`Schmerzstärke der letzten ${days} Tage`} format={(v) => `Schmerz ${v}`} />
              <ChartKey />
            </Card>
          </Section>

          <Section head="Was deine Daten zeigen" foot="Zusammenhänge aus deinen eigenen Einträgen, keine Beweise. Sprich Auffälliges mit deiner Therapeutin oder Ärztin durch.">
            <Card>
              {list.length ? list.map((i) => (
                <div key={i.text} className="insight"><b>{i.value}</b><p>{i.text}</p></div>
              )) : <p style={{ margin: 0, color: 'var(--ink-2)' }}>Noch zu wenig Einträge. Nach etwa zwei Wochen mit Tagebuch und Training siehst du hier erste Zusammenhänge.</p>}
            </Card>
          </Section>

          <Section>
            <details className="card" style={{ padding: 0 }}>
              <summary className="row" style={{ listStyle: 'none' }}><span className="row__body"><span className="row__title">Als Tabelle anzeigen</span></span></summary>
              <div className="report" style={{ padding: '0 18px 14px' }}>
                <table>
                  <thead><tr><th>Tag</th><th>Befinden</th><th>Schmerz</th><th>Training</th></tr></thead>
                  <tbody>
                    {[...s.mood].reverse().filter((p) => p.value != null || p.trained).map((p) => {
                      const pain = s.pain.find((x) => x.date === p.date)?.value
                      return <tr key={p.date}><td>{new Date(p.date + 'T12:00').toLocaleDateString('de-DE', { day: 'numeric', month: 'short' })}</td><td>{p.value ? MOOD_LABEL[p.value as Mood] : '–'}</td><td>{pain ?? '–'}</td><td>{p.trained ? 'ja' : ''}</td></tr>
                    })}
                  </tbody>
                </table>
              </div>
            </details>
          </Section>

          <Section>
            <Group><Row to="/mehr/bericht" icon="print" tone="rose" title="Bericht für den Arzttermin" sub="Zusammenfassung zum Drucken oder als PDF" /></Group>
          </Section>
        </>
      )}
    </Page>
  )
}

export function ChartKey() {
  return (
    <div className="chart__legend" style={{ margin: '8px 0 0' }}>
      <span><i style={{ width: 3, height: 10, background: 'var(--action)' }} />Trainingstag</span>
      <span>Lücke = kein Eintrag</span>
    </div>
  )
}
