import type { Category, Source } from '../db/types'

export const CATEGORY: Record<Category, { label: string; icon: string }> = {
  atmung: { label: 'Atmung', icon: 'lungs' },
  elongation: { label: 'Aufrichtung', icon: 'spine' },
  stabilisation: { label: 'Stabilisation', icon: 'person' },
  mobilisation: { label: 'Mobilisation', icon: 'bolt' },
  sprossenwand: { label: 'Sprossenwand', icon: 'plan' },
  liegen: { label: 'Im Liegen', icon: 'bed' },
  alltag: { label: 'Alltag', icon: 'today' },
  entlastung: { label: 'Entlastung', icon: 'bed' },
}
export const CATEGORIES = Object.keys(CATEGORY) as Category[]

export const SOURCE: Record<Source, string> = {
  therapiebuch: 'Therapiebuch',
  eigene: 'Eigene',
  platzhalter: 'Platzhalter',
}

export const DIARY_TAGS = ['Gut geschlafen', 'Schlecht geschlafen', 'Viel gesessen', 'Stress', 'Periode', 'TENS', 'Wärme', 'Bewegung']
export const BODY_AREAS = ['Nacken', 'Schulter links', 'Schulter rechts', 'BWS links', 'BWS rechts', 'Übergang BWS/LWS links', 'Übergang BWS/LWS rechts', 'Rippen links', 'Rippen rechts', 'LWS', 'Becken/Hüfte']
