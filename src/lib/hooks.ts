import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { isoDate, weekdayIndex } from './dates'

export const useProfile = () => useLiveQuery(() => db.profile.get('me'))
export const useExercises = () => useLiveQuery(() => db.exercises.orderBy('title').toArray())
export const usePlans = () => useLiveQuery(() => db.plans.toArray())
export const useDiary = () => useLiveQuery(() => db.diary.orderBy('date').reverse().toArray())
export const useDiaryEntry = (date = isoDate()) => useLiveQuery(() => db.diary.get(date), [date])

/** Aktive Pläne, die heute dran sind. */
export const useTodayPlans = () =>
  useLiveQuery(async () => {
    const wd = weekdayIndex()
    const plans = await db.plans.toArray()
    return plans.filter((p) => p.active && p.weekdays.includes(wd))
  })

export const useTodaySessions = () => useLiveQuery(() => db.sessions.where('date').equals(isoDate()).toArray())

export async function setSetting(key: string, value: unknown) {
  await db.settings.put({ key, value })
}
export const useSetting = <T,>(key: string) =>
  useLiveQuery(async () => (await db.settings.get(key))?.value as T | undefined, [key])
