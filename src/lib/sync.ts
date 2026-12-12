import { useSyncExternalStore } from 'react'
import { db } from '../db/db'
import { connectVps, forgetVps, RemoteError, vps, vpsReady, vpsUrl } from './vps'

/**
 * Datensicherung ausserhalb des Browsers.
 *
 * 1. Cloud, automatisch, eines von beiden:
 *    a) eigener Server (lib/vps.ts): Ende-zu-Ende verschlüsselt, der Server hält die letzten Stände.
 *    b) privates GitHub-Repo (data.json + media/<id>.jpg), jeder Stand als Commit.
 * 2. Datei: Teilen-Menü von iOS („In Dateien sichern“ → iCloud Drive).
 *
 * Zugangsdaten und Status liegen in localStorage, nicht in der Datenbank,
 * damit sie nie in einem Backup landen.
 */

const LS = {
  repo: 'sync.repo', token: 'sync.token', auto: 'sync.auto', dirty: 'sync.dirty',
  sha: 'sync.sha', media: 'sync.media', lastCloud: 'sync.lastCloud', lastFile: 'sync.lastFile',
  error: 'sync.error', device: 'sync.device', checked: 'sync.checked',
} as const
const get = (k: string) => localStorage.getItem(k) ?? undefined
const set = (k: string, v?: string) => (v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v))

const deviceId = () => get(LS.device) ?? (set(LS.device, crypto.randomUUID()), get(LS.device)!)

// ---------- Status für die Oberfläche ----------

export interface SyncState {
  provider?: 'vps' | 'github'
  server?: string
  repo?: string
  hasToken: boolean
  auto: boolean
  busy: boolean
  dirty: boolean
  lastCloud?: number
  lastFile?: number
  error?: string
}
let busy = false
let snapshot: SyncState = readState()
const listeners = new Set<() => void>()
function readState(): SyncState {
  return {
    provider: provider(), server: vpsUrl()?.replace(/^https?:\/\//, ''),
    repo: get(LS.repo), hasToken: !!get(LS.token), auto: get(LS.auto) !== '0', busy,
    dirty: get(LS.dirty) === '1', lastCloud: Number(get(LS.lastCloud)) || undefined,
    lastFile: Number(get(LS.lastFile)) || undefined, error: get(LS.error),
  }
}
function emit() { snapshot = readState(); listeners.forEach((l) => l()) }
export const useSync = () => useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), () => snapshot)

function provider(): SyncState['provider'] {
  return vpsReady() ? 'vps' : get(LS.repo) && get(LS.token) ? 'github' : undefined
}
export const cloudReady = () => !!provider()
/** Jüngste erfolgreiche Sicherung, egal ob Cloud oder Datei. */
export const lastBackup = (s: SyncState) => Math.max(s.lastCloud ?? 0, s.lastFile ?? 0) || undefined

// ---------- Datenstand ----------

type Snapshot = Awaited<ReturnType<typeof collect>>
const SECRET_SETTINGS = ['anthropicKey']

/** Videos sind zu groß für die Sicherung und bleiben nur auf dem Gerät. */
export const backupMedia = async () => (await db.media.toArray()).filter((m) => m.kind !== 'video')

async function collect() {
  const media = await backupMedia()
  return {
    app: 'schroth-begleiter', version: 2, kind: 'sync', exportedAt: new Date().toISOString(), device: deviceId(),
    profile: await db.profile.toArray(), exercises: await db.exercises.toArray(), plans: await db.plans.toArray(),
    sessions: await db.sessions.toArray(), diary: await db.diary.toArray(),
    settings: (await db.settings.toArray()).filter((s) => !SECRET_SETTINGS.includes(s.key)),
    media: media.map(({ id, kind, createdAt, blob }) => ({ id, kind, createdAt, type: blob.type || 'image/jpeg' })),
  }
}

