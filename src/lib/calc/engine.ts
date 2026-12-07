/**
 * Standard electrical formulas. Inputs are SI unless a field name says otherwise
 * (pf and efficiency are fractions 0–1, percentages are passed in already converted
 * by the caller, temperatures are °C, areas are mm²).
 */

export class CalcError extends Error {
  readonly code: string
  constructor(code: string) {
    super(code)
    this.name = 'CalcError'
    this.code = code
  }
}

export type ResultRow = {
  id: string
  value: number
  unit: string
  primary?: boolean
}

export type Result = {
  rows: ResultRow[]
  notes?: string[]
  warnings?: string[]
}

export const RHO_CU_20 = 1 / 58
export const RHO_AL_20 = 0.028264
export const ALPHA_CU = 0.00393
export const ALPHA_AL = 0.00403

/** IEC 60898-1 preferred rated currents, then usual IEC 60947-2 ratings above 125 A. */
export const BREAKER_RATINGS_A = [
  6, 8, 10, 13, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 315, 400, 500,
  630, 800, 1000, 1250, 1600, 2000, 2500, 3200, 4000,
] as const

/** IEC 60228 preferred cross-sections, mm². */
export const STANDARD_CSA_MM2 = [
  1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240, 300, 400, 500, 630,
] as const

export type Material = 'cu' | 'al'
export type PfType = 'lag' | 'lead' | 'unity'
export type PhaseSystem = 'dc' | '1' | '3'

const HP_W = 745.6998715822702

export function nextAtLeast(series: readonly number[], value: number): number | null {
  for (const item of series) {
    if (item + 1e-9 >= value) return item
  }
  return null
}

export function resistivity(material: Material, tempC: number): number {
  if (!Number.isFinite(tempC) || tempC < -40 || tempC > 250) throw new CalcError('temp-range')
  const rho20 = material === 'cu' ? RHO_CU_20 : RHO_AL_20
  const alpha = material === 'cu' ? ALPHA_CU : ALPHA_AL
  const factor = 1 + alpha * (tempC - 20)
  if (factor <= 0) throw new CalcError('temp-range')
  return rho20 * factor
}

function pos(value: number | undefined, code = 'positive'): number {
  if (value === undefined || !Number.isFinite(value) || value <= 0) throw new CalcError(code)
  return value
}

function nonNeg(value: number | undefined, code = 'non-negative'): number {
  if (value === undefined || !Number.isFinite(value) || value < 0) throw new CalcError(code)
  return value
}

function fraction(value: number | undefined, code: string, allowZero = false): number {
  if (value === undefined || !Number.isFinite(value)) throw new CalcError(code)
  if (allowZero) {
    if (value < 0 || value > 1) throw new CalcError(code)
  } else if (value <= 0 || value > 1) {
    throw new CalcError(code)
  }
  return value
}

export function powerFactorParts(pf: number, type: PfType): { cos: number; sin: number } {
  if (type === 'unity') return { cos: 1, sin: 0 }
  const cos = fraction(pf, 'pf-range')
  const sinMag = Math.sin(Math.acos(cos))
  return { cos, sin: type === 'lead' ? -sinMag : sinMag }
}

function kPhase(system: PhaseSystem): number {
  return system === '3' ? Math.sqrt(3) : 2
}

function integerAtLeast1(value: number | undefined): number {
  if (value === undefined || !Number.isInteger(value) || value < 1 || value > 20) {
    throw new CalcError('parallel-integer')
  }
  return value
}

function evenPoles(poles: number | undefined): number {
  if (poles === undefined || !Number.isInteger(poles) || poles < 2 || poles > 40 || poles % 2 !== 0) {
    throw new CalcError('poles-even')
  }
  return poles
}

export function reactance(input: { frequency: number; inductance?: number; capacitance?: number }): Result {
  const f = pos(input.frequency)
  const rows: ResultRow[] = []
  if (input.inductance !== undefined) {
    const l = pos(input.inductance)
    rows.push({ id: 'xl', value: 2 * Math.PI * f * l, unit: 'Ω', primary: true })
  }
  if (input.capacitance !== undefined) {
    const c = pos(input.capacitance)
    rows.push({ id: 'xc', value: 1 / (2 * Math.PI * f * c), unit: 'Ω', primary: true })
  }
  if (rows.length === 0) throw new CalcError('need-one')
  return { rows }
}

export function impedanceZ(input: { resistance: number; xl: number; xc: number }): Result {
  const r = nonNeg(input.resistance)
  const xl = nonNeg(input.xl)
  const xc = nonNeg(input.xc)
  const x = xl - xc
  const z = Math.hypot(r, x)
  if (z === 0) throw new CalcError('zero-impedance')
  const theta = (Math.atan2(x, r) * 180) / Math.PI
  const pf = Math.cos((theta * Math.PI) / 180)
  return {
    rows: [
      { id: 'z', value: z, unit: 'Ω', primary: true },
      { id: 'theta', value: theta, unit: '°' },
      { id: 'pf', value: pf, unit: '' },
      { id: 'xnet', value: x, unit: 'Ω' },
    ],
  }
}

