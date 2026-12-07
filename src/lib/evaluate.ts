import type { Calculator, ComputeInput, Field, FormState, NumberField } from '../data/types'
import { CalcError, type Result } from './calc/engine'
import { parseDecimal } from './format'

export type FieldError = { id: string; code: string }

export type Evaluation =
  | { ok: true; result: Result }
  | { ok: false; fieldErrors: FieldError[]; formError?: string }

export function blankState(calc: Calculator): FormState {
  const text: Record<string, string> = {}
  const sel: Record<string, string> = {}
  const units: Record<string, string> = {}
  const lists: Record<string, string[]> = {}
  for (const field of calc.fields) {
    if (field.kind === 'number') {
      text[field.id] = field.defaultValue ?? ''
      if (field.units?.length) units[field.id] = field.defaultUnit ?? field.units[0].id
    } else if (field.kind === 'list') {
      lists[field.id] = field.defaultItems ? [...field.defaultItems] : ['', '']
      if (field.units?.length) units[field.id] = field.defaultUnit ?? field.units[0].id
    } else if (field.kind === 'check') {
      sel[field.id] = field.defaultChecked ? 'yes' : 'no'
    } else {
      sel[field.id] = field.defaultValue
    }
  }
  return { text, sel, units, lists }
}

export function withSample(calc: Calculator, sample: Calculator['sample']): FormState {
  const state = blankState(calc)
  return {
    text: { ...state.text, ...sample.text },
    sel: { ...state.sel, ...sample.sel },
    units: { ...state.units, ...sample.units },
    lists: { ...state.lists, ...sample.lists },
  }
}

function visible(field: Field, sel: Record<string, string>): boolean {
  return field.showIf ? field.showIf(sel) : true
}

function unitFactor(field: { units?: { id: string; toSI: number }[] }, unitId: string | undefined): number {
  if (!field.units?.length) return 1
  return field.units.find((unit) => unit.id === unitId)?.toSI ?? field.units[0].toSI
}

function rangeCode(field: NumberField, value: number): string | null {
  if (field.integer && !Number.isInteger(value)) return field.rangeCode ?? 'integer'
  if (field.min !== undefined && value < field.min) return field.rangeCode ?? 'out-of-range'
  if (field.exclusiveMin && field.min !== undefined && value <= field.min) return field.rangeCode ?? 'positive'
  if (field.max !== undefined && value > field.max) return field.rangeCode ?? 'out-of-range'
  return null
}

export function evaluate(calc: Calculator, state: FormState): Evaluation {
  const fieldErrors: FieldError[] = []
  const num: Record<string, number> = {}
  const lists: Record<string, number[]> = {}
  const shown = calc.fields.filter((field) => visible(field, state.sel))
  const groups = new Map<string, NumberField[]>()
  for (const field of shown) {
    if (field.kind === 'number' && field.group) {
      const list = groups.get(field.group) ?? []
      list.push(field)
      groups.set(field.group, list)
    }
  }
  const active = new Set<string>()
  for (const [group, fields] of groups) {
    if (fields.some((field) => (state.text[field.id] ?? '').trim() !== '')) active.add(group)
  }

  for (const field of shown) {
    if (field.kind === 'number') {
      const raw = state.text[field.id] ?? ''
      const required = field.required !== false || (field.group !== undefined && active.has(field.group))
      const parsed = parseDecimal(raw)
      if (parsed === null) {
        if (raw.trim()) fieldErrors.push({ id: field.id, code: 'not-a-number' })
        else if (required && (field.group === undefined || active.has(field.group))) {
          fieldErrors.push({ id: field.id, code: 'required' })
        }
        continue
      }
      const code = rangeCode(field, parsed)
      if (code) {
        fieldErrors.push({ id: field.id, code })
        continue
      }
      if (field.group && !active.has(field.group)) continue
      num[field.id] = parsed * unitFactor(field, state.units[field.id])
    }
    if (field.kind === 'list') {
      const rawItems = state.lists[field.id] ?? []
      const parsed: number[] = []
      let invalid = false
      for (const raw of rawItems) {
        if (!raw.trim()) continue
        const value = parseDecimal(raw)
        if (value === null || value <= 0) invalid = true
        else parsed.push(value * unitFactor(field, state.units[field.id]))
      }
      if (invalid) fieldErrors.push({ id: field.id, code: 'not-a-number' })
      else if (parsed.length < field.minItems) fieldErrors.push({ id: field.id, code: 'list-min' })
      else lists[field.id] = parsed
    }
  }

  if (fieldErrors.length) return { ok: false, fieldErrors }

  const input: ComputeInput = { num, sel: state.sel, lists }
  try {
    return { ok: true, result: calc.compute(input) }
  } catch (error) {
    if (error instanceof CalcError) return { ok: false, fieldErrors: [], formError: error.code }
    return { ok: false, fieldErrors: [], formError: 'internal' }
  }
}
