import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import type { DiaryEntry, Plan, Session } from '../db/types'
import { isoDate, weekdayIndex } from './dates'

/**
 * Belohnung nach Wochenziel. Grundsatz: Schmerztage brechen nichts.
 * Ein Schontag (Befinden „schlecht“ oder Schmerz ab 7) senkt das Ziel der Woche um eins.
 */
export const isRestDay = (e?: DiaryEntry) => !!e && (e.mood === 4 || (e.pain ?? 0) >= 7)

export const mondayOf = (d: Date) => {
  const m = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  m.setDate(m.getDate() - weekdayIndex(m))
  return m
}
const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x }

export interface DayInfo { date: string; trained: boolean; planned: boolean; rest: boolean; today: boolean; future: boolean }
export interface Stats {
  trainings: number
  exercises: number
  minutes: number
  trainedDays: Set<string>
  goal: number
  week: { done: number; goal: number; rest: number; days: DayInfo[]; met: boolean }
  streakWeeks: number
  bestDiaryRun: number
  diaryCount: number
  metWeeks: number
}

export function defaultGoal(plans: Plan[]) {
  const days = new Set(plans.filter((p) => p.active && !p.placeholder).flatMap((p) => p.weekdays))
  return days.size || 3
}

export function computeStats(sessions: Session[], diary: DiaryEntry[], plans: Plan[], goalSetting?: number, now = new Date()): Stats {
  const goal = goalSetting ?? defaultGoal(plans)
  const finished = sessions.filter((s) => s.finishedAt)
  const trainedDays = new Set(finished.map((s) => s.date))
  const byDate = new Map(diary.map((e) => [e.date, e]))
  const plannedWd = new Set(plans.filter((p) => p.active).flatMap((p) => p.weekdays))
  const today = isoDate(now)

  const weekInfo = (monday: Date) => {
    const days: DayInfo[] = Array.from({ length: 7 }, (_, i) => {
      const d = addDays(monday, i)
      const date = isoDate(d)
      return { date, trained: trainedDays.has(date), planned: plannedWd.has(i), rest: isRestDay(byDate.get(date)), today: date === today, future: date > today }
    })
    const done = days.filter((d) => d.trained).length
    const rest = days.filter((d) => d.rest && !d.trained).length
    const eff = Math.max(0, goal - rest)
    return { done, goal: eff, rest, days, met: done >= eff }
  }

  // Serie: volle Wochen mit erreichtem Ziel, rückwärts ab letzter Woche; die laufende zählt, sobald sie erreicht ist.
  const first = [...trainedDays, ...diary.map((e) => e.date)].sort()[0]
  const thisMonday = mondayOf(now)
  const week = weekInfo(thisMonday)
  let streakWeeks = week.met && week.done > 0 ? 1 : 0
  let metWeeks = streakWeeks
  if (first) {
    const firstMonday = isoDate(mondayOf(new Date(first + 'T12:00')))
    let counting = true
    for (let m = addDays(thisMonday, -7); isoDate(m) >= firstMonday; m = addDays(m, -7)) {
      const w = weekInfo(m)
      const ok = w.met && (w.done > 0 || w.rest > 0)
      if (ok) metWeeks++
      if (counting && ok) streakWeeks++
      else counting = false
    }
  }

  // Längste Tagebuch-Folge
  const dates = diary.map((e) => e.date).sort()
  let best = 0, run = 0, prev = ''
  for (const d of dates) {
    run = prev && isoDate(addDays(new Date(prev + 'T12:00'), 1)) === d ? run + 1 : 1
    best = Math.max(best, run)
    prev = d
  }

  return {
    trainings: finished.length,
    exercises: finished.reduce((t, s) => t + s.completed.length, 0),
    minutes: Math.round(finished.reduce((t, s) => t + Math.max(0, (s.finishedAt! - s.startedAt) / 60000), 0)),
    trainedDays,
    goal,
    week,
    streakWeeks,
    bestDiaryRun: best,
    diaryCount: diary.length,
    metWeeks,
  }
}

export interface Badge { id: string; title: string; sub: string; icon: string; test: (s: Stats) => boolean }
export const BADGES: Badge[] = [
  { id: 'first', title: 'Erster Schritt', sub: 'Erstes Training', icon: 'play', test: (s) => s.trainings >= 1 },
  { id: 'week', title: 'Wochenziel', sub: 'Eine Woche geschafft', icon: 'check', test: (s) => s.metWeeks >= 1 },
  { id: 't10', title: 'Dranbleiberin', sub: '10 Trainings', icon: 'medal', test: (s) => s.trainings >= 10 },
  { id: 'diary7', title: 'Achtsam', sub: '7 Tage Tagebuch am Stück', icon: 'diary', test: (s) => s.bestDiaryRun >= 7 },
  { id: 't25', title: 'Rückenwind', sub: '25 Trainings', icon: 'leaf', test: (s) => s.trainings >= 25 },
  { id: 'streak4', title: 'Ein Monat', sub: '4 Wochen in Folge', icon: 'calendar', test: (s) => s.streakWeeks >= 4 },
  { id: 'ex100', title: 'Hundert', sub: '100 Übungen', icon: 'lungs', test: (s) => s.exercises >= 100 },
  { id: 't50', title: 'Aufrecht', sub: '50 Trainings', icon: 'spine', test: (s) => s.trainings >= 50 },
  { id: 'streak12', title: 'Ein Quartal', sub: '12 Wochen in Folge', icon: 'sparkle', test: (s) => s.streakWeeks >= 12 },
]
export const earned = (s: Stats) => BADGES.filter((b) => b.test(s))

export function useStats() {
  return useLiveQuery(async () => {
    const [sessions, diary, plans, goal] = await Promise.all([
      db.sessions.toArray(), db.diary.toArray(), db.plans.toArray(), db.settings.get('weeklyGoal'),
    ])
    return computeStats(sessions, diary, plans, goal?.value as number | undefined)
  })
}

/** Abzeichen, die mit dieser Sitzung neu dazugekommen sind. */
export async function newBadgesFor(sessionId: string) {
  const [sessions, diary, plans, goal] = await Promise.all([
    db.sessions.toArray(), db.diary.toArray(), db.plans.toArray(), db.settings.get('weeklyGoal'),
  ])
  const g = goal?.value as number | undefined
  const after = computeStats(sessions, diary, plans, g)
  const before = computeStats(sessions.filter((s) => s.id !== sessionId), diary, plans, g)
  const had = new Set(earned(before).map((b) => b.id))
  return { stats: after, fresh: earned(after).filter((b) => !had.has(b.id)), weekJustMet: after.week.met && !before.week.met }
}
