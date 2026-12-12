import type { Profile } from '../db/types'
import { resolveSides } from '../lib/sides'

/** Zeigt Text mit aufgelösten Seiten; die eingesetzte Seite wird hervorgehoben. */
export function SideText({ text, profile }: { text: string; profile?: Profile }) {
  // „T-Seite“/„L-Seite“ ohne folgende Klammer bekommt die echte Seite automatisch angehängt.
  text = text.replace(/\b([TL])-Seite\b(?!\s*\()/g, '$1-Seite ({$1})')
  const parts = text.split(/(\{[TL](?::e)?\})/g)
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith('{') ? <span key={i} className="side">{resolveSides(p, profile)}</span> : <span key={i}>{p}</span>,
      )}
    </>
  )
}
