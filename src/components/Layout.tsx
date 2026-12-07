import { Clock3, Home, LayoutGrid, Search, Settings, Star } from 'lucide-react'
import { useEffect, useId } from 'react'
import { NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useApp } from '../context/AppState'
import { ui } from '../i18n'

const tabs = [
  { to: '/', label: ui.home, icon: Home, end: true },
  { to: '/categories', label: ui.categories, icon: LayoutGrid, end: false },
  { to: '/favorites', label: ui.favorites, icon: Star, end: false },
  { to: '/history', label: ui.history, icon: Clock3, end: false },
  { to: '/settings', label: ui.settings, icon: Settings, end: false },
]

export function Layout() {
  const { t, lang, setLang } = useApp()
  const location = useLocation()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  useEffect(() => {
    const heading = document.getElementById('page-title')
    if (heading instanceof HTMLElement) heading.focus()
  }, [location.pathname])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target
      if (!(target instanceof HTMLElement)) return
      const tag = target.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable) return
      event.preventDefault()
      document.getElementById('global-search')?.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  function updateQuery(value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set('q', value)
    else next.delete('q')
    if (location.pathname !== '/') navigate({ pathname: '/', search: next.toString() })
    else setParams(next, { replace: true })
  }

  return (
    <div className="shell">
      <a className="skip" href="#content">
        {t(ui.skip)}
      </a>
      <aside className="sidebar">
        <Brand />
        <nav className="side-nav" aria-label={t(ui.categories)}>
          {tabs.map((tab) => (
            <NavLink key={tab.to} to={tab.to} end={tab.end} className="side-link">
              <tab.icon size={18} aria-hidden="true" />
              <span>{t(tab.label)}</span>
            </NavLink>
          ))}
        </nav>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <Brand compact />
          <search className="search-wrap">
            <form
              role="search"
              onSubmit={(event) => {
                event.preventDefault()
                updateQuery(query)
              }}
            >
              <label className="visually-hidden" htmlFor="global-search">
                {t(ui.search)}
              </label>
              <Search size={18} aria-hidden="true" />
              <input
                id="global-search"
                name="q"
                type="search"
                inputMode="search"
                enterKeyHint="search"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                placeholder={t(ui.search)}
                value={query}
                onChange={(event) => updateQuery(event.target.value)}
              />
            </form>
          </search>
          <button type="button" className="lang-btn" onClick={() => setLang(lang === 'th' ? 'en' : 'th')} aria-label={t(ui.langToggle)}>
            {lang === 'th' ? 'EN' : 'TH'}
          </button>
        </header>
        <main id="content" className="content">
          <Outlet />
        </main>
      </div>
      <nav className="tabbar" aria-label={t(ui.home)}>
        {tabs.map((tab) => (
          <NavLink key={tab.to} to={tab.to} end={tab.end}>
            <tab.icon size={20} aria-hidden="true" />
            <span>{t(tab.label)}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <NavLink to="/" className={compact ? 'brand compact' : 'brand'} end>
      <Logo />
      <span className="wordmark">
        ElecCalc <em>Studio</em>
      </span>
    </NavLink>
  )
}

export function Logo() {
  const raw = useId().replace(/:/g, '')
  return (
    <svg className="logo" viewBox="0 0 32 32" aria-hidden="true">
      <defs>
        <linearGradient id={raw} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0f6e62" />
          <stop offset="1" stopColor="#075985" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill={`url(#${raw})`} />
      <path d="M8 10h9M8 16h13M8 22h7M8 10v12" fill="none" stroke="#f4fffd" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="23.5" cy="16" r="2" fill="#f4fffd" />
    </svg>
  )
}
