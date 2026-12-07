import type { Result } from '../lib/calc/engine'

export type Lang = 'th' | 'en'
export type L10n = { th: string; en: string }
export type CategoryId = 'power' | 'transformer' | 'motor' | 'circuits' | 'earthing'

export type IconName =
  | 'zap'
  | 'waves'
  | 'triangle'
  | 'cable'
  | 'gauge'
  | 'timer'
  | 'unplug'
  | 'flame'
  | 'trending-down'
  | 'ruler'
  | 'move-horizontal'
  | 'omega'
  | 'battery'
  | 'box'
  | 'boxes'
  | 'wind'
  | 'repeat'
  | 'heater'
  | 'scale'
  | 'sparkles'
  | 'bolt'
  | 'fan'
  | 'percent'
  | 'rotate-cw'
  | 'arrow-left-right'
  | 'circle-play'
  | 'split'
  | 'plug-zap'
  | 'layers'
  | 'audio-waveform'
  | 'receipt'
  | 'network'
  | 'git-branch'
  | 'sigma'
  | 'anchor'
  | 'shield'
  | 'merge'
  | 'diff'
  | 'zap-off'

export type UnitOpt = { id: string; label: string; toSI: number }
export type ShowIf = (sel: Record<string, string>) => boolean

type FieldBase = {
  id: string
  label: L10n
  hint?: L10n
  showIf?: ShowIf
}

export type NumberField = FieldBase & {
  kind: 'number'
  required?: boolean
  min?: number
  max?: number
  exclusiveMin?: boolean
  integer?: boolean
  placeholder?: string
  defaultValue?: string
  unit?: L10n
  units?: UnitOpt[]
  defaultUnit?: string
  group?: string
  rangeCode?: string
}

export type ChoiceField = FieldBase & {
  kind: 'radio' | 'select'
  options: { value: string; label: L10n }[]
  defaultValue: string
}

export type ListField = FieldBase & {
  kind: 'list'
  minItems: number
  defaultItems?: string[]
  units?: UnitOpt[]
  defaultUnit?: string
  unit?: L10n
  placeholder?: string
}

export type CheckField = FieldBase & {
  kind: 'check'
  defaultChecked?: boolean
}

export type Field = NumberField | ChoiceField | ListField | CheckField

export type FormState = {
  text: Record<string, string>
  sel: Record<string, string>
  units: Record<string, string>
  lists: Record<string, string[]>
}

export type ComputeInput = {
  num: Record<string, number>
  sel: Record<string, string>
  lists: Record<string, number[]>
}

export type Sample = {
  text?: Record<string, string>
  sel?: Record<string, string>
  units?: Record<string, string>
  lists?: Record<string, string[]>
}

export type ExpectRow = { id: string; value: number; rel?: number }

export type Calculator = {
  id: string
  category: CategoryId
  icon: IconName
  title: L10n
  summary: L10n
  keywords: string[]
  diagram?: string
  fields: Field[]
  compute: (input: ComputeInput) => Result
  formulas: (sel: Record<string, string>) => string[]
  explanation: L10n
  assumptions?: L10n
  rowLabels: Record<string, L10n>
  sample: Sample
  expect: ExpectRow[]
}

export type Category = {
  id: CategoryId
  title: L10n
  summary: L10n
}
