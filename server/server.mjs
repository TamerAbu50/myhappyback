// Sicherungsdienst für den Schroth-Begleiter. Ohne Abhängigkeiten, Node 22.
//
// Speichert nur verschlüsselte Pakete: Die App verschlüsselt auf dem iPhone mit einem
// Schlüssel aus dem Passwort, der Server sieht nie Klartext und kennt das Passwort nicht.
// Ein Server = ein Tresor. Angelegt wird er einmalig mit dem Einrichtungscode aus .env.

import { createServer } from 'node:http'
import { createHash, timingSafeEqual } from 'node:crypto'
import { mkdir, readFile, writeFile, readdir, rename, rm, stat } from 'node:fs/promises'
import { join } from 'node:path'

const DIR = process.env.DATA_DIR ?? '/data'
const PORT = Number(process.env.PORT ?? 8787)
const SETUP_CODE = process.env.SETUP_CODE ?? ''
const ORIGINS = (process.env.ALLOWED_ORIGINS ?? 'https://tamerabu50.github.io').split(',').map((s) => s.trim())
const KEEP = Number(process.env.KEEP_VERSIONS ?? 60)
const MAX_BODY = 25 * 1024 * 1024

const AUTH = join(DIR, 'auth.json')
const CURRENT = join(DIR, 'data.bin')
const VERSIONS = join(DIR, 'versions')
const MEDIA = join(DIR, 'media')

await mkdir(VERSIONS, { recursive: true })
await mkdir(MEDIA, { recursive: true })

const sha = (s) => createHash('sha256').update(s).digest('hex')
const exists = (p) => stat(p).then(() => true, () => false)

// ---------- Schutz gegen Raten ----------
const fails = new Map()
function blocked(ip) {
  const f = fails.get(ip)
  return !!f && f.n >= 10 && Date.now() - f.t < 15 * 60_000
}
function failed(ip) {
  const f = fails.get(ip)
  fails.set(ip, f && Date.now() - f.t < 15 * 60_000 ? { n: f.n + 1, t: f.t } : { n: 1, t: Date.now() })
}

async function authHash() {
  try { return JSON.parse(await readFile(AUTH, 'utf8')).hash } catch { return undefined }
}
function same(a, b) {
  const x = Buffer.from(a), y = Buffer.from(b)
  return x.length === y.length && timingSafeEqual(x, y)
}
const tokenOf = (req) => (req.headers.authorization ?? '').replace(/^Bearer\s+/i, '')

async function body(req) {
  const chunks = []
  let size = 0
  for await (const c of req) {
    size += c.length
    if (size > MAX_BODY) throw Object.assign(new Error('zu groß'), { status: 413 })
    chunks.push(c)
  }
  return Buffer.concat(chunks)
}

// Atomar schreiben, damit ein Absturz nie eine halbe Datei hinterlässt
async function put(path, buf) {
  const tmp = `${path}.${process.pid}.tmp`
  await writeFile(tmp, buf)
  await rename(tmp, path)
}

async function version() {
  try { return (await readFile(CURRENT + '.v', 'utf8')).trim() } catch { return undefined }
}

async function prune() {
  const files = (await readdir(VERSIONS)).filter((f) => f.endsWith('.bin')).sort()
  for (const f of files.slice(0, Math.max(0, files.length - KEEP))) await rm(join(VERSIONS, f))
}

function send(res, status, data, headers = {}) {
  const buf = Buffer.isBuffer(data) ? data : Buffer.from(typeof data === 'string' ? data : JSON.stringify(data ?? {}))
  res.writeHead(status, { 'Content-Length': buf.length, 'Cache-Control': 'no-store', ...headers })
  res.end(buf)
}

