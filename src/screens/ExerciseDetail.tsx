import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useParams } from 'react-router-dom'
import { db } from '../db/db'
import { Group, Note, Page, Row, Section } from '../components/ui'
import { useProfile } from '../lib/hooks'
import { CATEGORY, SOURCE } from '../lib/labels'
import { SideText } from '../components/SideText'
import { useMediaUrl } from '../lib/media'

export default function ExerciseDetail() {
  const { id } = useParams()
  const ex = useLiveQuery(() => db.exercises.get(id!), [id])
  const profile = useProfile()
  const img = useMediaUrl(ex?.imageId)
  if (!ex) return null

  return (
    <Page title={ex.title} back="/uebungen" sub
      right={ex.source !== 'platzhalter' ? <Link className="navbtn" to={`/uebungen/${ex.id}/bearbeiten`}>Bearbeiten</Link> : undefined}>
      {img && <Section><img src={img} alt={`Foto: ${ex.title}`} className="photo photo--ex" /></Section>}
      <Section>
        <Group>
          <div className="facts">
            {ex.breaths
              ? <div className="fact"><b>{ex.breaths}</b><span>Atemzüge</span></div>
              : <div className="fact"><b>{ex.holdSeconds ?? '–'}</b><span>Sek. halten</span></div>}
            <div className="fact"><b>{ex.reps ?? '–'}</b><span>Wdh.</span></div>
            <div className="fact"><b>{ex.sets ?? '–'}</b><span>Sätze</span></div>
            <div className="fact"><b>{ex.restSeconds ?? '–'}</b><span>Sek. Pause</span></div>
          </div>
        </Group>
      </Section>

      {ex.source === 'platzhalter' && (
        <Section><Note><strong>Platzhalter.</strong> Diese Übung ist allgemein beschrieben und nicht freigegeben. Sie wird durch die Fassung aus deinem Therapiebuch ersetzt.</Note></Section>
      )}
      {ex.caution && <Section><Note kind="danger">{ex.caution}</Note></Section>}

      <Section head="Ausgangsstellung">
        <Group><div className="prose"><p><SideText text={ex.startPosition} profile={profile} /></p></div></Group>
      </Section>

      <Section head="Ablauf" foot="Seitenangaben in Klammern sind aus deinem Profil (Mein Rücken) berechnet.">
        <Group>
          <ol className="steps">
            {ex.steps.map((s, i) => <li key={i}><SideText text={s} profile={profile} /></li>)}
          </ol>
        </Group>
      </Section>

      {ex.breathing && (
        <Section head="Atmung"><Group><div className="prose"><p>{ex.breathing}</p></div></Group></Section>
      )}

      {ex.mistakes.length > 0 && (
        <Section head="Darauf achten">
          <Group>{ex.mistakes.map((m) => <Row key={m} title={m} />)}</Group>
        </Section>
      )}

      <Section head="Details">
        <Group>
          <Row title="Kategorie" detail={CATEGORY[ex.category].label} />
          <Row title="Quelle" detail={SOURCE[ex.source]} />
          <Row title="Freigegeben" detail={ex.approved ? 'Ja' : 'Nein'} />
          {ex.aids.length > 0 && <Row title="Hilfsmittel" sub={ex.aids.join(', ')} />}
        </Group>
      </Section>
    </Page>
  )
}
