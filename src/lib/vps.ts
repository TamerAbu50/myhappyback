/**
 * Sicherung auf dem eigenen Server (server/ im Repo).
 *
 * Aus dem Passwort entstehen auf dem iPhone zwei Werte: ein Schlüssel zum Verschlüsseln
 * (AES-GCM) und ein Anmeldewert für den Server. Der Server bekommt nur den Anmeldewert
 * und verschlüsselte Pakete, nie das Passwort und nie Klartext.
 */

export class RemoteError extends Error {
  status: number
  constructor(status: number, msg: string) { super(msg); this.status = status }
}

const LS = { url: 'vps.url', auth: 'vps.auth', key: 'vps.key' } as const
const get = (k: string) => localStorage.getItem(k) ?? undefined

export const vpsReady = () => !!get(LS.url) && !!get(LS.auth) && !!get(LS.key)
export const vpsUrl = () => get(LS.url)
export function forgetVps() { Object.values(LS).forEach((k) => localStorage.removeItem(k)) }

const hex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')
const b64 = (b: Uint8Array) => { let s = ''; b.forEach((x) => (s += String.fromCharCode(x))); return btoa(s) }
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))

export const normalizeUrl = (u: string) => {
  const t = u.trim().replace(/\/+$/, '')
  return /^https?:\/\//.test(t) ? t : `https://${t}`
}

async function derive(url: string, password: string) {
  const enc = new TextEncoder()
  const base = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits'])
  const salt = enc.encode(`schroth-begleiter:v1:${new URL(url).host}`)
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 600_000 }, base, 512))
  return { key: bits.slice(0, 32), auth: hex(bits.slice(32)) }
}

let cryptoKey: CryptoKey | undefined
async function key() {
  cryptoKey ??= await crypto.subtle.importKey('raw', unb64(get(LS.key)!), 'AES-GCM', false, ['encrypt', 'decrypt'])
  return cryptoKey
}

export async function encrypt(plain: Uint8Array): Promise<Uint8Array> {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(), plain as BufferSource))
  const out = new Uint8Array(12 + ct.length)
  out.set(iv); out.set(ct, 12)
  return out
}

export async function decrypt(box: Uint8Array): Promise<Uint8Array> {
  try {
    return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: box.slice(0, 12) }, await key(), box.slice(12)))
  } catch {
    throw new RemoteError(0, 'Die Sicherung lässt sich mit diesem Passwort nicht entschlüsseln.')
  }
}

async function call(path: string, init: RequestInit = {}, url = get(LS.url), auth = get(LS.auth)) {
  if (!url) throw new RemoteError(0, 'Eigener Server ist nicht eingerichtet.')
  let res: Response
  try {
    res = await fetch(url + path, { ...init, cache: 'no-store', headers: { ...(auth ? { Authorization: `Bearer ${auth}` } : {}), ...init.headers } })
  } catch {
    throw new RemoteError(0, 'Server nicht erreichbar. Internet prüfen oder später erneut versuchen.')
  }
  if (!res.ok) {
    let msg = `Server antwortet mit Fehler ${res.status}.`
    try { msg = (await res.json()).error ?? msg } catch { /* kein JSON */ }
    throw new RemoteError(res.status, msg)
  }
  return res
}

/** Erste Verbindung: Passwort prüfen bzw. Server mit Einrichtungscode anlegen. */
export async function connectVps(rawUrl: string, password: string, code: string) {
  const url = normalizeUrl(rawUrl)
  const d = await derive(url, password)
  const res = await call('/v1/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code, auth: d.auth }) }, url, undefined)
  const { existing } = await res.json() as { existing: boolean }
  localStorage.setItem(LS.url, url)
  localStorage.setItem(LS.auth, d.auth)
  localStorage.setItem(LS.key, b64(d.key))
  cryptoKey = undefined
  return { existing }
}

export const vps = {
  async read(): Promise<{ version: string; bytes: Uint8Array } | undefined> {
    try {
      const res = await call('/v1/data')
      return { version: (res.headers.get('ETag') ?? '').replace(/"/g, ''), bytes: await decrypt(new Uint8Array(await res.arrayBuffer())) }
    } catch (e) {
      if (e instanceof RemoteError && e.status === 404) return undefined
      throw e
    }
  },
  async write(plain: Uint8Array, version?: string) {
    const res = await call('/v1/data', { method: 'PUT', headers: { 'Content-Type': 'application/octet-stream', ...(version ? { 'If-Match': `"${version}"` } : {}) }, body: await encrypt(plain) as BufferSource })
    return ((await res.json()) as { version: string }).version
  },
  async listMedia() { return new Set<string>(await (await call('/v1/media')).json()) },
  async putMedia(id: string, plain: Uint8Array) {
    await call(`/v1/media/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/octet-stream' }, body: await encrypt(plain) as BufferSource })
  },
  async getMedia(id: string) { return decrypt(new Uint8Array(await (await call(`/v1/media/${id}`)).arrayBuffer())) },
  async ping() { await call('/v1/ping') },
}
