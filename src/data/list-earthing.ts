import { adiabaticSize, earthRod, neutralCurrent, prospectiveFault, voltageUnbalance } from '../lib/calc/engine'
import type { Calculator } from './types'
import { AMP, OHM, SECOND, VOLT, l, notUnity, num, pfField, pfTypeField, pos } from './fields'

const cOptions = [
  { value: '1', label: l('c = 1 กฎของโอห์ม', 'c = 1, Ohm’s law') },
  { value: '1.05', label: l('cmax 1.05 แรงต่ำ tol. +6%', 'cmax 1.05, LV +6% tolerance') },
  { value: '1.1', label: l('cmax 1.10 แรงต่ำ +10% หรือแรงสูง', 'cmax 1.10, LV +10% or higher voltage') },
  { value: '0.95', label: l('cmin 0.95 แรงต่ำ', 'cmin 0.95, low voltage') },
]

export const earthingCalculators: Calculator[] = [
  {
    id: 'earth-rod',
    category: 'earthing',
    icon: 'anchor',
    title: l('ความต้านทานหลักดิน', 'Earth-rod resistance'),
    summary: l('แท่งดินเดี่ยวในดินสม่ำเสมอ', 'A single rod in uniform soil'),
    keywords: ['earth', 'ground', 'rod', 'หลักดิน', 'กราวด์', 'ความต้านทานดิน'],
    diagram: 'earth',
    fields: [
      pos('rho', l('สภาพต้านทานดิน', 'Soil resistivity'), { unit: l('Ω·m', 'Ω·m') }),
      pos('length', l('ความยาวฝัง', 'Buried length'), { unit: l('m', 'm') }),
      pos('diameter', l('เส้นผ่านศูนย์กลางแท่ง', 'Rod diameter'), { unit: l('mm', 'mm') }),
    ],
    compute: ({ num }) => earthRod({ rho: num.rho, lengthM: num.length, diameterMm: num.diameter }),
    formulas: () => ['R = \\dfrac{\\rho}{2\\pi L}\\left(\\ln\\dfrac{4L}{r}-1\\right)'],
    explanation: l(
      'สูตรของ Dwight สำหรับแท่งตั้งตรงแท่งเดียวที่ปากแท่งอยู่ระดับผิวดิน r คือรัศมี สภาพต้านทานดินต้องวัดจากพื้นที่จริง ไม่มีค่าดินมาตรฐานในสูตร',
      'Dwight’s formula is for one vertical rod with its top at the surface. r is the radius. Soil resistivity has to be measured on site. The formula has no standard soil value.',
    ),
    rowLabels: { r: l('ความต้านทานหลักดิน', 'Rod resistance') },
    sample: { text: { rho: '100', length: '3', diameter: '16' } },
    expect: [{ id: 'r', value: 33.4926743811 }],
  },
  {
    id: 'adiabatic',
    category: 'earthing',
    icon: 'shield',
    title: l('ขนาดสายแบบอะเดียแบติก', 'Adiabatic conductor size'),
    summary: l('หน้าตัดขั้นต่ำจากกระแสและเวลา ตาม IEC 60364-5-54', 'Minimum area from current and time, per IEC 60364-5-54'),
    keywords: ['adiabatic', 'cpc', 'protective', 'สายดิน', 'เปีย', 'k factor'],
    fields: [
      pos('current', l('กระแสฟอลต์', 'Fault current'), { units: AMP, defaultUnit: 'A' }),
      pos('time', l('เวลาตัด', 'Disconnecting time'), { units: SECOND, defaultUnit: 's' }),
      pos('k', l('ค่า k', 'Factor k'), {
        hint: l(
          'อ่าน k จาก IEC 60364-5-54 ให้ตรงวัสดุ ฉนวน และอุณหภูมิเริ่มต้น',
          'Read k from IEC 60364-5-54 for the material, insulation and initial temperature.',
        ),
      }),
    ],
    compute: ({ num }) => adiabaticSize({ current: num.current, time: num.time, k: num.k }),
    formulas: () => ['S = \\dfrac{I\\sqrt{t}}{k}'],
    explanation: l(
      'สมการอะเดียแบติกสมมติว่าความร้อนไม่มีเวลาถ่ายออกจากตัวนำระหว่างฟอลต์ ค่า k ไม่ถูกเดาในแอป เพราะขึ้นกับฉนวนและอุณหภูมิที่มาตรฐานกำหนด',
      'The adiabatic equation assumes heat does not leave the conductor during the fault. k is not guessed here, because it depends on the insulation and temperatures given in the standard.',
    ),
    rowLabels: { s: l('หน้าตัดขั้นต่ำ', 'Minimum cross-section') },
    sample: { text: { current: '8000', time: '0.2', k: '143' } },
    expect: [{ id: 's', value: 25.0189424056 }],
  },
  {
    id: 'neutral-current',
    category: 'earthing',
    icon: 'merge',
    title: l('กระแสนิวทรัล', 'Neutral current'),
    summary: l('ผลรวมเฟสเซอร์ของสามเฟสที่ไม่สมดุล', 'Phasor sum of an unbalanced three-phase set'),
    keywords: ['neutral', 'unbalance', 'นิวทรัล', 'ไม่สมดุล'],
    diagram: 'three',
    fields: [
      num('ia', { label: l('กระแสเฟส A', 'Phase A current'), units: AMP, defaultUnit: 'A', min: 0 }),
      pfTypeField('typeA'),
      pfField('pfa', notUnity('typeA')),
      num('ib', { label: l('กระแสเฟส B', 'Phase B current'), units: AMP, defaultUnit: 'A', min: 0 }),
      pfTypeField('typeB'),
      pfField('pfb', notUnity('typeB')),
      num('ic', { label: l('กระแสเฟส C', 'Phase C current'), units: AMP, defaultUnit: 'A', min: 0 }),
      pfTypeField('typeC'),
      pfField('pfc', notUnity('typeC')),
    ],
    compute: ({ num, sel }) =>
      neutralCurrent({
        ia: num.ia,
        ib: num.ib,
        ic: num.ic,
        pfa: num.pfa ?? 1,
        pfb: num.pfb ?? 1,
        pfc: num.pfc ?? 1,
        typeA: sel.typeA as 'lag' | 'lead' | 'unity',
        typeB: sel.typeB as 'lag' | 'lead' | 'unity',
        typeC: sel.typeC as 'lag' | 'lead' | 'unity',
      }),
    formulas: () => ['I_N = |I_A + I_B + I_C|'],
    explanation: l(
      'กระแสนิวทรัลคือขนาดของผลรวมเฟสเซอร์ เฟสที่สมดุลและตัวประกอบกำลังเท่ากันจะหักล้างกันจนกระแสนิวทรัลเป็นศูนย์',
      'Neutral current is the magnitude of the phasor sum. Balanced phases with the same power factor cancel, leaving zero neutral current.',
    ),
    rowLabels: {
      in: l('กระแสนิวทรัล', 'Neutral current'),
      angle: l('มุมของกระแสนิวทรัล', 'Neutral-current angle'),
    },
    sample: {
      text: { ia: '10', ib: '5', ic: '0' },
      sel: { typeA: 'unity', typeB: 'unity', typeC: 'unity' },
    },
    expect: [
      { id: 'in', value: 8.66025403784 },
      { id: 'angle', value: -30 },
    ],
  },
  {
    id: 'voltage-unbalance',
    category: 'earthing',
    icon: 'diff',
    title: l('แรงดันไม่สมดุล', 'Voltage unbalance'),
    summary: l('เปอร์เซ็นต์ไม่สมดุลตามนิยาม NEMA', 'Percent unbalance by the NEMA definition'),
    keywords: ['unbalance', 'voltage', 'nema', 'ไม่สมดุล', 'แรงดัน'],
    fields: [
      pos('v1', l('แรงดันเส้นที่ 1', 'Line voltage 1'), { units: VOLT, defaultUnit: 'V' }),
      pos('v2', l('แรงดันเส้นที่ 2', 'Line voltage 2'), { units: VOLT, defaultUnit: 'V' }),
      pos('v3', l('แรงดันเส้นที่ 3', 'Line voltage 3'), { units: VOLT, defaultUnit: 'V' }),
    ],
    compute: ({ num }) => voltageUnbalance({ v1: num.v1, v2: num.v2, v3: num.v3 }),
    formulas: () => ['\\%U = \\dfrac{\\max|V_i - V_{avg}|}{V_{avg}}\\times 100'],
    explanation: l(
      'นิยาม NEMA ใช้เฉพาะขนาดของแรงดันสามเส้น ไม่ต้องรู้มุมเฟส จึงต่างจากนิยาม IEC ที่ใช้อัตราส่วนลำดับลบต่อลำดับบวก',
      'The NEMA definition uses only the three line-voltage magnitudes and does not need phase angles. The IEC definition uses the negative-sequence to positive-sequence ratio.',
    ),
    rowLabels: {
      pct: l('ความไม่สมดุล', 'Unbalance'),
      avg: l('แรงดันเฉลี่ย', 'Average voltage'),
      dev: l('ส่วนเบี่ยงเบนสูงสุด', 'Maximum deviation'),
    },
    sample: { text: { v1: '230', v2: '225', v3: '235' } },
    expect: [{ id: 'pct', value: 2.17391304348 }],
  },
  {
    id: 'prospective-fault',
    category: 'earthing',
    icon: 'zap-off',
    title: l('กระแสลัดวงจรคาดการณ์', 'Prospective fault current'),
    summary: l('Ik จากแรงดัน อิมพีแดนซ์ และตัวคูณ c ของ IEC 60909', 'Ik from voltage, impedance and the IEC 60909 voltage factor'),
    keywords: ['fault', 'short circuit', 'iec 60909', 'ลัดวงจร', 'คาดการณ์'],
    fields: [
      {
        kind: 'radio',
        id: 'system',
        label: l('ระบบ', 'System'),
        defaultValue: '3',
        options: [
          { value: '3', label: l('สามเฟส', 'Three-phase') },
          { value: '1', label: l('หนึ่งเฟสหรือไฟตรง', 'Single-phase or DC') },
        ],
      },
      pos('voltage', l('แรงดันระบุ', 'Nominal voltage'), { units: VOLT, defaultUnit: 'V' }),
      pos('impedance', l('อิมพีแดนซ์ที่จุดฟอลต์', 'Impedance at the fault'), { units: OHM, defaultUnit: 'Ω' }),
      {
        kind: 'select',
        id: 'c',
        label: l('ตัวคูณแรงดัน c', 'Voltage factor c'),
        defaultValue: '1.05',
        hint: l('ค่า c ตามตาราง IEC 60909-0', 'c from the table in IEC 60909-0.'),
        options: cOptions,
      },
    ],
    compute: ({ num, sel }) =>
      prospectiveFault({
        system: sel.system as '1' | '3',
        voltage: num.voltage,
        impedance: num.impedance,
        c: Number(sel.c),
      }),
    formulas: (sel) => [sel.system === '3' ? 'I_k = \\dfrac{c\\,U}{\\sqrt{3}\\,Z}' : 'I_k = \\dfrac{c\\,U}{Z}'],
    explanation: l(
      'กระแสลัดวงจรโบลต์คำนวณจากแรงดันคูณตัวคูณ c แล้วหารด้วยอิมพีแดนซ์ที่จุดฟอลต์ เลือก c ตามระดับแรงดันและว่าต้องการค่าสูงสุดหรือต่ำสุด',
      'Bolted fault current is voltage times the factor c, divided by the impedance at the fault. Choose c for the voltage level and for whether the maximum or minimum current is needed.',
    ),
    rowLabels: {
      ik: l('กระแสลัดวงจร', 'Fault current'),
      sk: l('กำลังลัดวงจร', 'Fault level'),
    },
    sample: { text: { voltage: '400', impedance: '0.02' }, sel: { system: '3', c: '1.05' } },
    expect: [
      { id: 'ik', value: 12124.355653 },
      { id: 'sk', value: 8.4 },
    ],
  },
]
