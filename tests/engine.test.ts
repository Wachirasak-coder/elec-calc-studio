import { describe, expect, it } from 'vitest'
import { CalcError, breakerSize, motorElectrical, powerFactorCorrection, torqueCalc, voltageRegulation } from '../src/lib/calc/engine'
import { mergeFavorites, mergeHistory } from '../src/lib/storage'
import { formatNumber, parseDecimal } from '../src/lib/format'

describe('extra formula paths', () => {
  it('sizes a continuous-load breaker with the NEC 1.25 factor', () => {
    const result = breakerSize({
      mode: 'power',
      phases: '3',
      continuous: 'nec125',
      powerW: 15000,
      voltage: 400,
      pf: 0.9,
    })
    expect(result.rows.find((row) => row.id === 'in')?.value).toBe(32)
    expect(result.notes).toContain('nec-125')
  })

  it('asks for an inductor when the target power factor is worse', () => {
    const result = powerFactorCorrection({
      powerW: 10000,
      pf1: 0.95,
      pf2: 0.8,
      voltage: 230,
      frequency: 50,
      phases: '1',
    })
    expect(result.rows.find((row) => row.id === 'qc')?.value).toBeLessThan(0)
    expect(result.warnings).toContain('needs-inductor')
    expect(result.rows.some((row) => row.id === 'l')).toBe(true)
  })

  it('computes leading regulation as a negative rise', () => {
    const result = voltageRegulation({ mode: 'percent', pf: 0.8, pfType: 'lead', rPercent: 2, xPercent: 5 })
    expect(result.rows.find((row) => row.id === 'reg')?.value).toBeCloseTo(-1.262975536, 5)
  })

  it('rejects an efficiency above 100%', () => {
    expect(() =>
      motorElectrical({ solve: 'efficiency', phases: '1', power: 1000, voltage: 230, current: 2, pf: 1 }),
    ).toThrow(CalcError)
  })

  it('derives maximum torque from slip and from the equivalent circuit', () => {
    const result = torqueCalc({
      powerW: 7500,
      rpm: 1450,
      slip: 0.05,
      slipMax: 0.2,
      voltage: 400,
      connection: 'star',
      reactance: 2,
      frequency: 50,
      poles: 4,
    })
    expect(result.rows.find((row) => row.id === 't-ratio')?.value).toBeCloseTo(0.470588235294, 6)
    expect(result.rows.find((row) => row.id === 't-max-eq')?.value).toBeCloseTo(254.647908947, 4)
    expect(result.notes).toContain('r1-neglected')
  })
})

describe('formatting and storage', () => {
  it('parses decimal commas and formats readable numbers', () => {
    expect(parseDecimal('1,5')).toBe(1.5)
    expect(parseDecimal('1,500.5')).toBe(1500.5)
    expect(parseDecimal('abc')).toBeNull()
    expect(formatNumber(165.517241379)).toBe('165.517')
    expect(formatNumber(1500)).toBe('1,500')
  })

  it('merges favorites and history without dropping either side', () => {
    expect(mergeFavorites(['a'], ['b', 'a'])).toEqual(['b', 'a'])
    const older = { id: '1', calculatorId: 'ohms-law', createdAt: '2026-01-01T00:00:00.000Z', state: { text: {}, sel: {}, units: {}, lists: {} }, rows: [] }
    const newer = { ...older, id: '2', createdAt: '2026-02-01T00:00:00.000Z' }
    expect(mergeHistory([older], [newer, older]).map((entry) => entry.id)).toEqual(['2', '1'])
  })
})
