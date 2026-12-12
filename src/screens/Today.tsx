import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate } from 'react-router-dom'
import { db } from '../db/db'
import { Group, Note, Page, Row, Section } from '../components/ui'
import { MoodPicker } from '../components/MoodPicker'
import { formatLong } from '../lib/dates'
import { useDiaryEntry, useProfile, useTodayPlans, useTodaySessions } from '../lib/hooks'
import { Icon } from '../components/Icon'
import { lastBackup, useSync } from '../lib/sync'
import { ago, daysSince } from '../lib/dates'

export default function Today() {
  const plans = useTodayPlans()
  const sessions = useTodaySessions()
  const entry = useDiaryEntry()
  const navigate = useNavigate()
  const profile = useProfile()
  const placeholders = useLiveQuery(() => db.exercises.where('source').equals('platzhalter').count())
  const plan = plans?.[0]
  const sync = useSync()
  const hasData = useLiveQuery(async () => (await db.diary.count()) + (await db.sessions.count()) > 0)
  const last = lastBackup(sync)
  const backupIssue = sync.error ? `Sicherung gestört: ${sync.error}`
    : hasData && daysSince(last) >= 7 ? (last ? `Letzte Sicherung ${ago(last)}. Jetzt sichern, damit nichts verloren geht.` : 'Deine Einträge sind noch nicht gesichert. Einmal einrichten, dann läuft es automatisch.')
    : undefined
  const done = plan && sessions?.some((s) => s.planId === plan.id && s.finishedAt)

  return (
    <Page title="Heute" subtitle={formatLong()}>
      <Section head="Wie geht es dir?" big>
        <Group>
          <MoodPicker />
          {entry && <Row to="/tagebuch" title="Schmerz und Notiz ergänzen" detail={entry.pain != null ? `Schmerz ${entry.pain}` : undefined} />}
        </Group>
      </Section>

      <Section head="Training" big foot={!plan ? 'Heute ist trainingsfrei. Pläne und Wochentage stellst du unter Plan ein.' : undefined}>
        {plan ? (
          <div className="stack">
            <Group>
              <Row to={`/plan/${plan.id}`} title={plan.name}
                sub={`${plan.items.length} Übungen · etwa ${Math.max(5, Math.round(plan.items.reduce((t, i) => t + i.sets * i.reps * ((i.breaths ? i.breaths * 6 : i.holdSeconds) + 8) + i.restSeconds * i.sets, 0) / 60))} Minuten`}
                detail={done ? <span className="badge badge--ok">Erledigt</span> : undefined} />
            </Group>
            <button className="btn" onClick={() => navigate(`/training/${plan.id}`)}>
              <Icon name="play" /> {done ? 'Noch einmal trainieren' : 'Training starten'}
            </button>
          </div>
        ) : (
          <Group>
            <Row to="/plan" icon="plan" title="Pläne ansehen" />
          </Group>
        )}
      </Section>

      <Section>
        <Group>
          <Row to="/mehr/akut" icon="bolt" iconBg="var(--danger)" title="Ich habe gerade Schmerzen" sub="Sicherheits-Check und Sofortmaßnahmen" />
        </Group>
      </Section>

      {backupIssue && (
        <Section>
          <Group><Row to="/mehr/daten" icon="cloud" iconBg="var(--warn)" title="Datensicherung" sub={backupIssue} /></Group>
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
    </Page>
  )
}
