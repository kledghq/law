import { describe, expect, it } from 'vitest'
import type { Applicable, Dated } from '../../src/api/commun/common.js'
import { mileageAllowance } from '../../src/index.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}
const eur = (n: number) => Math.round(n * 100)
const TWO_POW_31 = 2 ** 31

describe('mileageAllowance: heading of the row (CGI ann. IV art. 6 B)', () => {
  const at = (vehicle: 'car' | 'motorcycle' | 'moped', fiscalPower: number, year = 2025) => applied(mileageAllowance({ year, vehicle, fiscalPower, distanceKm: 1_000, electric: false })).powerLabel
  it('names the power column of a car', () => {
    expect(at('car', 2)).toBe('3 CV et moins')
    expect(at('car', 4)).toBe('4 CV')
    expect(at('car', 6)).toBe('6 CV')
    expect(at('car', 11)).toBe('7 CV et plus')
  })
  it('names the column of a motorcycle, none for a moped', () => {
    expect(at('motorcycle', 2)).toBe('1 ou 2 CV')
    expect(at('motorcycle', 5)).toBe('3, 4 ou 5 CV')
    expect(at('motorcycle', 6)).toBe('plus de 5 CV')
    expect(at('moped', 0)).toBeNull()
  })
  it('is the same in the first scale held', () => {
    expect(at('car', 5, 2012)).toBe('5 CV')
    expect(mileageAllowance({ year: 2011, vehicle: 'car', fiscalPower: 5, distanceKm: 1, electric: false }).applicable).toBe(false)
  })
})
