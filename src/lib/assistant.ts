import Anthropic from '@anthropic-ai/sdk'
import { db } from '../db/db'
import type { Mood } from '../db/types'
import { resolveSides } from './sides'
import { isoDate } from './dates'
import { CATEGORY } from './labels'

export interface ChatMsg { role: 'user' | 'assistant'; text: string; note?: string }

const MOOD: Record<Mood, string> = { 1: 'gut', 2: 'okay', 3: 'mäßig', 4: 'schlecht' }

/** Fester Teil der Anweisung. Bleibt gleich, damit er im Zwischenspeicher bleibt. */
const RULES = `Du bist der Assistent im Schroth-Begleiter, einer privaten iPhone-App für eine erwachsene Frau mit Skoliose, die nach der Schroth-Methode trainiert. Unten stehen ihr Profil, ihre freigegebenen Übungen und ihre Einträge der letzten zwei Wochen.

So antwortest du:
- Auf Deutsch, in der Du-Form, warm und ermutigend, kurz und konkret. Meist drei bis acht Sätze.
- Schlichter Text. Höchstens kurze Listen mit „- “ am Zeilenanfang. Keine Überschriften, keine Tabellen, kein Fettdruck.
- Übungen schlägst du nur aus der Liste „Freigegebene Übungen“ vor, mit ihrem genauen Namen. Du erfindest keine neuen Übungen und änderst keine Dosierung. Fehlt etwas Passendes, sag das und verweise auf die Therapeutin.
- Seitenangaben (links/rechts) nimmst du nur aus dem Profil. Fehlen sie dort, nennst du keine Seite.
- Du stellst keine Diagnosen, gibst keine Medikamentenempfehlungen und änderst keine Therapie. Bei Fragen dazu verweist du freundlich an Ärztin oder Therapeutin.
- Warnzeichen: Brustschmerz oder Atemnot, Taubheit im Gesäß- oder Genitalbereich, neue Probleme mit Blase oder Darm: sofort Notruf 112. Neue Taubheit oder Schwäche in Armen oder Beinen, Fieber, Schmerz nach Sturz oder Unfall: heute noch ärztlich abklären, außerhalb der Sprechzeiten 116 117. Nennt sie so etwas, steht dieser Hinweis an erster Stelle.
- Beziehst du dich auf ihre Einträge, nenne das Datum. Deute Zusammenhänge vorsichtig („könnte“, „fällt auf“), nie als Tatsache.
- Schmerztage sind keine Rückschläge. Lob echte Fortschritte konkret, ohne zu übertreiben.`