export function powerTriangle(input: {
  mode: 'pq' | 'ppf' | 'spf' | 'ps'
  pfType: PfType
  power?: number
  reactive?: number
  apparent?: number
  pf?: number
}): Result {
  let p = 0
  let q = 0
  let s = 0
  let pf = 1
  if (input.mode === 'pq') {
    p = nonNeg(input.power)
    const qMag = nonNeg(input.reactive)
    if (input.pfType === 'unity' && qMag > 0) throw new CalcError('inconsistent')
    q = input.pfType === 'lead' ? -qMag : input.pfType === 'lag' ? qMag : 0
    s = Math.hypot(p, q)
    if (s === 0) throw new CalcError('zero-impedance')
    pf = p / s
  } else if (input.mode === 'ppf') {
    p = nonNeg(input.power)
    pf = input.pfType === 'unity' ? 1 : fraction(input.pf, 'pf-range')
    s = pf === 0 ? NaN : p / pf
    if (!Number.isFinite(s)) throw new CalcError('pf-range')
    const { sin } = powerFactorParts(pf, input.pfType)
    q = s * sin
  } else if (input.mode === 'spf') {
    s = pos(input.apparent)
    pf = input.pfType === 'unity' ? 1 : fraction(input.pf, 'pf-range')
    p = s * pf
    const { sin } = powerFactorParts(pf, input.pfType)
    q = s * sin
  } else {
    p = nonNeg(input.power)
    s = pos(input.apparent)
    if (s + 1e-9 < p) throw new CalcError('inconsistent')
    pf = p / s
    const qMag = Math.sqrt(Math.max(0, s * s - p * p))
    q = input.pfType === 'unity' ? 0 : qMag * (input.pfType === 'lead' ? -1 : 1)
    if (input.pfType === 'unity' && qMag > Math.max(1e-6, s * 1e-4)) {
      throw new CalcError('inconsistent')
    }
  }
  const theta = (Math.atan2(q, p) * 180) / Math.PI
  return {
    rows: [
      { id: 'p', value: p, unit: 'W', primary: input.mode !== 'ppf' && input.mode !== 'spf' },
      { id: 'q', value: q, unit: 'var', primary: true },
      { id: 's', value: s, unit: 'VA', primary: true },
      { id: 'pf', value: pf, unit: '' },
      { id: 'theta', value: theta, unit: '°' },
    ],
  }
}

export function threePhasePower(input: {
  solve: 'power' | 'current'
  phases: '1' | '3'
  voltage: number
  pf: number
  pfType: PfType
  current?: number
  power?: number
}): Result {
  const v = pos(input.voltage)
  const { cos, sin } = powerFactorParts(input.pf, input.pfType)
  const k = input.phases === '3' ? Math.sqrt(3) : 1
  let i: number
  let p: number
  if (input.solve === 'power') {
    i = pos(input.current)
    p = k * v * i * cos
  } else {
    p = pos(input.power)
    const denom = k * v * cos
    if (denom <= 0) throw new CalcError('pf-range')
    i = p / denom
  }
  const s = k * v * i
  const q = k * v * i * sin
  return {
    rows: [
      { id: 'p', value: p, unit: 'W', primary: true },
      { id: 'q', value: q, unit: 'var' },
      { id: 's', value: s, unit: 'VA', primary: true },
      { id: 'i', value: i, unit: 'A', primary: input.solve === 'current' },
      { id: 'v', value: v, unit: 'V' },
    ],
  }
}

export function powerFactorCorrection(input: {
  powerW: number
  pf1: number
  pf2: number
  voltage: number
  frequency: number
  phases: '1' | '3'
}): Result {
  const p = pos(input.powerW)
  const pf1 = fraction(input.pf1, 'pf-range')
  const pf2 = fraction(input.pf2, 'pf-range')
  const v = pos(input.voltage)
  const f = pos(input.frequency)
  const tan1 = Math.tan(Math.acos(pf1))
  const tan2 = Math.tan(Math.acos(pf2))
  const qc = p * (tan1 - tan2)
  const omega = 2 * Math.PI * f
  const rows: ResultRow[] = [{ id: 'qc', value: qc / 1000, unit: 'kvar', primary: true }]
  const warnings: string[] = []
  if (qc < -1e-6) {
    warnings.push('needs-inductor')
    const qin = -qc
    if (input.phases === '1') {
      const xl = (v * v) / qin
      rows.push({ id: 'l', value: (xl / omega) * 1000, unit: 'mH', primary: true })
    } else {
      const xlDelta = (3 * v * v) / qin
      const xlStar = (v * v) / qin
      rows.push({ id: 'l-delta', value: (xlDelta / omega) * 1000, unit: 'mH' })
      rows.push({ id: 'l-star', value: (xlStar / omega) * 1000, unit: 'mH', primary: true })
    }
  } else if (qc > 1e-9) {
    if (input.phases === '1') {
      rows.push({ id: 'c', value: (qc / (omega * v * v)) * 1e6, unit: 'µF', primary: true })
    } else {
      rows.push({
        id: 'c-delta',
        value: (qc / (3 * omega * v * v)) * 1e6,
        unit: 'µF',
        primary: true,
      })
      rows.push({ id: 'c-star', value: (qc / (omega * v * v)) * 1e6, unit: 'µF' })
    }
  }
  return { rows, warnings }
}

export function capacitorDischarge(input: {
  resistance: number
  capacitance: number
  v0: number
  vt: number
}): Result {
  const r = pos(input.resistance)
  const c = pos(input.capacitance)
  const v0 = pos(input.v0)
  const vt = pos(input.vt, 'target-voltage')
  if (vt >= v0) throw new CalcError('target-voltage')
  const tau = r * c
  const t = -tau * Math.log(vt / v0)
  return {
    rows: [
      { id: 't', value: t, unit: 's', primary: true },
      { id: 'tau', value: tau, unit: 's' },
      { id: 'e0', value: 0.5 * c * v0 * v0, unit: 'J' },
      { id: 'et', value: 0.5 * c * vt * vt, unit: 'J' },
    ],
  }
}

export function breakerSize(input: {
  mode: 'power' | 'current'
  phases: '1' | '3'
  continuous: 'design' | 'nec125'
  voltage?: number
  powerW?: number
  pf?: number
  current?: number
}): Result {
  let ib: number
  if (input.mode === 'current') {
    ib = pos(input.current)
  } else {
    const p = pos(input.powerW)
    const v = pos(input.voltage)
    const pf = fraction(input.pf, 'pf-range')
    const k = input.phases === '3' ? Math.sqrt(3) : 1
    ib = p / (k * v * pf)
  }
  const factor = input.continuous === 'nec125' ? 1.25 : 1
  const imin = ib * factor
  const chosen = nextAtLeast(BREAKER_RATINGS_A, imin)
  const notes = ['check-iz']
  const warnings: string[] = []
  if (input.continuous === 'nec125') notes.push('nec-125')
  const rows: ResultRow[] = [
    { id: 'ib', value: ib, unit: 'A', primary: true },
    { id: 'imin', value: imin, unit: 'A' },
  ]
  if (chosen === null) {
    warnings.push('above-standard-range')
  } else {
    rows.push({ id: 'in', value: chosen, unit: 'A', primary: true })
  }
  return { rows, notes, warnings }
}

