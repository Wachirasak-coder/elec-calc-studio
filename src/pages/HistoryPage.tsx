import { Trash2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { calculatorById } from '../data/catalog'
import { useApp } from '../context/AppState'
import { ui } from '../i18n'
import { formatNumber } from '../lib/format'

export function HistoryPage() {
  const { t, lang, history, removeHistory } = useApp()
  const navigate = useNavigate()
  const formatTime = new Intl.DateTimeFormat(lang === 'th' ? 'th-TH' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' })
  return (
    <div className="stack rise">
      <h1 id="page-title" tabIndex={-1}>
        {t(ui.history)}
      </h1>
      {history.length === 0 ? (
        <p className="empty">{t(ui.noHistory)}</p>
      ) : (
        <ul className="history-list">
          {history.map((entry) => {
            const calculator = calculatorById(entry.calculatorId)
            const primary = entry.rows[0]
            const label = calculator?.rowLabels[primary?.id ?? '']
            return (
              <li key={entry.id}>
                <button
                  type="button"
                  className="history-main"
                  onClick={() => navigate(`/calc/${entry.calculatorId}`, { state: { restore: entry.state } })}
                >
                  <strong>{calculator ? t(calculator.title) : entry.calculatorId}</strong>
                  <span className="muted">{formatTime.format(new Date(entry.createdAt))}</span>
                  {primary && (
                    <span className="num">
                      {label ? t(label) : primary.id}: {formatNumber(primary.value)} {primary.unit}
                    </span>
                  )}
                </button>
                <button type="button" className="icon-btn" aria-label={t(ui.deleteHistory)} onClick={() => removeHistory(entry.id)}>
                  <Trash2 size={18} aria-hidden="true" />
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
