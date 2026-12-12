import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Icon } from './Icon'

/** Seite mit iOS-Large-Title, der beim Scrollen in die Nav-Bar wandert. */
export function Page({
  title, subtitle, back, right, sub, tabbed = true, children,
}: {
  title: string
  subtitle?: string
  back?: string | true
  right?: ReactNode
  sub?: boolean
  tabbed?: boolean
  children: ReactNode
}) {
  const sentinel = useRef<HTMLDivElement>(null)
  const [stuck, setStuck] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    const el = sentinel.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setStuck(!e.isIntersecting), { rootMargin: '-44px 0px 0px 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <main className={`page${sub ? ' page--sub' : ''}${tabbed ? ' page--tabbed' : ''}`}>
      <header className={`navbar${stuck ? ' is-stuck' : ''}`}>
        <div className="navbar__left">
          {back && (
            <button className="navbtn" onClick={() => (back === true ? navigate(-1) : navigate(back))}>
              <Icon name="back" /> Zurück
            </button>
          )}
        </div>
        <div className="navbar__title">{title}</div>
        <div className="navbar__right">{right}</div>
      </header>
      <div className="largetitle">
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      <div ref={sentinel} style={{ height: 1 }} />
      {children}
    </main>
  )
}

export function Section({ head, foot, big, children }: { head?: ReactNode; foot?: ReactNode; big?: boolean; children: ReactNode }) {
  return (
    <section className="section">
      {head && <h2 className={`section__head${big ? ' section__head--big' : ''}`}>{head}</h2>}
      {children}
      {foot && <p className="section__foot">{foot}</p>}
    </section>
  )
}

export function Group({ children }: { children: ReactNode }) {
  return <div className="group">{children}</div>
}

export function Row({
  to, onClick, icon, iconBg, title, sub, detail, chevron = true, danger, leading,
}: {
  to?: string
  onClick?: () => void
  icon?: string
  iconBg?: string
  title: ReactNode
  sub?: ReactNode
  detail?: ReactNode
  chevron?: boolean
  danger?: boolean
  leading?: ReactNode
}) {
  const cls = `row${icon || leading ? ' row--icon' : ''}${danger ? ' row--danger' : ''}`
  const inner = (
    <>
      {icon && (
        <span className="row__icon" style={iconBg ? { background: iconBg } : undefined}>
          <Icon name={icon} />
        </span>
      )}
      {leading}
      <span className="row__body">
        <span className="row__title" style={{ display: 'block' }}>{title}</span>
        {sub && <span className="row__sub" style={{ display: 'block' }}>{sub}</span>}
      </span>
      {detail && <span className="row__detail">{detail}</span>}
      {chevron && (to || onClick) && <Icon name="chevron" className="row__chev" />}
    </>
  )
  if (to) return <Link className={cls} to={to}>{inner}</Link>
  if (onClick) return <button className={cls} onClick={onClick}>{inner}</button>
  return <div className={cls} style={{ cursor: 'default' }}>{inner}</div>
}

export function Note({ kind = 'warn', icon = 'alert', children }: { kind?: 'warn' | 'danger' | 'info'; icon?: string; children: ReactNode }) {
  return (
    <div className={`note${kind !== 'warn' ? ` note--${kind}` : ''}`} role={kind === 'danger' ? 'alert' : undefined}>
      <Icon name={icon} />
      <div>{children}</div>
    </div>
  )
}

export function Empty({ icon, children }: { icon: string; children: ReactNode }) {
  return (
    <div className="empty">
      <Icon name={icon} />
      <div>{children}</div>
    </div>
  )
}
