import type { Calculator, Category } from './types'
import { l } from './fields'
import { earthingCalculators } from './list-earthing'
import { circuitCalculators } from './list-circuits'
import { machineCalculators } from './list-machines'
import { powerCalculators } from './list-power'

export const categories: Category[] = [
  {
    id: 'power',
    title: l('กำลังและสาย', 'Power & cables'),
    summary: l('รีแอคแตนซ์ กำลัง สายไฟ เบรกเกอร์ และแบตเตอรี่', 'Reactance, power, cables, breakers and batteries'),
  },
  {
    id: 'transformer',
    title: l('หม้อแปลง', 'Transformers'),
    summary: l('พิกัด การสูญเสีย เรกูเลชัน และกระแสลัดวงจร', 'Rating, losses, regulation and short-circuit current'),
  },
  {
    id: 'motor',
    title: l('มอเตอร์', 'Motors'),
    summary: l('กำลัง สลิป ความเร็ว แรงบิด และคาปาซิเตอร์', 'Power, slip, speed, torque and capacitors'),
  },
  {
    id: 'circuits',
    title: l('วงจร', 'Circuits'),
    summary: l('โอห์ม เรโซแนนซ์ ตัวแบ่ง และสตาร์–เดลต้า', 'Ohm, resonance, dividers and star–delta'),
  },
  {
    id: 'earthing',
    title: l('ดินและป้องกัน', 'Earthing & protection'),
    summary: l('หลักดิน สายป้องกัน นิวทรัล และกระแสฟอลต์', 'Earth rods, protective conductors, neutral and fault current'),
  },
]

export const calculators: Calculator[] = [
  ...powerCalculators,
  ...machineCalculators,
  ...circuitCalculators,
  ...earthingCalculators,
]

export function calculatorById(id: string): Calculator | undefined {
  return calculators.find((calculator) => calculator.id === id)
}

export function calculatorsIn(category: string): Calculator[] {
  return calculators.filter((calculator) => calculator.category === category)
}

export function searchCalculators(query: string): Calculator[] {
  const parts = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return calculators
  return calculators.filter((calculator) => {
    const haystack = [
      calculator.title.th,
      calculator.title.en,
      calculator.summary.th,
      calculator.summary.en,
      ...calculator.keywords,
    ]
      .join('\n')
      .toLowerCase()
    return parts.every((part) => haystack.includes(part))
  })
}