let muted = false
/** Ersetzt den kompletten Datenstand. Löst selbst keine neue Sicherung aus. */
async function replaceAll(data: Snapshot, media: { id: string; kind: 'image' | 'video'; createdAt: number; blob: Blob }[]) {
  muted = true
  try {
    await db.transaction('rw', [db.profile, db.exercises, db.plans, db.sessions, db.diary, db.media, db.settings], async () => {
      await Promise.all([db.profile.clear(), db.exercises.clear(), db.plans.clear(), db.sessions.clear(), db.diary.clear(), db.media.filter((m) => m.kind !== 'video').delete()])
      await db.profile.bulkPut(data.profile)
      await db.exercises.bulkPut(data.exercises)
      await db.plans.bulkPut(data.plans)
      await db.sessions.bulkPut(data.sessions)
      await db.diary.bulkPut(data.diary)
      await db.media.bulkPut(media)
      await db.settings.bulkPut(data.settings ?? [])
    })
  } finally { muted = false }
}

// ---------- GitHub ----------

const b64 = {
  fromBytes(bytes: Uint8Array) {
    let s = ''
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
    return btoa(s)
  },
  toBytes(str: string) { return Uint8Array.from(atob(str.replace(/\s/g, '')), (c) => c.charCodeAt(0)) },
}

class GitHubError extends RemoteError {}

async function gh(path: string, init: RequestInit & { raw?: boolean } = {}) {
  const repo = get(LS.repo), token = get(LS.token)
  if (!repo || !token) throw new Error('Cloud-Sicherung ist nicht eingerichtet.')
  const res = await fetch(`https://api.github.com/repos/${repo}${path}`, {
    ...init, cache: 'no-store',
    headers: {
      Authorization: `Bearer ${token}`, 'X-GitHub-Api-Version': '2022-11-28',
      Accept: init.raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json',
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
    },
  })
  if (!res.ok) {
    const msg = res.status === 401 ? 'Zugangsschlüssel ungültig oder abgelaufen.'
      : res.status === 403 ? 'Kein Schreibrecht. Beim Schlüssel „Contents: Read and write“ für dieses Repo freigeben.'
      : res.status === 404 ? 'Repo nicht gefunden oder Schlüssel hat keinen Zugriff darauf.'
      : `GitHub antwortet mit Fehler ${res.status}.`
    throw new GitHubError(res.status, msg)
  }
  return res
}

async function readRemote(): Promise<{ sha: string; data: Snapshot } | undefined> {
  try {
    const meta = await (await gh('/contents/data.json')).json() as { sha: string; content?: string; encoding?: string }
    const text = meta.encoding === 'base64' && meta.content
      ? new TextDecoder().decode(b64.toBytes(meta.content))
      : await (await gh('/contents/data.json', { raw: true })).text()
    return { sha: meta.sha, data: JSON.parse(text) }
  } catch (e) {
    if (e instanceof GitHubError && e.status === 404) {
      await gh('') // Repo selbst erreichbar? Sonst echten Fehler zeigen.
      return undefined
    }
    throw e
  }
}

async function putFile(path: string, base64: string, message: string, sha?: string) {
  const res = await gh(`/contents/${path}`, { method: 'PUT', body: JSON.stringify({ message, content: base64, sha }) })
  return ((await res.json()) as { content: { sha: string } }).content.sha
}

async function uploadMedia() {
  const done = new Set<string>(JSON.parse(get(LS.media) ?? '[]'))
  const missing = (await backupMedia()).filter((m) => !done.has(m.id))
  if (!missing.length) return
  // Was schon im Repo liegt, nicht erneut hochladen
  try {
    const list = await (await gh('/contents/media')).json() as { name: string }[]
    list.forEach((f) => done.add(f.name.replace(/\.[^.]+$/, '')))
  } catch (e) { if (!(e instanceof GitHubError && e.status === 404)) throw e }
  for (const m of missing.filter((m) => !done.has(m.id))) {
    await putFile(`media/${m.id}.jpg`, b64.fromBytes(new Uint8Array(await m.blob.arrayBuffer())), `Bild ${m.id}`)
    done.add(m.id)
    set(LS.media, JSON.stringify([...done]))
  }
  set(LS.media, JSON.stringify([...done]))
}

const CONFLICT = 'In der Cloud liegt ein neuerer Stand von einem anderen Gerät. Unter Mehr → Daten entscheiden: wiederherstellen oder überschreiben.'

/** Nach dem ersten Erfolg auf dem eigenen Server wird GitHub nicht mehr gebraucht. */
function retireGithub() { if (provider() === 'vps' && get(LS.token)) { set(LS.repo); set(LS.token) } }

