import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { db } from '../db/db'
import type { Plan } from '../db/types'
import { Group, Note, Page, Row, Section } from '../components/ui'
import { Icon } from '../components/Icon'
import { WEEKDAYS_SHORT } from '../lib/dates'
import { useExercises } from '../lib/hooks'

export default function PlanDetail() {
  const { id } = useParams()
  const plan = useLiveQuery(() => db.plans.get(id!), [id])
  const exercises = useExercises()
  const navigate = useNavigate()
  const [adding, setAdding] = useState(false)
  if (!plan || !exercises) return null

  const save = (p: Partial<Plan>) => db.plans.update(plan.id, p)
  const byId = new Map(exercises.map((e) => [e.id, e]))
  const toggleDay = (d: number) =>
    save({ weekdays: plan.weekdays.includes(d) ? plan.weekdays.filter((x) => x !== d) : [...plan.weekdays, d].sort() })
  const move = (i: number, dir: -1 | 1) => {
    const items = [...plan.items]
    const j = i + dir
    if (j < 0 || j >= items.length) return
    ;[items[i], items[j]] = [items[j], items[i]]
    save({ items })
  }
  const toggleCore = (i: number) => save({ items: plan.items.map((it, k) => (k === i ? { ...it, core: !it.core } : it)) })
  const remove = (i: number) => save({ items: plan.items.filter((_, k) => k !== i) })
  const add = (exId: string) => {
    const e = byId.get(exId)!
    save({ items: [...plan.items, { exerciseId: exId, sets: e.sets ?? 1, reps: e.reps ?? 5, breaths: e.breaths, holdSeconds: e.holdSeconds ?? 10, restSeconds: e.restSeconds ?? 30 }] })
    setAdding(false)
  }
  const available = exercises.filter((e) => !plan.items.some((i) => i.exerciseId === e.id))
  const hasUnapproved = plan.items.some((i) => !byId.get(i.exerciseId)?.approved)

  return (
    <Page title={plan.name} back="/plan" sub>
      <Section>
        <Group>
          <label className="field"><span className="field__label">Name</span>
            <input defaultValue={plan.name} onBlur={(e) => save({ name: e.target.value.trim() || 'Plan' })} />
          </label>
          <label className="row" style={{ cursor: 'pointer' }}>
            <span className="row__body"><span className="row__title">Aktiv</span></span>
            <input type="checkbox" role="switch" className="switch" checked={plan.active} onChange={(e) => save({ active: e.target.checked })} />
          </label>
        </Group>
      </Section>

      <Section head="Trainingstage">
        <div className="chips chips--week" role="group" aria-label="Wochentage">
          {WEEKDAYS_SHORT.map((d, i) => (
            <button key={d} className="chip" aria-pressed={plan.weekdays.includes(i)} onClick={() => toggleDay(i)}>{d}</button>
          ))}
        </div>
      </Section>

      {hasUnapproved && <Section><Note>Dieser Plan enthält nicht freigegebene Übungen.</Note></Section>}

      <Section head={`Übungen (${plan.items.length})`} foot="Reihenfolge mit den Pfeilen ändern. „Kurz“ markiert die Übungen für das 5-Minuten-Training an schlechten Tagen, ohne Markierung nimmt die App die ersten drei.">
        <Group>
          {plan.items.map((it, i) => {
            const e = byId.get(it.exerciseId)
            return (
              <div key={it.exerciseId} className="row" style={{ cursor: 'default' }}>
                <span className="row__body">
                  <span className="row__title" style={{ display: 'block' }}>{e?.title ?? 'Gelöschte Übung'}</span>
                  <span className="row__sub num" style={{ display: 'block' }}>{it.reps} × {it.breaths ? `${it.breaths} Atemzüge` : `${it.holdSeconds} s`}{it.sets > 1 ? ` · ${it.sets} Sätze` : ''} · {it.restSeconds} s Pause</span>
                </span>
                <button className="chip chip--mini" aria-pressed={!!it.core} aria-label={`${e?.title ?? 'Übung'} im 5-Minuten-Training`} onClick={() => toggleCore(i)}>Kurz</button>
                <button className="navbtn navbtn--icon" aria-label="Nach oben" onClick={() => move(i, -1)} disabled={i === 0}><Icon name="back" className="up" /></button>
                <button className="navbtn navbtn--icon" aria-label="Entfernen" onClick={() => remove(i)}><Icon name="close" /></button>
              </div>
            )
          })}
          {adding ? (
            available.map((e) => <Row key={e.id} onClick={() => add(e.id)} title={e.title} sub={e.approved ? undefined : 'nicht freigegeben'} chevron={false} />)
          ) : (
            <Row onClick={() => setAdding(true)} icon="plus" title={<span style={{ color: 'var(--action-ink)', fontWeight: 650 }}>Übung hinzufügen</span>} chevron={false} />
          )}
        </Group>
      </Section>

      <Section>
        <Group><Row to="/mehr/daten" icon="calendar" title="Erinnerung im Kalender" sub="Wiederkehrende Termine für deine Trainingstage anlegen" /></Group>
      </Section>

      <Section>
        <div className="stack">
          <button className="btn" disabled={!plan.items.length} onClick={() => navigate(`/training/${plan.id}`)}><Icon name="play" /> Training starten</button>
          <button className="btn btn--danger-soft" onClick={async () => { if (confirm('Plan löschen?')) { await db.plans.delete(plan.id); navigate('/plan', { replace: true }) } }}>Plan löschen</button>
        </div>
      </Section>
    </Page>
  )
}