type CableGeometry = {
  system: PhaseSystem
  lengthM: number
  areaMm2: number
  material: Material
  tempC: number
  parallel: number
  pf: number
  pfType: PfType
  xPerM: number
  racRatio: number
}

function cableParts(input: CableGeometry) {
  const lengthM = pos(input.lengthM)
  const area = pos(input.areaMm2)
  const parallel = integerAtLeast1(input.parallel)
  const rho = resistivity(input.material, input.tempC)
  const rac = pos(input.racRatio)
  const xPerM = nonNeg(input.xPerM)
  const system: PhaseSystem = input.system
  const { cos, sin } = system === 'dc' ? { cos: 1, sin: 0 } : powerFactorParts(input.pf, input.pfType)
  const rOne = (rho * lengthM * rac) / (area * parallel)
  const xTotal = (xPerM * lengthM) / parallel
  return { rOne, xTotal, cos, sin, k: kPhase(system), rho, parallel, lengthM, area }
}

export function cableLosses(input: CableGeometry & { current: number }): Result {
  const i = pos(input.current)
  const { rOne } = cableParts(input)
  const conductors = input.system === '3' ? 3 : 2
  const notes = input.racRatio === 1 ? ['rdc-only'] : undefined
  return {
    rows: [
      { id: 'r', value: rOne, unit: 'Ω' },
      { id: 'ploss', value: conductors * i * i * rOne, unit: 'W', primary: true },
    ],
    notes,
  }
}

export function voltageDropCalc(
  input: CableGeometry & { current: number; voltage: number; limitPercent: number },
): Result {
  const i = pos(input.current)
  const v = pos(input.voltage)
  const limit = pos(input.limitPercent)
  if (limit > 20) throw new CalcError('percent-range')
  const { rOne, xTotal, cos, sin, k } = cableParts(input)
  const dv = k * i * (rOne * cos + xTotal * sin)
  const pct = (dv / v) * 100
  const warnings = pct - limit > 1e-6 ? ['exceeds-limit'] : undefined
  const notes = [...(pct <= limit + 1e-6 ? ['within-limit'] : []), ...(input.xPerM === 0 ? ['x-neglected'] : [])]
  return {
    rows: [
      { id: 'dv', value: dv, unit: 'V', primary: true },
      { id: 'dv-pct', value: pct, unit: '%', primary: true },
      { id: 'r', value: rOne, unit: 'Ω' },
    ],
    notes,
    warnings,
  }
}

export function wireSize(input: {
  system: PhaseSystem
  current: number
  lengthM: number
  material: Material
  tempC: number
  parallel: number
  pf: number
  pfType: PfType
  xPerM: number
  voltage: number
  limitPercent: number
}): Result {
  const i = pos(input.current)
  const lengthM = pos(input.lengthM)
  const v = pos(input.voltage)
  const limit = pos(input.limitPercent)
  if (limit > 20) throw new CalcError('percent-range')
  const parallel = integerAtLeast1(input.parallel)
  const rho = resistivity(input.material, input.tempC)
  const xPerM = nonNeg(input.xPerM)
  const { cos, sin } = input.system === 'dc' ? { cos: 1, sin: 0 } : powerFactorParts(input.pf, input.pfType)
  if (cos <= 0) throw new CalcError('pf-range')
  const dv = (v * limit) / 100
  const k = kPhase(input.system)
  const dropPer = (dv * parallel) / (k * i * lengthM)
  const denom = dropPer - xPerM * sin
  if (denom <= 0) throw new CalcError('reactance-exceeds')
  const area = (rho * cos) / denom
  const chosen = nextAtLeast(STANDARD_CSA_MM2, area)
  const rows: ResultRow[] = [{ id: 'a-min', value: area, unit: 'mm²', primary: true }]
  const warnings: string[] = []
  const notes = ['check-ampacity', ...(xPerM === 0 ? ['x-neglected'] : [])]
  if (chosen === null) warnings.push('above-standard-range')
  else rows.push({ id: 'a-std', value: chosen, unit: 'mm²', primary: true })
  return { rows, notes, warnings }
}

export function wireLength(input: {
  system: PhaseSystem
  current: number
  areaMm2: number
  material: Material
  tempC: number
  parallel: number
  pf: number
  pfType: PfType
  xPerM: number
  voltage: number
  limitPercent: number
}): Result {
  const i = pos(input.current)
  const area = pos(input.areaMm2)
  const v = pos(input.voltage)
  const limit = pos(input.limitPercent)
  if (limit > 20) throw new CalcError('percent-range')
  const parallel = integerAtLeast1(input.parallel)
  const rho = resistivity(input.material, input.tempC)
  const xPerM = nonNeg(input.xPerM)
  const { cos, sin } = input.system === 'dc' ? { cos: 1, sin: 0 } : powerFactorParts(input.pf, input.pfType)
  const dv = (v * limit) / 100
  const k = kPhase(input.system)
  const perMetre = (rho / area) * cos + xPerM * sin
  if (perMetre <= 0) throw new CalcError('reactance-exceeds')
  const length = (dv * parallel) / (k * i * perMetre)
  return {
    rows: [{ id: 'l-max', value: length, unit: 'm', primary: true }],
    notes: ['check-ampacity', ...(xPerM === 0 ? ['x-neglected'] : [])],
  }
}

