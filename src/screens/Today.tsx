import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useNavigate } from 'react-router-dom'
import { db } from '../db/db'
import { Card, Group, Note, Row, Section } from '../components/ui'
import { MoodPicker } from '../components/MoodPicker'
import { Ring } from '../components/Orb'
import { Icon } from '../components/Icon'
import { ago, daysSince, formatLong, WEEKDAYS_SHORT } from '../lib/dates'
import { useDiaryEntry, useProfile, useTodayPlans, useTodaySessions } from '../lib/hooks'
import { lastBackup, useSync } from '../lib/sync'
import { useStats } from '../lib/rewards'
import type { Plan } from '../db/types'

export const planMinutes = (plan: Plan, spb = 6) =>
  Math.max(5, Math.round(plan.items.reduce((t, i) => t + i.sets * i.reps * ((i.breaths ? i.breaths * spb : i.holdSeconds) + 8) + i.restSeconds * i.sets, 0) / 60))

const greeting = () => {
  const h = new Date().getHours()
  return h < 11 ? 'Guten Morgen' : h < 17 ? 'Hallo' : 'Guten Abend'
}

export default function Today() {
  const plans = useTodayPlans()
  const sessions = useTodaySessions()
  const entry = useDiaryEntry()
  const navigate = useNavigate()
  const profile = useProfile()
  const stats = useStats()
  const placeholders = useLiveQuery(() => db.exercises.where('source').equals('platzhalter').count())
  const plan = plans?.[0]
  const sync = useSync()
  const hasData = useLiveQuery(async () => (await db.diary.count()) + (await db.sessions.count()) > 0)
  const last = lastBackup(sync)
  const cloud = !!sync.repo && sync.hasToken
  const backupIssue = sync.error ? `Sicherung gestört: ${sync.error}`
    // Mit Cloud: nur warnen, wenn Änderungen seit über einem Tag nicht hochgehen. Sonst nach einer Woche ohne Datei-Sicherung.
    : hasData && (cloud ? sync.dirty && daysSince(last) >= 1 : daysSince(last) >= 7) ? (cloud ? 'Deine letzten Einträge sind noch nicht in der Cloud. Einmal mit Internet öffnen oder unter Daten nachsehen.' : last ? `Letzte Sicherung ${ago(last)}. Jetzt sichern, damit nichts verloren geht.` : 'Deine Einträge sind noch nicht gesichert. Einmal einrichten, dann läuft es automatisch.')
    : undefined
  const done = !!plan && !!sessions?.some((s) => s.planId === plan.id && s.finishedAt)
  const rough = !!entry && (entry.mood >= 3 || (entry.pain ?? 0) >= 5)
  const week = stats?.week

  return (
    <main className="page">
      <header className="hello">
        <div>
          <p className="hello__date">{formatLong()}</p>
          <h1>{greeting()}</h1>
        </div>
        <Link to="/mehr/akut" className="sos" aria-label="Ich habe gerade Schmerzen: Sicherheits-Check und Sofortmaßnahmen">
          <span><Icon name="bolt" /></span>Schmerzen?
        </Link>
      </header>

      <Section>
        <Card>
          <MoodPicker title="Wie geht es dir?"
            extra={entry && <Link to="/tagebuch">{entry.pain != null ? `Schmerz ${entry.pain}` : 'Schmerz +'}</Link>} />
        </Card>
      </Section>

      <Section>
        <Card>
          <div className="trainer">
            {week && <Ring value={week.done} max={Math.max(week.goal, week.done, 1)} label={week.done > week.goal ? String(week.done) : `${week.done}/${week.goal}`} sub={week.done > week.goal ? `Ziel ${week.goal}` : "Woche"} />}
            <div style={{ minWidth: 0 }}>
              <p className="trainer__name" style={{ marginTop: 0 }}>{plan ? plan.name : week?.met && week.done > 0 ? 'Wochenziel erreicht' : 'Heute trainingsfrei'}</p>
              <p className="trainer__meta">
                {plan ? (rough && !done ? 'Kein guter Tag? Die Kurzversion reicht heute völlig.' : `${done ? 'Heute erledigt' : 'Heute dran'} · ${plan.items.length} Übungen · etwa ${planMinutes(plan)} Min.`)
                  : week && week.goal > week.done ? `Noch ${week.goal - week.done} Training${week.goal - week.done === 1 ? '' : 's'} diese Woche` : 'Erholung gehört dazu.'}
              </p>
            </div>
          </div>
          {plan ? (<>
            <button className={`btn btn--xl${done ? ' btn--tinted' : ''}`} onClick={() => navigate(`/training/${plan.id}`)}>
              <Icon name="play" /> {done ? 'Noch einmal trainieren' : 'Training starten'}
            </button>
            {!done && plan.items.length > 2 && (
              <button className="btn btn--quiet" onClick={() => navigate(`/training/${plan.id}?kurz=1`)}>
                <Icon name="leaf" /> Nur 5 Minuten
              </button>
            )}
          </>) : (
            <Link className="btn btn--tinted" to="/plan" style={{ marginTop: 18 }}>Pläne ansehen</Link>
          )}
          {week && (
            <div className="weekdots" aria-label="Diese Woche">
              {week.days.map((d, i) => (
                <div key={d.date} className={`weekdot${d.trained ? ' weekdot--done' : d.rest ? ' weekdot--rest' : d.planned && (d.future || d.today) ? ' weekdot--plan' : ''}${d.today ? ' weekdot--today' : ''}`}>
                  <i aria-hidden="true">{d.trained ? <Icon name="check" /> : d.rest ? <Icon name="heart" /> : null}</i>
                  <span>{WEEKDAYS_SHORT[i]}</span>
                  <span className="visually-hidden">{d.trained ? 'trainiert' : d.rest ? 'Schontag' : d.planned ? 'geplant' : ''}</span>
                </div>
              ))}
            </div>
          )}
          {!!stats?.streakWeeks && (
            <p className="streak"><Icon name="sparkle" className="row__chev" /><span><b>{stats.streakWeeks} {stats.streakWeeks === 1 ? 'Woche' : 'Wochen'}</b> in Folge im Ziel. Schontage zählen mit.</span></p>
          )}
        </Card>
      </Section>

      {backupIssue && (
        <Section>
          <Group><Row to="/mehr/daten" icon="cloud" tone="warn" title="Datensicherung" sub={backupIssue} /></Group>
        </Section>
      )}

      {profile && (!profile.tSide || !profile.lSide) && (
        <Section>
          <Group><Row to="/mehr/profil" icon="spine" title="Befund eintragen" sub="T-Seite und L-Seite fehlen noch. Ohne sie zeigt die App keine Seiten an." /></Group>
        </Section>
      )}

      {!!placeholders && (
        <Section>
          <Note>
            <strong>Noch Platzhalter-Übungen.</strong> Sie werden durch die Übungen aus deinem Therapiebuch ersetzt.
          </Note>
        </Section>
      )}
    </main>
  )
}