async function backupToVps(force: boolean) {
  const done = new Set<string>(JSON.parse(get(LS.media) ?? '[]'))
  const missing = (await backupMedia()).filter((m) => !done.has(m.id))
  if (missing.length) {
    const have = await vps.listMedia()
    for (const m of missing) {
      if (!have.has(m.id)) await vps.putMedia(m.id, new Uint8Array(await m.blob.arrayBuffer()))
      done.add(m.id)
      set(LS.media, JSON.stringify([...done]))
    }
  }
  const data = await collect()
  const json = new TextEncoder().encode(JSON.stringify(data))
  let version = get(LS.sha)
  try {
    version = await vps.write(json, version)
  } catch (e) {
    if (!(e instanceof RemoteError && e.status === 412)) throw e
    // Zwischendurch hat jemand gesichert: nur überschreiben, wenn es dieses Gerät war oder es so gewollt ist
    const remote = await vps.read()
    const other = remote && (JSON.parse(new TextDecoder().decode(remote.bytes)) as Snapshot).device !== deviceId()
    if (other && !force) throw new Error(CONFLICT)
    version = await vps.write(json, remote?.version)
  }
  set(LS.sha, version)
}

/** Lädt den aktuellen Stand hoch. force: auch wenn zuletzt ein anderes Gerät gesichert hat. */
export async function backupToCloud({ force = false } = {}) {
  if (busy) return
  busy = true; emit()
  try {
    if (provider() === 'vps') {
      await backupToVps(force)
      retireGithub()
    } else {
      await uploadMedia()
      const data = await collect()
      const json = new TextEncoder().encode(JSON.stringify(data, null, 1))
      let sha = get(LS.sha)
      const remote = await readRemote()
      if (remote && remote.sha !== sha) {
        // Jemand anderes (z. B. ein zweites Gerät) hat zwischendurch gesichert: nicht blind überschreiben.
        if (!force && remote.data.device !== deviceId()) throw new Error(CONFLICT)
        sha = remote.sha
      }
      if (!remote) sha = undefined
      set(LS.sha, await putFile('data.json', b64.fromBytes(json), `Sicherung ${data.exportedAt.slice(0, 16).replace('T', ' ')}`, sha))
    }
    set(LS.lastCloud, String(Date.now()))
    set(LS.dirty)
    set(LS.error)
  } catch (e) {
    set(LS.error, (e as Error).message)
    throw e
  } finally { busy = false; emit() }
}

/** Stand aus der Cloud holen und lokal alles ersetzen. */
export async function restoreFromCloud() {
  busy = true; emit()
  try {
    const onVps = provider() === 'vps'
    const v = onVps ? await vps.read() : undefined
    const remote = onVps
      ? v && { sha: v.version, data: JSON.parse(new TextDecoder().decode(v.bytes)) as Snapshot }
      : await readRemote()
    if (!remote) throw new Error('In der Cloud liegt noch keine Sicherung.')
    const media = []
    for (const m of remote.data.media ?? []) {
      const blob = onVps ? await vps.getMedia(m.id) as BlobPart : await (await gh(`/contents/media/${m.id}.jpg`, { raw: true })).blob()
      media.push({ id: m.id, kind: m.kind, createdAt: m.createdAt, blob: new Blob([blob], { type: m.type }) })
    }
    await replaceAll(remote.data, media)
    set(LS.sha, remote.sha)
    retireGithub()
    set(LS.media, JSON.stringify(media.map((m) => m.id)))
    set(LS.lastCloud, String(Date.now()))
    set(LS.dirty); set(LS.error)
  } finally { busy = false; emit() }
}

