import { Star } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Calculator } from '../data/types'
import { useApp } from '../context/AppState'
import { ui } from '../i18n'
import { CalcIcon } from './icons'

export function CalcCard({ calculator }: { calculator: Calculator }) {
  const { t, isFavorite, toggleFavorite } = useApp()
  const saved = isFavorite(calculator.id)
  return (
    <article className={`calc-card cat-${calculator.category}`}>
      <Link className="card-main" to={`/calc/${calculator.id}`}>
        <span className="badge">
          <CalcIcon name={calculator.icon} />
        </span>
        <span className="card-copy">
          <span className="card-title">{t(calculator.title)}</span>
          <span className="muted">{t(calculator.summary)}</span>
        </span>
      </Link>
      <button
        type="button"
        className={saved ? 'icon-btn on' : 'icon-btn'}
        aria-pressed={saved}
        aria-label={t(saved ? ui.favoriteRemove : ui.favoriteAdd)}
        onClick={() => toggleFavorite(calculator.id)}
      >
        <Star size={18} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
      </button>
    </article>
  )
}