export function conductorResistance(input: {
  material: Material
  tempC: number
  lengthM: number
  areaMm2: number
  parallel: number
}): Result {
  const lengthM = pos(input.lengthM)
  const area = pos(input.areaMm2)
  const parallel = integerAtLeast1(input.parallel)
  const rho = resistivity(input.material, input.tempC)
  const r = (rho * lengthM) / area
  return {
    rows: [
      { id: 'r', value: r, unit: 'Ω', primary: true },
      { id: 'r-parallel', value: r / parallel, unit: 'Ω' },
      { id: 'r-loop', value: (2 * r) / parallel, unit: 'Ω' },
    ],
  }
}

export function upsBattery(input: {
  powerW: number
  hours: number
  vdc: number
  efficiency: number
  dod: number
  margin: number
  vBat?: number
  ahBat?: number
}): Result {
  const p = pos(input.powerW)
  const hours = pos(input.hours)
  const vdc = pos(input.vdc)
  const efficiency = fraction(input.efficiency, 'efficiency-range')
  const dod = fraction(input.dod, 'dod-range')
  const margin = pos(input.margin)
  const wh = ((p * hours) / efficiency) * margin
  const ah = wh / (vdc * dod)
  const rows: ResultRow[] = [
    { id: 'ah', value: ah, unit: 'Ah', primary: true },
    { id: 'wh', value: wh, unit: 'Wh' },
  ]
  const warnings: string[] = []
  if (input.vBat !== undefined) {
    const vBat = pos(input.vBat)
    const exact = vdc / vBat
    const series = Math.ceil(exact - 1e-9)
    rows.push({ id: 'ns', value: series, unit: '' })
    if (Math.abs(exact - series) > 1e-6) warnings.push('series-not-integer')
  }
  if (input.ahBat !== undefined) {
    const ahBat = pos(input.ahBat)
    rows.push({ id: 'np', value: Math.ceil(ah / ahBat - 1e-12), unit: '', primary: true })
  }
  return { rows, warnings }
}

export function transformerBasics(input: {
  n1?: number
  n2?: number
  v1?: number
  v2?: number
  i1?: number
  i2?: number
}): Result {
  const n1 = optPos(input.n1)
  const n2 = optPos(input.n2)
  const v1 = optPos(input.v1)
  const v2 = optPos(input.v2)
  const i1 = optPos(input.i1)
  const i2 = optPos(input.i2)
  const ratios: number[] = []
  if (n1 !== undefined && n2 !== undefined) ratios.push(n1 / n2)
  if (v1 !== undefined && v2 !== undefined) ratios.push(v1 / v2)
  if (i1 !== undefined && i2 !== undefined) ratios.push(i2 / i1)
  if (ratios.length === 0) throw new CalcError('underdetermined')
  const a = ratios[0]
  for (const ratio of ratios) {
    if (Math.abs(ratio - a) / Math.abs(a) > 1e-3) throw new CalcError('inconsistent')
  }
  const out = {
    n1: n1 ?? (n2 !== undefined ? a * n2 : undefined),
    n2: n2 ?? (n1 !== undefined ? n1 / a : undefined),
    v1: v1 ?? (v2 !== undefined ? a * v2 : undefined),
    v2: v2 ?? (v1 !== undefined ? v1 / a : undefined),
    i1: i1 ?? (i2 !== undefined ? i2 / a : undefined),
    i2: i2 ?? (i1 !== undefined ? a * i1 : undefined),
  }
  const rows: ResultRow[] = [{ id: 'a', value: a, unit: '', primary: true }]
  for (const key of ['n1', 'n2', 'v1', 'v2', 'i1', 'i2'] as const) {
    const value = out[key]
    if (value !== undefined) {
      const unit = key.startsWith('v') ? 'V' : key.startsWith('i') ? 'A' : ''
      rows.push({ id: key, value, unit, primary: key === 'v2' || key === 'i1' })
    }
  }
  return { rows, notes: ['ideal-transformer'] }
}

function optPos(value: number | undefined): number | undefined {
  if (value === undefined) return undefined
  return pos(value)
}

export function transformerKva(input: {
  solve: 'kva' | 'current' | 'voltage'
  phases: '1' | '3'
  voltage?: number
  current?: number
  kva?: number
}): Result {
  const k = input.phases === '3' ? Math.sqrt(3) : 1
  let voltage = input.voltage
  let current = input.current
  let kva = input.kva
  if (input.solve === 'kva') {
    voltage = pos(voltage)
    current = pos(current)
    kva = (k * voltage * current) / 1000
  } else if (input.solve === 'current') {
    voltage = pos(voltage)
    kva = pos(kva)
    current = (kva * 1000) / (k * voltage)
  } else {
    current = pos(current)
    kva = pos(kva)
    voltage = (kva * 1000) / (k * current)
  }
  return {
    rows: [
      { id: 'kva', value: kva!, unit: 'kVA', primary: true },
      { id: 'i', value: current!, unit: 'A', primary: input.solve === 'current' },
      { id: 'v', value: voltage!, unit: 'V', primary: input.solve === 'voltage' },
    ],
  }
}

export function eddyCurrentLoss(input: {
  ke: number
  bm: number
  frequency: number
  thicknessM: number
  massKg: number
}): Result {
  const ke = pos(input.ke)
  const bm = pos(input.bm)
  const f = pos(input.frequency)
  const t = pos(input.thicknessM)
  const m = pos(input.massKg)
  const pe = ke * bm * bm * f * f * t * t * m
  return { rows: [{ id: 'pe', value: pe, unit: 'W', primary: true }] }
}

export function hysteresisLoss(input: {
  kh: number
  bm: number
  exponent: number
  frequency: number
  massKg: number
}): Result {
  const kh = pos(input.kh)
  const bm = pos(input.bm)
  const n = pos(input.exponent)
  const f = pos(input.frequency)
  const m = pos(input.massKg)
  const ph = kh * bm ** n * f * m
  return { rows: [{ id: 'ph', value: ph, unit: 'W', primary: true }], notes: ['steinmetz'] }
}