/** Neue Verbindung: prüft Zugriff und meldet, ob in der Cloud schon ein Stand liegt. */
export async function connectCloud(repo: string, token: string) {
  set(LS.repo, repo.trim().replace(/^https?:\/\/github\.com\//, '').replace(/\.git$/, '').replace(/\/$/, ''))
  set(LS.token, token.trim())
  set(LS.sha); set(LS.media); set(LS.error)
  emit()
  try {
    const remote = await readRemote()
    return remote ? { exportedAt: remote.data.exportedAt, diary: remote.data.diary.length, sessions: remote.data.sessions.length, sha: remote.sha } : undefined
  } catch (e) {
    // Ungültige Zugangsdaten nicht behalten, damit das Formular wieder erscheint
    set(LS.token); set(LS.error); emit(); throw e
  }
}

export function disconnectCloud() {
  Object.values(LS).filter((k) => k !== LS.device && k !== LS.lastFile).forEach((k) => set(k))
  forgetVps()
  emit()
}

/** Eigenen Server verbinden. Meldet, ob dort schon ein Stand liegt. GitHub bleibt bis zur ersten Sicherung. */
export async function connectServer(url: string, password: string, code: string) {
  await connectVps(url, password, code)
  set(LS.sha); set(LS.media); set(LS.error); set(LS.checked)
  emit()
  try {
    const v = await vps.read()
    if (!v) return undefined
    const d = JSON.parse(new TextDecoder().decode(v.bytes)) as Snapshot
    return { exportedAt: d.exportedAt, diary: d.diary.length, sessions: d.sessions.length }
  } catch (e) {
    forgetVps(); emit(); throw e
  }
}

/**
 * Einmal am Tag prüfen, ob der Zugang noch gilt. Sonst fiele ein abgelaufener
 * Schlüssel erst auf, wenn die nächste Änderung nicht mehr gesichert werden kann.
 */
async function checkCloud() {
  if (!cloudReady() || !navigator.onLine || Date.now() - (Number(get(LS.checked)) || 0) < 86_400_000) return
  try {
    if (provider() === 'vps') await vps.ping()
    else await gh('')
    set(LS.checked, String(Date.now()))
  } catch (e) {
    if (e instanceof RemoteError && e.status) { set(LS.error, e.message); emit() }
  }
}

export function setAuto(on: boolean) { set(LS.auto, on ? '1' : '0'); emit() }

// ---------- Automatik ----------

let timer: ReturnType<typeof setTimeout> | undefined
function schedule(delay = 4000) {
  clearTimeout(timer)
  if (!cloudReady() || get(LS.auto) === '0') return
  timer = setTimeout(() => { backupToCloud().catch(() => {}) }, delay)
}

function markDirty() {
  if (muted) return
  if (get(LS.dirty) !== '1') { set(LS.dirty, '1'); emit() }
  schedule()
}

/** Einmal beim Start aufrufen: beobachtet alle Änderungen und sichert kurz danach. */
export function startAutoBackup() {
  for (const t of db.tables) {
    t.hook('creating', () => { markDirty() })
    t.hook('updating', () => { markDirty() })
    t.hook('deleting', () => { markDirty() })
  }
  // Offene Änderungen vom letzten Mal nachholen
  if (get(LS.dirty) === '1') schedule(1500)
  else void checkCloud()
  // Beim Verlassen der App sofort sichern
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && get(LS.dirty) === '1') schedule(0)
  })
  window.addEventListener('online', () => { if (get(LS.dirty) === '1') schedule(500) })
}

// ---------- Datei-Sicherung ----------

export async function backupToFile() {
  const media = await backupMedia()
  const data = {
    ...(await collect()), kind: 'backup',
    media: await Promise.all(media.map(async (m) => ({ id: m.id, kind: m.kind, createdAt: m.createdAt, blob: await blobToDataUrl(m.blob) }))),
  }
  const name = `rueckenapp-backup-${data.exportedAt.slice(0, 10)}.json`
  const file = new File([JSON.stringify(data)], name, { type: 'application/json' })
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: name }) } catch (e) {
      if ((e as Error).name === 'AbortError') return false
      throw e
    }
  } else {
    const url = URL.createObjectURL(file)
    Object.assign(document.createElement('a'), { href: url, download: name }).click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  set(LS.lastFile, String(Date.now())); emit()
  return true
}

const blobToDataUrl = (b: Blob) =>
  new Promise<string>((res) => { const r = new FileReader(); r.onload = () => res(r.result as string); r.readAsDataURL(b) })

// ---------- Speicherschutz ----------

export async function storageInfo() {
  const persisted = (await navigator.storage?.persisted?.()) ?? false
  const est = await navigator.storage?.estimate?.()
  return { persisted, usage: est?.usage }
}
export async function requestPersist() { return (await navigator.storage?.persist?.()) ?? false }
