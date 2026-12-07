import { CalcCard } from '../components/CalcCard'
import { calculatorById } from '../data/catalog'
import { useApp } from '../context/AppState'
import { ui } from '../i18n'

export function Favorites() {
  const { t, favorites } = useApp()
  const items = favorites.map((id) => calculatorById(id)).filter((item) => item !== undefined)
  return (
    <div className="stack rise">
      <h1 id="page-title" tabIndex={-1}>
        {t(ui.favorites)}
      </h1>
      {items.length === 0 ? (
        <p className="empty">{t(ui.noFavorites)}</p>
      ) : (
        <div className="card-grid">
          {items.map((calculator) => (
            <CalcCard key={calculator.id} calculator={calculator} />
          ))}
        </div>
      )}
    </div>
  )
}