export function copperLoss(input: {
  mode: 'ir' | 'known'
  phases: '1' | '3'
  current?: number
  resistance?: number
  fullLossW?: number
  loadFraction?: number
}): Result {
  let full: number
  if (input.mode === 'ir') {
    const i = pos(input.current)
    const r = pos(input.resistance)
    const phases = input.phases === '3' ? 3 : 1
    full = phases * i * i * r
  } else {
    full = pos(input.fullLossW)
  }
  const rows: ResultRow[] = [{ id: 'pcu', value: full, unit: 'W', primary: true }]
  if (input.loadFraction !== undefined) {
    const x = pos(input.loadFraction)
    rows.push({ id: 'pcu-load', value: x * x * full, unit: 'W', primary: true })
  }
  return { rows }
}

export function voltageRegulation(input: {
  mode: 'percent' | 'ohm'
  pf: number
  pfType: PfType
  rPercent?: number
  xPercent?: number
  voltage?: number
  current?: number
  rOhm?: number
  xOhm?: number
}): Result {
  const { cos, sin } = powerFactorParts(input.pf, input.pfType)
  let er: number
  let ex: number
  if (input.mode === 'percent') {
    er = nonNeg(input.rPercent) / 100
    ex = nonNeg(input.xPercent) / 100
  } else {
    const v = pos(input.voltage)
    const i = pos(input.current)
    er = (i * nonNeg(input.rOhm)) / v
    ex = (i * nonNeg(input.xOhm)) / v
  }
  const exact = (Math.hypot(cos + er, sin + ex) - 1) * 100
  const approx = (er * cos + ex * sin) * 100
  return {
    rows: [
      { id: 'reg', value: exact, unit: '%', primary: true },
      { id: 'reg-approx', value: approx, unit: '%' },
    ],
  }
}

export function transformerEfficiency(input: {
  poutFullW: number
  coreW: number
  copperFullW: number
  loadFraction: number
}): Result {
  const poutFull = pos(input.poutFullW)
  const core = nonNeg(input.coreW)
  const copper = nonNeg(input.copperFullW)
  const x = pos(input.loadFraction)
  const pout = x * poutFull
  const pcu = x * x * copper
  const loss = core + pcu
  const eta = (pout / (pout + loss)) * 100
  const rows: ResultRow[] = [
    { id: 'eta', value: eta, unit: '%', primary: true },
    { id: 'pout', value: pout, unit: 'W' },
    { id: 'ploss', value: loss, unit: 'W' },
  ]
  if (core > 0 && copper > 0) {
    const xMax = Math.sqrt(core / copper)
    const poutMax = xMax * poutFull
    const lossMax = core + core
    const etaMax = (poutMax / (poutMax + lossMax)) * 100
    rows.push({ id: 'x-max', value: xMax * 100, unit: '%' })
    rows.push({ id: 'eta-max', value: etaMax, unit: '%', primary: true })
  }
  return { rows }
}

export function shortCircuitCurrent(input: {
  phases: '1' | '3'
  kva: number
  voltage: number
  zPercent: number
}): Result {
  const kva = pos(input.kva)
  const v = pos(input.voltage)
  const z = pos(input.zPercent)
  const k = input.phases === '3' ? Math.sqrt(3) : 1
  const irated = (kva * 1000) / (k * v)
  const isc = (irated * 100) / z
  return {
    rows: [
      { id: 'irated', value: irated, unit: 'A' },
      { id: 'isc', value: isc, unit: 'A', primary: true },
      { id: 'ssc', value: (kva * 100) / z, unit: 'kVA' },
    ],
  }
}

export function motorElectrical(input: {
  solve: 'power' | 'voltage' | 'current' | 'efficiency' | 'pf'
  phases: '1' | '3'
  power?: number
  voltage?: number
  current?: number
  efficiency?: number
  pf?: number
}): Result {
  const k = input.phases === '3' ? Math.sqrt(3) : 1
  let p = input.power
  let v = input.voltage
  let i = input.current
  let eff = input.efficiency
  let pf = input.pf
  if (input.solve !== 'pf') pf = fraction(pf, 'pf-range')
  if (input.solve !== 'efficiency') eff = fraction(eff, 'efficiency-range')
  if (input.solve !== 'power') p = pos(p)
  if (input.solve !== 'voltage') v = pos(v)
  if (input.solve !== 'current') i = pos(i)
  if (input.solve === 'current') {
    i = p! / (k * v! * pf! * eff!)
  } else if (input.solve === 'power') {
    p = k * v! * i! * pf! * eff!
  } else if (input.solve === 'voltage') {
    v = p! / (k * i! * pf! * eff!)
  } else if (input.solve === 'efficiency') {
    eff = p! / (k * v! * i! * pf!)
    if (eff <= 0 || eff > 1 + 1e-9) throw new CalcError('efficiency-would-exceed')
    eff = Math.min(eff, 1)
  } else {
    pf = p! / (k * v! * i! * eff!)
    if (pf <= 0 || pf > 1 + 1e-9) throw new CalcError('pf-would-exceed')
    pf = Math.min(pf, 1)
  }
  const pin = p! / eff!
  return {
    rows: [
      { id: 'pout', value: p!, unit: 'W', primary: input.solve === 'power' },
      { id: 'pin', value: pin, unit: 'W' },
      { id: 'v', value: v!, unit: 'V', primary: input.solve === 'voltage' },
      { id: 'i', value: i!, unit: 'A', primary: input.solve === 'current' },
      { id: 'eta', value: eff! * 100, unit: '%', primary: input.solve === 'efficiency' },
      { id: 'pf', value: pf!, unit: '', primary: input.solve === 'pf' },
      { id: 'hp', value: p! / HP_W, unit: 'hp' },
    ],
  }
}

