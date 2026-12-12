import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { DiaryEntry } from '../db/types'
import { isoDate, weekdayIndex, WEEKDAYS_SHORT } from '../lib/dates'
import { MOOD_LABEL } from './Face'
import { Icon } from './Icon'

export function Calendar({ diary, trained }: { diary: DiaryEntry[]; trained: Set<string> }) {
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1) })
  const navigate = useNavigate()
  const today = isoDate()
  const byDate = new Map(diary.map((e) => [e.date, e]))
  const lead = weekdayIndex(month)
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const shift = (n: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1))
  const isCurrent = month.getFullYear() === new Date().getFullYear() && month.getMonth() === new Date().getMonth()

  return (
    <div>
      <div className="cal__head">
        <button className="navbtn navbtn--icon" aria-label="Vorheriger Monat" onClick={() => shift(-1)}><Icon name="back" /></button>
        <span className="cal__month">{month.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })}</span>
        <button className="navbtn navbtn--icon" aria-label="Nächster Monat" onClick={() => shift(1)} disabled={isCurrent} style={isCurrent ? { opacity: 0.35 } : undefined}><Icon name="chevron" /></button>
      </div>
      <div className="cal__grid">
        {WEEKDAYS_SHORT.map((w) => <span key={w} className="cal__wd">{w}</span>)}
        {Array.from({ length: lead }, (_, i) => <span key={'x' + i} />)}
        {Array.from({ length: days }, (_, i) => {
          const date = isoDate(new Date(month.getFullYear(), month.getMonth(), i + 1))
          const e = byDate.get(date)
          const t = trained.has(date)
          const label = [new Date(date + 'T12:00').toLocaleDateString('de-DE', { day: 'numeric', month: 'long' }), e && MOOD_LABEL[e.mood], e?.pain != null && `Schmerz ${e.pain}`, t && 'trainiert'].filter(Boolean).join(', ')
          return (
            <button key={date} className={`cal__day${t ? ' cal__day--train' : ''}${date === today ? ' cal__day--today' : ''}`}
              data-m={e?.mood} disabled={date > today} aria-label={label}
              onClick={() => navigate(date === today ? '/tagebuch' : `/tagebuch/${date}`)}>
              {i + 1}
            </button>
          )
        })}
      </div>
      <div className="cal__legend" aria-hidden="true">
        <span><i style={{ background: 'var(--mood-1)' }} />Gut</span>
        <span><i style={{ background: 'var(--mood-2)' }} />Okay</span>
        <span><i style={{ background: 'var(--mood-3)' }} />Mäßig</span>
        <span><i style={{ background: 'var(--mood-4)' }} />Schlecht</span>
        <span><i style={{ boxShadow: 'inset 0 0 0 2px var(--action)' }} />Training</span>
      </div>
    </div>
  )
}
