import { useSearchParams } from 'react-router-dom'
import { Link } from 'react-router-dom'
import { CalcCard } from '../components/CalcCard'
import { calculators, categories, searchCalculators } from '../data/catalog'
import { calculatorsIn } from '../data/catalog'
import { useApp } from '../context/AppState'
import { ui } from '../i18n'
import { formatNumber } from '../lib/format'

export function Home() {
  const { t, history, lang } = useApp()
  const [params] = useSearchParams()
  const query = params.get('q') ?? ''
  const results = query.trim() ? searchCalculators(query) : null
  const title = query.trim() ? (lang === 'th' ? `ค้นหา “${query.trim()}”` : `Search “${query.trim()}”`) : t(ui.tagline)

  return (
    <div className="stack rise">
      <section className="hero">
        <p className="eyebrow">ElecCalc Studio</p>
        <h1 id="page-title" tabIndex={-1} className="hero-title">
          {title}
        </h1>
        <p className="muted">{t(ui.disclaimer)}</p>
        <p className="offline-pill">{t(ui.offline)}</p>
      </section>
      {!results && history.length > 0 && (
        <section>
          <h2>{t(ui.recent)}</h2>
          <div className="recent-row">
            {history.slice(0, 4).map((entry) => {
              const calculator = calculators.find((item) => item.id === entry.calculatorId)
              if (!calculator) return null
              const primary = entry.rows.find((row) => row) 
              const label = calculator.rowLabels[primary?.id ?? '']
              return (
                <Link key={entry.id} to={`/calc/${entry.calculatorId}`} state={{ restore: entry.state }} className="recent-chip">
                  <strong>{t(calculator.title)}</strong>
                  <span>
                    {label ? t(label) : primary?.id} {primary ? formatNumber(primary.value) : ''} {primary?.unit}
                  </span>
                </Link>
              )
            })}
          </div>
        </section>
      )}
      {results ? (
        <section>
          <h2>
            {results.length} {t(ui.count)}
          </h2>
          {results.length === 0 ? <p className="empty">{t(ui.noResults)}</p> : <div className="card-grid">{results.map((calculator) => <CalcCard key={calculator.id} calculator={calculator} />)}</div>}
        </section>
      ) : (
        <>
          <div className="chip-row">
            {categories.map((category) => (
              <Link key={category.id} to={`/categories/${category.id}`} className={`chip cat-${category.id}`}>
                {t(category.title)}
                <span>{calculatorsIn(category.id).length}</span>
              </Link>
            ))}
          </div>
          <section>
            <h2>{t(ui.all)}</h2>
            <div className="card-grid">
              {calculators.map((calculator) => (
                <CalcCard key={calculator.id} calculator={calculator} />
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  )
}
