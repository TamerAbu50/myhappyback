import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Empty, Group, Page, Row, Section } from '../components/ui'
import { Icon } from '../components/Icon'
import { useExercises } from '../lib/hooks'
import { CATEGORIES, CATEGORY, SOURCE } from '../lib/labels'

export default function Library() {
  const all = useExercises()
  const [q, setQ] = useState('')
  const list = useMemo(
    () => (all ?? []).filter((e) => !q || e.title.toLowerCase().includes(q.toLowerCase())),
    [all, q],
  )

  return (
    <Page title="Übungen" right={<Link className="navbtn navbtn--icon navbtn--accent" to="/uebungen/neu" aria-label="Eigene Übung anlegen"><Icon name="plus" /></Link>}>
      <Section>
        <input
          type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Suchen"
          aria-label="Übungen durchsuchen"
          className="search"
        />
      </Section>
      {all && list.length === 0 && <Empty icon="library">Keine Übung gefunden.</Empty>}
      {CATEGORIES.map((c) => {
        const items = list.filter((e) => e.category === c)
        if (!items.length) return null
        return (
          <Section key={c} head={CATEGORY[c].label}>
            <Group>
              {items.map((e) => (
                <Row key={e.id} to={`/uebungen/${e.id}`} icon={CATEGORY[c].icon}
                  tone={e.approved ? 'mint' : 'muted'}
                  title={e.title}
                  sub={
                    <>
                      {e.reps ? `${e.reps} × ` : ''}{e.breaths ? `${e.breaths} Atemzüge` : e.holdSeconds ? `${e.holdSeconds} s` : ''}
                      {e.source !== 'therapiebuch' && <span className={`badge${e.source === 'platzhalter' ? ' badge--warn' : ''}`}>{SOURCE[e.source]}</span>}
                    </>
                  } />
              ))}
            </Group>
          </Section>
        )
      })}
    </Page>
  )
}
