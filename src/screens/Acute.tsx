import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Group, Note, Page, Row, Section } from '../components/ui'
import { Icon } from '../components/Icon'
import { SideText } from '../components/SideText'
import { useProfile } from '../lib/hooks'

type Level = 'notruf' | 'heute' | 'bald'
const FLAGS: { id: string; text: string; level: Level }[] = [
  { id: 'brust', text: 'Druck oder Enge in der Brust, Atemnot, Ausstrahlung in Arm, Kiefer oder Oberbauch', level: 'notruf' },
  { id: 'cauda', text: 'Taubheit im Gesäß- oder Genitalbereich oder neue Probleme beim Wasserlassen oder Stuhlgang', level: 'notruf' },
  { id: 'neuro', text: 'Neue Taubheit, Kribbeln oder Schwäche in Beinen oder Armen', level: 'heute' },
  { id: 'fieber', text: 'Fieber, Schüttelfrost oder starkes Krankheitsgefühl', level: 'heute' },
  { id: 'niere', text: 'Brennen beim Wasserlassen oder Blut im Urin', level: 'heute' },
  { id: 'haut', text: 'Bläschen oder Ausschlag im Schmerzbereich', level: 'heute' },
  { id: 'unfall', text: 'Schmerz nach einem Sturz oder Unfall', level: 'heute' },
  { id: 'nacht', text: 'Schmerz nimmt stetig zu oder bleibt nachts in Ruhe unverändert stark', level: 'bald' },
  { id: 'neu', text: 'Der Schmerz fühlt sich deutlich anders an als die bekannten Beschwerden', level: 'bald' },
]

const ADVICE: Record<Level, { title: string; text: string; call?: { label: string; tel: string } }> = {
  notruf: { title: 'Bitte sofort den Notruf wählen.', text: 'Diese Anzeichen müssen sofort ärztlich abgeklärt werden. Nicht selbst fahren.', call: { label: '112 anrufen', tel: '112' } },
  heute: { title: 'Bitte heute noch ärztlich abklären lassen.', text: 'Hausarztpraxis anrufen. Außerhalb der Sprechzeiten hilft der ärztliche Bereitschaftsdienst.', call: { label: '116 117 anrufen', tel: '116117' } },
  bald: { title: 'Bitte in den nächsten Tagen ärztlich abklären lassen.', text: 'Bis dahin helfen die Maßnahmen unten. Wird es schlimmer oder kommen weitere Anzeichen dazu, früher anrufen.' },
}
const ORDER: Level[] = ['notruf', 'heute', 'bald']

export default function Acute() {
  const profile = useProfile()
  const navigate = useNavigate()
  const [checked, setChecked] = useState<string[]>([])
  const [cleared, setCleared] = useState(false)
  const level = ORDER.find((l) => FLAGS.some((f) => f.level === l && checked.includes(f.id)))
  const advice = level && ADVICE[level]
  const toggle = (id: string) => { setChecked((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id])); setCleared(false) }

  return (
    <Page title="Akute Schmerzen" back sub tabbed={false}>
      <Section head="Trifft etwas davon zu?" big foot="Bei Unsicherheit lieber einmal zu viel anrufen.">
        <Group>
          {FLAGS.map((f) => (
            <label key={f.id} className="row" style={{ cursor: 'pointer', alignItems: 'flex-start' }}>
              <input type="checkbox" className="check" checked={checked.includes(f.id)} onChange={() => toggle(f.id)} />
              <span className="row__body"><span className="row__title" style={{ display: 'block' }}>{f.text}</span></span>
            </label>
          ))}
        </Group>
      </Section>

      {advice ? (
        <Section>
          <div className="stack">
            <Note kind="danger"><strong>{advice.title}</strong> {advice.text}</Note>
            {advice.call && <a className="btn btn--danger btn--xl" href={`tel:${advice.call.tel}`}><Icon name="phone" /> {advice.call.label}</a>}
          </div>
        </Section>
      ) : (
        !cleared && (
          <Section><button className="btn btn--xl" onClick={() => setCleared(true)}>Nichts davon trifft zu</button></Section>
        )
      )}

      {(cleared || level === 'bald') && (
        <>
          <Section head="Was dir jetzt helfen kann" big>
            <Group>
              <Row icon="heat" tone="coral" title="Wärme" sub="Wärmefunktion des TENS-Geräts oder Wärmflasche, 15 bis 20 Minuten. Nie heiß direkt auf die Haut." />
              <Row icon="bolt" tone="rose" title="TENS" sub={<SideText profile={profile} text="Schmerzprogramm (TENS) wählen, keine EMS-Kräftigung. Elektroden auf den verhärteten Muskel, bei dir L-Seite ({L}) zwischen oberer LWS und unterem Rippenbogen, nicht auf Knochen." />} />
              <Row icon="bed" title="Entlastungshaltung" sub={profile?.relief
                ? <SideText profile={profile} text={`${profile.relief}. Lagerung wie auf deinem Befundblatt markiert.`} />
                : 'Noch nicht eingetragen (Mein Rücken → Befundblatt).'} />
              <Row icon="lungs" tone="mint" title="Ruhig atmen" sub="Langsam ein- und ausatmen. Drehwinkelatmung nur, solange sie nicht wehtut." />
            </Group>
          </Section>
          <Section foot="Wird es nach drei Tagen nicht besser oder nimmt es zu: ärztlich abklären lassen.">
            <div className="stack">
              <Link className="btn btn--tinted" to="/tagebuch">Schmerz im Tagebuch festhalten</Link>
              <button className="btn btn--plain" onClick={() => navigate('/mehr/assistent', { state: { prompt: 'Ich habe gerade akute Rückenschmerzen. Keines der Warnzeichen trifft zu. Was kann ich jetzt tun?' } })}><Icon name="chat" /> Assistent fragen</button>
            </div>
          </Section>
        </>
      )}
    </Page>
  )
}
