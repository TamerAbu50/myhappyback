/** Eigene Linien-Icons, 24er Raster, einheitliche Strichstärke 1.8. */
const P: Record<string, string> = {
  today: 'M4 9.5h16M8 3v3M16 3v3M5.5 5.5h13a1.5 1.5 0 0 1 1.5 1.5v11.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5V7a1.5 1.5 0 0 1 1.5-1.5ZM12 13.2l.9 1.8 2 .3-1.45 1.4.35 2-1.8-.95-1.8.95.35-2L9.1 15.3l2-.3.9-1.8Z',
  library: 'M5 4.5h4v15H5zM10 4.5h4v15h-4zM15.2 5.3l3.6-1 3.4 13.6-3.6 1z',
  plan: 'M8 6h11M8 12h11M8 18h11M4.2 6h.01M4.2 12h.01M4.2 18h.01',
  diary: 'M6 3.5h10.5A1.5 1.5 0 0 1 18 5v14.5a1 1 0 0 1-1 1H6.5A1.5 1.5 0 0 1 5 19V4.5a1 1 0 0 1 1-1ZM5 17h13M9 8h5',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  chevron: 'M9 5l7 7-7 7',
  back: 'M15 5l-7 7 7 7',
  play: 'M8 5.5v13l10.5-6.5L8 5.5Z',
  pause: 'M8 5.5v13M16 5.5v13',
  next: 'M6 5.5v13l9-6.5-9-6.5ZM18 5.5v13',
  prev: 'M18 5.5v13l-9-6.5 9-6.5ZM6 5.5v13',
  plus: 'M12 5v14M5 12h14',
  close: 'M6 6l12 12M18 6L6 18',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  alert: 'M12 4 2.8 19.5h18.4L12 4ZM12 10v4.5M12 17.2h.01',
  bolt: 'M13 3 5 13.5h6L10.5 21 19 10h-6l0-7Z',
  person: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4.5 20.5c.8-3.6 3.8-5.5 7.5-5.5s6.7 1.9 7.5 5.5',
  book: 'M12 6.5C10 5 7.5 4.5 4 4.8v13.5c3.5-.3 6 .2 8 1.7 2-1.5 4.5-2 8-1.7V4.8c-3.5-.3-6 .2-8 1.7ZM12 6.5V20',
  chat: 'M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v8.5A1.5 1.5 0 0 1 19 17h-8l-4.5 3.5V17H5a1.5 1.5 0 0 1-1.5-1.5V7A1.5 1.5 0 0 1 5 5.5Z',
  tray: 'M4 14.5v3A1.5 1.5 0 0 0 5.5 19h13a1.5 1.5 0 0 0 1.5-1.5v-3M12 4.5v10M8 10.5l4 4 4-4',
  calendar: 'M4 9.5h16M8 3v3M16 3v3M5.5 5.5h13a1.5 1.5 0 0 1 1.5 1.5v11.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5V7a1.5 1.5 0 0 1 1.5-1.5Z',
  spine: 'M12 3v18M9 5.5h6M8.5 9h7M9 12.5h6M9.5 16h5M10 19.5h4',
  heat: 'M8 20c-2-2.5-1-4.5 0-6s1.5-3.5 0-6M12 20c-2-2.5-1-4.5 0-6s1.5-3.5 0-6M16 20c-2-2.5-1-4.5 0-6s1.5-3.5 0-6',
  lungs: 'M12 4v7M12 11c-1.5 1-2.5 1.2-3 1M12 11c1.5 1 2.5 1.2 3 1M9 7.5C6 8 4 12 4 17c0 2 1.5 2.5 3 2 2-.6 2.5-2 2.5-4V8.5M15 7.5c3 .5 5 4.5 5 9.5 0 2-1.5 2.5-3 2-2-.6-2.5-2-2.5-4V8.5',
  bed: 'M3 18.5V6M3 14.5h18v4M21 14.5v-2a3 3 0 0 0-3-3h-7v5M6.5 12.2a1.7 1.7 0 1 0 0-3.4 1.7 1.7 0 0 0 0 3.4Z',
  phone: 'M7.5 3.5h3l1.5 4-2 1.5a10 10 0 0 0 5 5l1.5-2 4 1.5v3a2 2 0 0 1-2 2A15.5 15.5 0 0 1 5.5 5.5a2 2 0 0 1 2-2Z',
  cloud: 'M7 18.5a4.5 4.5 0 0 1-.6-8.96 6 6 0 0 1 11.4 1.46A3.75 3.75 0 0 1 17.25 18.5H7Z',
  key: 'M14.5 13.5a4.5 4.5 0 1 0-4.2-2.9L3.5 17.4V20.5h3v-2h2v-2h2l1.4-1.4c.8.3 1.7.4 2.6.4ZM16 8h.01',
}

export function Icon({ name, className }: { name: keyof typeof P | string; className?: string }) {
  const solid = name === 'play' || name === 'next' || name === 'prev'
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill={solid ? 'currentColor' : 'none'}
      stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d={P[name] ?? ''} />
    </svg>
  )
}
