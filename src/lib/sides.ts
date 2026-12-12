import type { Profile, Side } from '../db/types'

const adj = (s: Side) => (s === 'links' ? 'linke' : 'rechte')

/**
 * Ersetzt Seiten-Platzhalter durch die echte Seite aus dem Profil.
 *   {T}   → Seite des Rippenbergs, z. B. "rechts"
 *   {L}   → Seite des Lendenbergs, z. B. "links"
 *   {T:e} → Adjektivform, z. B. "rechte"
 * Fehlt die Angabe im Profil, bleibt ein Hinweis stehen, damit nie eine falsche Seite erscheint.
 */
export const SIDE_TOKEN = /\{([TL])(:e)?\}/g

export function resolveSides(text: string, profile?: Pick<Profile, 'tSide' | 'lSide'>): string {
  return text.replace(SIDE_TOKEN, (_m, which: 'T' | 'L', e?: string) => {
    const side = which === 'T' ? profile?.tSide : profile?.lSide
    if (!side) return `[${which}-Seite im Profil eintragen]`
    return e ? adj(side) : side
  })
}
