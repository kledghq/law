import { describe, expect, it } from 'vitest'
import type { FormHeld, ForMillesime } from '../../src/api/formulaires/formulaires.js'
import {
  cvaeDue, cvaeSecondInstalmentAdjustment, cvaeSettlement, isInstalment2571, isInstalment2571Rates, monthlySalaryPayment,
  tgapOperationComponents, trainingReportFrameF, trainingReportFrameG,
} from '../../src/index.js'

const E = 100
function held<T>(r: ForMillesime<T>): FormHeld & T {
  if (!r.available) throw new Error(`millésime ${r.millesime} not held`)
  return r
}
function ok<T extends { applicable: boolean }>(r: T): Extract<T, { applicable: true }> {
  if (!r.applicable) throw new Error('not applicable')
  return r as Extract<T, { applicable: true }>
}

describe('monthlySalaryPayment (C. trav. L3242-1): last day of each month', () => {
  it('30 April then 31 May is monthly', () => {
    const r = ok(monthlySalaryPayment({ asOf: '2026-05-31', monthlyPayCents: 300_000, previousPaymentOn: '2026-04-30', paymentOn: '2026-05-31' }))
    expect(r.latestPaymentOn).toBe('2026-05-31')
    expect(r.compliant).toBe(true)
  })
  it('28 February then 31 March; 30 April then 1 June is late; 29 April admits 29 May', () => {
    expect(ok(monthlySalaryPayment({ asOf: '2026-03-31', monthlyPayCents: 300_000, previousPaymentOn: '2026-02-28', paymentOn: '2026-03-31' })).compliant).toBe(true)
    expect(ok(monthlySalaryPayment({ asOf: '2026-06-01', monthlyPayCents: 300_000, previousPaymentOn: '2026-04-30', paymentOn: '2026-06-01' })).compliant).toBe(false)
    const r = ok(monthlySalaryPayment({ asOf: '2026-05-31', monthlyPayCents: 300_000, previousPaymentOn: '2026-04-29', paymentOn: '2026-05-31' }))
    expect(r.latestPaymentOn).toBe('2026-05-29')
    expect(r.compliant).toBe(false)
  })
  it('31 January admits 28 February only; the advance is half the pay, above 2^31 cents', () => {
    const r = ok(monthlySalaryPayment({ asOf: '2026-02-28', monthlyPayCents: 3_000_000_000_000, advanceRequested: true, previousPaymentOn: '2026-01-31', paymentOn: '2026-02-28' }))
    expect(r.latestPaymentOn).toBe('2026-02-28')
    expect(r.advanceCents).toBe(1_500_000_000_000)
  })
})