const server = createServer(async (req, res) => {
  const origin = req.headers.origin
  if (origin && (ORIGINS.includes(origin) || /^http:\/\/localhost(:\d+)?$/.test(origin))) {
    res.setHeader('Access-Control-Allow-Origin', origin)
    res.setHeader('Vary', 'Origin')
    res.setHeader('Access-Control-Allow-Methods', 'GET, PUT, POST, OPTIONS')
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type, If-Match')
    res.setHeader('Access-Control-Expose-Headers', 'ETag')
    res.setHeader('Access-Control-Max-Age', '86400')
  }
  if (req.method === 'OPTIONS') return send(res, 204, '')

  const url = new URL(req.url ?? '/', 'http://x')
  const ip = (req.headers['x-forwarded-for']?.split(',')[0] ?? req.socket.remoteAddress ?? '').trim()
  try {
    if (url.pathname === '/health') return send(res, 200, { ok: true })
    if (blocked(ip)) return send(res, 429, { error: 'Zu viele Fehlversuche. Bitte 15 Minuten warten.' })

    // Einmalig anlegen. Danach meldet sich jedes Gerät mit demselben Passwort hier an.
    if (url.pathname === '/v1/register' && req.method === 'POST') {
      const { code, auth } = JSON.parse((await body(req)).toString() || '{}')
      if (typeof auth !== 'string' || auth.length !== 64) return send(res, 400, { error: 'Ungültige Anfrage.' })
      const h = await authHash()
      if (h) {
        if (same(h, sha(auth))) return send(res, 200, { ok: true, existing: true })
        failed(ip)
        return send(res, 401, { error: 'Passwort passt nicht zu diesem Server.' })
      }
      if (!SETUP_CODE || typeof code !== 'string' || !same(sha(code.trim()), sha(SETUP_CODE))) {
        failed(ip)
        return send(res, 401, { error: 'Einrichtungscode stimmt nicht.' })
      }
      await put(AUTH, JSON.stringify({ hash: sha(auth), created: new Date().toISOString() }))
      return send(res, 201, { ok: true, existing: false })
    }

    const h = await authHash()
    if (!h) return send(res, 409, { error: 'Server ist noch nicht eingerichtet.' })
    if (!same(h, sha(tokenOf(req)))) { failed(ip); return send(res, 401, { error: 'Passwort passt nicht zu diesem Server.' }) }

    if (url.pathname === '/v1/ping') return send(res, 200, { ok: true })

    if (url.pathname === '/v1/data') {
      if (req.method === 'GET') {
        const v = await version()
        if (!v) return send(res, 404, { error: 'Noch keine Sicherung.' })
        return send(res, 200, await readFile(CURRENT), { 'Content-Type': 'application/octet-stream', ETag: `"${v}"` })
      }
      if (req.method === 'PUT') {
        const buf = await body(req)
        const cur = await version()
        const want = (req.headers['if-match'] ?? '').replace(/"/g, '')
        if (cur && want !== cur) return send(res, 412, { error: 'Auf dem Server liegt ein neuerer Stand.' })
        const stamp = new Date().toISOString().replace(/[:.]/g, '-')
        await put(join(VERSIONS, `${stamp}.bin`), buf)
        await put(CURRENT, buf)
        await put(CURRENT + '.v', `${Date.now().toString(36)}-${sha(buf).slice(0, 10)}`)
        await prune()
        return send(res, 200, { version: await version() })
      }
    }

    if (url.pathname === '/v1/media' && req.method === 'GET') {
      return send(res, 200, (await readdir(MEDIA)).filter((f) => /^[\w-]+$/.test(f)))
    }
    const m = url.pathname.match(/^\/v1\/media\/([\w-]{1,64})$/)
    if (m) {
      const p = join(MEDIA, m[1])
      if (req.method === 'GET') {
        if (!(await exists(p))) return send(res, 404, { error: 'Bild fehlt.' })
        return send(res, 200, await readFile(p), { 'Content-Type': 'application/octet-stream' })
      }
      if (req.method === 'PUT') { await put(p, await body(req)); return send(res, 200, { ok: true }) }
    }

    return send(res, 404, { error: 'Unbekannt.' })
  } catch (e) {
    return send(res, e.status ?? 500, { error: e.status ? e.message : 'Serverfehler.' })
  }
})

server.listen(PORT, () => console.log(`Sicherungsdienst läuft auf Port ${PORT}`))
