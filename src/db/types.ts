export type Side = 'links' | 'rechts'
export type Region = 'hochthorakal' | 'thorakal' | 'thorakolumbal' | 'lumbal'

export interface Curve {
  region: Region
  /** Seite, zu der der Bogen nach außen zeigt. */
  convex: Side
  from?: string // z. B. "T3"
  to?: string // z. B. "T10"
  apex?: string // Scheitel, z. B. "T6"
  cobb?: number
}

export interface Profile {
  id: 'me'
  curves: Curve[]
  /** T-Seite = Seite des Rippenbergs, L-Seite = Seite des Lendenbergs (Begriffe der Schroth-Klinik). */
  tSide?: Side
  lSide?: Side
  group?: string // "Gruppe" im Befundblatt
  pattern?: string // "Muster" im Befundblatt
  load?: string // "Belastung"
  relief?: string // Entlastungshaltung
  findingDate?: string
  findingImageId?: string
  aids: string[]
  notes: string
  updatedAt: number
}

export type Category =
  | 'atmung'
  | 'elongation'
  | 'stabilisation'
  | 'mobilisation'
  | 'sprossenwand'
  | 'liegen'
  | 'alltag'
  | 'entlastung'

export type Source = 'therapiebuch' | 'eigene' | 'platzhalter'

export interface Exercise {
  id: string
  title: string
  category: Category
  source: Source
  /** Nur freigegebene Übungen werden in Plänen und von der KI vorgeschlagen. */
  approved: boolean
  startPosition: string
  /**
   * Schritte mit Seiten-Platzhaltern, z. B. "Fuß der T-Seite ({T})". Siehe lib/sides.ts.
   */
  steps: string[]
  breathing?: string
  /** Dauer je Wiederholung in Atemzügen (Schroth-Dosierung „5 × 6“ = 5 Wdh. à 6 Atemzüge). */
  breaths?: number
  holdSeconds?: number
  reps?: number
  sets?: number
  restSeconds?: number
  aids: string[]
  mistakes: string[]
  caution?: string
  imageId?: string
  /** Eigenes Video, nur auf diesem Gerät, nicht in der Sicherung. */
  videoId?: string
  createdAt: number
  updatedAt: number
}

export interface PlanItem {
  exerciseId: string
  sets: number
  reps: number
  /** Hat Vorrang vor holdSeconds, wenn gesetzt. */
  breaths?: number
  holdSeconds: number
  restSeconds: number
  /** Gehört zum 5-Minuten-Training für schlechte Tage. */
  core?: boolean
}

export interface Plan {
  id: string
  name: string
  /** 0 = Montag … 6 = Sonntag */
  weekdays: number[]
  items: PlanItem[]
  active: boolean
  placeholder?: boolean
  createdAt: number
}

export interface Session {
  id: string
  planId: string
  date: string // YYYY-MM-DD
  startedAt: number
  finishedAt?: number
  completed: string[] // exerciseIds
  /** Befinden vor und nach dem Training, für die Auswertung. */
  moodBefore?: Mood
  moodAfter?: Mood
  /** Kurzversion für schlechte Tage. */
  short?: boolean
}

/** 1 = gut, 2 = okay, 3 = mäßig, 4 = schlecht */
export type Mood = 1 | 2 | 3 | 4

export interface DiaryEntry {
  date: string // YYYY-MM-DD, ein Eintrag pro Tag
  mood: Mood
  pain?: number // 0–10
  areas: string[]
  tags: string[]
  note: string
  updatedAt: number
}

export interface MediaItem {
  id: string
  blob: Blob
  kind: 'image' | 'video'
  createdAt: number
}

/** Frage für den nächsten Arzt- oder Therapietermin (in settings.questions). */
export interface Question {
  id: string
  text: string
  done: boolean
  createdAt: number
}

export interface Setting {
  key: string
  value: unknown
}
