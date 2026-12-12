import { NavLink } from 'react-router-dom'
import { Icon } from './Icon'

const TABS = [
  { to: '/', label: 'Heute', icon: 'today', end: true },
  { to: '/uebungen', label: 'Übungen', icon: 'library' },
  { to: '/plan', label: 'Plan', icon: 'plan' },
  { to: '/tagebuch', label: 'Tagebuch', icon: 'diary' },
  { to: '/mehr', label: 'Mehr', icon: 'more' },
]

export function TabBar() {
  return (
    <nav className="tabbar" aria-label="Hauptnavigation">
      {TABS.map((t) => (
        <NavLink key={t.to} to={t.to} end={t.end} className={({ isActive }) => `tab${isActive ? ' active' : ''}`}
          onClick={() => navigator.vibrate?.(5)}>
          <Icon name={t.icon} />
          <span>{t.label}</span>
        </NavLink>
      ))}
    </nav>
  )
}