describe('cvaeSettlement: two turnovers, rounding of the 1329-DEF', () => {
  it('caps on the turnover of the period, rates on the turnover brought to twelve months', () => {
    // 2026, eight months: 1 000 000 € made, 1 500 000 € over twelve months. Cap 80 % × 1 000 000 €;
    // rate 0,04 % (on 1 500 000 €); E 320 €, F 132 € (dégrèvement 188 €), J1 132 × 9,23 % = 12,18 €: 12 €.
    const r = ok(cvaeSettlement({ year: 2026, turnoverCents: 1_500_000 * E, periodTurnoverCents: 1_000_000 * E, valueAddedCents: 900_000 * E }))
    expect(r).toMatchObject({
      valueAddedCents: 900_000 * E, capCents: 800_000 * E, valueAddedKeptCents: 800_000 * E, ratePercent: 0.04, grossCents: 320 * E,
      beforeReductionCents: 132 * E, dueCents: 132 * E, chamberTaxCents: 12 * E, toPayCents: 144 * E, overpaidCents: 0,
    })
    // Without the turnover of the period, the cap is on A1.
    expect(ok(cvaeSettlement({ year: 2026, turnoverCents: 1_500_000 * E, valueAddedCents: 900_000 * E })).valueAddedKeptCents).toBe(900_000 * E)
  })
  it('every box in whole euros, inputs rounded too', () => {
    const r = ok(cvaeSettlement({ year: 2025, turnoverCents: 100_000_000 * E + 49, valueAddedCents: 80_000_000 * E + 50, instalmentsPaidCents: 10_000 * E + 50, chamberInstalmentsPaidCents: 1_000 * E + 49 }))
    for (const v of [r.valueAddedCents, r.valueAddedKeptCents, r.grossCents, r.beforeReductionCents, r.dueCents, r.balanceCents, r.chamberTaxCents, r.chamberBalanceCents, r.complementaryCents, r.toPayCents]) expect((v ?? 0) % 100).toBe(0)
    expect(r.valueAddedCents).toBe(80_000_001 * E)
    // I1 152 000 € (0,19 % of 80 000 001 €, rounded); J1 13,84 %; L1 47,4 %; balances on the rounded boxes.
    expect(r.dueCents).toBe(152_000 * E)
    expect(r.chamberTaxCents).toBe(21_037 * E)
    expect(r.complementaryCents).toBe(72_048 * E)
    expect(r.balanceCents).toBe(152_000 * E - 10_001 * E)
    expect(r.chamberBalanceCents).toBe(21_037 * E - 1_000 * E)
    expect(r.toPayCents).toBe(141_999 * E + 20_037 * E + 72_048 * E)
  })
  it('no minimum when the whole value added is exempt (to 2023)', () => {
    expect(ok(cvaeSettlement({ year: 2023, turnoverCents: 600_000 * E, valueAddedCents: 0 })).dueCents).toBe(63 * E)
    const r = ok(cvaeSettlement({ year: 2023, turnoverCents: 600_000 * E, valueAddedCents: 0, wholeValueAddedExempt: true }))
    expect(r.dueCents).toBe(0)
    expect(r.chamberTaxCents).toBe(0)
    expect(ok(cvaeDue({ year: 2022, turnoverCents: 600_000 * E, cvaeCents: 0, wholeValueAddedExempt: true })).minimumApplied).toBe(false)
    expect(ok(cvaeDue({ year: 2022, turnoverCents: 600_000 * E, cvaeCents: 0 })).dueCents).toBe(125 * E)
  })
})

describe('cvaeSecondInstalmentAdjustment (CGI 1679 septies)', () => {
  it('raises or lowers the second instalment so that the first matches the new value added', () => {
    expect(ok(cvaeSecondInstalmentAdjustment({ year: 2026, previousYearCvaeCents: 2_000 * E, secondReferenceCvaeCents: 3_000 * E, firstInstalmentPaidCents: 1_000 * E }))).toMatchObject({
      due: true, correctedInstalmentCents: 1_500 * E, increaseCents: 500 * E, decreaseCents: 0, secondInstalmentCents: 2_000 * E,
    })
    expect(ok(cvaeSecondInstalmentAdjustment({ year: 2026, previousYearCvaeCents: 3_000 * E, secondReferenceCvaeCents: 1_000 * E, firstInstalmentPaidCents: 1_500 * E }))).toMatchObject({
      decreaseCents: 1_000 * E, secondInstalmentCents: 0,
    })
  })
  it('nothing when no instalment is due; above 2^31 cents; no rule from 2030', () => {
    expect(ok(cvaeSecondInstalmentAdjustment({ year: 2026, previousYearCvaeCents: 1_500 * E, secondReferenceCvaeCents: 3_000 * E, firstInstalmentPaidCents: 0 })).secondInstalmentCents).toBe(0)
    expect(ok(cvaeSecondInstalmentAdjustment({ year: 2021, previousYearCvaeCents: 8_589_934_592, secondReferenceCvaeCents: 8_589_934_592, firstInstalmentPaidCents: 2_147_483_648 })).secondInstalmentCents).toBe(6_442_450_944)
    expect(cvaeSecondInstalmentAdjustment({ year: 2030, previousYearCvaeCents: 0, secondReferenceCvaeCents: 0, firstInstalmentPaidCents: 0 }).applicable).toBe(false)
    expect(cvaeSecondInstalmentAdjustment({ year: 2013, previousYearCvaeCents: 0, secondReferenceCvaeCents: 0, firstInstalmentPaidCents: 0 }).applicable).toBe(false)
  })
})