export function slipCalc(input: { frequency: number; poles: number; rpm: number }): Result {
  const f = pos(input.frequency)
  const poles = evenPoles(input.poles)
  const rpm = nonNeg(input.rpm)
  const ns = (120 * f) / poles
  if (ns <= 0) throw new CalcError('positive')
  const s = (ns - rpm) / ns
  const warnings = s < -1e-6 ? ['generating'] : s > 1 ? ['braking'] : undefined
  return {
    rows: [
      { id: 'ns', value: ns, unit: 'rpm' },
      { id: 's', value: s, unit: '' },
      { id: 's-pct', value: s * 100, unit: '%', primary: true },
      { id: 'fr', value: Math.abs(s) * f, unit: 'Hz' },
    ],
    warnings,
  }
}

export function syncSpeed(input: { frequency: number; poles: number }): Result {
  const f = pos(input.frequency)
  const poles = evenPoles(input.poles)
  const ns = (120 * f) / poles
  return {
    rows: [
      { id: 'ns', value: ns, unit: 'rpm', primary: true },
      { id: 'omega', value: (2 * Math.PI * ns) / 60, unit: 'rad/s' },
    ],
  }
}

export function torqueCalc(input: {
  powerW?: number
  rpm?: number
  slip?: number
  slipMax?: number
  voltage?: number
  connection?: 'star' | 'delta'
  reactance?: number
  frequency?: number
  poles?: number
}): Result {
  const rows: ResultRow[] = []
  const notes: string[] = []
  let shaft: number | undefined
  if (input.powerW !== undefined || input.rpm !== undefined) {
    const p = pos(input.powerW)
    const n = pos(input.rpm)
    shaft = p / ((2 * Math.PI * n) / 60)
    rows.push({ id: 't', value: shaft, unit: 'N·m', primary: true })
  }
  if (input.slip !== undefined || input.slipMax !== undefined) {
    const s = pos(input.slip)
    const sm = pos(input.slipMax)
    if (s >= 2 || sm >= 2) throw new CalcError('slip-range')
    const ratio = 2 / (s / sm + sm / s)
    rows.push({ id: 't-ratio', value: ratio, unit: '' })
    if (shaft !== undefined) {
      rows.push({ id: 't-max', value: shaft / ratio, unit: 'N·m', primary: true })
    }
  }
  if (
    input.voltage !== undefined ||
    input.reactance !== undefined ||
    input.frequency !== undefined ||
    input.poles !== undefined
  ) {
    const vLine = pos(input.voltage)
    const x = pos(input.reactance)
    const f = pos(input.frequency)
    const poles = evenPoles(input.poles)
    const vph = input.connection === 'delta' ? vLine : vLine / Math.sqrt(3)
    const ns = (120 * f) / poles
    const omega = (2 * Math.PI * ns) / 60
    const tmax = (3 * vph * vph) / (2 * omega * x)
    rows.push({ id: 't-max-eq', value: tmax, unit: 'N·m', primary: true })
    notes.push('r1-neglected')
  }
  if (rows.length === 0) throw new CalcError('need-one')
  return { rows, notes }
}

export function phaseConversion(input: {
  powerW: number
  voltage: number
  pf: number
  efficiency: number
}): Result {
  const pout = pos(input.powerW)
  const v = pos(input.voltage)
  const pf = fraction(input.pf, 'pf-range')
  const eff = fraction(input.efficiency, 'efficiency-range')
  const pin = pout / eff
  const i1 = pin / (v * pf)
  const i3 = pin / (Math.sqrt(3) * v * pf)
  return {
    rows: [
      { id: 'pin', value: pin, unit: 'W' },
      { id: 'i1', value: i1, unit: 'A', primary: true },
      { id: 'i3', value: i3, unit: 'A', primary: true },
      { id: 's1', value: v * i1, unit: 'VA' },
      { id: 's3', value: Math.sqrt(3) * v * i3, unit: 'VA' },
    ],
    notes: ['phase-equivalence'],
  }
}

function wrapDeg(rad: number): number {
  let deg = (rad * 180) / Math.PI
  while (deg > 180) deg -= 360
  while (deg < -180) deg += 360
  return deg
}

export function capacitorStart(input: {
  mode: 'c' | 'i'
  voltage: number
  frequency: number
  capacitance?: number
  current?: number
  rm?: number
  xm?: number
  ra?: number
  xa?: number
}): Result {
  const v = pos(input.voltage)
  const f = pos(input.frequency)
  const omega = 2 * Math.PI * f
  let c: number
  let ic: number
  if (input.mode === 'c') {
    c = pos(input.capacitance)
    ic = v * omega * c
  } else {
    ic = pos(input.current)
    c = ic / (omega * v)
  }
  const xc = 1 / (omega * c)
  const rows: ResultRow[] = [
    { id: 'c', value: c * 1e6, unit: 'µF', primary: input.mode === 'i' },
    { id: 'xc', value: xc, unit: 'Ω' },
    { id: 'ic', value: ic, unit: 'A', primary: true },
    { id: 'q', value: v * ic, unit: 'var' },
  ]
  const hasWinding =
    input.rm !== undefined || input.xm !== undefined || input.ra !== undefined || input.xa !== undefined
  if (hasWinding) {
    const rm = nonNeg(input.rm)
    const xm = nonNeg(input.xm)
    const ra = nonNeg(input.ra)
    const xa = nonNeg(input.xa)
    const zm = Math.hypot(rm, xm)
    const za = Math.hypot(ra, xa - xc)
    if (zm === 0 || za === 0) throw new CalcError('zero-impedance')
    const angM = Math.atan2(xm, rm)
    const angA = Math.atan2(xa - xc, ra)
    rows.push({ id: 'im', value: v / zm, unit: 'A' })
    rows.push({ id: 'ia', value: v / za, unit: 'A' })
    rows.push({ id: 'theta', value: wrapDeg(angA - angM), unit: '°', primary: true })
  }
  return { rows, notes: ['same-voltage-windings'] }
}

