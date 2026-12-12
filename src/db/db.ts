import Dexie, { type EntityTable } from 'dexie'
import type { DiaryEntry, Exercise, MediaItem, Plan, Profile, Session, Setting } from './types'

export const db = new Dexie('schroth-begleiter') as Dexie & {
  profile: EntityTable<Profile, 'id'>
  exercises: EntityTable<Exercise, 'id'>
  plans: EntityTable<Plan, 'id'>
  sessions: EntityTable<Session, 'id'>
  diary: EntityTable<DiaryEntry, 'date'>
  media: EntityTable<MediaItem, 'id'>
  settings: EntityTable<Setting, 'key'>
}

db.version(1).stores({
  profile: 'id',
  exercises: 'id, category, source, approved, title',
  plans: 'id, active',
  sessions: 'id, planId, date',
  diary: 'date, mood',
  media: 'id',
  settings: 'key',
})

// v2: Profil auf T-/L-Seite umgestellt
db.version(2).stores({}).upgrade(async (tx) => {
  await tx.table('profile').toCollection().modify((p: Record<string, unknown>) => {
    const curves = (p.curves as { segment?: string; convex: string; cobb?: number }[] | undefined) ?? []
    const bws = curves.find((c) => c.segment === 'BWS')
    const lws = curves.find((c) => c.segment === 'LWS')
    p.curves = curves.filter((c) => c.segment).map((c) => ({
      region: c.segment === 'BWS' ? 'thorakal' : c.segment === 'LWS' ? 'lumbal' : 'hochthorakal',
      convex: c.convex, cobb: c.cobb,
    }))
    p.tSide = p.tSide ?? bws?.convex
    p.lSide = p.lSide ?? lws?.convex
    delete p.name
    delete p.schrothType
  })
})

export const uid = () => crypto.randomUUID()