describe('tgapOperationComponents from 31 March 2026 (CGI 299, 299 quater)', () => {
  it('emissions keep their component; substances no longer in the table get none', () => {
    for (const asOf of ['2026-03-31', '2026-12-31']) {
      expect(ok(tgapOperationComponents({ asOf, operation: 'dust' })).components).toEqual(['emissions'])
      expect(ok(tgapOperationComponents({ asOf, operation: 'nitrogen-oxides' })).components).toEqual(['emissions'])
      expect(ok(tgapOperationComponents({ asOf, operation: 'sulphur-oxides' })).components).toEqual([])
    }
    expect(ok(tgapOperationComponents({ asOf: '2026-03-30', operation: 'dust' })).components).toEqual(['emissions'])
  })
})

describe('BPF: F-2 within F-1, cadre G and line 10 of cadre C', () => {
  const zero = { people: 0, hours: 0 }
  const frameF = (subcontracted: { people: number; hours: number }) => held(trainingReportFrameF({
    millesime: 2026,
    f1: { privateEmployees: { people: 2, hours: 14 } },
    subcontracted,
    f3: { otherTraining: { people: 2, hours: 14 } },
    specialities: [{ code: 326, people: 2, hours: 14 }],
  }))
  it('line (2) does not exceed total (1)', () => {
    expect(frameF({ people: 1, hours: 7 }).subcontractedWithinTotal1).toBe(true)
    expect(frameF({ people: 3, hours: 14 }).subcontractedWithinTotal1).toBe(false)
    expect(frameF({ people: 2, hours: 14.6 }).subcontractedWithinTotal1).toBe(false)
  })
  it('cadre G: trainees required when line 10 has products, and only then', () => {
    expect(held(trainingReportFrameG({ millesime: 2026, entrusted: { people: 4, hours: 21 }, line10Cents: 3_000_000_000_000 }))).toMatchObject({ traineesRequired: true, matchesLine10: true })
    expect(held(trainingReportFrameG({ millesime: 2026, entrusted: zero, line10Cents: 1 }))).toMatchObject({ traineesRequired: true, matchesLine10: false })
    expect(held(trainingReportFrameG({ millesime: 2026, entrusted: { people: 4, hours: 21 }, line10Cents: 0 }))).toMatchObject({ traineesRequired: false, matchesLine10: false })
    expect(held(trainingReportFrameG({ millesime: 2026, entrusted: zero }))).toMatchObject({ traineesRequired: null, matchesLine10: null })
  })
})

describe('2571-SD line B09', () => {
  it('turnover of a shipping company and its condition, both millésimes', () => {
    for (const millesime of [2025, 2026]) {
      expect(held(isInstalment2571({ millesime, shippingTurnoverCents: 1_000_000_000 * E + 40, shippingBaseCents: 1_000 * E }))).toMatchObject({ lineB09: 1_000_000_000, shippingTurnoverConditionMet: false, lineB10: 120 })
      expect(held(isInstalment2571({ millesime, shippingTurnoverCents: 1_000_000_000 * E + 50 }))).toMatchObject({ lineB09: 1_000_000_001, shippingTurnoverConditionMet: true })
      expect(held(isInstalment2571({ millesime }))).toMatchObject({ lineB09: null, shippingTurnoverConditionMet: null })
      expect(held(isInstalment2571Rates({ millesime })).shippingTurnoverThresholdCents).toBe(1_000_000_000 * E)
    }
  })
})
