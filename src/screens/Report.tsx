import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { db } from '../db/db'
import type { Mood } from '../db/types'
import { Page, Section } from '../components/ui'
import { Icon } from '../components/Icon'
import { TrendChart } from '../components/TrendChart'
import { MOOD_LABEL } from '../components/Face'
import { insights, rangeDays } from '../lib/insights'
import { useProfile, useSetting } from '../lib/hooks'
import { MOOD_COLOR, MOOD_TICKS, PAIN_COLOR, PAIN_TICKS, useSeries } from './Trend'
import { REGION_LABEL } from './ProfileScreen'
import { apptLabel, useQuestions } from './Appointment'

const d = (s: string) => new Date(s + 'T12:00').toLocaleDateString('de-DE', { day: 'numeric', month: 'short', year: 'numeric' })

/** Ein Blatt für den Arzttermin: Zeitraum, Befund, Training, Befinden, Schmerz, Notizen. */
export default function Report() {
  const [days, setDays] = useState(30)
  const s = useSeries(days)
  const openQ = useQuestions()?.filter((q) => !q.done) ?? []
  const appt = useSetting<string>('appointment')
  const profile = useProfile()
  const plans = useLiveQuery(() => db.plans.toArray())
  if (!s) return null
  const dates = rangeDays(days)
  const from = dates[0]
  const diary = s.diary.filter((e) => e.date >= from).sort((a, b) => a.date.localeCompare(b.date))
  const pains = diary.filter((e) => e.pain != null).map((e) => e.pain!)
  const moods = [1, 2, 3, 4].map((m) => diary.filter((e) => e.mood === m).length)
  const areas = new Map<string, number>()
  diary.forEach((e) => e.areas.forEach((a) => areas.set(a, (areas.get(a) ?? 0) + 1)))
  const notes = diary.filter((e) => e.note.trim())
  const weeks = days / 7
  const list = insights(s.diary, s.sessions, days)
  const active = plans?.filter((p) => p.active && !p.placeholder) ?? []

  return (
    <Page title="Bericht" back sub>
      <Section>
        <div className="stack noprint">
          <div className="segmented" role="group" aria-label="Zeitraum">
            {[30, 90].map((n) => <button key={n} aria-pressed={days === n} onClick={() => setDays(n)}>Letzte {n} Tage</button>)}
          </div>
          <button className="btn" onClick={() => window.print()}><Icon name="print" /> Drucken oder als PDF sichern</button>
          <p className="section__foot" style={{ margin: 0 }}>Im Druckdialog „Als PDF sichern“ oder Teilen wählen. Der Bericht verlässt dein iPhone nur, wenn du ihn weitergibst.</p>
        </div>
      </Section>

      <div className="report card" style={{ margin: '0 var(--pad)' }}>
        <h2 style={{ marginTop: 0 }}>Verlaufsbericht Skoliose-Training</h2>
        <p style={{ margin: 0, color: 'var(--ink-2)' }}>{d(from)} bis {d(dates[dates.length - 1])} · Selbstaufzeichnung mit dem Schroth-Begleiter{appt ? ` · Termin am ${apptLabel(appt)}` : ''}</p>

        {openQ.length > 0 && (
          <>
            <h2>Meine Fragen</h2>
            <ol className="report__q">{openQ.map((q) => <li key={q.id}>{q.text}</li>)}</ol>
          </>
        )}

        {profile && (profile.curves.length > 0 || profile.tSide) && (
          <>
            <h2>Befund laut Profil</h2>
            <table><tbody>
              {profile.curves.map((c, i) => (
                <tr key={i}><th>{REGION_LABEL[c.region]}</th><td>konvex {c.convex}{c.cobb != null ? `, Cobb ${c.cobb}°` : ''}{c.from && c.to ? `, ${c.from} bis ${c.to}` : ''}{c.apex ? `, Scheitel ${c.apex}` : ''}</td></tr>
              ))}
              {profile.tSide && <tr><th>T-Seite / L-Seite</th><td>{profile.tSide} / {profile.lSide ?? '–'}</td></tr>}
              {profile.findingDate && <tr><th>Befund vom</th><td>{/^\d{4}-\d{2}-\d{2}$/.test(profile.findingDate) ? d(profile.findingDate) : profile.findingDate}</td></tr>}
            </tbody></table>
          </>
        )}

        <h2>Training</h2>
        <table><tbody>
          <tr><th>Trainings im Zeitraum</th><td>{s.trainings} (Ø {(s.trainings / weeks).toLocaleString('de-DE', { maximumFractionDigits: 1 })} pro Woche)</td></tr>
          {active.map((p) => <tr key={p.id}><th>Plan</th><td>{p.name}, {p.items.length} Übungen</td></tr>)}
        </tbody></table>

        <h2>Befinden</h2>
        <table><tbody>
          <tr><th>Tage mit Eintrag</th><td>{diary.length} von {days}</td></tr>
          {moods.map((n, i) => <tr key={i}><th>{MOOD_LABEL[(i + 1) as Mood]}</th><td>{n} Tage</td></tr>)}
        </tbody></table>
        <div style={{ marginTop: 12 }}>
          <TrendChart points={s.mood} min={1} max={4} invert ticks={MOOD_TICKS} color={MOOD_COLOR} label="Befinden im Zeitraum" format={(v) => MOOD_LABEL[v as Mood]} />
        </div>

        <h2>Schmerz (0 bis 10)</h2>
        <table><tbody>
          <tr><th>Durchschnitt</th><td>{pains.length ? (pains.reduce((a, b) => a + b, 0) / pains.length).toLocaleString('de-DE', { maximumFractionDigits: 1 }) : '–'}</td></tr>
          <tr><th>Höchster Wert</th><td>{pains.length ? Math.max(...pains) : '–'}</td></tr>
          <tr><th>Tage mit Schmerz 7 oder mehr</th><td>{pains.filter((p) => p >= 7).length}</td></tr>
          {[...areas].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([a, n]) => <tr key={a}><th>{a}</th><td>{n}× notiert</td></tr>)}
        </tbody></table>
        <div style={{ marginTop: 12 }}>
          <TrendChart points={s.pain} min={0} max={10} ticks={PAIN_TICKS} color={PAIN_COLOR} label="Schmerz im Zeitraum" format={(v) => `Schmerz ${v}`} />
        </div>

        {list.length > 0 && (
          <>
            <h2>Beobachtungen</h2>
            <table><tbody>{list.map((i) => <tr key={i.text}><th style={{ whiteSpace: 'nowrap' }}>{i.value}</th><td>{i.text}</td></tr>)}</tbody></table>
          </>
        )}

        {notes.length > 0 && (
          <>
            <h2>Notizen</h2>
            <table><tbody>{notes.map((e) => <tr key={e.date}><th style={{ whiteSpace: 'nowrap' }}>{d(e.date)}</th><td>{e.note}</td></tr>)}</tbody></table>
          </>
        )}
        <p style={{ marginTop: 18, fontSize: 13, color: 'var(--ink-2)' }}>Selbst erfasste Angaben ohne ärztliche Prüfung. Zusammenhänge sind Beobachtungen, keine Befunde.</p>
      </div>
    </Page>
  )
}
