import { useEffect, useState, type CSSProperties } from 'react'
import { db } from '../db/db'
import type { Mood } from '../db/types'
import { isoDate } from '../lib/dates'
import { newBadgesFor, type Badge, type Stats } from '../lib/rewards'
import { MoodPicker } from './MoodPicker'
import { Orb, Ring } from './Orb'
import { Icon } from './Icon'

const HEADLINES = ['Wunderbar.', 'Stark gemacht.', 'Geschafft.', 'Schön, dass du da warst.', 'Dein Rücken sagt danke.']
const COLORS = ['#7ef0c8', '#ffffff', '#ffc29e', '#b9a2ff', '#f4a0c8', '#b9f3ff']

function Sparks() {
  const [sparks] = useState(() => Array.from({ length: 34 }, (_, i) => {
    const a = (i / 34) * Math.PI * 2 + Math.random() * 0.4
    const r = 110 + Math.random() * 170
    return {
      '--x': `${Math.cos(a) * r}px`, '--y': `${Math.sin(a) * r * 0.9}px`,
      '--d': `${5 + Math.random() * 8}px`, '--c': COLORS[i % COLORS.length], '--delay': `${0.25 + Math.random() * 0.5}s`,
    } as CSSProperties
  }))
  return <div className="sparks" aria-hidden="true">{sparks.map((s, i) => <i key={i} className="spark" style={s} />)}</div>
}

export function Celebrate({ sessionId, exercises, onDone }: { sessionId: string; exercises: number; onDone: () => void }) {
  const [result, setResult] = useState<{ stats: Stats; fresh: Badge[]; weekJustMet: boolean }>()
  const [after, setAfter] = useState<Mood>()
  const [headline] = useState(() => HEADLINES[Math.floor(Math.random() * HEADLINES.length)])

  useEffect(() => {
    navigator.vibrate?.([12, 60, 12, 60, 24])
    newBadgesFor(sessionId).then(setResult)
  }, [sessionId])

  const pickAfter = async (m: Mood) => {
    setAfter(m)
    await db.sessions.update(sessionId, { moodAfter: m })
    const date = isoDate()
    const prev = await db.diary.get(date)
    await db.diary.put({ areas: [], tags: [], note: '', ...prev, date, mood: m, updatedAt: Date.now() })
  }
  const week = result?.stats.week
  const minutes = useMinutes(sessionId)

  return (
    <div className="celebrate">
      <Sparks />
      <div className="celebrate__hero">
        <Orb size={150} />
        <svg className="celebrate__check" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      </div>
      <h1>{headline}</h1>
      <p className="celebrate__sub">
        {exercises} {exercises === 1 ? 'Übung' : 'Übungen'}{minutes ? `, ${minutes} ${minutes === 1 ? 'Minute' : 'Minuten'}` : ''}.
        {week ? (week.met ? ' Dein Wochenziel ist erreicht.' : ` Noch ${week.goal - week.done} bis zum Wochenziel.`) : ''}
      </p>

      <div className="celebrate__cards">
        {week && (
          <div className="card trainer">
            <Ring value={week.done} max={Math.max(week.goal, week.done, 1)} size={72} stroke={9} label={week.done > week.goal ? String(week.done) : `${week.done}/${week.goal}`} sub={week.done > week.goal ? `Ziel ${week.goal}` : undefined} />
            <div>
              <p className="medal__title">{result?.weekJustMet ? 'Wochenziel erreicht' : 'Diese Woche'}</p>
              <p className="medal__sub">
                {result!.stats.streakWeeks > 1 ? `${result!.stats.streakWeeks} Wochen in Folge im Ziel.` : `${result!.stats.trainings} Trainings insgesamt.`}
              </p>
            </div>
          </div>
        )}
        {result?.fresh.map((b) => (
          <div key={b.id} className="card medal">
            <span className="medal__disc"><Icon name={b.icon} /></span>
            <div>
              <p className="medal__title">Neues Abzeichen: {b.title}</p>
              <p className="medal__sub">{b.sub}</p>
            </div>
          </div>
        ))}
        <div className="card">
          <MoodPicker title="Wie fühlst du dich jetzt?" onPick={pickAfter} value={after} />
        </div>
      </div>

      <div className="celebrate__end">
        <button className="btn btn--xl" onClick={onDone}>Fertig</button>
      </div>
    </div>
  )
}

function useMinutes(sessionId: string) {
  const [m, setM] = useState<number>()
  useEffect(() => {
    db.sessions.get(sessionId).then((s) => s?.finishedAt && setM(Math.max(1, Math.round((s.finishedAt - s.startedAt) / 60000))))
  }, [sessionId])
  return m
}
