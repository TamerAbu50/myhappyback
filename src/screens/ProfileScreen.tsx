import { db } from '../db/db'
import type { Curve, Profile, Region, Side } from '../db/types'
import { Group, Note, Page, Section } from '../components/ui'
import { useProfile } from '../lib/hooks'
import { useMediaUrl } from '../lib/media'

const REGIONS: Region[] = ['hochthorakal', 'thorakal', 'thorakolumbal', 'lumbal']
export const REGION_LABEL: Record<Region, string> = {
  hochthorakal: 'Hochthorakal', thorakal: 'Thorakal (Brust)', thorakolumbal: 'Thorakolumbal (Übergang)', lumbal: 'Lumbal (Lende)',
}
const cap = (s: string) => s[0].toUpperCase() + s.slice(1)

function SidePicker({ value, onChange, label }: { value?: Side; onChange: (s: Side) => void; label: string }) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {(['links', 'rechts'] as const).map((s) => (
        <button key={s} aria-pressed={value === s} onClick={() => onChange(s)}>{cap(s)}</button>
      ))}
    </div>
  )
}

function TextField({ label, value, placeholder, onSave, numeric }: { label: string; value?: string | number; placeholder?: string; onSave: (v: string) => void; numeric?: boolean }) {
  return (
    <label className="field"><span className="field__label">{label}</span>
      <input key={String(value ?? '')} defaultValue={value ?? ''} placeholder={placeholder} inputMode={numeric ? 'numeric' : undefined}
        className={numeric ? 'num' : undefined} onBlur={(e) => e.target.value !== String(value ?? '') && onSave(e.target.value.trim())} />
    </label>
  )
}

export default function ProfileScreen() {
  const p = useProfile()
  const findingUrl = useMediaUrl(p?.findingImageId)
  if (!p) return null
  const save = (patch: Partial<Profile>) => db.profile.update('me', { ...patch, updatedAt: Date.now() })
  const setCurve = (i: number, patch: Partial<Curve>) => save({ curves: p.curves.map((c, k) => (k === i ? { ...c, ...patch } : c)) })

  return (
    <Page title="Mein Rücken" back="/mehr" sub>
      <Section>
        <Note kind="info" icon="spine">Aus T-Seite und L-Seite berechnet die App bei jeder Übung, welche Seite gemeint ist. Bitte mit dem Befundblatt abgleichen.</Note>
      </Section>

      <Section head="Seiten" foot="T-Seite: Seite des Rippenbergs. L-Seite: Seite des Lendenbergs.">
        <Group>
          <div className="field"><span className="field__label">T-Seite</span><SidePicker label="T-Seite" value={p.tSide} onChange={(s) => save({ tSide: s })} /></div>
          <div className="field"><span className="field__label">L-Seite</span><SidePicker label="L-Seite" value={p.lSide} onChange={(s) => save({ lSide: s })} /></div>
        </Group>
      </Section>

      {p.curves.map((c, i) => (
        <Section key={i} head={`Bogen ${i + 1}`}>
          <Group>
            <label className="field"><span className="field__label">Abschnitt</span>
              <select value={c.region} onChange={(e) => setCurve(i, { region: e.target.value as Region })}>
                {REGIONS.map((r) => <option key={r} value={r}>{REGION_LABEL[r]}</option>)}
              </select>
            </label>
            <div className="field"><span className="field__label">Bogen zeigt nach</span><SidePicker label="Konvexe Seite" value={c.convex} onChange={(s) => setCurve(i, { convex: s })} /></div>
            <TextField label="Von – bis" value={[c.from, c.to].filter(Boolean).join('–')} placeholder="z. B. T3–T10"
              onSave={(v) => { const [from, to] = v.split(/[–-]/).map((x) => x.trim() || undefined); setCurve(i, { from, to }) }} />
            <TextField label="Scheitel" value={c.apex} placeholder="z. B. T6" onSave={(v) => setCurve(i, { apex: v || undefined })} />
            <TextField label="Cobb-Winkel in Grad" value={c.cobb} numeric onSave={(v) => setCurve(i, { cobb: v === '' ? undefined : Number(v) })} />
            <button className="row row--danger" onClick={() => save({ curves: p.curves.filter((_, k) => k !== i) })}>
              <span className="row__body"><span className="row__title">Bogen entfernen</span></span>
            </button>
          </Group>
        </Section>
      ))}
      <Section>
        <button className="btn btn--plain" onClick={() => save({ curves: [...p.curves, { region: 'thorakal', convex: p.tSide ?? 'rechts' }] })}>Bogen hinzufügen</button>
      </Section>

      <Section head="Befundblatt">
        <Group>
          <TextField label="Muster" value={p.pattern} onSave={(v) => save({ pattern: v || undefined })} />
          <TextField label="Gruppe" value={p.group} onSave={(v) => save({ group: v || undefined })} />
          <TextField label="Belastung" value={p.load} placeholder="z. B. T-Seite" onSave={(v) => save({ load: v || undefined })} />
          <TextField label="Entlastungshaltung" value={p.relief} placeholder="z. B. Seitenlage auf der L-Seite" onSave={(v) => save({ relief: v || undefined })} />
          <TextField label="Datum des Befunds" value={p.findingDate} onSave={(v) => save({ findingDate: v || undefined })} />
        </Group>
      </Section>

      {findingUrl && (
        <Section head="Foto des Befundblatts">
          <a href={findingUrl} target="_blank" rel="noreferrer"><img src={findingUrl} alt="Befundblatt aus dem Therapiebuch" className="photo" /></a>
        </Section>
      )}

      <Section head="Hilfsmittel zu Hause">
        <Group>
          <label className="field">
            <textarea key={p.aids.join()} defaultValue={p.aids.join(', ')} rows={2} aria-label="Hilfsmittel"
              onBlur={(e) => save({ aids: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })} />
          </label>
        </Group>
      </Section>
      <Section head="Hinweise für Training und KI">
        <Group>
          <label className="field">
            <textarea defaultValue={p.notes} rows={3} placeholder="z. B. keine starke Seitneigung zur T-Seite" aria-label="Hinweise"
              onBlur={(e) => save({ notes: e.target.value })} />
          </label>
        </Group>
      </Section>
    </Page>
  )
}
