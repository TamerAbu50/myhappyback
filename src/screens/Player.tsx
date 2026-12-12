import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { db, uid } from '../db/db'
import { Icon } from '../components/Icon'
import { SideText } from '../components/SideText'
import { Orb } from '../components/Orb'
import { Celebrate } from '../components/Celebrate'
import { isoDate } from '../lib/dates'
import { setSetting, useProfile, useSetting } from '../lib/hooks'
import { useMediaUrl } from '../lib/media'

type Phase = 'ready' | 'hold' | 'rest' | 'done'

let audio: AudioContext | undefined
function beep(freq = 880, ms = 160, vol = 0.2) {
  try {
    audio ??= new AudioContext()
    const ctx = audio
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = 'sine'
    o.frequency.value = freq
    g.gain.setValueAtTime(0.0001, ctx.currentTime)
    g.gain.exponentialRampToValueAtTime(vol, ctx.currentTime + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + ms / 1000)
    o.connect(g).connect(ctx.destination)
    o.start()
    o.stop(ctx.currentTime + ms / 1000)
  } catch { /* Ton ist optional */ }
}
/** Kleiner Dreiklang als akustisches Lob. */
const chime = () => [523, 659, 784].forEach((f, i) => setTimeout(() => beep(f, 260, 0.14), i * 110))

/** Sprachansage, damit sie vor dem Spiegel nicht aufs Handy schauen muss. */
let voiceOn = true
function speak(text: string) {
  const s = window.speechSynthesis
  if (!voiceOn || !s) return
  try {
    s.cancel()
    const u = new SpeechSynthesisUtterance(text)
    u.lang = 'de-DE'
    u.rate = 0.95
    const v = s.getVoices().find((x) => x.lang.startsWith('de'))
    if (v) u.voice = v
    s.speak(u)
  } catch { /* Ansage ist optional */ }
}

