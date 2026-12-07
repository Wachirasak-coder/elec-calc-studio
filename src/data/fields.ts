import type { ChoiceField, L10n, NumberField, ShowIf, UnitOpt } from './types'

export const l = (th: string, en: string): L10n => ({ th, en })

export const HZ: UnitOpt[] = [
  { id: 'Hz', label: 'Hz', toSI: 1 },
  { id: 'kHz', label: 'kHz', toSI: 1000 },
]
export const VOLT: UnitOpt[] = [
  { id: 'V', label: 'V', toSI: 1 },
  { id: 'kV', label: 'kV', toSI: 1000 },
]
export const AMP: UnitOpt[] = [
  { id: 'mA', label: 'mA', toSI: 0.001 },
  { id: 'A', label: 'A', toSI: 1 },
  { id: 'kA', label: 'kA', toSI: 1000 },
]
export const WATT: UnitOpt[] = [
  { id: 'W', label: 'W', toSI: 1 },
  { id: 'kW', label: 'kW', toSI: 1000 },
  { id: 'MW', label: 'MW', toSI: 1e6 },
  { id: 'hp', label: 'hp', toSI: 745.6998715822702 },
]
export const OHM: UnitOpt[] = [
  { id: 'mΩ', label: 'mΩ', toSI: 0.001 },
  { id: 'Ω', label: 'Ω', toSI: 1 },
  { id: 'kΩ', label: 'kΩ', toSI: 1000 },
]
export const METRE: UnitOpt[] = [
  { id: 'm', label: 'm', toSI: 1 },
  { id: 'km', label: 'km', toSI: 1000 },
]
export const FARAD: UnitOpt[] = [
  { id: 'pF', label: 'pF', toSI: 1e-12 },
  { id: 'nF', label: 'nF', toSI: 1e-9 },
  { id: 'µF', label: 'µF', toSI: 1e-6 },
  { id: 'F', label: 'F', toSI: 1 },
]
export const HENRY: UnitOpt[] = [
  { id: 'µH', label: 'µH', toSI: 1e-6 },
  { id: 'mH', label: 'mH', toSI: 0.001 },
  { id: 'H', label: 'H', toSI: 1 },
]
export const SECOND: UnitOpt[] = [
  { id: 'ms', label: 'ms', toSI: 0.001 },
  { id: 's', label: 's', toSI: 1 },
  { id: 'min', label: 'min', toSI: 60 },
  { id: 'h', label: 'h', toSI: 3600 },
]
export const PCT: UnitOpt[] = [{ id: 'pct', label: '%', toSI: 0.01 }]
export const MM: UnitOpt[] = [{ id: 'mm', label: 'mm', toSI: 0.001 }]

type Num = Partial<Omit<NumberField, 'kind' | 'id' | 'label'>> & { label: L10n }

export function num(id: string, opts: Num): NumberField {
  return {
    ...opts,
    kind: 'number',
    id,
    required: opts.required ?? true,
    min: opts.min ?? 0,
    exclusiveMin: opts.exclusiveMin ?? false,
  }
}

export function pos(id: string, label: L10n, extra: Omit<Num, 'label'> = {}): NumberField {
  return num(id, { label, exclusiveMin: true, min: 0, required: true, ...extra })
}

export function choice(
  id: string,
  label: L10n,
  options: { value: string; label: L10n }[],
  defaultValue: string,
  extra: { hint?: L10n; showIf?: ShowIf; kind?: 'radio' | 'select' } = {},
): ChoiceField {
  return {
    kind: extra.kind ?? (options.length <= 5 ? 'radio' : 'select'),
    id,
    label,
    options,
    defaultValue,
    hint: extra.hint,
    showIf: extra.showIf,
  }
}

export const materialField = (): ChoiceField =>
  choice('material', l('วัสดุตัวนำ', 'Conductor material'), [
    { value: 'cu', label: l('ทองแดง', 'Copper') },
    { value: 'al', label: l('อะลูมิเนียม', 'Aluminium') },
  ], 'cu', {
    hint: l(
      'ความต้านทานอ้างอิง IEC 60228 ที่ 20 °C: ทองแดง 1/58 และอะลูมิเนียม 0.028264 Ω·mm²/m',
      'IEC 60228 resistivity at 20 °C: copper 1/58 and aluminium 0.028264 Ω·mm²/m',
    ),
  })

export const systemField = (): ChoiceField =>
  choice('system', l('ระบบ', 'System'), [
    { value: 'dc', label: l('ไฟตรง', 'DC') },
    { value: '1', label: l('1 เฟส', '1-phase') },
    { value: '3', label: l('3 เฟส', '3-phase') },
  ], '3')

export const phasesField = (): ChoiceField =>
  choice('phases', l('จำนวนเฟส', 'Phases'), [
    { value: '1', label: l('1 เฟส', '1-phase') },
    { value: '3', label: l('3 เฟส', '3-phase') },
  ], '3')

