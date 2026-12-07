import { useEffect, useRef, useState } from 'react'
import { useApp } from '../context/AppState'
import { ui } from '../i18n'

export function Settings() {
  const {
    t,
    lang,
    setLang,
    theme,
    setTheme,
    systemDark,
    clearHistory,
    clearFavorites,
    favorites,
    history,
    replaceData,
    cloudEnabled,
    cloudStatus,
    email,
    signIn,
    signOut,
  } = useApp()
  const [toast, setToast] = useState('')
  const [address, setAddress] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    document.title = `${lang === 'th' ? 'ตั้งค่า' : 'Settings'} · ElecCalc Studio`
  }, [lang])

  const systemLabel = systemDark ? t(ui.dark) : t(ui.light)

  function exportData() {
    const blob = new Blob([JSON.stringify({ version: 1, favorites, history }, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'eleccalc-backup.json'
    link.click()
    URL.revokeObjectURL(url)
  }

  async function importData(file: File) {
    try {
      const parsed = JSON.parse(await file.text()) as { favorites?: unknown; history?: unknown }
      if (!Array.isArray(parsed.favorites) || !Array.isArray(parsed.history)) throw new Error('bad')
      replaceData(
        parsed.favorites.filter((item): item is string => typeof item === 'string'),
        parsed.history.filter((item): item is (typeof history)[number] => {
          if (!item || typeof item !== 'object') return false
          const entry = item as { id?: unknown; calculatorId?: unknown }
          return typeof entry.id === 'string' && typeof entry.calculatorId === 'string'
        }),
      )
      setToast(t(ui.imported))
    } catch {
      setToast(t(ui.importFail))
    }
  }

  return (
    <div className="stack rise settings">
      <h1 id="page-title" tabIndex={-1}>
        {t(ui.settings)}
      </h1>
      <section className="card">
        <h2>{t(ui.language)}</h2>
        <fieldset>
          <legend className="visually-hidden">{t(ui.language)}</legend>
          <div className="choices">
            <label>
              <input type="radio" name="lang" checked={lang === 'th'} onChange={() => setLang('th')} />
              ไทย
            </label>
            <label>
              <input type="radio" name="lang" checked={lang === 'en'} onChange={() => setLang('en')} />
              English
            </label>
          </div>
        </fieldset>
      </section>
      <section className="card">
        <h2>{t(ui.theme)}</h2>
        <fieldset>
          <legend className="visually-hidden">{t(ui.theme)}</legend>
          <div className="choices">
            {(
              [
                ['system', `${t(ui.themeSystem)} (${t(ui.currently)} ${systemLabel})`],
                ['light', t(ui.themeLight)],
                ['dark', t(ui.themeDark)],
              ] as const
            ).map(([value, label]) => (
              <label key={value}>
                <input type="radio" name="theme" checked={theme === value} onChange={() => setTheme(value)} />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
      </section>
      <section className="card">
        <h2>{t(ui.install)}</h2>
        <p className="hint">{t(ui.installHelp)}</p>
        <InstallButton onStatus={setToast} />
      </section>
      <section className="card">
        <h2>{t(ui.data)}</h2>
        <div className="actions">
          <button type="button" className="btn" onClick={exportData}>
            {t(ui.exportData)}
          </button>
          <button type="button" className="btn" onClick={() => fileRef.current?.click()}>
            {t(ui.importData)}
          </button>
          <input
            ref={fileRef}
            className="visually-hidden"
            type="file"
            accept="application/json"
            onChange={(event) => {
              const file = event.target.files?.[0]
              if (file) void importData(file)
              event.target.value = ''
            }}
          />
          <button type="button" className="btn" onClick={() => clearHistory()}>
            {t(ui.clearHistory)}
          </button>
          <button type="button" className="btn" onClick={() => clearFavorites()}>
            {t(ui.clearFavorites)}
          </button>
        </div>
      </section>
      <section className="card">
        <h2>{t(ui.cloud)}</h2>
        {!cloudEnabled && <p>{t(ui.cloudOff)}</p>}
        {cloudEnabled && cloudStatus === 'signed-in' && (
          <div className="stack">
            <p>
              {t(ui.signedIn)}
              {email ? `: ${email}` : ''}
            </p>
            <button type="button" className="btn" onClick={() => void signOut()}>
              {t(ui.signOut)}
            </button>
          </div>
        )}
        {cloudEnabled && cloudStatus !== 'signed-in' && (
          <form
            className="stack"
            onSubmit={(event) => {
              event.preventDefault()
              void signIn(address)
                .then(() => setToast(t(ui.linkSent)))
                .catch(() => setToast(t(ui.syncError)))
            }}
          >
            <p>
              {cloudStatus === 'syncing'
                ? t(ui.syncing)
                : cloudStatus === 'error'
                  ? t(ui.syncError)
                  : t({ th: 'เข้าสู่ระบบเพื่อซิงก์รายการโปรดและประวัติระหว่างอุปกรณ์', en: 'Sign in to sync favorites and history across devices.' })}
            </p>
            <label htmlFor="sync-email">{t(ui.email)}</label>
            <input
              id="sync-email"
              name="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              required
              value={address}
              onChange={(event) => setAddress(event.target.value)}
            />
            <button type="submit" className="btn primary">
              {t(ui.sendLink)}
            </button>
          </form>
        )}
      </section>
      <section className="card">
        <h2>{t(ui.about)}</h2>
        <p>{t(ui.disclaimer)}</p>
        <p className="muted">ElecCalc Studio 1.0</p>
      </section>
      {toast && (
        <p className="banner info" role="status">
          {toast}
        </p>
      )}
    </div>
  )
}

function InstallButton({ onStatus }: { onStatus: (message: string) => void }) {
  const { t } = useApp()
  const [visible, setVisible] = useState(false)
  const promptRef = useRef<BeforeInstallPromptEvent | null>(null)
  const supportsInstall = typeof navigator !== 'undefined' && typeof navigator.install === 'function'
  const standalone =
    typeof window !== 'undefined' &&
    (window.matchMedia('(display-mode: standalone)').matches || ('standalone' in navigator && Boolean((navigator as { standalone?: boolean }).standalone)))

  useEffect(() => {
    if (supportsInstall) setVisible(true)
    const onPrompt = (event: Event) => {
      event.preventDefault()
      promptRef.current = event as BeforeInstallPromptEvent
      if (!supportsInstall) setVisible(true)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    return () => window.removeEventListener('beforeinstallprompt', onPrompt)
  }, [supportsInstall])

  if (standalone) return <p>{t(ui.installed)}</p>
  if (!visible) return null

  return (
    <button
      type="button"
      className="btn primary"
      onClick={() => {
        void (async () => {
          try {
            if (supportsInstall && navigator.install) {
              await navigator.install()
              onStatus(t(ui.installDone))
              setVisible(false)
              return
            }
            const prompt = promptRef.current
            promptRef.current = null
            if (!prompt) return
            await prompt.prompt()
            const choice = await prompt.userChoice
            onStatus(choice.outcome === 'accepted' ? t(ui.installDone) : t(ui.installAbort))
            setVisible(false)
          } catch (error) {
            if (error instanceof Error && error.name === 'AbortError') onStatus(t(ui.installAbort))
            else onStatus(t(ui.installAbort))
          }
        })()
      }}
    >
      {t(ui.install)}
    </button>
  )
}
