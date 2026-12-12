import { Link } from 'react-router-dom'
import { Group, Page, Row, Section } from '../components/ui'
import { Icon } from '../components/Icon'
import { BADGES, useStats } from '../lib/rewards'

export default function More() {
  const s = useStats()
  const got = s ? BADGES.filter((b) => b.test(s)).length : 0
  return (
    <Page title="Mehr">
      <Section>
        <Link to="/mehr/akut" className="acute">
          <span className="acute__icon"><Icon name="bolt" /></span>
          Akute Schmerzen
          <Icon name="chevron" className="row__chev" />
        </Link>
      </Section>
      <Section>
        <Group>
          <Row to="/mehr/assistent" icon="chat" tone="coral" title="Assistent" sub="Fragen zu Übungen, Schmerz und Alltag" />
          <Row to="/mehr/wissen" icon="book" tone="rose" title="Wissen" sub="Skoliose, Schroth, Alltag, TENS" />
          <Row to="/mehr/erfolge" icon="medal" title="Erfolge" sub={s ? `${got} von ${BADGES.length} Abzeichen · Wochenziel ${s.goal}` : undefined} />
        </Group>
      </Section>
      <Section>
        <Group>
          <Row to="/tagebuch/verlauf" icon="chart" title="Verlauf" sub="Befinden, Schmerz und Training" />
          <Row to="/mehr/bericht" icon="print" tone="rose" title="Bericht für den Arzttermin" sub="Zum Drucken oder als PDF" />
        </Group>
      </Section>
      <Section>
        <Group>
          <Row to="/mehr/profil" icon="spine" title="Mein Rücken" sub="Krümmungen, Seiten, Hilfsmittel" />
          <Row to="/mehr/daten" icon="cloud" tone="muted" title="Daten & Einstellungen" sub="Sicherung, Atemzug, KI-Schlüssel" />
        </Group>
      </Section>
    </Page>
  )
}
