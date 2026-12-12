import { useEffect, useRef, useState } from 'react'
import { db } from '../db/db'
import { Group, Note, Page, Row, Section } from '../components/ui'
import { buildIcs, download, importFile } from '../lib/backup'
import { setSetting, usePlans, useSetting } from '../lib/hooks'
import { ago, daysSince } from '../lib/dates'
import {
  backupToCloud, backupToFile, connectCloud, disconnectCloud, lastBackup, requestPersist, restoreFromCloud,
  setAuto, storageInfo, useSync,
} from '../lib/sync'

type Msg = { kind: 'info' | 'danger'; text: string }

export default function DataScreen() {
  const plans = usePlans()
  const key = useSetting<string>('anthropicKey')
  const trainTime = useSetting<string>('trainTime') ?? '18:00'
  const diaryTime = useSetting<string>('diaryTime') ?? '20:30'
  const spb = useSetting<number>('secPerBreath') ?? 6
  const file = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState<Msg>()
  const sync = useSync()
  const [storage, setStorage] = useState<{ persisted: boolean; usage?: number }>()
  const [repo, setRepo] = useState('')
  const [token, setToken] = useState('')

  useEffect(() => { storageInfo().then(setStorage) }, [])

  const run = async (fn: () => Promise<unknown>, ok?: string) => {
    setMsg(undefined)
    try { await fn(); if (ok) setMsg({ kind: 'info', text: ok }) } catch (e) { setMsg({ kind: 'danger', text: (e as Error).message }) }
  }

  const onImport = async (f?: File) => {
    if (!f) return
    const isPackage = f.name.includes('paket')
    if (!isPackage && !confirm('Backup einspielen? Alle aktuellen Daten in der App werden durch das Backup ersetzt.')) return
    await run(async () => {
      const r = await importFile(f)
      setMsg({ kind: 'info', text: r.kind === 'paket' ? `Paket übernommen: ${r.exercises} Übungen, ${r.plans} Plan. Tagebuch, Verlauf und deine Änderungen bleiben erhalten.` : 'Backup eingespielt.' })
    })
    if (file.current) file.current.value = ''
  }

  const connect = () => run(async () => {
    const remote = await connectCloud(repo, token)
    setToken('')
    if (remote && confirm(`In der Cloud liegt schon ein Stand vom ${new Date(remote.exportedAt).toLocaleString('de-DE')} (${remote.diary} Tagebucheinträge, ${remote.sessions} Trainings).\n\nOK: diesen Stand auf das iPhone holen.\nAbbrechen: den Stand dieses iPhones hochladen.`)) {
      await restoreFromCloud()
      setMsg({ kind: 'info', text: 'Verbunden. Der Stand aus der Cloud ist jetzt auf dem iPhone.' })
    } else {
      await backupToCloud({ force: true })
      setMsg({ kind: 'info', text: 'Verbunden und gesichert. Ab jetzt sichert die App jede Änderung automatisch.' })
    }
  })

  const conflict = sync.error?.includes('anderen Gerät')
  const last = lastBackup(sync)
  const stale = daysSince(last) >= 7

  return (
    <Page title="Daten" back="/mehr" sub>
      <Section>
        {conflict ? (
          <Note>Auf einem anderen Gerät wurde inzwischen gesichert. Bitte unten entscheiden, welcher Stand gilt. Bis dahin sichert die App nicht automatisch.</Note>
        ) : sync.error ? (
          <Note kind="danger">Automatische Sicherung gestört: {sync.error}</Note>
        ) : sync.repo && sync.hasToken ? (
          <Note kind="info" icon="check">
            {sync.dirty ? 'Änderungen werden gleich gesichert.' : `Alles gesichert, zuletzt ${ago(sync.lastCloud)}.`} Jede Änderung landet automatisch in deinem privaten GitHub-Repo, jeder Stand bleibt dort abrufbar.
          </Note>
        ) : (
          <Note kind={stale ? 'warn' : 'info'} icon={stale ? 'alert' : 'check'}>
            Deine Daten liegen auf diesem iPhone{last ? `, letzte Sicherung ${ago(last)}` : ' und sind noch nirgends gesichert'}. Richte unten die automatische Cloud-Sicherung ein oder sichere regelmäßig in iCloud Drive.
          </Note>
        )}
      </Section>

      {msg && <Section><Note kind={msg.kind} icon={msg.kind === 'info' ? 'check' : 'alert'}>{msg.text}</Note></Section>}

      {conflict && (
        <Section head="Zwei Stände gefunden" foot="Alte Stände gehen in keinem Fall verloren, sie bleiben in der Git-Historie des Repos.">
          <Group>
            <Row chevron={false} title="Stand aus der Cloud holen" sub="Ersetzt die Daten auf diesem iPhone"
              onClick={() => confirm('Daten auf diesem iPhone durch den Cloud-Stand ersetzen?') && run(restoreFromCloud, 'Cloud-Stand übernommen.')} />
            <Row chevron={false} title="Diesen iPhone-Stand hochladen" sub="Wird zum neuen Cloud-Stand"
              onClick={() => run(() => backupToCloud({ force: true }), 'Gesichert.')} />
          </Group>
        </Section>
      )}

      <Section head="Automatische Cloud-Sicherung"
        foot={sync.repo && sync.hasToken ? undefined : <>Ein privates GitHub-Repo nur für die Daten, z. B. „myhappyback-daten“, und ein Fine-grained Token mit Zugriff nur auf dieses Repo, Recht „Contents: Read and write“. Der Token bleibt auf diesem iPhone.</>}>
        {sync.repo && sync.hasToken ? (
          <Group>
            <Row chevron={false} icon="cloud" tone="mint" title={sync.busy ? 'Sichert …' : 'Jetzt sichern'} detail={ago(sync.lastCloud)}
              onClick={() => !sync.busy && run(() => backupToCloud(), 'Gesichert.')} />
            <label className="row row--static">
              <span className="row__body"><span className="row__title">Automatisch sichern</span><span className="row__sub" style={{ display: 'block' }}>Wenige Sekunden nach jeder Änderung</span></span>
              <input type="checkbox" role="switch" className="switch" checked={sync.auto} onChange={(e) => setAuto(e.target.checked)} />
            </label>
            <Row chevron={false} title="Aus der Cloud wiederherstellen" sub={sync.repo}
              onClick={() => confirm('Alle Daten auf diesem iPhone durch den letzten Cloud-Stand ersetzen?') && run(restoreFromCloud, 'Wiederhergestellt.')} />
            <Row chevron={false} danger title="Cloud-Sicherung trennen"
              onClick={() => confirm('Verbindung trennen? Die Daten in der Cloud und auf dem iPhone bleiben erhalten.') && disconnectCloud()} />
          </Group>
        ) : (
          <Group>
            <label className="field"><span className="field__label">GitHub-Repo</span>
              <input value={repo} onChange={(e) => setRepo(e.target.value)} placeholder="name/myhappyback-daten" autoCapitalize="off" autoCorrect="off" spellCheck={false} />
            </label>
            <label className="field"><span className="field__label">Zugangs-Token</span>
              <input type="password" value={token} onChange={(e) => setToken(e.target.value)} placeholder="github_pat_…" autoComplete="off" />
            </label>
            <Row chevron={false} icon="cloud" tone="mint" title={sync.busy ? 'Verbinde …' : 'Verbinden und sichern'}
              onClick={() => repo.includes('/') && token && !sync.busy ? connect() : setMsg({ kind: 'danger', text: 'Bitte Repo als „name/repo“ und den Token eintragen.' })} />
          </Group>
        )}
      </Section>

      <Section head="Sicherung als Datei" foot="„In Dateien sichern“ wählen und einen Ordner in iCloud Drive nehmen. Ein Backup ersetzt beim Einspielen alle Daten, ein Übungspaket ergänzt nur. Den KI-Schlüssel und den Token enthält beides nicht.">
        <Group>
          <Row chevron={false} icon="tray" tone="rose" title="In iCloud Drive sichern" detail={ago(sync.lastFile)}
            onClick={() => run(async () => { if (await backupToFile()) setMsg({ kind: 'info', text: 'Backup erstellt.' }) })} />
          <Row chevron={false} title="Backup oder Paket einspielen" onClick={() => file.current?.click()} />
        </Group>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => onImport(e.target.files?.[0])} />
      </Section>

      <Section head="Speicher auf diesem iPhone" foot="Dauerhaft heißt: iOS räumt die Daten nicht von selbst auf. Verloren gehen sie nur, wenn du das App-Symbol löschst oder in Safari die Websitedaten löschst. Dafür ist die Sicherung da.">
        <Group>
          <Row chevron={false} title="Dauerhaft gespeichert"
            detail={storage == null ? '…' : storage.persisted ? <span className="badge badge--ok">Ja</span> : <span className="badge">Nein</span>}
            onClick={storage?.persisted ? undefined : async () => { await requestPersist(); setStorage(await storageInfo()) }} />
          {storage?.usage != null && <Row chevron={false} title="Belegt" detail={`${(storage.usage / 1e6).toFixed(1)} MB`} />}
        </Group>
      </Section>

      <Section head="Erinnerungen" foot="Erzeugt wiederkehrende Termine für deinen Kalender: an Trainingstagen und täglich für das Tagebuch. Nach Änderungen am Plan neu exportieren und die alten Termine löschen.">
        <Group>
          <label className="field"><span className="field__label">Training um</span>
            <input type="time" value={trainTime} onChange={(e) => setSetting('trainTime', e.target.value)} />
          </label>
          <label className="field"><span className="field__label">Tagebuch um</span>
            <input type="time" value={diaryTime} onChange={(e) => setSetting('diaryTime', e.target.value)} />
          </label>
          <Row chevron={false} title="Kalendertermine exportieren"
            onClick={() => plans && download('schroth-erinnerungen.ics', buildIcs(plans, trainTime, diaryTime, location.origin + location.pathname), 'text/calendar')} />
        </Group>
      </Section>

      <Section head="Training" foot="Wie lange ein Atemzug im Player dauert. Danach richtet sich der Takt bei Übungen, die in Atemzügen dosiert sind.">
        <Group>
          <div className="field">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <span className="field__label">Dauer eines Atemzugs</span><b className="num">{spb} s</b>
            </div>
            <input className="range range--plain" type="range" min={3} max={12} step={1} value={spb} aria-label="Dauer eines Atemzugs" onChange={(e) => setSetting('secPerBreath', Number(e.target.value))} />
          </div>
        </Group>
      </Section>

      <Section head="KI-Assistent" foot="Den Schlüssel erstellst du unter console.anthropic.com. Setz dort ein Monatslimit, z. B. 10 €. Er wird nur auf diesem Gerät gespeichert.">
        <Group>
          <label className="field"><span className="field__label">Anthropic-API-Schlüssel</span>
            <input type="password" autoComplete="off" defaultValue={key ?? ''} placeholder="sk-ant-…"
              onBlur={(e) => setSetting('anthropicKey', e.target.value.trim())} />
          </label>
        </Group>
      </Section>

      <Section foot="Löscht nur die Daten auf diesem iPhone. Die Cloud-Sicherung bleibt erhalten und wird getrennt, damit sie nicht mit dem leeren Stand überschrieben wird.">
        <button className="btn btn--danger-soft" onClick={async () => {
          if (prompt('Wirklich alle Daten auf diesem iPhone löschen? Zum Bestätigen LÖSCHEN eintippen.')?.trim().toUpperCase() !== 'LÖSCHEN') return
          disconnectCloud()
          await db.delete(); location.reload()
        }}>Alle Daten löschen</button>
      </Section>
    </Page>
  )
}
