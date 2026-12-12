import { Link, useParams } from 'react-router-dom'
import { Page, Section } from '../components/ui'
import { Icon } from '../components/Icon'
import { ARTICLES } from '../content/wissen'

export default function Knowledge() {
  return (
    <Page title="Wissen" subtitle="Kurz erklärt, zum Nachlesen" back="/mehr" sub>
      <Section foot="Allgemeine Informationen. Sie ersetzen keine ärztliche oder therapeutische Beratung.">
        <div className="stack">
          {ARTICLES.map((a) => (
            <Link key={a.slug} to={`/mehr/wissen/${a.slug}`} className="topic">
              <span className="topic__orb"><Icon name={a.icon} /></span>
              <span><h3>{a.title}</h3><p>{a.sub}</p></span>
              <Icon name="chevron" className="row__chev" />
            </Link>
          ))}
        </div>
      </Section>
    </Page>
  )
}

export function Article() {
  const { slug } = useParams()
  const a = ARTICLES.find((x) => x.slug === slug)
  if (!a) return null
  return (
    <Page title={a.title} back="/mehr/wissen" sub>
      <article className="article">
        <p className="article__lead">{a.lead}</p>
        {a.sections.map((s) => (
          <section key={s.h}>
            <h2>{s.h}</h2>
            {s.p?.map((p) => <p key={p}>{p}</p>)}
            {s.ul && <ul>{s.ul.map((li) => <li key={li}>{li}</li>)}</ul>}
          </section>
        ))}
      </article>
    </Page>
  )
}
