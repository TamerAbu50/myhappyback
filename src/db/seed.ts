import { db, uid } from './db'
import type { Exercise, Plan } from './types'

/**
 * PLATZHALTER. Diese Übungen sind bewusst allgemein gehalten und nicht freigegeben.
 * Sie werden durch die Übungen aus dem Therapiebuch der Klinik ersetzt.
 */
const now = Date.now()
const ph = (e: Omit<Exercise, 'id' | 'source' | 'approved' | 'createdAt' | 'updatedAt'>): Exercise => ({
  ...e,
  id: uid(),
  source: 'platzhalter',
  approved: false,
  createdAt: now,
  updatedAt: now,
})

export const placeholderExercises: Exercise[] = [
  ph({
    title: 'Drehwinkelatmung in Rückenlage',
    category: 'atmung',
    startPosition: 'Rückenlage, Beine angestellt, Reissäckchen nach Vorgabe der Therapeutin.',
    steps: [
      'Becken und Schultergürtel in die eingeübte Korrekturstellung bringen.',
      'Einatmen gezielt in die eingesunkene Seite des Brustkorbs (der Seite gegenüber dem Rippenberg) lenken.',
      'Beim Ausatmen die Korrektur halten und die Rumpfmuskulatur anspannen.',
    ],
    breathing: 'Ruhig durch die Nase ein, durch den Mund aus.',
    holdSeconds: 10,
    reps: 6,
    sets: 2,
    restSeconds: 30,
    aids: ['Reissäckchen'],
    mistakes: ['Pressatmung', 'Schultern ziehen hoch'],
  }),
  ph({
    title: 'Muskelzylinder in Seitlage',
    category: 'stabilisation',
    startPosition: 'Seitlage nach Vorgabe der Therapeutin, Rolle unter dem Scheitel des Hauptbogens.',
    steps: [
      'Körper in die Länge ziehen, Kopf in Verlängerung der Wirbelsäule.',
      'Rumpf als festen Zylinder anspannen.',
      'Spannung halten, ruhig weiteratmen.',
    ],
    holdSeconds: 15,
    reps: 5,
    sets: 2,
    restSeconds: 30,
    aids: ['Rolle', 'Hocker'],
    mistakes: ['Hohlkreuz', 'Becken kippt nach vorn'],
    caution: 'Lagerungsseite vor Aufnahme mit der Therapeutin klären.',
  }),
  ph({
    title: 'Hang an der Sprossenwand mit Korrektur',
    category: 'sprossenwand',
    startPosition: 'Mit dem Rücken zur Sprossenwand, Hüftholz eingehängt.',
    steps: [
      'Hände auf eingeübter Höhe greifen.',
      'Becken korrigieren, Rumpf nach oben strecken.',
      'In die eingesunkene Brustkorbseite einatmen, Spannung halten.',
    ],
    holdSeconds: 20,
    reps: 4,
    sets: 1,
    restSeconds: 45,
    aids: ['Sprossenwand', 'Hüftholz'],
    mistakes: ['Kopf fällt nach vorn'],
  }),
  ph({
    title: 'Korrigiertes Sitzen auf dem Hocker',
    category: 'alltag',
    startPosition: 'Aufrecht auf dem Hocker, Füße hüftbreit.',
    steps: [
      'Becken nach Vorgabe aufrichten.',
      'Rumpf über dem Becken einordnen, Scheitel zur Decke.',
      'Haltung 1 Minute halten und dabei normal weiteratmen.',
    ],
    holdSeconds: 60,
    reps: 3,
    sets: 1,
    restSeconds: 20,
    aids: ['Hocker'],
    mistakes: ['Zusammensinken nach wenigen Sekunden'],
  }),
]

export async function seedIfEmpty() {
  // Nur beim allerersten Start. Wer später alle Übungen löscht, bekommt keine Platzhalter zurück.
  if (await db.settings.get('seeded')) return
  if ((await db.exercises.count()) > 0 || (await db.profile.count()) > 0) {
    await db.settings.put({ key: 'seeded', value: true })
    return
  }
  await db.exercises.bulkAdd(placeholderExercises)
  const plan: Plan = {
    id: uid(),
    name: 'Grundprogramm (Platzhalter)',
    weekdays: [0, 2, 4],
    active: true,
    placeholder: true,
    createdAt: now,
    items: placeholderExercises.map((e) => ({
      exerciseId: e.id,
      sets: e.sets ?? 1,
      reps: e.reps ?? 5,
      holdSeconds: e.holdSeconds ?? 10,
      restSeconds: e.restSeconds ?? 30,
    })),
  }
  await db.plans.add(plan)
  await db.settings.put({ key: 'seeded', value: true })
  await db.profile.add({
    id: 'me',
    // Befunddaten werden bewusst nicht im Code hinterlegt, sondern in der App eingetragen
    // oder per Paket-Import übernommen (Mehr → Daten).
    curves: [],
    aids: ['Sprossenwand', 'Hüftholz', 'Streckstäbe', 'Reissäckchen', 'Pezziball', 'Hocker', 'Massagebälle'],
    notes: '',
    updatedAt: now,
  })
}