export function capacitorDivider(input: { c1: number; c2: number; voltage: number }): Result {
  const c1 = pos(input.c1)
  const c2 = pos(input.c2)
  const v = pos(input.voltage)
  const ceq = (c1 * c2) / (c1 + c2)
  return {
    rows: [
      { id: 'v1', value: (v * c2) / (c1 + c2), unit: 'V', primary: true },
      { id: 'v2', value: (v * c1) / (c1 + c2), unit: 'V', primary: true },
      { id: 'ceq', value: ceq * 1e6, unit: 'µF' },
      { id: 'q', value: ceq * v, unit: 'C' },
    ],
  }
}

export function capacitiveDropper(input: {
  vs: number
  vl: number
  resistance: number
  frequency: number
}): Result {
  const vs = pos(input.vs)
  const vl = pos(input.vl)
  const r = pos(input.resistance)
  const f = pos(input.frequency)
  if (vl >= vs) throw new CalcError('dropper-voltage')
  const xc = r * Math.sqrt((vs / vl) ** 2 - 1)
  const c = 1 / (2 * Math.PI * f * xc)
  const i = vl / r
  return {
    rows: [
      { id: 'c', value: c * 1e6, unit: 'µF', primary: true },
      { id: 'xc', value: xc, unit: 'Ω' },
      { id: 'i', value: i, unit: 'A' },
      { id: 'vc', value: i * xc, unit: 'V' },
      { id: 'p', value: vl * i, unit: 'W' },
    ],
    warnings: ['not-isolated'],
  }
}

export function seriesParallel(input: {
  kind: 'R' | 'L' | 'C'
  topology: 'series' | 'parallel'
  values: number[]
  frequency?: number
}): Result {
  if (input.values.length < 1) throw new CalcError('list-min')
  const values = input.values.map((value) => pos(value))
  let eq: number
  if (input.topology === 'series') {
    eq =
      input.kind === 'C'
        ? 1 / values.reduce((sum, value) => sum + 1 / value, 0)
        : values.reduce((sum, value) => sum + value, 0)
  } else {
    eq =
      input.kind === 'C'
        ? values.reduce((sum, value) => sum + value, 0)
        : 1 / values.reduce((sum, value) => sum + 1 / value, 0)
  }
  const rows: ResultRow[] = []
  if (input.kind === 'R') rows.push({ id: 'eq', value: eq, unit: 'Ω', primary: true })
  if (input.kind === 'L') rows.push({ id: 'eq', value: eq * 1000, unit: 'mH', primary: true })
  if (input.kind === 'C') rows.push({ id: 'eq', value: eq * 1e6, unit: 'µF', primary: true })
  if (input.frequency !== undefined && input.kind !== 'R') {
    const f = pos(input.frequency)
    const x = input.kind === 'L' ? 2 * Math.PI * f * eq : 1 / (2 * Math.PI * f * eq)
    rows.push({ id: 'x', value: x, unit: 'Ω' })
  }
  return { rows }
}

export function ohmsLaw(input: {
  pair: 'vi' | 'vr' | 'ir' | 'pv' | 'pi' | 'pr'
  voltage?: number
  current?: number
  resistance?: number
  power?: number
}): Result {
  let v = input.voltage
  let i = input.current
  let r = input.resistance
  let p = input.power
  switch (input.pair) {
    case 'vi':
      v = pos(v)
      i = pos(i)
      r = v / i
      p = v * i
      break
    case 'vr':
      v = pos(v)
      r = pos(r)
      i = v / r
      p = (v * v) / r
      break
    case 'ir':
      i = pos(i)
      r = pos(r)
      v = i * r
      p = i * i * r
      break
    case 'pv':
      p = pos(p)
      v = pos(v)
      i = p / v
      r = (v * v) / p
      break
    case 'pi':
      p = pos(p)
      i = pos(i)
      v = p / i
      r = p / (i * i)
      break
    case 'pr':
      p = pos(p)
      r = pos(r)
      v = Math.sqrt(p * r)
      i = Math.sqrt(p / r)
      break
    default:
      throw new CalcError('underdetermined')
  }
  return {
    rows: [
      { id: 'v', value: v!, unit: 'V', primary: true },
      { id: 'i', value: i!, unit: 'A', primary: true },
      { id: 'r', value: r!, unit: 'Ω', primary: true },
      { id: 'p', value: p!, unit: 'W', primary: true },
    ],
  }
}

export function resonance(input: { inductance: number; capacitance: number; resistance?: number }): Result {
  const l = pos(input.inductance)
  const c = pos(input.capacitance)
  const f0 = 1 / (2 * Math.PI * Math.sqrt(l * c))
  const x = Math.sqrt(l / c)
  const rows: ResultRow[] = [
    { id: 'f', value: f0, unit: 'Hz', primary: true },
    { id: 'x', value: x, unit: 'Ω' },
  ]
  if (input.resistance !== undefined) {
    const r = pos(input.resistance)
    const q = (1 / r) * Math.sqrt(l / c)
    const bw = f0 / q
    const root = Math.sqrt(1 + 1 / (4 * q * q))
    const fl = f0 * (root - 1 / (2 * q))
    const fh = f0 * (root + 1 / (2 * q))
    rows.push({ id: 'q', value: q, unit: '', primary: true })
    rows.push({ id: 'bw', value: bw, unit: 'Hz' })
    rows.push({ id: 'fl', value: fl, unit: 'Hz' })
    rows.push({ id: 'fh', value: fh, unit: 'Hz' })
  }
  return { rows }
}

export function energyCost(input: {
  mode: 'power' | 'energy'
  rate: number
  vat: boolean
  powerW?: number
  hoursPerDay?: number
  days?: number
  kwh?: number
}): Result {
  const rate = nonNeg(input.rate)
  let kwh: number
  if (input.mode === 'energy') {
    kwh = nonNeg(input.kwh)
  } else {
    const p = nonNeg(input.powerW)
    const hours = nonNeg(input.hoursPerDay)
    const days = pos(input.days)
    kwh = (p / 1000) * hours * days
  }
  const cost = kwh * rate
  const vat = input.vat ? cost * 0.07 : 0
  const rows: ResultRow[] = [
    { id: 'kwh', value: kwh, unit: 'kWh', primary: true },
    { id: 'cost', value: cost, unit: '฿' },
  ]
  if (input.vat) {
    rows.push({ id: 'vat', value: vat, unit: '฿' })
    rows.push({ id: 'total', value: cost + vat, unit: '฿', primary: true })
  } else {
    rows[1].primary = true
  }
  return { rows, notes: input.vat ? ['vat-7'] : undefined }
}

