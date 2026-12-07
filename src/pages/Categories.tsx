import { Link, useParams } from 'react-router-dom'
import { CalcCard } from '../components/CalcCard'
import { calculatorsIn, categories } from '../data/catalog'
import { useApp } from '../context/AppState'
import { ui } from '../i18n'

export function Categories() {
  const { id } = useParams()
  const { t } = useApp()
  const category = categories.find((item) => item.id === id)

  if (!category) {
    return (
      <div className="stack rise">
        <h1 id="page-title" tabIndex={-1}>
          {t(ui.categories)}
        </h1>
        <div className="category-grid">
          {categories.map((item) => (
            <Link key={item.id} to={`/categories/${item.id}`} className={`category-tile cat-${item.id}`}>
              <h2>{t(item.title)}</h2>
              <p>{t(item.summary)}</p>
              <span>
                {calculatorsIn(item.id).length} {t(ui.count)}
              </span>
            </Link>
          ))}
        </div>
      </div>
    )
  }

  const items = calculatorsIn(category.id)
  return (
    <div className="stack rise">
      <p className="eyebrow">
        <Link to="/categories">{t(ui.categories)}</Link>
      </p>
      <h1 id="page-title" tabIndex={-1}>
        {t(category.title)}
      </h1>
      <p className="lede">{t(category.summary)}</p>
      <div className="card-grid">
        {items.map((calculator) => (
          <CalcCard key={calculator.id} calculator={calculator} />
        ))}
      </div>
    </div>
  )
}
