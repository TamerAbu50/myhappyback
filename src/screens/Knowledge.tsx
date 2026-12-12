import { Group, Page, Row, Section } from '../components/ui'

const TOPICS = [
  ['Was ist Skoliose?', 'Krümmung, Rotation, Cobb-Winkel'],
  ['Die Schroth-Methode', 'Drehwinkelatmung, Aufrichtung, Spannung'],
  ['Alltag mit Skoliose', 'Sitzen, Schlafen, Tragen, Sport'],
  ['TENS-Gerät', 'Programme, Elektroden, Wärme'],
  ['Fragen für den Arzt', 'Kurzwelle, Implantate, Verlaufskontrolle'],
]

export default function Knowledge() {
  return (
    <Page title="Wissen" back="/mehr" sub>
      <Section foot="Die Inhalte entstehen in Phase 3 und werden mit deinem Befund abgestimmt.">
        <Group>{TOPICS.map(([t, s]) => <Row key={t} icon="book" iconBg="var(--label-3)" title={t} sub={s} />)}</Group>
      </Section>
    </Page>
  )
}