export const pfTypeField = (id = 'pfType'): ChoiceField =>
  choice(id, l('ชนิดตัวประกอบกำลัง', 'Power-factor type'), [
    { value: 'lag', label: l('ล้าหลัง', 'Lagging') },
    { value: 'lead', label: l('นำหน้า', 'Leading') },
    { value: 'unity', label: l('เท่ากับ 1', 'Unity') },
  ], 'lag')

export const polesField = (): ChoiceField =>
  choice('poles', l('จำนวนขั้ว', 'Poles'), [
    { value: '2', label: l('2 ขั้ว', '2 poles') },
    { value: '4', label: l('4 ขั้ว', '4 poles') },
    { value: '6', label: l('6 ขั้ว', '6 poles') },
    { value: '8', label: l('8 ขั้ว', '8 poles') },
    { value: '10', label: l('10 ขั้ว', '10 poles') },
    { value: '12', label: l('12 ขั้ว', '12 poles') },
  ], '4', { kind: 'select' })

export function frequencyField(extra: Omit<Num, 'label'> = {}): NumberField {
  return pos('frequency', l('ความถี่', 'Frequency'), {
    units: HZ,
    defaultUnit: 'Hz',
    defaultValue: '50',
    placeholder: '50',
    ...extra,
  })
}

export function pfField(id = 'pf', showIf?: ShowIf): NumberField {
  return pos(id, l('ตัวประกอบกำลัง', 'Power factor'), {
    min: 0,
    max: 1,
    exclusiveMin: true,
    placeholder: '0.85',
    rangeCode: 'pf-range',
    hint: l('ใส่เป็นทศนิยม 0 ถึง 1 เช่น 0.85 ไม่ใช่ 85', 'Enter a decimal from 0 to 1, for example 0.85 rather than 85'),
    showIf,
  })
}

export function tempField(): NumberField {
  return num('temp', {
    label: l('อุณหภูมิตัวนำ', 'Conductor temperature'),
    min: -40,
    max: 250,
    defaultValue: '20',
    unit: l('°C', '°C'),
    rangeCode: 'temp-range',
    hint: l(
      '20 °C เป็นอุณหภูมิอ้างอิงของความต้านทาน งานออกแบบสายมักใช้อุณหภูมิใช้งาน เช่น 70 °C สำหรับ PVC หรือ 90 °C สำหรับ XLPE',
      '20 °C is the resistivity reference. Design work usually uses the operating temperature, such as 70 °C for PVC or 90 °C for XLPE.',
    ),
  })
}

export function parallelField(): NumberField {
  return num('parallel', {
    label: l('จำนวนเส้นขนานต่อเฟส', 'Conductors in parallel per phase'),
    min: 1,
    max: 20,
    integer: true,
    defaultValue: '1',
    rangeCode: 'parallel-integer',
    hint: l('1 หมายถึงเส้นเดียวต่อเฟส', '1 means a single conductor per phase'),
  })
}

export function xField(): NumberField {
  return num('x', {
    label: l('รีแอคแตนซ์ของตัวนำ', 'Conductor reactance'),
    min: 0,
    defaultValue: '0',
    units: [
      { id: 'ohm-m', label: 'Ω/m', toSI: 1 },
      { id: 'ohm-km', label: 'Ω/km', toSI: 0.001 },
    ],
    defaultUnit: 'ohm-km',
    placeholder: '0',
    hint: l(
      '0 คือละเลยรีแอคแตนซ์ ใช้ค่าจากผู้ผลิต สายแรงต่ำหลายชนิดอยู่ราว 0.08 Ω/km แต่ค่าจริงขึ้นกับโครงสร้างสาย',
      '0 neglects reactance. Use the manufacturer value. Many LV cables are around 0.08 Ω/km, but the real value depends on construction.',
    ),
  })
}

export function limitField(): NumberField {
  return pos('limit', l('ขีดจำกัดแรงดันตก', 'Voltage-drop limit'), {
    max: 20,
    unit: l('%', '%'),
    defaultValue: '5',
    rangeCode: 'percent-range',
    hint: l(
      'ค่านี้เป็นขีดจำกัดที่คุณกำหนด ภาคผนวกให้ข้อมูลของ IEC 60364-5-52 มักอ้าง 3% สำหรับแสงสว่างและ 5% สำหรับโหลดอื่น จากจุดเริ่มต้นของการติดตั้ง',
      'This is the limit you choose. The informative annex of IEC 60364-5-52 often cites 3% for lighting and 5% for other loads, from the origin of the installation.',
    ),
  })
}

export const notUnity =
  (id = 'pfType'): ShowIf =>
  (sel) =>
    sel[id] !== 'unity'
