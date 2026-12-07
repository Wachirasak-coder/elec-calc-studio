import { describe, expect, it } from 'vitest'
import { calculators } from '../src/data/catalog'
import { evaluate, withSample } from '../src/lib/evaluate'

describe('calculator catalog', () => {
  it('has unique ids', () => {
    const ids = calculators.map((calculator) => calculator.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids.length).toBeGreaterThanOrEqual(40)
  })

  it.each(calculators.map((calculator) => [calculator.id, calculator] as const))(
    '%s matches its reference values',
    (_id, calculator) => {
      const evaluation = evaluate(calculator, withSample(calculator, calculator.sample))
      expect(evaluation.ok, !evaluation.ok ? JSON.stringify(evaluation) : '').toBe(true)
      if (!evaluation.ok) return
      for (const expected of calculator.expect) {
        const row = evaluation.result.rows.find((item) => item.id === expected.id)
        expect(row, expected.id).toBeDefined()
        const tolerance = Math.max(1e-8, Math.abs(expected.value) * (expected.rel ?? 1e-6))
        expect(Math.abs((row?.value ?? NaN) - expected.value)).toBeLessThanOrEqual(tolerance)
      }
    },
  )
})