/** Frontkamera als Spiegel. Nur live, es wird nichts aufgenommen oder gespeichert. */
function Mirror({ onFail }: { onFail: () => void }) {
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    let stream: MediaStream | undefined
    let stopped = false
    navigator.mediaDevices?.getUserMedia({ video: { facingMode: 'user' }, audio: false })
      .then((st) => {
        if (stopped) { st.getTracks().forEach((t) => t.stop()); return }
        stream = st
        if (ref.current) ref.current.srcObject = st
      })
      .catch(() => onFail())
    return () => { stopped = true; stream?.getTracks().forEach((t) => t.stop()) }
    // Kamera nur einmal pro Einblenden starten
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return <video ref={ref} className="mirror" autoPlay playsInline muted aria-label="Spiegelbild der Frontkamera" />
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
  const voice = useSetting<boolean>('voice') ?? true
  const mirror = useSetting<boolean>('mirror') ?? false
  const [mirrorError, setMirrorError] = useState(false)
  const [params] = useSearchParams()
  const short = params.get('kurz') === '1'
  voiceOn = voice
  useWakeLock()
  useEffect(() => () => window.speechSynthesis?.cancel(), [])

  const [idx, setIdx] = useState(0)
  const [set, setSet] = useState(1)
  const [rep, setRep] = useState(1)
  const [phase, setPhase] = useState<Phase>('ready')
  const [left, setLeft] = useState(0)
  const [paused, setPaused] = useState(false)
  const sessionId = useRef(uid())
  const completed = useRef<string[]>([])

  // Kurzversion: markierte Übungen (sonst die ersten drei), je ein Satz mit höchstens drei Wiederholungen
  const items = !plan ? [] : !short ? plan.items
    : (plan.items.some((i) => i.core) ? plan.items.filter((i) => i.core) : plan.items.slice(0, 3))
      .map((i) => ({ ...i, sets: 1, reps: Math.min(i.reps, 3) }))
  const item = items[idx]
  const ex = exercises?.find((e) => e.id === item?.exerciseId)
  const img = useMediaUrl(ex?.imageId)
  const video = useMediaUrl(ex?.videoId)
  const holdTotal = item ? (item.breaths ? item.breaths * spb : item.holdSeconds) : 0

  // Sitzung anlegen, mit Befinden vorher
  useEffect(() => {
    if (!plan) return
    db.diary.get(isoDate()).then((d) =>
      db.sessions.put({ id: sessionId.current, planId: plan.id, date: isoDate(), startedAt: Date.now(), completed: [], moodBefore: d?.mood, ...(short ? { short: true } : {}) }))
  }, [plan, short])

  // Countdown
  useEffect(() => {
    if ((phase !== 'hold' && phase !== 'rest') || paused) return
    if (left <= 0) {
      beep(phase === 'hold' ? 660 : 880)
      advance()
      return
    }
    const el = holdTotal - left
    if (phase === 'hold') {
      if (item?.breaths) {
        const n = Math.floor(el / spb) + 1
        if (el > 0 && el % spb === 0) {
          if (voice) speak(n === item.breaths ? 'Letzter Atemzug. Einatmen' : 'Einatmen')
          else beep(440, 60, 0.12) // Leiser Ton zu Beginn jedes Atemzugs
        } else if (voice && el % spb === Math.ceil(spb / 2)) speak('Ausatmen')
      } else if (voice && left <= 3 && holdTotal > 5) speak(String(left))
    } else if (left <= 3) beep(520, 70)
    const t = setTimeout(() => setLeft((l) => l - 1), 1000)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, left, paused])

  if (!plan || !exercises) return null

  function finishExercise() {
    if (ex) completed.current = [...new Set([...completed.current, ex.id])]
    db.sessions.update(sessionId.current, { completed: completed.current })
    setPaused(false)
    if (idx + 1 >= items.length) {
      db.sessions.update(sessionId.current, { finishedAt: Date.now() })
      chime()
      speak('Geschafft. Gut gemacht.')
      setPhase('done')
    } else {
      beep(784, 120, 0.12)
      navigator.vibrate?.(15)
      const next = exercises!.find((e) => e.id === items[idx + 1]?.exerciseId)
      speak(`Nächste Übung: ${next?.title ?? ''}`)
      setIdx(idx + 1); setSet(1); setRep(1); setPhase('ready')
    }
  }

  function advance() {
    if (!item) return
    if (phase === 'hold') {
      if (rep < item.reps) { setRep(rep + 1); setPhase('ready'); speak(`Gut. Wiederholung ${rep + 1} von ${item.reps}`); return }
      if (set < item.sets) { setSet(set + 1); setRep(1); setLeft(item.restSeconds); setPhase('rest'); speak(`Pause. ${item.restSeconds} Sekunden`); return }
      finishExercise()
    } else if (phase === 'rest') {
      setPhase('ready')
      speak('Weiter geht’s')
    }
  }

  // Erste Ansage direkt im Antippen, sonst bleibt iOS stumm
  const startHold = () => { setPaused(false); setLeft(holdTotal); setPhase('hold'); navigator.vibrate?.(10); speak(item?.breaths ? 'Einatmen' : `Halten. ${holdTotal} Sekunden`) }
  const toggleVoice = () => { if (voice) window.speechSynthesis?.cancel(); else { voiceOn = true; speak('Ansage an') } setSetting('voice', !voice) }
  const toggleMirror = () => { setMirrorError(false); setSetting('mirror', !mirror) }
  const showMirror = mirror && !mirrorError
  const goto = (d: -1 | 1) => {
    const n = idx + d
    if (n < 0 || n >= items.length) return
    setIdx(n); setSet(1); setRep(1); setPhase('ready'); setPaused(false)
  }

  if (phase === 'done') {
    return <Celebrate sessionId={sessionId.current} exercises={completed.current.length} onDone={() => navigate('/', { replace: true })} />
  }

  const elapsed = holdTotal - left
  const breathNo = Math.min(item?.breaths ?? 0, Math.floor(elapsed / spb) + 1)
  const inhale = elapsed % spb < spb / 2

  return (
    <div className="player">
      <div>
        <div className="player__top">
          <button className="navbtn" onClick={() => navigate(-1)}><Icon name="close" /> Beenden</button>
          <span className="player__pos num">{short ? 'Kurz · ' : ''}Übung {idx + 1} von {items.length}</span>
          <span className="player__tools">
            <button className="navbtn navbtn--icon" aria-pressed={voice} aria-label={voice ? 'Sprachansage aus' : 'Sprachansage an'} onClick={toggleVoice}><Icon name={voice ? 'sound' : 'mute'} /></button>
            <button className="navbtn navbtn--icon" aria-pressed={mirror} aria-label={mirror ? 'Spiegel aus' : 'Spiegel an'} onClick={toggleMirror}><Icon name="mirror" /></button>
          </span>
        </div>
        <div className="segments" aria-hidden="true">
          {items.map((_, i) => <i key={i} className={i < idx ? 'done' : i === idx ? 'now' : ''} />)}
        </div>
      </div>

      <div className={`player__main${showMirror ? ' player__main--mirror' : ''}`}>
        <div>
          <h1 className="player__title">{ex?.title ?? 'Übung fehlt'}</h1>
        </div>

        {showMirror && <Mirror onFail={() => setMirrorError(true)} />}
        {mirror && mirrorError && <p className="player__hint">Kamera nicht verfügbar. In den iPhone-Einstellungen den Kamerazugriff für die App erlauben.</p>}

        {phase === 'ready' && (
          <>
            {!showMirror && (video
              ? <video src={video} className="photo photo--ex" controls playsInline preload="metadata" aria-label={`Dein Video: ${ex?.title}`} />
              : img && <img src={img} alt="" className="photo photo--ex" />)}
            {ex && (
              <ol className="steps group">
                {ex.steps.map((s, i) => <li key={i}><SideText text={s} profile={profile} /></li>)}
              </ol>
            )}
          </>
        )}

        {phase === 'hold' && (
          <div className="orb-stage">
            <Orb key={`${idx}-${set}-${rep}`} size={showMirror ? 130 : 230} breath={spb} paused={paused} />
            <div className="orb-stage__text" aria-live="polite">
              {item?.breaths ? (
                <>
                  <div className="orb-stage__big">{paused ? 'Pause' : inhale ? 'Einatmen' : 'Ausatmen'}</div>
                  <div className="orb-stage__small num">Atemzug {breathNo} von {item.breaths}</div>
                </>
              ) : (
                <>
                  <div className="orb-stage__num">{left}</div>
                  <div className="orb-stage__small">{paused ? 'Pause' : 'Halten und atmen'}</div>
                </>
              )}
            </div>
          </div>
        )}

        {phase === 'rest' && (
          <div className="orb-stage">
            <Orb size={showMirror ? 110 : 170} mint breath={spb} paused={paused} />
            <div className="orb-stage__text" aria-live="polite">
              <div className="orb-stage__num">{left}</div>
              <div className="orb-stage__small">Kurz erholen</div>
            </div>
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
        {phase === 'ready' && <button className="btn btn--xl" onClick={startHold}><Icon name="play" /> {rep === 1 && set === 1 ? 'Los geht’s' : 'Weiter'}</button>}
        {(phase === 'hold' || phase === 'rest') && (
          <button className="btn btn--tinted btn--xl" onClick={() => setPaused((p) => !p)}>
            <Icon name={paused ? 'play' : 'pause'} /> {paused ? 'Weiter' : 'Pause'}
          </button>
        )}
        {phase === 'ready'
          ? <button className="btn btn--plain btn--xl" aria-label="Übung überspringen" onClick={finishExercise}><Icon name="next" /></button>
          : <button className="btn btn--plain btn--xl" aria-label={phase === 'rest' ? 'Pause überspringen' : 'Wiederholung beenden'} onClick={() => { setPaused(false); phase === 'rest' ? setPhase('ready') : setLeft(0) }}><Icon name="next" /></button>}
      </div>
    </div>
  )
}
