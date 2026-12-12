import { Card, Page, Section } from '../components/ui'
import { Ring } from '../components/Orb'
import { Icon } from '../components/Icon'
import { BADGES, useStats } from '../lib/rewards'
import { setSetting } from '../lib/hooks'

export default function Achievements() {
  const s = useStats()
  if (!s) return null
  const got = new Set(BADGES.filter((b) => b.test(s)).map((b) => b.id))
  const setGoal = (n: number) => setSetting('weeklyGoal', Math.max(1, Math.min(7, n)))

  return (
    <Page title="Erfolge" back="/mehr" sub>
      <Section>
        <Card className="trainer">
          <Ring value={s.week.done} max={Math.max(s.week.goal, s.week.done, 1)} label={s.week.done > s.week.goal ? String(s.week.done) : `${s.week.done}/${s.week.goal}`} sub={s.week.done > s.week.goal ? `Ziel ${s.week.goal}` : "Woche"} />
          <div>
            <p className="trainer__name" style={{ marginTop: 0 }}>{s.streakWeeks} {s.streakWeeks === 1 ? 'Woche' : 'Wochen'} in Folge</p>
            <p className="trainer__meta">{s.trainings} Trainings · {s.exercises} Übungen · {s.minutes} Minuten</p>
          </div>
        </Card>
      </Section>

      <Section head="Wochenziel" foot={`Trainings pro Woche. Jeder Schontag (Befinden „schlecht“ oder Schmerz ab 7) senkt das Ziel der Woche um eins, damit Schmerztage keine Serie brechen.${s.week.rest ? ` Diese Woche: ${s.week.rest} Schontag${s.week.rest === 1 ? '' : 'e'}.` : ''}`}>
        <Card>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <button className="navbtn navbtn--icon" aria-label="Ziel verringern" onClick={() => setGoal(s.goal - 1)} disabled={s.goal <= 1} style={{ fontSize: 24 }}>−</button>
            <span style={{ textAlign: 'center' }}><span className="bignum">{s.goal}</span><span style={{ display: 'block', fontSize: 14, color: 'var(--ink-2)' }}>mal pro Woche</span></span>
            <button className="navbtn navbtn--icon" aria-label="Ziel erhöhen" onClick={() => setGoal(s.goal + 1)} disabled={s.goal >= 7} style={{ fontSize: 24 }}>+</button>
          </div>
        </Card>
      </Section>

      <Section head={`Abzeichen · ${got.size} von ${BADGES.length}`}>
        <Card>
          <div className="medals">
            {BADGES.map((b) => (
              <div key={b.id} className={`medal${got.has(b.id) ? '' : ' medal--locked'}`}>
                <span className="medal__disc"><Icon name={b.icon} /></span>
                <div>
                  <p className="medal__title">{b.title}</p>
                  <p className="medal__sub">{b.sub}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </Section>
    </Page>
  )
}
