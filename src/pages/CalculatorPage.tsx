import { ArrowLeft, Info, RotateCcw, Share2, Star, TriangleAlert } from 'lucide-react'
import { useEffect, useId, useMemo, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { Diagram } from '../components/Diagrams'
import { Formula } from '../components/Formula'
import { CalcIcon } from '../components/icons'
import { useApp } from '../context/AppState'
import { calculatorById } from '../data/catalog'
import type { Field, FormState } from '../data/types'
import { blankState, evaluate, type Evaluation } from '../lib/evaluate'
import { errorText, noteText, ui } from '../i18n'
import { formatNumber } from '../lib/format'

export function CalculatorPage() {
  const { id = '' } = useParams()
  const calculator = calculatorById(id)
  const { t, lang, isFavorite, toggleFavorite, addHistory } = useApp()
  const location = useLocation()
  const restored = (location.state as { restore?: FormState } | null)?.restore
  const [form, setForm] = useState<FormState>(() => (calculator && restored ? restored : calculator ? blankState(calculator) : blank()))
  const [evaluation, setEvaluation] = useState<Evaluation | null>(() => (calculator && restored ? evaluate(calculator, restored) : null))
  const [toast, setToast] = useState('')
  const alertId = useId()

  useEffect(() => {
    if (!calculator) return
    document.title = `${calculator.title[lang]} · ElecCalc Studio`
  }, [calculator, lang])

  useEffect(() => {
    if (!calculator) return
    const state = (location.state as { restore?: FormState } | null)?.restore
    setForm(state ?? blankState(calculator))
    setEvaluation(state ? evaluate(calculator, state) : null)
    setToast('')
  }, [calculator, location.key, location.state])

  const formulas = useMemo(() => (calculator ? calculator.formulas(form.sel) : []), [calculator, form.sel])

  if (!calculator) {
    return (
      <div className="stack">
        <h1 id="page-title" tabIndex={-1}>
          {t(ui.notFound)}
        </h1>
        <Link to="/">{t(ui.goHome)}</Link>
      </div>
    )
  }

  const saved = isFavorite(calculator.id)
  const fieldErrors = evaluation && !evaluation.ok ? evaluation.fieldErrors : []
  const formError = evaluation && !evaluation.ok ? evaluation.formError : undefined

  function submit() {
    const next = evaluate(calculator!, form)
    setEvaluation(next)
    if (next.ok) {
      addHistory({
        id: crypto.randomUUID(),
        calculatorId: calculator!.id,
        createdAt: new Date().toISOString(),
        state: structuredClone(form),
        rows: next.result.rows.map(({ id: rowId, value, unit }) => ({ id: rowId, value, unit })),
      })
      return
    }
    const first = next.fieldErrors[0]
    const target = first ? document.getElementById(`${calculator!.id}-${first.id}`) : document.getElementById(alertId)
    if (target instanceof HTMLElement) target.focus()
  }

  async function share() {
    if (!evaluation || !evaluation.ok) {
      submit()
      return
    }
    const lines = [
      `ElecCalc Studio — ${t(calculator!.title)}`,
      ...evaluation.result.rows.map((row) => {
        const label = calculator!.rowLabels[row.id]
        return `${label ? t(label) : row.id}: ${formatNumber(row.value)}${row.unit ? ' ' + row.unit : ''}`
      }),
    ]
    const text = lines.join('\n')
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({ title: 'ElecCalc Studio', text })
        setToast(t(ui.shared))
        return
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return
    }
    try {
      await navigator.clipboard.writeText(text)
      setToast(t(ui.copied))
    } catch {
      setToast(t(ui.shareFail))
    }
  }

  return (
    <div className="stack rise">
      <div className="calc-head">
        <Link to={`/categories/${calculator.category}`} className="text-btn">
          <ArrowLeft size={18} aria-hidden="true" /> {t(ui.back)}
        </Link>
        <div className="title-row">
          <span className={`badge cat-${calculator.category}`}>
            <CalcIcon name={calculator.icon} />
          </span>
          <div>
            <h1 id="page-title" tabIndex={-1}>
              {t(calculator.title)}
            </h1>
            <p className="lede">{t(calculator.summary)}</p>
          </div>
          <button
            type="button"
            className={saved ? 'icon-btn on' : 'icon-btn'}
            aria-pressed={saved}
            aria-label={t(saved ? ui.favoriteRemove : ui.favoriteAdd)}
            onClick={() => toggleFavorite(calculator.id)}
          >
            <Star size={18} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
          </button>
        </div>
        <Diagram id={calculator.diagram} />
      </div>
      <div className="calc-layout">
        <form
          className="card"
          aria-labelledby="page-title"
          onSubmit={(event) => {
            event.preventDefault()
            submit()
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && event.nativeEvent.isComposing) event.preventDefault()
          }}
        >
          <h2>{t(ui.inputs)}</h2>
          {calculator.fields.map((field) =>
            field.showIf && !field.showIf(form.sel) ? null : (
              <FieldControl
                key={`${field.kind}-${field.id}-${field.kind === 'list' ? field.unit?.en ?? field.defaultUnit ?? '' : ''}`}
                calculatorId={calculator.id}
                field={field}
                form={form}
                error={fieldErrors.find((item) => item.id === field.id)?.code}
                onForm={setForm}
                onClearError={() => {
                  if (!evaluation || evaluation.ok) return
                  setEvaluation({ ...evaluation, fieldErrors: evaluation.fieldErrors.filter((item) => item.id !== field.id), formError: undefined })
                }}
              />
            ),
          )}
          {formError && (
            <p id={alertId} className="banner warn" role="alert" tabIndex={-1}>
              <TriangleAlert size={18} aria-hidden="true" />
              {t(errorText[formError] ?? errorText.internal)}
            </p>
          )}
          <div className="actions">
            <button type="submit" className="btn primary">
              {t(ui.calculate)}
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => {
                setForm(blankState(calculator))
                setEvaluation(null)
                setToast('')
              }}
            >
              <RotateCcw size={18} aria-hidden="true" /> {t(ui.reset)}
            </button>
            <button type="button" className="btn" onClick={() => void share()}>
              <Share2 size={18} aria-hidden="true" /> {t(ui.share)}
            </button>
          </div>
        </form>
        <div className="stack">
          <section className="card" aria-live="polite">
            <h2>{t(ui.result)}</h2>
            {evaluation?.ok ? (
              <>
                <dl className="results">
                  {evaluation.result.rows.map((row) => (
                    <div key={row.id} className={row.primary ? 'primary' : undefined}>
                      <dt>{t(calculator.rowLabels[row.id] ?? { th: row.id, en: row.id })}</dt>
                      <dd>
                        <span className="num">{formatNumber(row.value)}</span>
                        {row.unit && <span className="unit">{row.unit}</span>}
                      </dd>
                    </div>
                  ))}
                </dl>
                {evaluation.result.notes?.map((code) => (
                  <p key={code} className="banner info">
                    <Info size={18} aria-hidden="true" />
                    {t(noteText[code] ?? { th: code, en: code })}
                  </p>
                ))}
                {evaluation.result.warnings?.map((code) => (
                  <p key={code} className="banner warn">
                    <TriangleAlert size={18} aria-hidden="true" />
                    {t(noteText[code] ?? { th: code, en: code })}
                  </p>
                ))}
              </>
            ) : (
              <p className="empty">{t(ui.resultEmpty)}</p>
            )}
            {toast && (
              <p className="banner info" role="status">
                {toast}
              </p>
            )}
          </section>
          <section className="card">
            <h2>{t(ui.formula)}</h2>
            {formulas.map((tex) => (
              <Formula key={tex} tex={tex} />
            ))}
          </section>
          <section className="card">
            <h2>{t(ui.explanation)}</h2>
            <p>{t(calculator.explanation)}</p>
            {calculator.assumptions && (
              <>
                <h3>{t(ui.assumptions)}</h3>
                <p>{t(calculator.assumptions)}</p>
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}

function blank(): FormState {
  return { text: {}, sel: {}, units: {}, lists: {} }
}

function FieldControl({
  calculatorId,
  field,
  form,
  error,
  onForm,
  onClearError,
}: {
  calculatorId: string
  field: Field
  form: FormState
  error?: string
  onForm: (next: FormState) => void
  onClearError: () => void
}) {
  const { t } = useApp()
  const inputId = `${calculatorId}-${field.id}`
  const hintId = field.hint ? `${inputId}-hint` : undefined
  const errorId = error ? `${inputId}-error` : undefined
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined
  const message = error ? t(errorText[error] ?? errorText['out-of-range']) : null

  if (field.kind === 'radio') {
    return (
      <fieldset className="field">
        <legend>{field.label ? t(field.label) : field.id}</legend>
        <div className="choices">
          {field.options.map((option) => (
            <label key={option.value}>
              <input
                type="radio"
                name={inputId}
                value={option.value}
                checked={form.sel[field.id] === option.value}
                onChange={() => {
                  onForm({ ...form, sel: { ...form.sel, [field.id]: option.value } })
                  onClearError()
                }}
              />
              {t(option.label)}
            </label>
          ))}
        </div>
        {field.hint && <p className="hint">{t(field.hint)}</p>}
      </fieldset>
    )
  }

  if (field.kind === 'select') {
    return (
      <div className="field">
        <label htmlFor={inputId}>{t(field.label)}</label>
        <select
          id={inputId}
          name={field.id}
          value={form.sel[field.id] ?? field.defaultValue}
          aria-describedby={describedBy}
          onChange={(event) => {
            onForm({ ...form, sel: { ...form.sel, [field.id]: event.target.value } })
            onClearError()
          }}
        >
          {field.options.map((option) => (
            <option key={option.value} value={option.value}>
              {t(option.label)}
            </option>
          ))}
        </select>
        {field.hint && (
          <p id={hintId} className="hint">
            {t(field.hint)}
          </p>
        )}
      </div>
    )
  }

  if (field.kind === 'check') {
    const checked = form.sel[field.id] === 'yes'
    return (
      <div className="field check-field">
        <input
          id={inputId}
          name={field.id}
          type="checkbox"
          checked={checked}
          onChange={(event) => onForm({ ...form, sel: { ...form.sel, [field.id]: event.target.checked ? 'yes' : 'no' } })}
        />
        <label htmlFor={inputId}>{t(field.label)}</label>
        {field.hint && <p className="hint">{t(field.hint)}</p>}
      </div>
    )
  }

  if (field.kind === 'list') {
    const items = form.lists[field.id] ?? ['']
    return (
      <fieldset className="field">
        <legend>{t(field.label)}</legend>
        {items.map((item, index) => {
          const rowId = `${inputId}-${index}`
          return (
            <div key={rowId} className="control-row">
              <label className="visually-hidden" htmlFor={rowId}>
                {t(ui.valueN)} {index + 1}
              </label>
              <input
                id={rowId}
                name={`${field.id}-${index}`}
                type="text"
                inputMode="decimal"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="next"
                value={item}
                aria-invalid={error ? true : undefined}
                onChange={(event) => {
                  const next = [...items]
                  next[index] = event.target.value
                  onForm({ ...form, lists: { ...form.lists, [field.id]: next } })
                  onClearError()
                }}
              />
              {items.length > 1 && (
                <button
                  type="button"
                  className="btn"
                  onClick={() => onForm({ ...form, lists: { ...form.lists, [field.id]: items.filter((_, itemIndex) => itemIndex !== index) } })}
                >
                  {t(ui.removeValue)}
                </button>
              )}
            </div>
          )
        })}
        <button type="button" className="btn" onClick={() => onForm({ ...form, lists: { ...form.lists, [field.id]: [...items, ''] } })}>
          {t(ui.addValue)}
        </button>
        {field.hint && <p className="hint">{t(field.hint)}</p>}
        {message && (
          <p id={errorId} className="error-text">
            <TriangleAlert size={16} aria-hidden="true" /> {message}
          </p>
        )}
      </fieldset>
    )
  }

  if (field.kind !== 'number') return null

  return (
    <div className="field">
      <label htmlFor={inputId}>
        {t(field.label)}
        {field.required !== false && <span aria-hidden="true"> *</span>}
      </label>
      <div className="control-row">
        <input
          id={inputId}
          name={field.id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint="done"
          placeholder={field.placeholder}
          value={form.text[field.id] ?? ''}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          aria-required={field.required !== false}
          onChange={(event) => {
            onForm({ ...form, text: { ...form.text, [field.id]: event.target.value } })
            onClearError()
          }}
        />
        {field.unit && <span className="unit-tag">{t(field.unit)}</span>}
        {field.units && field.units.length > 1 && (
          <>
            <label className="visually-hidden" htmlFor={`${inputId}-unit`}>
              {t(ui.unit)}
            </label>
            <select
              id={`${inputId}-unit`}
              name={`${field.id}-unit`}
              value={form.units[field.id] ?? field.defaultUnit ?? field.units[0].id}
              onChange={(event) => onForm({ ...form, units: { ...form.units, [field.id]: event.target.value } })}
            >
              {field.units.map((unit) => (
                <option key={unit.id} value={unit.id}>
                  {unit.label}
                </option>
              ))}
            </select>
          </>
        )}
        {field.units && field.units.length === 1 && <span className="unit-tag">{field.units[0].label}</span>}
      </div>
      {field.hint && (
        <p id={hintId} className="hint">
          {t(field.hint)}
        </p>
      )}
      {message && (
        <p id={errorId} className="error-text">
          <TriangleAlert size={16} aria-hidden="true" /> {message}
        </p>
      )}
    </div>
  )
}
