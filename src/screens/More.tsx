import { Group, Page, Row, Section } from '../components/ui'

export default function More() {
  return (
    <Page title="Mehr">
      <Section>
        <Group>
          <Row to="/mehr/akut" icon="bolt" iconBg="var(--danger)" title="Akute Schmerzen" />
          <Row to="/mehr/assistent" icon="chat" iconBg="#5856d6" title="Assistent" />
          <Row to="/mehr/wissen" icon="book" iconBg="#ff9500" title="Wissen" />
        </Group>
      </Section>
      <Section>
        <Group>
          <Row to="/mehr/profil" icon="spine" title="Mein Rücken" sub="Krümmungen, Schroth-Typ, Hilfsmittel" />
          <Row to="/mehr/daten" icon="tray" iconBg="#8e8e93" title="Daten & Einstellungen" sub="Backup, Erinnerungen, KI-Schlüssel" />
        </Group>
      </Section>
    </Page>
  )
}
