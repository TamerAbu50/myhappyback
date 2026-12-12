import { useState } from 'react'
import { uid } from '../db/db'
import type { Question } from '../db/types'
import { Group, Page, Section } from '../components/ui'
import { Icon } from '../components/Icon'
import { setSetting, useSetting } from '../lib/hooks'

/** Fragen sammeln, die beim nächsten Arzt- oder Therapietermin besprochen werden sollen. */
export const useQuestions = () => useSetting<Question[]>('questions')

export async function addQuestion(list: Question[] | undefined, text: string) {
  const t = text.trim()
  if (!t) return
  await setSetting('questions', [...(list ?? []), { id: uid(), text: t, done: false, createdAt: Date.now() }])
}

export const apptLabel = (date?: string) =>
  date ? new Date(date + 'T12:00').toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' }) : undefined

export default function Appointment() {
  const list = useQuestions()
  const date = useSetting<string>('appointment')
  const [draft, setDraft] = useState('')
  const all = list ?? []
  const open = all.filter((q) => !q.done)
  const done = all.filter((q) => q.done)
  const save = (next: Question[]) => setSetting('questions', next)

  return (
    <Page title="Nächster Termin" back="/tagebuch" sub>
      <Section>
        <Group>
          <label className="field"><span className="field__label">Datum</span>
            <input type="date" value={date ?? ''} onChange={(e) => setSetting('appointment', e.target.value || undefined)} />
          </label>
        </Group>
      </Section>

      <Section head={`Fragen (${open.length})`} foot="Abhaken, sobald besprochen. Offene Fragen stehen auch im Bericht für den Termin.">
        <form className="addline" onSubmit={async (e) => { e.preventDefault(); await addQuestion(list, draft); setDraft('') }}>
          <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Was möchtest du fragen?" aria-label="Neue Frage" enterKeyHint="done" />
          <button className="navbtn navbtn--icon navbtn--accent" aria-label="Frage hinzufügen" disabled={!draft.trim()}><Icon name="plus" /></button>
        </form>
        {open.length > 0 && (
          <Group>
            {open.map((q) => <QuestionRow key={q.id} q={q} all={all} save={save} />)}
          </Group>
        )}
      </Section>

      {done.length > 0 && (
        <Section head="Besprochen">
          <Group>
            {done.map((q) => <QuestionRow key={q.id} q={q} all={all} save={save} />)}
          </Group>
          <button className="btn btn--quiet" onClick={() => save(open)}>Besprochene entfernen</button>
        </Section>
      )}
    </Page>
  )
}

function QuestionRow({ q, all, save }: { q: Question; all: Question[]; save: (l: Question[]) => void }) {
  return (
    <div className="row" style={{ cursor: 'default' }}>
      <input type="checkbox" className="check check--ok" checked={q.done} aria-label={q.done ? 'Wieder offen' : 'Besprochen'}
        onChange={() => save(all.map((x) => (x.id === q.id ? { ...x, done: !x.done } : x)))} />
      <span className="row__body"><span className="row__title" style={q.done ? { color: 'var(--ink-3)', textDecoration: 'line-through' } : undefined}>{q.text}</span></span>
      <button className="navbtn navbtn--icon" aria-label="Frage löschen" onClick={() => save(all.filter((x) => x.id !== q.id))}><Icon name="close" /></button>
    </div>
  )
}
