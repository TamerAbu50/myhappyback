import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { db, uid } from '../db/db'
import { Icon } from '../components/Icon'
import { SideText } from '../components/SideText'
import { MoodPicker } from '../components/MoodPicker'
import { isoDate } from '../lib/dates'
import { useProfile, useSetting } from '../lib/hooks'
import { useMediaUrl } from '../lib/media'

type Phase = 'ready' | 'hold' | 'rest' | 'done'

function beep(freq = 880, ms = 160) {
  try {
    const ctx = new AudioContext()
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.frequency.value = freq
    g.gain.setValueAtTime(0.0001, ctx.currentTime)
    g.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + ms / 1000)
    o.connect(g).connect(ctx.destination)
    o.start()
    o.stop(ctx.currentTime + ms / 1000)
  } catch { /* Ton ist optional */ }
}

/** Hält den Bildschirm während des Trainings an. */
function useWakeLock() {
  useEffect(() => {
    let lock: WakeLockSentinel | undefined
    navigator.wakeLock?.request('screen').then((l) => (lock = l)).catch(() => {})
    return () => { lock?.release() }
  }, [])
}

export default function Player() {
  const { planId } = useParams()
  const navigate = useNavigate()
  const plan = useLiveQuery(() => db.plans.get(planId!), [planId])
  const exercises = useLiveQuery(() => db.exercises.toArray())
  const profile = useProfile()
  const spb = useSetting<number>('secPerBreath') ?? 6
  useWakeLock()

  const [idx, setIdx] = useState(0)
  const [set, setSet] = useState(1)
  const [rep, setRep] = useState(1)
  const [phase, setPhase] = useState<Phase>('ready')
  const [left, setLeft] = useState(0)
  const sessionId = useRef(uid())
  const completed = useRef<string[]>([])

  const item = plan?.items[idx]
  const ex = exercises?.find((e) => e.id === item?.exerciseId)
  const img = useMediaUrl(ex?.imageId)
  const holdTotal = item ? (item.breaths ? item.breaths * spb : item.holdSeconds) : 0

  // Sitzung anlegen
  useEffect(() => {
    if (!plan) return
    db.sessions.put({ id: sessionId.current, planId: plan.id, date: isoDate(), startedAt: Date.now(), completed: [] })
  }, [plan])

  // Countdown
  useEffect(() => {
    if (phase !== 'hold' && phase !== 'rest') return
    if (left <= 0) {
      beep(phase === 'hold' ? 660 : 880)
      advance()
      return
    }
    if (item?.breaths) {
      // Leiser Ton zu Beginn jedes Atemzugs
      if ((holdTotal - left) % spb === 0 && left !== holdTotal && phase === 'hold') beep(440, 60)
    } else if (left <= 3) beep(520, 70)
    const t = setTimeout(() => setLeft((l) => l - 1), 1000)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, left])

  if (!plan || !exercises) return null

  function finishExercise() {
    if (ex) completed.current = [...new Set([...completed.current, ex.id])]
    db.sessions.update(sessionId.current, { completed: completed.current })
    if (idx + 1 >= plan!.items.length) {
      db.sessions.update(sessionId.current, { finishedAt: Date.now() })
      setPhase('done')
    } else {
      setIdx(idx + 1); setSet(1); setRep(1); setPhase('ready')
    }
  }

  function advance() {
    if (!item) return
    if (phase === 'hold') {
      if (rep < item.reps) { setRep(rep + 1); setPhase('ready'); return }
      if (set < item.sets) { setSet(set + 1); setRep(1); setLeft(item.restSeconds); setPhase('rest'); return }
      finishExercise()
    } else if (phase === 'rest') {
      setPhase('ready')
    }
  }

  const startHold = () => { setLeft(holdTotal); setPhase('hold') }
  const goto = (d: -1 | 1) => {
    const n = idx + d
    if (n < 0 || n >= plan.items.length) return
    setIdx(n); setSet(1); setRep(1); setPhase('ready')
  }
  const progress = phase === 'done' ? 1 : idx / plan.items.length

  if (phase === 'done') {
    return (
      <div className="player">
        <div />
        <div className="player__main" style={{ textAlign: 'center' }}>
          <h1 className="player__title">Geschafft.</h1>
          <p className="player__step" style={{ color: 'var(--label-2)' }}>{plan.items.length} Übungen. Wie geht es dir jetzt?</p>
          <div className="group"><MoodPicker /></div>
        </div>
        <button className="btn btn--xl" onClick={() => navigate('/', { replace: true })}>Fertig</button>
      </div>
    )
  }

  return (
    <div className="player">
      <div>
        <div className="player__top">
          <button className="navbtn" onClick={() => navigate(-1)}><Icon name="close" /> Beenden</button>
          <span className="num" style={{ color: 'var(--label-2)', fontSize: 15 }}>Übung {idx + 1} von {plan.items.length}</span>
        </div>
        <div className="progress" aria-hidden="true"><i style={{ width: `${progress * 100}%` }} /></div>
      </div>

      <div className="player__main">
        <h1 className="player__title">{ex?.title ?? 'Übung fehlt'}</h1>
        {phase === 'ready' && img && <img src={img} alt="" className="photo photo--ex" />}
        {phase === 'ready' && ex && (
          <ol className="steps group" style={{ fontSize: 19 }}>
            {ex.steps.map((s, i) => <li key={i}><SideText text={s} profile={profile} /></li>)}
          </ol>
        )}
        {phase === 'hold' && item?.breaths ? (
          <div className="timer timer--hold" aria-live="polite">
            {Math.min(item.breaths, Math.floor((holdTotal - left) / spb) + 1)}
            <small>Atemzug von {item.breaths} · Korrektur halten</small>
          </div>
        ) : (phase === 'hold' || phase === 'rest') && (
          <div className={`timer${phase === 'hold' ? ' timer--hold' : ''}`} aria-live="polite">
            {left}
            <small>{phase === 'hold' ? 'Halten und atmen' : 'Pause'}</small>
          </div>
        )}
        {item && (
          <p className="player__count num">
            Wiederholung {rep} von {item.reps}{item.sets > 1 ? ` · Satz ${set} von ${item.sets}` : ''}
          </p>
        )}
      </div>

      <div className="player__nav">
        <button className="btn btn--plain btn--xl" aria-label="Vorherige Übung" onClick={() => goto(-1)} disabled={idx === 0}><Icon name="prev" /></button>
        {phase === 'ready' && <button className="btn btn--xl" onClick={startHold}><Icon name="play" /> Halten</button>}
        {phase === 'hold' && <button className="btn btn--tinted btn--xl" onClick={() => { setLeft(0) }}>Fertig</button>}
        {phase === 'rest' && <button className="btn btn--tinted btn--xl" onClick={() => setPhase('ready')}>Pause überspringen</button>}
        <button className="btn btn--plain btn--xl" aria-label="Nächste Übung" onClick={finishExercise}><Icon name="next" /></button>
      </div>
    </div>
  )
}
