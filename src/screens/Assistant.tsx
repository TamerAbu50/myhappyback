import { Link } from 'react-router-dom'
import { Empty, Group, Page, Section } from '../components/ui'
import { useSetting } from '../lib/hooks'

export default function Assistant() {
  const key = useSetting<string>('anthropicKey')
  return (
    <Page title="Assistent" back="/mehr" sub>
      <Section foot="Der Assistent kennt dein Profil und dein Tagebuch, schlägt nur freigegebene Übungen vor und stellt keine Diagnosen.">
        <Group>
          <Empty icon="chat">
            Der Assistent folgt in Phase 3.
            {!key && <><br /><Link to="/mehr/daten">KI-Schlüssel hinterlegen</Link></>}
          </Empty>
        </Group>
      </Section>
    </Page>
  )
}
