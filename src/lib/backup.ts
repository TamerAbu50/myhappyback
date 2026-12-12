import { db } from '../db/db'
import type { Exercise, MediaItem, Plan, Profile } from '../db/types'

/** Ergebnis für die Meldung in der App. */
export type ImportResult = { kind: 'backup' } | { kind: 'paket'; exercises: number; plans: number }

export async function importFile(file: File): Promise<ImportResult> {
  const data = JSON.parse(await file.text())
  if (data.app !== 'schroth-begleiter') throw new Error('Diese Datei gehört nicht zu dieser App.')
  const media = await Promise.all((data.media ?? []).map(async (m: { blob: string }) => ({ ...m, blob: await (await fetch(m.blob)).blob() })))
  if (data.kind === 'paket') return importPackage(data, media)
  await db.transaction('rw', [db.profile, db.exercises, db.plans, db.sessions, db.diary, db.media, db.settings], async () => {
    // Videos sind nie in einer Sicherung, deshalb bleiben sie erhalten
    await Promise.all([db.profile.clear(), db.exercises.clear(), db.plans.clear(), db.sessions.clear(), db.diary.clear(), db.media.filter((m) => m.kind !== 'video').delete()])
    await db.profile.bulkPut(data.profile)
    await db.exercises.bulkPut(data.exercises)
    await db.plans.bulkPut(data.plans)
    await db.sessions.bulkPut(data.sessions)
    await db.diary.bulkPut(data.diary)
    await db.media.bulkPut(media)
    await db.settings.bulkPut(data.settings ?? [])
  })
  return { kind: 'backup' }
}

/**
 * Übungspaket (z. B. aus dem Therapiebuch): ergänzt Übungen, Bilder, Profil und Pläne,
 * ohne Tagebuch oder Trainingsverlauf anzufassen. Platzhalter werden entfernt.
 */
async function importPackage(data: { profile?: Partial<Profile>; exercises?: Exercise[]; plans?: Plan[] }, media: MediaItem[]): Promise<ImportResult> {
  const exercises = data.exercises ?? []
  const plans = data.plans ?? []
  await db.transaction('rw', [db.profile, db.exercises, db.plans, db.media], async () => {
    // Bilder und Übungen nur ergänzen. Eine Übung, die seit dem Paket bearbeitet wurde, bleibt wie sie ist.
    const haveMedia = new Set(await db.media.toCollection().primaryKeys())
    await db.media.bulkAdd(media.filter((m) => !haveMedia.has(m.id)))
    const cur = new Map((await db.exercises.toArray()).map((e) => [e.id, e]))
    await db.exercises.bulkPut(exercises.filter((e) => !cur.has(e.id) || cur.get(e.id)!.updatedAt <= e.updatedAt))
    await db.exercises.where('source').equals('platzhalter').delete()
    const existing = await db.plans.toArray()
    await db.plans.bulkDelete(existing.filter((p) => p.placeholder).map((p) => p.id))
    // Vorhandene Pläne mit gleicher ID behalten, damit eigene Änderungen nicht verloren gehen
    await db.plans.bulkAdd(plans.filter((p) => !existing.some((e) => e.id === p.id)))
    if (data.profile) {
      // Nur leere Felder füllen, damit in der App korrigierte Angaben erhalten bleiben
      const cur: Record<string, unknown> = { id: 'me', curves: [], aids: [], notes: '', ...(await db.profile.get('me')) }
      for (const [k, v] of Object.entries(data.profile)) {
        const c = cur[k]
        if (c == null || c === '' || (Array.isArray(c) && c.length === 0)) cur[k] = v
      }
      await db.profile.put({ ...(cur as unknown as Profile), updatedAt: Date.now() })
    }
  })
  return { kind: 'paket', exercises: exercises.length, plans: plans.length }
}

export function download(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const a = Object.assign(document.createElement('a'), { href: url, download: name })
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Wiederkehrende Kalendertermine als Ersatz für Push-Erinnerungen auf iOS. */
export function buildIcs(plans: Plan[], trainTime: string, diaryTime: string, appUrl: string) {
  const BYDAY = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU']
  const d = new Date()
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
  const hm = (t: string) => t.replace(':', '') + '00'
  const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z'
  const ev = (uid: string, title: string, time: string, rule: string, desc: string) => [
    'BEGIN:VEVENT', `UID:${uid}@schroth-begleiter`, `DTSTAMP:${stamp}`, `DTSTART;TZID=Europe/Berlin:${ymd}T${hm(time)}`,
    'DURATION:PT20M', `RRULE:${rule}`, `SUMMARY:${title}`, `DESCRIPTION:${desc}`, `URL:${appUrl}`,
    'BEGIN:VALARM', 'TRIGGER:PT0M', 'ACTION:DISPLAY', `DESCRIPTION:${title}`, 'END:VALARM', 'END:VEVENT',
  ]
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Schroth-Begleiter//DE', 'CALSCALE:GREGORIAN']
  for (const p of plans.filter((p) => p.active && p.weekdays.length)) {
    lines.push(...ev(`plan-${p.id}`, `Schroth: ${p.name}`, trainTime, `FREQ=WEEKLY;BYDAY=${p.weekdays.map((w) => BYDAY[w]).join(',')}`, 'Training in der App starten.'))
  }
  lines.push(...ev('diary', 'Wie geht es dir heute?', diaryTime, 'FREQ=DAILY', 'Kurz ins Tagebuch eintragen.'))
  lines.push('END:VCALENDAR')
  return lines.join('\r\n')
}
