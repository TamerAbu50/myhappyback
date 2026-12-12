/**
 * Ton und Sprachansage im Training.
 *
 * Ansagen sind fertige Aufnahmen (public/voice, Stimme „Mona“ von ElevenLabs), weil die
 * eingebaute Sprachausgabe in Home-Bildschirm-Apps auf dem iPhone unzuverlässig ist.
 * Alles läuft über einen AudioContext, der beim ersten Antippen entsperrt wird.
 * Während des Trainings meldet sich die App als Wiedergabe an, damit sie auch bei
 * eingeschaltetem Stummschalter zu hören ist.
 */

export const CLIPS = {
  einatmen: 'Einatmen', ausatmen: 'Ausatmen', letzter: 'Letzter Atemzug. Einatmen', halten: 'Und halten',
  drei: 'Drei', zwei: 'Zwei', eins: 'Eins', gut: 'Gut. Nächste Wiederholung', pause: 'Kurze Pause',
  weiter: 'Weiter geht’s', naechste: 'Nächste Übung', geschafft: 'Geschafft. Das hast du toll gemacht', an: 'Ansage ist an',
} as const
export type Clip = keyof typeof CLIPS

type AudioSessionNav = Navigator & { audioSession?: { type: string } }

let ctx: AudioContext | undefined
const buffers = new Map<Clip, AudioBuffer>()
let loading: Promise<void> | undefined
let current: AudioBufferSourceNode | undefined

function context() {
  ctx ??= new AudioContext()
  return ctx
}

/** Lädt alle Ansagen einmal. Läuft im Hintergrund, Fehler werden ignoriert. */
export function preloadVoice() {
  loading ??= (async () => {
    const base = import.meta.env.BASE_URL
    await Promise.all((Object.keys(CLIPS) as Clip[]).map(async (k) => {
      try {
        const res = await fetch(`${base}voice/${k}.mp3`)
        buffers.set(k, await context().decodeAudioData(await res.arrayBuffer()))
      } catch { /* dann eben ohne diese Ansage */ }
    }))
  })()
  return loading
}

/** Im Antippen aufrufen: entsperrt die Wiedergabe auf iOS. */
export function unlockAudio() {
  const c = context()
  if (c.state !== 'running') void c.resume()
  // Ein stiller Puffer reicht iOS als „Nutzer hat Ton gestartet“
  const s = c.createBufferSource()
  s.buffer = c.createBuffer(1, 1, 22050)
  s.connect(c.destination)
  s.start()
}

/** Während des Trainings auch bei Stummschalter hörbar (iOS 17+). */
export function trainingAudio(on: boolean) {
  const nav = navigator as AudioSessionNav
  try { if (nav.audioSession) nav.audioSession.type = on ? 'playback' : 'auto' } catch { /* älteres iOS */ }
}

export function say(clip: Clip) {
  const buf = buffers.get(clip)
  if (!buf) {
    // Rückfall auf die Systemstimme, falls die Aufnahme nicht geladen ist
    try {
      const u = new SpeechSynthesisUtterance(CLIPS[clip])
      u.lang = 'de-DE'
      window.speechSynthesis?.speak(u)
    } catch { /* keine Ansage möglich */ }
    return
  }
  const c = context()
  if (c.state !== 'running') void c.resume()
  try { current?.stop() } catch { /* schon beendet */ }
  const s = c.createBufferSource()
  s.buffer = buf
  s.connect(c.destination)
  s.start()
  current = s
}

export function stopVoice() {
  try { current?.stop() } catch { /* schon beendet */ }
  current = undefined
}

export function beep(freq = 880, ms = 160, vol = 0.2) {
  try {
    const c = context()
    const o = c.createOscillator()
    const g = c.createGain()
    o.type = 'sine'
    o.frequency.value = freq
    g.gain.setValueAtTime(0.0001, c.currentTime)
    g.gain.exponentialRampToValueAtTime(vol, c.currentTime + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + ms / 1000)
    o.connect(g).connect(c.destination)
    o.start()
    o.stop(c.currentTime + ms / 1000)
  } catch { /* Ton ist optional */ }
}

/** Kleiner Dreiklang als akustisches Lob. */
export const chime = () => [523, 659, 784].forEach((f, i) => setTimeout(() => beep(f, 260, 0.14), i * 110))