export function starDelta(input: {
  direction: 'star-to-delta' | 'delta-to-star'
  a: number
  b: number
  c: number
}): Result {
  const a = pos(input.a)
  const b = pos(input.b)
  const c = pos(input.c)
  if (input.direction === 'star-to-delta') {
    return {
      rows: [
        { id: 'rab', value: a + b + (a * b) / c, unit: 'Ω', primary: true },
        { id: 'rbc', value: b + c + (b * c) / a, unit: 'Ω', primary: true },
        { id: 'rca', value: c + a + (c * a) / b, unit: 'Ω', primary: true },
      ],
    }
  }
  const sum = a + b + c
  return {
    rows: [
      { id: 'ra', value: (a * c) / sum, unit: 'Ω', primary: true },
      { id: 'rb', value: (a * b) / sum, unit: 'Ω', primary: true },
      { id: 'rc', value: (b * c) / sum, unit: 'Ω', primary: true },
    ],
  }
}

export function voltageDivider(input: { vin: number; r1: number; r2: number }): Result {
  const vin = pos(input.vin)
  const r1 = nonNeg(input.r1)
  const r2 = pos(input.r2)
  const i = vin / (r1 + r2)
  return {
    rows: [
      { id: 'vout', value: i * r2, unit: 'V', primary: true },
      { id: 'i', value: i, unit: 'A' },
    ],
  }
}

export function currentDivider(input: { current: number; r1: number; r2: number }): Result {
  const i = pos(input.current)
  const r1 = pos(input.r1)
  const r2 = pos(input.r2)
  return {
    rows: [
      { id: 'i1', value: (i * r2) / (r1 + r2), unit: 'A', primary: true },
      { id: 'i2', value: (i * r1) / (r1 + r2), unit: 'A', primary: true },
    ],
  }
}

export function earthRod(input: { rho: number; lengthM: number; diameterMm: number }): Result {
  const rho = pos(input.rho)
  const lengthM = pos(input.lengthM)
  const diameterMm = pos(input.diameterMm)
  const radius = diameterMm / 2000
  const ratio = lengthM / radius
  const resistance = (rho / (2 * Math.PI * lengthM)) * (Math.log((4 * lengthM) / radius) - 1)
  if (resistance <= 0) throw new CalcError('inconsistent')
  return {
    rows: [{ id: 'r', value: resistance, unit: 'Ω', primary: true }],
    warnings: ratio < 20 ? ['short-rod'] : undefined,
    notes: ['single-rod'],
  }
}

export function adiabaticSize(input: { current: number; time: number; k: number }): Result {
  const i = pos(input.current)
  const t = pos(input.time)
  const k = pos(input.k)
  return {
    rows: [{ id: 's', value: (i * Math.sqrt(t)) / k, unit: 'mm²', primary: true }],
    notes: ['k-from-standard'],
  }
}

function phasor(
  current: number,
  pf: number,
  type: PfType,
  voltageDeg: number,
): { x: number; y: number } {
  const mag = nonNeg(current)
  const phi = type === 'unity' ? 0 : Math.acos(fraction(pf, 'pf-range')) * (type === 'lead' ? 1 : -1)
  const angle = (voltageDeg * Math.PI) / 180 + phi
  return { x: mag * Math.cos(angle), y: mag * Math.sin(angle) }
}

export function neutralCurrent(input: {
  ia: number
  ib: number
  ic: number
  pfa: number
  pfb: number
  pfc: number
  typeA: PfType
  typeB: PfType
  typeC: PfType
}): Result {
  const a = phasor(input.ia, input.pfa, input.typeA, 0)
  const b = phasor(input.ib, input.pfb, input.typeB, -120)
  const c = phasor(input.ic, input.pfc, input.typeC, 120)
  const x = a.x + b.x + c.x
  const y = a.y + b.y + c.y
  const mag = Math.hypot(x, y)
  return {
    rows: [
      { id: 'in', value: mag, unit: 'A', primary: true },
      { id: 'angle', value: mag < 1e-9 ? 0 : wrapDeg(Math.atan2(y, x)), unit: '°' },
    ],
    notes: ['positive-sequence'],
  }
}

export function voltageUnbalance(input: { v1: number; v2: number; v3: number }): Result {
  const values = [pos(input.v1), pos(input.v2), pos(input.v3)]
  const avg = values.reduce((sum, value) => sum + value, 0) / 3
  const dev = Math.max(...values.map((value) => Math.abs(value - avg)))
  return {
    rows: [
      { id: 'pct', value: (dev / avg) * 100, unit: '%', primary: true },
      { id: 'avg', value: avg, unit: 'V' },
      { id: 'dev', value: dev, unit: 'V' },
    ],
    notes: ['nema-unbalance'],
  }
}

export function prospectiveFault(input: {
  system: '1' | '3'
  voltage: number
  impedance: number
  c: number
}): Result {
  const v = pos(input.voltage)
  const z = pos(input.impedance)
  const c = pos(input.c)
  if (c > 1.2) throw new CalcError('out-of-range')
  const ik = input.system === '3' ? (c * v) / (Math.sqrt(3) * z) : (c * v) / z
  const sk = input.system === '3' ? Math.sqrt(3) * v * ik : v * ik
  return {
    rows: [
      { id: 'ik', value: ik, unit: 'A', primary: true },
      { id: 'sk', value: sk / 1e6, unit: 'MVA' },
    ],
    notes: ['iec-60909'],
  }
}
