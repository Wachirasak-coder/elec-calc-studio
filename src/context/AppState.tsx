import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import type { Lang, L10n } from '../data/types'
import { clearCloud, cloudEnabled, deleteFavorite, deleteHistory, getSupabase, pullCloud, pushFavorite, pushHistory, sendMagicLink, signOutCloud } from '../lib/cloud'
import { mergeFavorites, mergeHistory, type HistoryEntry } from '../lib/storage'

type Theme = 'system' | 'light' | 'dark'
type CloudStatus = 'off' | 'signed-out' | 'signed-in' | 'syncing' | 'error'

type AppContextValue = {
  lang: Lang
  setLang: (lang: Lang) => void
  theme: Theme
  setTheme: (theme: Theme) => void
  systemDark: boolean
  favorites: string[]
  toggleFavorite: (id: string) => void
  isFavorite: (id: string) => boolean
  history: HistoryEntry[]
  addHistory: (entry: HistoryEntry) => void
  removeHistory: (id: string) => void
  clearHistory: () => void
  clearFavorites: () => void
  replaceData: (favorites: string[], history: HistoryEntry[]) => void
  t: (text: L10n) => string
  cloudEnabled: boolean
  cloudStatus: CloudStatus
  email: string | null
  signIn: (email: string) => Promise<void>
  signOut: () => Promise<void>
}

const AppContext = createContext<AppContextValue | null>(null)
const FAVORITES_KEY = 'eleccalc-favorites'
const HISTORY_KEY = 'eleccalc-history'
const LANG_KEY = 'eleccalc-lang'

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function applyTheme(theme: Theme) {
  const meta = document.querySelector('meta[name="color-scheme"]')
  if (!meta) return
  if (theme === 'system') {
    meta.setAttribute('content', 'light dark')
    localStorage.removeItem('color-scheme')
  } else {
    meta.setAttribute('content', theme)
    localStorage.setItem('color-scheme', theme)
  }
}

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => (localStorage.getItem(LANG_KEY) === 'en' ? 'en' : 'th'))
  const [theme, setThemeState] = useState<Theme>(() => {
    const stored = localStorage.getItem('color-scheme')
    return stored === 'light' || stored === 'dark' ? stored : 'system'
  })
  const [systemDark, setSystemDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches)
  const [favorites, setFavorites] = useState<string[]>(() => readJson(FAVORITES_KEY, []))
  const [history, setHistory] = useState<HistoryEntry[]>(() => readJson(HISTORY_KEY, []))
  const [cloudStatus, setCloudStatus] = useState<CloudStatus>(cloudEnabled() ? 'signed-out' : 'off')
  const [email, setEmail] = useState<string | null>(null)
  const sessionRef = useRef<Session | null>(null)
  const syncedFor = useRef<string | null>(null)
  const favoritesRef = useRef(favorites)
  const historyRef = useRef(history)
  favoritesRef.current = favorites
  historyRef.current = history

  useEffect(() => {
    document.documentElement.lang = lang
    localStorage.setItem(LANG_KEY, lang)
  }, [lang])

  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  useEffect(() => {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites))
  }, [favorites])

  useEffect(() => {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history))
  }, [history])

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => setSystemDark(media.matches)
    media.addEventListener('change', onChange)
    const onStorage = (event: StorageEvent) => {
      if (event.key === 'color-scheme') {
        const next = event.newValue
        setThemeState(next === 'light' || next === 'dark' ? next : 'system')
      }
    }
    window.addEventListener('storage', onStorage)
    return () => {
      media.removeEventListener('change', onChange)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  const syncSession = useCallback(async (session: Session) => {
    if (syncedFor.current === session.user.id) return
    syncedFor.current = session.user.id
    setCloudStatus('syncing')
    try {
      const remote = await pullCloud(session)
      const nextFavorites = mergeFavorites(favoritesRef.current, remote.favorites)
      const nextHistory = mergeHistory(historyRef.current, remote.history)
      setFavorites(nextFavorites)
      setHistory(nextHistory)
      const remoteFavs = new Set(remote.favorites)
      await Promise.all(nextFavorites.filter((id) => !remoteFavs.has(id)).map((id) => pushFavorite(session, id)))
      const remoteIds = new Set(remote.history.map((entry) => entry.id))
      await Promise.all(nextHistory.filter((entry) => !remoteIds.has(entry.id)).map((entry) => pushHistory(session, entry)))
      setCloudStatus('signed-in')
    } catch {
      syncedFor.current = null
      setCloudStatus('error')
    }
  }, [])

  useEffect(() => {
    if (!cloudEnabled()) return
    let active = true
    void getSupabase().then((client) => {
      if (!client || !active) return
      void client.auth.getSession().then(({ data }) => {
        sessionRef.current = data.session
        setEmail(data.session?.user.email ?? null)
        if (data.session) void syncSession(data.session)
        else setCloudStatus('signed-out')
      })
      client.auth.onAuthStateChange((event, session) => {
        sessionRef.current = session
        setEmail(session?.user.email ?? null)
        if (session && (event === 'SIGNED_IN' || event === 'INITIAL_SESSION')) void syncSession(session)
        if (event === 'SIGNED_OUT') {
          syncedFor.current = null
          setCloudStatus('signed-out')
        }
      })
    })
    return () => {
      active = false
    }
  }, [syncSession])

  const value = useMemo<AppContextValue>(() => {
    const t = (text: L10n) => text[lang]
    return {
      lang,
      setLang: setLangState,
      theme,
      setTheme: setThemeState,
      systemDark,
      favorites,
      toggleFavorite: (id: string) => {
        setFavorites((current) => {
          const exists = current.includes(id)
          const next = exists ? current.filter((item) => item !== id) : [...current, id]
          const session = sessionRef.current
          if (session) {
            void (exists ? deleteFavorite(session, id) : pushFavorite(session, id)).catch(() => setCloudStatus('error'))
          }
          return next
        })
      },
      isFavorite: (id: string) => favorites.includes(id),
      history,
      addHistory: (entry: HistoryEntry) => {
        setHistory((current) => [entry, ...current].slice(0, 100))
        const session = sessionRef.current
        if (session) void pushHistory(session, entry).catch(() => setCloudStatus('error'))
      },
      removeHistory: (id: string) => {
        setHistory((current) => current.filter((entry) => entry.id !== id))
        const session = sessionRef.current
        if (session) void deleteHistory(session, id).catch(() => setCloudStatus('error'))
      },
      clearHistory: () => {
        setHistory([])
        const session = sessionRef.current
        if (session) void clearCloud(session, 'history_entries').catch(() => setCloudStatus('error'))
      },
      clearFavorites: () => {
        setFavorites([])
        const session = sessionRef.current
        if (session) void clearCloud(session, 'favorites').catch(() => setCloudStatus('error'))
      },
      replaceData: (nextFavorites: string[], nextHistory: HistoryEntry[]) => {
        setFavorites(nextFavorites)
        setHistory(nextHistory)
      },
      t,
      cloudEnabled: cloudEnabled(),
      cloudStatus,
      email,
      signIn: async (address: string) => {
        await sendMagicLink(address)
      },
      signOut: async () => {
        await signOutCloud()
        sessionRef.current = null
        setEmail(null)
        setCloudStatus('signed-out')
      },
    }
  }, [lang, theme, systemDark, favorites, history, cloudStatus, email])

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp(): AppContextValue {
  const value = useContext(AppContext)
  if (!value) throw new Error('useApp must be used within AppStateProvider')
  return value
}
