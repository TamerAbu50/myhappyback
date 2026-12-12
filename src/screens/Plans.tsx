import { useNavigate } from 'react-router-dom'
import { db, uid } from '../db/db'
import { Empty, Group, Page, Row, Section } from '../components/ui'
import { Icon } from '../components/Icon'
import { WEEKDAYS_SHORT } from '../lib/dates'
import { usePlans } from '../lib/hooks'

export const weekdayText = (w: number[]) =>
  w.length === 7 ? 'Täglich' : w.length === 0 ? 'Kein Tag gewählt' : [...w].sort().map((d) => WEEKDAYS_SHORT[d]).join(', ')

export default function Plans() {
  const plans = usePlans()
  const navigate = useNavigate()
  const create = async () => {
    const id = uid()
    await db.plans.add({ id, name: 'Neuer Plan', weekdays: [], items: [], active: true, createdAt: Date.now() })
    navigate(`/plan/${id}`)
  }
  return (
    <Page title="Plan" right={<button className="navbtn navbtn--icon navbtn--accent" onClick={create} aria-label="Neuen Plan anlegen"><Icon name="plus" /></button>}>
      {plans && plans.length === 0 && <Empty icon="plan">Noch kein Plan. Tippe auf +, um einen anzulegen.</Empty>}
      {plans && plans.length > 0 && (
        <Section head="Deine Pläne">
          <Group>
            {plans.map((p) => (
              <Row key={p.id} to={`/plan/${p.id}`} icon="calendar" tone={p.active ? 'mint' : 'muted'}
                title={p.name} sub={`${weekdayText(p.weekdays)} · ${p.items.length} Übungen`}
                detail={p.active ? undefined : 'Pausiert'} />
            ))}
          </Group>
        </Section>
      )}
    </Page>
  )
}
