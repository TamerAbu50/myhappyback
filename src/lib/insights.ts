import type { DiaryEntry, Session } from '../db/types'
import { isoDate } from './dates'

export interface Insight { value: string; text: string }

const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length
const f1 = (v: number) => v.toLocaleString('de-DE', { maximumFractionDigits: 1, minimumFractionDigits: 1 })
const nextDay = (d: string) => { const x = new Date(d + 'T12:00'); x.setDate(x.getDate() + 1); return isoDate(x) }

export function rangeDays(days: number) {
  return Array.from({ length: days }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (days - 1 - i)); return isoDate(d) })
}

/** Zusammenhänge aus den eigenen Daten. Nur mit genug Tagen, sonst ehrlich „noch zu wenig“. */
export function insights(diary: DiaryEntry[], sessions: Session[], days: number): Insight[] {
  const from = rangeDays(days)[0]
  const d = diary.filter((e) => e.date >= from)
  const done = sessions.filter((s) => s.finishedAt && s.date >= from)
  const trained = new Set(done.map((s) => s.date))
  const out: Insight[] = []

  const withPain = d.filter((e) => e.pain != null)
  const pT = withPain.filter((e) => trained.has(e.date)).map((e) => e.pain!)
  const pN = withPain.filter((e) => !trained.has(e.date)).map((e) => e.pain!)
  if (pT.length >= 4 && pN.length >= 4) {
    const a = avg(pT), b = avg(pN)
    out.push({ value: `${f1(a)} / ${f1(b)}`, text: `Schmerz im Schnitt an Trainingstagen gegenüber trainingsfreien Tagen (${pT.length} und ${pN.length} Tage).` })
  }

  const byDate = new Map(withPain.map((e) => [e.date, e.pain!]))
  const nT: number[] = [], nN: number[] = []
  for (const e of d) {
    const nx = byDate.get(nextDay(e.date))
    if (nx == null) continue
    ;(trained.has(e.date) ? nT : nN).push(nx)
  }
  if (nT.length >= 4 && nN.length >= 4) {
    out.push({ value: `${f1(avg(nT))} / ${f1(avg(nN))}`, text: 'Schmerz am Tag nach einem Training gegenüber dem Tag nach einem trainingsfreien Tag.' })
  }

  const pairs = done.filter((s) => s.moodBefore && s.moodAfter)
  if (pairs.length >= 3) {
    const better = pairs.filter((s) => s.moodAfter! < s.moodBefore!).length
    const same = pairs.filter((s) => s.moodAfter === s.moodBefore).length
    out.push({ value: `${better} von ${pairs.length}`, text: `Trainings, nach denen es dir besser ging als vorher${same ? ` (${same} gleich)` : ''}.` })
  }

  const areaCount = new Map<string, number>()
  d.forEach((e) => e.areas.forEach((a) => areaCount.set(a, (areaCount.get(a) ?? 0) + 1)))
  const top = [...areaCount].sort((a, b) => b[1] - a[1])[0]
  if (top && top[1] >= 3) out.push({ value: `${top[1]}×`, text: `Am häufigsten notierte Stelle: ${top[0]}.` })

  const tags = new Set(d.flatMap((e) => e.tags))
  let bestTag: { t: string; a: number; b: number; n: number } | undefined
  for (const t of tags) {
    const a = withPain.filter((e) => e.tags.includes(t)).map((e) => e.pain!)
    const b = withPain.filter((e) => !e.tags.includes(t)).map((e) => e.pain!)
    if (a.length < 3 || b.length < 3) continue
    const diff = avg(a) - avg(b)
    if (!bestTag || Math.abs(diff) > Math.abs(bestTag.a - bestTag.b)) bestTag = { t, a: avg(a), b: avg(b), n: a.length }
  }
  if (bestTag && Math.abs(bestTag.a - bestTag.b) >= 1) {
    out.push({ value: `${f1(bestTag.a)} / ${f1(bestTag.b)}`, text: `Schmerz an Tagen mit „${bestTag.t}“ gegenüber den übrigen (${bestTag.n} Tage).` })
  }
  return out
}
