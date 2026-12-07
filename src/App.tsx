import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { AppStateProvider } from './context/AppState'
import { Categories } from './pages/Categories'
import { Favorites } from './pages/Favorites'
import { HistoryPage } from './pages/HistoryPage'
import { Home } from './pages/Home'
import { Settings } from './pages/Settings'

const CalculatorPage = lazy(() => import('./pages/CalculatorPage').then((module) => ({ default: module.CalculatorPage })))
import { ui } from './i18n'
import { useApp } from './context/AppState'

export function App() {
  return (
    <BrowserRouter>
      <AppStateProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="categories" element={<Categories />} />
            <Route path="categories/:id" element={<Categories />} />
            <Route
              path="calc/:id"
              element={
                <Suspense fallback={<p className="empty">…</p>}>
                  <CalculatorPage />
                </Suspense>
              }
            />
            <Route path="favorites" element={<Favorites />} />
            <Route path="history" element={<HistoryPage />} />
            <Route path="settings" element={<Settings />} />
            <Route path="*" element={<Missing />} />
          </Route>
        </Routes>
      </AppStateProvider>
    </BrowserRouter>
  )
}

function Missing() {
  const { t } = useApp()
  return (
    <div className="stack">
      <h1 id="page-title" tabIndex={-1}>
        {t(ui.notFound)}
      </h1>
      <a href="/">{t(ui.goHome)}</a>
    </div>
  )
}