export async function buildContext() {
  const [profile, exercises, plans, diary, sessions] = await Promise.all([
    db.profile.get('me'), db.exercises.toArray(), db.plans.toArray(), db.diary.toArray(), db.sessions.toArray(),
  ])
  const since = new Date(); since.setDate(since.getDate() - 14)
  const from = isoDate(since)
  const side = (t: string) => resolveSides(t, profile)
  const lines: string[] = [`Heute ist ${new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}.`, '', '## Profil']
  if (profile) {
    lines.push(`T-Seite (Rippenberg): ${profile.tSide ?? 'nicht eingetragen'}; L-Seite (Lendenwulst): ${profile.lSide ?? 'nicht eingetragen'}`)
    profile.curves.forEach((c) => lines.push(`Bogen ${c.region}, konvex ${c.convex}${c.cobb != null ? `, Cobb ${c.cobb}°` : ''}`))
    if (profile.relief) lines.push(`Entlastungshaltung: ${side(profile.relief)}`)
    if (profile.aids.length) lines.push(`Hilfsmittel: ${profile.aids.join(', ')}`)
  } else lines.push('Kein Profil eingetragen.')

  lines.push('', '## Freigegebene Übungen')
  for (const e of exercises.filter((x) => x.approved)) {
    const dose = [e.reps && `${e.reps} Wiederholungen`, e.breaths ? `je ${e.breaths} Atemzüge` : e.holdSeconds && `je ${e.holdSeconds} s halten`].filter(Boolean).join(', ')
    lines.push(`- ${e.title} (${CATEGORY[e.category].label}${dose ? `; ${dose}` : ''}). Ausgangsstellung: ${side(e.startPosition)} Ablauf: ${e.steps.map(side).join(' ')}${e.caution ? ` Vorsicht: ${e.caution}` : ''}`)
  }
  const active = plans.filter((p) => p.active && !p.placeholder)
  if (active.length) lines.push('', '## Pläne', ...active.map((p) => `- ${p.name}: ${p.items.length} Übungen, Wochentage ${p.weekdays.map((d) => ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'][d]).join(', ')}`))

  lines.push('', '## Tagebuch der letzten 14 Tage')
  const recent = diary.filter((d) => d.date >= from).sort((a, b) => a.date.localeCompare(b.date))
  if (!recent.length) lines.push('Keine Einträge.')
  recent.forEach((d) => lines.push(`- ${d.date}: Befinden ${MOOD[d.mood]}${d.pain != null ? `, Schmerz ${d.pain}/10` : ''}${d.areas.length ? `, Stellen: ${d.areas.join(', ')}` : ''}${d.tags.length ? `, ${d.tags.join(', ')}` : ''}${d.note ? `, Notiz: ${d.note}` : ''}`))

  lines.push('', '## Trainings der letzten 14 Tage')
  const done = sessions.filter((s) => s.finishedAt && s.date >= from).sort((a, b) => a.date.localeCompare(b.date))
  if (!done.length) lines.push('Keine.')
  done.forEach((s) => lines.push(`- ${s.date}: ${s.completed.length} Übungen${s.moodBefore && s.moodAfter ? `, Befinden vorher ${MOOD[s.moodBefore]}, nachher ${MOOD[s.moodAfter]}` : ''}`))
  return lines.join('\n')
}

export class AssistantError extends Error {}

/** Streamt eine Antwort. `onText` bekommt den bisherigen Text. */
export async function ask(key: string, history: ChatMsg[], onText: (snapshot: string) => void): Promise<ChatMsg> {
  const client = new Anthropic({ apiKey: key, dangerouslyAllowBrowser: true, maxRetries: 2 })
  const context = await buildContext()
  try {
    const stream = client.beta.messages.stream({
      model: 'claude-opus-5-5',
      max_tokens: 4000,
      output_config: { effort: 'low' },
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: [
        { type: 'text', text: RULES },
        { type: 'text', text: context, cache_control: { type: 'ephemeral' } },
      ],
      messages: history.map((m) => ({ role: m.role, content: m.text })),
    })
    stream.on('text', (_d, snap) => onText(snap))
    const msg = await stream.finalMessage()
    const text = msg.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('').trim()
    if (msg.stop_reason === 'refusal') {
      return { role: 'assistant', text: text || 'Dazu kann ich leider nichts sagen. Frag bitte deine Ärztin oder Therapeutin.', note: 'Die Anfrage wurde aus Sicherheitsgründen abgelehnt.' }
    }
    const fellBack = msg.content.some((b) => b.type === 'fallback')
    return { role: 'assistant', text, note: fellBack ? 'Diese Antwort kam von einem Ersatzmodell.' : msg.stop_reason === 'max_tokens' ? 'Die Antwort wurde gekürzt.' : undefined }
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) throw new AssistantError('Der KI-Schlüssel stimmt nicht. Bitte unter Daten & Einstellungen prüfen.')
    if (e instanceof Anthropic.PermissionDeniedError) throw new AssistantError('Der KI-Schlüssel hat keinen Zugriff auf dieses Modell.')
    if (e instanceof Anthropic.RateLimitError) throw new AssistantError('Gerade zu viele Anfragen. Bitte in einer Minute noch einmal.')
    if (e instanceof Anthropic.APIConnectionError) throw new AssistantError('Keine Verbindung. Bist du online?')
    if (e instanceof Anthropic.APIError) throw new AssistantError(`Der Assistent ist gerade nicht erreichbar (${e.status ?? 'Fehler'}).`)
    throw e
  }
}
