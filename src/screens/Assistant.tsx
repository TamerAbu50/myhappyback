import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Card, Page, Section } from '../components/ui'
import { Icon } from '../components/Icon'
import { Orb } from '../components/Orb'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { setSetting } from '../lib/hooks'
import { addQuestion, useQuestions } from './Appointment'
import { ask, AssistantError, type ChatMsg } from '../lib/assistant'

const SUGGEST = [
  'Welche meiner Übungen passt heute?',
  'Fass meine letzten zwei Wochen zusammen.',
  'Wie mache ich die Drehwinkelatmung richtig?',
  'Was hilft mir an einem Schmerztag?',
]

export default function Assistant() {
  const stored = useLiveQuery(async () => ({
    key: (await db.settings.get('anthropicKey'))?.value as string | undefined,
    chat: (await db.settings.get('assistantChat'))?.value as ChatMsg[] | undefined,
  }))
  const key = stored?.key
  const location = useLocation()
  const [msgs, setMsgs] = useState<ChatMsg[]>([])
  const [draft, setDraft] = useState<string>((location.state as { prompt?: string } | null)?.prompt ?? '')
  const [live, setLive] = useState<string>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const end = useRef<HTMLDivElement>(null)
  const loaded = useRef(false)
  const questions = useQuestions()
  const [kept, setKept] = useState<number>()

  useEffect(() => { if (stored && !loaded.current) { loaded.current = true; setMsgs(stored.chat ?? []) } }, [stored])
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [msgs, live])

  const send = async (text = draft) => {
    const q = text.trim()
    if (!q || !key || busy) return
    const history = [...msgs, { role: 'user' as const, text: q }]
    setMsgs(history); setDraft(''); setBusy(true); setError(undefined); setLive('')
    try {
      const reply = await ask(key, history.slice(-20), setLive)
      const next = [...history, reply]
      setMsgs(next)
      await setSetting('assistantChat', next.slice(-40))
    } catch (e) {
      setError(e instanceof AssistantError ? e.message : 'Etwas ist schiefgelaufen. Bitte noch einmal versuchen.')
      setMsgs(msgs); setDraft(q)
    } finally { setBusy(false); setLive(undefined) }
  }
  const clear = async () => { setMsgs([]); await setSetting('assistantChat', []) }

  if (!stored) return null
  if (!key) {
    return (
      <Page title="Assistent" back="/mehr" sub>
        <Section>
          <Card>
            <div style={{ display: 'grid', placeItems: 'center', padding: '12px 0 20px' }}><Orb size={96} /></div>
            <p style={{ margin: '0 0 16px', lineHeight: '24px' }}>Der Assistent kennt dein Profil, deine freigegebenen Übungen und dein Tagebuch der letzten zwei Wochen. Er schlägt nur deine Übungen vor und stellt keine Diagnosen.</p>
            <Link className="btn" to="/mehr/daten">KI-Schlüssel hinterlegen</Link>
          </Card>
        </Section>
      </Page>
    )
  }

  return (
    <Page title="Assistent" back="/mehr" sub
      right={msgs.length ? <button className="navbtn" onClick={clear}>Neu</button> : undefined}>
      <div className="chat" style={{ paddingBottom: 96 }}>
        {msgs.length === 0 && (
          <>
            <div className="bubble bubble--ai">Hallo. Ich kenne deine Übungen und dein Tagebuch der letzten zwei Wochen. Wobei kann ich dir helfen?</div>
            <div className="suggest">{SUGGEST.map((s) => <button key={s} className="chip" onClick={() => send(s)}>{s}</button>)}</div>
          </>
        )}
        {msgs.map((m, i) => (
          <div key={i} style={{ display: 'contents' }}>
            <div className={`bubble bubble--${m.role === 'user' ? 'me' : 'ai'}`}>{m.text}</div>
            {m.note && <div className="bubble bubble--note">{m.note}</div>}
            {m.role !== 'user' && i === msgs.length - 1 && i > 0 && msgs[i - 1].role === 'user' && live === undefined && (
              kept === i
                ? <p className="keep" role="status"><Icon name="check" /> Für den nächsten Termin gemerkt</p>
                : <button className="keep" onClick={async () => { await addQuestion(questions, msgs[i - 1].text); setKept(i) }}><Icon name="calendar" /> Diese Frage für den Termin merken</button>
            )}
          </div>
        ))}
        {live !== undefined && (
          <div className="bubble bubble--ai" aria-live="polite">{live || <span className="typing" aria-label="Schreibt"><i /><i /><i /></span>}</div>
        )}
        {error && <div className="bubble bubble--note" role="alert">{error}</div>}
        <p className="section__foot" style={{ textAlign: 'center' }}>Keine Diagnose, kein Ersatz für Ärztin oder Therapeutin. Deine Fragen und der Kontext gehen an Anthropic.</p>
        <div ref={end} />
      </div>
      <form className="composer" onSubmit={(e) => { e.preventDefault(); send() }}>
        <textarea rows={1} value={draft} placeholder="Frag mich etwas" aria-label="Nachricht"
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !('ontouchstart' in window)) { e.preventDefault(); send() } }} />
        <button className="navbtn navbtn--accent" aria-label="Senden" disabled={busy || !draft.trim()}><Icon name="send" /></button>
      </form>
    </Page>
  )
}
