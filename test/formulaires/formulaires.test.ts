import { describe, expect, it } from 'vitest'
import { ca3Totals, type Ca3Totals, type FormHeld, type ForMillesime } from '../../src/index.js'

const TWO_POW_31 = 2 ** 31

function held<T>(r: ForMillesime<T>): FormHeld & T {
  if (!r.available) throw new Error(`no form for ${r.millesime}`)
  return r
}

const ca3 = (input: Partial<Parameters<typeof ca3Totals>[0]>): Ca3Totals =>
  held(ca3Totals({ millesime: 2026, grossVatCents: [], deductibleVatCents: [], ...input }))

describe('ca3Totals', () => {
  it('holds the 2025 and 2026 forms only', () => {
    expect(ca3Totals({ millesime: 2024, grossVatCents: [], deductibleVatCents: [] })).toEqual({ available: false, millesime: 2024 })
    expect(held(ca3Totals({ millesime: 2026, grossVatCents: [], deductibleVatCents: [] })).sources[0].url).toContain('3310-ca3-sd_5377.pdf')
  })

  it('rounds each line before the totals, half away from zero', () => {
    const r = ca3({ grossVatCents: [2_000_040, 100_050], deductibleVatCents: [600_049], assimilatedTaxesCents: 12_050 })
    expect(r).toMatchObject({ line16: 21_001, line23: 6_000, lineTD: 15_001, line25: 0, line28: 15_001, line29: 121, line32: 15_122 })
    expect(ca3({ grossVatCents: [-250] }).line16).toBe(-3)
    expect(ca3({ grossVatCents: [-250] }).negativeGrossLine).toBe(true)
  })

  it('caps the refund at the credit and carries the rest', () => {
    expect(ca3({ grossVatCents: [100_000], deductibleVatCents: [250_000], refundRequestedCents: 200_000 })).toMatchObject({ line25: 1_500, line26: 1_500, line27: 0 })
    expect(ca3({ grossVatCents: [100_000], deductibleVatCents: [250_000], refundRequestedCents: 100_000 })).toMatchObject({ line26: 1_000, line27: 500, refundThresholdReached: true })
    expect(ca3({ grossVatCents: [50_000], deductibleVatCents: [100_000] }).refundThresholdReached).toBe(false)
    expect(ca3({ grossVatCents: [50_000], deductibleVatCents: [100_000], yearEnd: true }).refundThresholdReached).toBe(true)
  })

  it('imputes the energy excise credit within line TD', () => {
    expect(ca3({ grossVatCents: [130_000], deductibleVatCents: [100_000], exciseCreditCents: 45_000, exciseDueCents: 8_000 })).toMatchObject({ lineX4: 450, lineZ4: 80, lineX5: 300, lineY4: 150, line28: 0, line32: 80 })
  })

  it('transfers the credit and the payment of a group member', () => {
    expect(ca3({ grossVatCents: [50_000], deductibleVatCents: [100_000], groupMember: true })).toMatchObject({ line25: 500, lineAA: 500, line27: 0, line26: 0 })
    expect(ca3({ grossVatCents: [200_000], deductibleVatCents: [50_000], groupMember: true, assimilatedTaxesCents: 1_000 })).toMatchObject({ lineAB: 1_510, line32: 0 })
  })

  it('handles amounts above 2^31 cents', () => {
    const r = ca3({ grossVatCents: [2 * TWO_POW_31, 50], deductibleVatCents: [TWO_POW_31] })
    expect(r).toMatchObject({ line16: 42_949_674, line23: 21_474_836, line32: 21_474_838 })
  })
})
