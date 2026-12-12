import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useParams } from 'react-router-dom'
import { useState } from 'react'
import { db, uid } from '../db/db'
import { Icon } from '../components/Icon'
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
  const video = useMediaUrl(ex?.videoId)
  const [busy, setBusy] = useState(false)
  if (!ex) return null

  const saveVideo = async (file?: File) => {
    if (!file) return
    setBusy(true)
    try {
      const id = uid()
      await db.media.add({ id, blob: file, kind: 'video', createdAt: Date.now() })
      if (ex.videoId) await db.media.delete(ex.videoId)
      await db.exercises.update(ex.id, { videoId: id, updatedAt: Date.now() })
    } catch {
      alert('Das Video ist zu groß für den Speicher. Bitte kürzer aufnehmen.')
    } finally { setBusy(false) }
  }
  const removeVideo = async () => {
    if (!ex.videoId || !confirm('Video von diesem iPhone löschen?')) return
    await db.media.delete(ex.videoId)
    await db.exercises.update(ex.id, { videoId: undefined, updatedAt: Date.now() })
  }

  return (
    <Page title={ex.title} back="/uebungen" sub
      right={ex.source !== 'platzhalter' ? <Link className="navbtn" to={`/uebungen/${ex.id}/bearbeiten`}>Bearbeiten</Link> : undefined}>
      {img && <Section><img src={img} alt={`Foto: ${ex.title}`} className="photo photo--ex" /></Section>}
      <Section head="Dein Video" foot="Am besten in der Therapiestunde aufnehmen, wenn die Therapeutin die Übung zeigt. Das Video bleibt nur auf diesem iPhone und ist nicht in der Sicherung, behalte es zusätzlich in deinen Fotos.">
        {video && <video src={video} className="photo photo--ex" controls playsInline preload="metadata" aria-label={`Video: ${ex.title}`} />}
        <div className={video ? 'btnrow' : undefined} style={video ? { marginTop: 12 } : undefined}>
          <label className={`btn ${video ? 'btn--plain' : 'btn--tinted'}`} aria-disabled={busy}>
            <Icon name="video" /> {busy ? 'Wird gespeichert …' : video ? 'Neu aufnehmen' : 'Video aufnehmen oder wählen'}
            <input type="file" accept="video/*" hidden disabled={busy} onChange={(e) => { void saveVideo(e.target.files?.[0]); e.target.value = '' }} />
          </label>
          {video && <button className="btn btn--danger-soft" onClick={removeVideo}><Icon name="trash" /> Löschen</button>}
        </div>
      </Section>

      <Section>
        <div className="facts">
            {ex.breaths
              ? <div className="fact"><b>{ex.breaths}</b><span>Atemzüge</span></div>
              : <div className="fact"><b>{ex.holdSeconds ?? '–'}</b><span>Sek. halten</span></div>}
            <div className="fact"><b>{ex.reps ?? '–'}</b><span>Wdh.</span></div>
            <div className="fact"><b>{ex.sets ?? '–'}</b><span>Sätze</span></div>
            <div className="fact"><b>{ex.restSeconds ?? '–'}</b><span>Sek. Pause</span></div>
        </div>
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
