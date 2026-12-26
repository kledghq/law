import { describe, expect, it } from 'vitest'
import * as Ca3B from '../../src/modules/Ca3_cadre_b.js'
import { CatalaError, cents, integer, money } from '../../src/valeurs.js'

const TWO_POW_31 = 2 ** 31

interface Ca3Input {
  millesime?: number
  grossVatCents?: number[]
  deductibleVatCents?: number[]
  refundRequestedCents?: number
  yearEnd?: boolean
  groupMember?: boolean
  exciseCreditCents?: number
  exciseDueCents?: number
  assimilatedTaxesCents?: number
}

/** Cadre B of the 3310-CA3-SD (decompteTva), every line in whole euros as the form takes them. */
const ca3 = (i: Ca3Input) => {
  const r = Ca3B.decompteTva({
    millesimeIn: integer(i.millesime ?? 2026),
    tvaBruteIn: (i.grossVatCents ?? []).map((c) => money(c)),
    tvaDeductibleIn: (i.deductibleVatCents ?? []).map((c) => money(c)),
    remboursementDemandeIn: money(i.refundRequestedCents ?? 0),
    finDAnneeIn: i.yearEnd ?? false,
    membreDUnGroupeIn: i.groupMember ?? false,
    creditAcciseConstateIn: money(i.exciseCreditCents ?? 0),
    acciseDueIn: money(i.exciseDueCents ?? 0),
    taxesAssimileesIn: money(i.assimilatedTaxesCents ?? 0),
  })
  const e = (m: bigint) => cents(m) / 100
  return {
    negativeGrossLine: r.montantNegatif,
    refundThresholdReached: r.seuilRemboursementAtteint,
    line16: e(r.ligne16), line23: e(r.ligne23), line25: e(r.ligne25), lineTD: e(r.ligneTd), line26: e(r.ligne26),
    lineAA: e(r.ligneAa), line27: e(r.ligne27), lineX4: e(r.ligneX4), lineZ4: e(r.ligneZ4), lineX5: e(r.ligneX5),
    lineY4: e(r.ligneY4), line28: e(r.ligne28), line29: e(r.ligne29), lineZ5: e(r.ligneZ5), lineAB: e(r.ligneAb), line32: e(r.ligne32),
  }
}

describe('cadre B of the CA3 (3310-CA3-SD), decompteTva', () => {
  it('holds the 2025 and 2026 forms only', () => {
    expect(Ca3B.millesimesDisponibles({}).millesimes).toEqual([2025n, 2026n])
    expect(() => ca3({ millesime: 2024 })).toThrow(CatalaError)
    expect(ca3({ millesime: 2025 }).line32).toBe(0)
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
