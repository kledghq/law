import { describe, expect, it } from 'vitest'
import { deficitCarryForward, socialContribution, type Applicable, type Dated } from '../src/index.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}
const eur = (n: number) => n * 100

describe('deficitCarryForward', () => {
  it('has no rule before 2020-12-31', () => {
    expect(deficitCarryForward({ asOf: '2020-12-30', taxResultCents: 0, openingDeficitsCents: 0 }).applicable).toBe(false)
  })

  it('caps the deduction at 1 M€ plus 50 % above', () => {
    const r = applied(deficitCarryForward({ asOf: '2025-12-31', taxResultCents: eur(3_000_000), openingDeficitsCents: eur(5_000_000) }))
    expect(r).toMatchObject({ capCents: eur(2_000_000), imputedCents: eur(2_000_000), taxableProfitCents: eur(1_000_000), closingDeficitsCents: eur(3_000_000) })
    expect(r.sources[0].url).toContain('LEGIARTI000048847486')
  })

  it('raises the limit by debt waivers, those of art. 39 until 2023 only', () => {
    expect(applied(deficitCarryForward({ asOf: '2025-12-31', taxResultCents: eur(3_000_000), openingDeficitsCents: eur(5_000_000), procedureWaiversCents: eur(400_000) })).capCents).toBe(eur(2_200_000))
    expect(applied(deficitCarryForward({ asOf: '2023-06-30', taxResultCents: eur(3_000_000), openingDeficitsCents: 0, article39WaiversCents: eur(200_000) })).limitCents).toBe(eur(1_200_000))
    expect(applied(deficitCarryForward({ asOf: '2024-06-30', taxResultCents: eur(3_000_000), openingDeficitsCents: 0, article39WaiversCents: eur(200_000) })).limitCents).toBe(eur(1_000_000))
  })

  it('adds a loss to the deficits carried forward', () => {
    expect(applied(deficitCarryForward({ asOf: '2025-12-31', taxResultCents: -eur(120_000), openingDeficitsCents: eur(50_000) }))).toMatchObject({ imputedCents: 0, createdCents: eur(120_000), closingDeficitsCents: eur(170_000) })
  })

  it('handles amounts above 2^31 cents', () => {
    const r = applied(deficitCarryForward({ asOf: '2025-12-31', taxResultCents: 2 ** 33, openingDeficitsCents: eur(100_000_000) }))
    expect(r.capCents).toBe(4_344_967_296)
    expect(r.taxableProfitCents).toBe(4_244_967_296)
  })
})

describe('socialContribution', () => {
  const base = { asOf: '2025-12-31', length: { months: 12 }, capitalFullyPaidUp: true, heldByNaturalPersons75: false }
  it('charges 3,3 % above the allowance, rounded to the euro', () => {
    const r = applied(socialContribution({ ...base, corporateTaxCents: eur(2_000_000), turnoverCents: eur(50_000_000) }))
    expect(r).toMatchObject({ exempt: false, baseCents: eur(1_237_000), contributionCents: eur(40_821) })
  })
  it('exempts small companies held by natural persons', () => {
    expect(applied(socialContribution({ ...base, heldByNaturalPersons75: true, corporateTaxCents: eur(2_000_000), turnoverCents: eur(7_000_000) })).contributionCents).toBe(0)
  })
  it('prorates the allowance and annualizes the turnover', () => {
    const r = applied(socialContribution({ ...base, asOf: '2025-06-30', length: { months: 6 }, heldByNaturalPersons75: true, corporateTaxCents: eur(1_000_000), turnoverCents: eur(4_000_000) }))
    expect(r).toMatchObject({ turnoverTwelveMonthsCents: eur(8_000_000), exempt: false, allowanceCents: eur(381_500), contributionCents: eur(20_411) })
  })
  it('handles amounts above 2^31 cents', () => {
    expect(applied(socialContribution({ ...base, corporateTaxCents: 2 ** 34, turnoverCents: eur(1_000_000_000) })).contributionCents).toBe(eur(5_644_178))
  })
})
