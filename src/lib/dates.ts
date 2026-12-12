export const isoDate = (d = new Date()) => {
  const z = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`
}

/** 0 = Montag … 6 = Sonntag */
export const weekdayIndex = (d = new Date()) => (d.getDay() + 6) % 7

export const WEEKDAYS_SHORT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']
export const WEEKDAYS_LONG = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag']

export const formatLong = (d = new Date()) =>
  d.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })

/** „gerade eben“, „vor 12 Min.“, „heute 14:20“, „gestern 09:10“, „3. Dez.“ */
export function ago(ts?: number) {
  if (!ts) return 'noch nie'
  const diff = Date.now() - ts
  if (diff < 60_000) return 'gerade eben'
  if (diff < 3_600_000) return `vor ${Math.round(diff / 60_000)} Min.`
  const d = new Date(ts)
  const hm = d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })
  if (isoDate(d) === isoDate()) return `heute ${hm}`
  if (isoDate(d) === isoDate(new Date(Date.now() - 86_400_000))) return `gestern ${hm}`
  return d.toLocaleDateString('de-DE', { day: 'numeric', month: 'short' })
}
export const daysSince = (ts?: number) => (ts ? Math.floor((Date.now() - ts) / 86_400_000) : Infinity)
