import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { db, uid } from '../db/db'
import type { Category, Exercise } from '../db/types'
import { Group, Page, Section } from '../components/ui'
import { CATEGORIES, CATEGORY } from '../lib/labels'
import { useMediaUrl } from '../lib/media'
import { imageToMedia } from '../lib/image'

const num = (v: string) => (v === '' ? undefined : Math.max(0, Number(v)))

export default function ExerciseEdit() {
  const { id } = useParams()
  const existing = useLiveQuery(() => (id ? db.exercises.get(id) : undefined), [id])
  const navigate = useNavigate()
  const [f, setF] = useState({
    title: '', category: 'stabilisation' as Category, startPosition: '', steps: '', breathing: '',
    breaths: '6', holdSeconds: '', reps: '5', sets: '1', restSeconds: '30', aids: '', mistakes: '',
  })
  useEffect(() => {
    if (!existing) return
    setF({
      title: existing.title, category: existing.category, startPosition: existing.startPosition,
      steps: existing.steps.join('\n'), breathing: existing.breathing ?? '',
      breaths: String(existing.breaths ?? ''), holdSeconds: String(existing.holdSeconds ?? ''), reps: String(existing.reps ?? ''),
      sets: String(existing.sets ?? ''), restSeconds: String(existing.restSeconds ?? ''),
      aids: existing.aids.join(', '), mistakes: existing.mistakes.join('\n'),
    })
  }, [existing])
  const [imageId, setImageId] = useState<string>()
  useEffect(() => { if (existing) setImageId(existing.imageId) }, [existing])
  const img = useMediaUrl(imageId)
  const pickImage = async (file?: File) => {
    if (!file) return
    const m = await imageToMedia(file)
    await db.media.add(m)
    setImageId(m.id)
  }
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })

  const save = async () => {
    const now = Date.now()
    const ex: Exercise = {
      ...existing,
      id: existing?.id ?? uid(),
      imageId,
      title: f.title.trim(),
      category: f.category,
      source: existing?.source ?? 'eigene',
      approved: existing?.approved ?? true,
      startPosition: f.startPosition.trim(),
      steps: f.steps.split('\n').map((s) => s.trim()).filter(Boolean),
      breathing: f.breathing.trim() || undefined,
      breaths: num(f.breaths), holdSeconds: num(f.holdSeconds), reps: num(f.reps), sets: num(f.sets), restSeconds: num(f.restSeconds),
      aids: f.aids.split(',').map((s) => s.trim()).filter(Boolean),
      mistakes: f.mistakes.split('\n').map((s) => s.trim()).filter(Boolean),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    }
    await db.exercises.put(ex)
    navigate(`/uebungen/${ex.id}`, { replace: true })
  }

  const remove = async () => {
    if (!existing || !confirm('Übung löschen? Sie wird auch aus allen Plänen entfernt.')) return
    await db.transaction('rw', db.exercises, db.plans, async () => {
      await db.exercises.delete(existing.id)
      const plans = await db.plans.toArray()
      for (const p of plans) await db.plans.put({ ...p, items: p.items.filter((i) => i.exerciseId !== existing.id) })
    })
    navigate('/uebungen', { replace: true })
  }

  return (
    <Page title={existing ? 'Übung bearbeiten' : 'Eigene Übung'} back sub
      right={<button className="navbtn" style={{ fontWeight: 600 }} disabled={!f.title.trim()} onClick={save}>Sichern</button>}>
      <Section>
        <Group>
          <label className="field"><span className="field__label">Name</span><input value={f.title} onChange={set('title')} placeholder="z. B. Schulterblatt-Korrektur" /></label>
          <label className="field"><span className="field__label">Kategorie</span>
            <select value={f.category} onChange={set('category')}>
              {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY[c].label}</option>)}
            </select>
          </label>
        </Group>
      </Section>
      <Section head="Foto" foot="Am besten ein Foto aus dem Therapiebuch oder von dir in der Übung.">
        <Group>
          {img && <img src={img} alt="Foto der Übung" className="photo photo--ex" />}
          <label className="row" style={{ cursor: 'pointer' }}>
            <span className="row__body"><span className="row__title" style={{ color: 'var(--action-ink)' }}>{img ? 'Foto ersetzen' : 'Foto hinzufügen'}</span></span>
            <input type="file" accept="image/*" hidden onChange={(e) => pickImage(e.target.files?.[0])} />
          </label>
        </Group>
      </Section>
      <Section head="Anleitung" foot="Ein Schritt pro Zeile. {T} und {L} werden zur echten Seite, z. B. „Fuß der T-Seite ({T})“. Mit {T:e} entsteht „rechte/linke“.">
        <Group>
          <label className="field"><span className="field__label">Ausgangsstellung</span><textarea value={f.startPosition} onChange={set('startPosition')} rows={2} /></label>
          <label className="field"><span className="field__label">Schritte</span><textarea value={f.steps} onChange={set('steps')} rows={5} /></label>
          <label className="field"><span className="field__label">Atmung</span><input value={f.breathing} onChange={set('breathing')} /></label>
        </Group>
      </Section>
      <Section head="Dosierung">
        <Group>
          {([['breaths', 'Atemzüge je Wiederholung'], ['holdSeconds', 'Oder: Halten in Sekunden'], ['reps', 'Wiederholungen'], ['sets', 'Sätze'], ['restSeconds', 'Pause (Sekunden)']] as const).map(([k, l]) => (
            <label key={k} className="field"><span className="field__label">{l}</span><input inputMode="numeric" className="num" value={f[k]} onChange={set(k)} /></label>
          ))}
        </Group>
      </Section>
      <Section head="Mehr">
        <Group>
          <label className="field"><span className="field__label">Hilfsmittel, mit Komma getrennt</span><input value={f.aids} onChange={set('aids')} placeholder="Hocker, Reissäckchen" /></label>
          <label className="field"><span className="field__label">Darauf achten, eine Zeile je Punkt</span><textarea value={f.mistakes} onChange={set('mistakes')} rows={3} /></label>
        </Group>
      </Section>
      {existing && <Section><button className="btn btn--danger-soft" onClick={remove}>Übung löschen</button></Section>}
    </Page>
  )
}
