import { describe, expect, it } from 'vitest'
import type { Applicable, Dated } from '../../src/api/commun/common.js'
import {
  conventionalTerminationMinimum,
  monthlySalaryPayment,
  paidLeaveMaintainedPay,
  salaryCashAdvances,
  salaryCashLimit,
  salaryPaymentMethod,
  unfitnessDismissalIndemnities,
  unfitnessReferenceSalary,
} from '../../src/api/paie/travail.js'
import { payrollTaxExemption, payrollTaxRegularisation, payrollTaxReleve, payrollTaxSectorBase, yearHeadcount } from '../../src/api/paie/autres.js'
import { fnalContribution, forfaitSocialLiability, mobilityPaymentLiability, mobilityPaymentMaxRate, workAccidentPricingMode } from '../../src/api/paie/cotisations.js'
import { constructionEffort } from '../../src/api/paie/obligations.js'

const TODAY = '2026-12-19'
const LEGIFRANCE = 'https://www.legifrance.gouv.fr/codes/article_lc/'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}

describe('salary payment (L3241-1, décret n° 85-1073, L3242-1)', () => {
  it('gives the 1 500 € monthly cash limit', () => {
    const r = applied(salaryCashLimit({ asOf: TODAY }))
    expect(r.limitCents).toBe(150_000)
    expect(r.sources[0].url).toBe(`${LEGIFRANCE}LEGIARTI000006735404`)
    expect(salaryCashLimit({ asOf: '2001-12-31' }).applicable).toBe(false)
  })
  it('allows cash up to the limit (due on request), not above', () => {
    const at = applied(salaryPaymentMethod({ asOf: TODAY, monthlyPayCents: 150_000, method: 'cash', cashRequestedByEmployee: true }))
    expect(at.compliant).toBe(true)
    expect(at.cashAllowed).toBe(true)
    expect(applied(salaryPaymentMethod({ asOf: TODAY, monthlyPayCents: 150_000, method: 'cash' })).compliant).toBe(true)
    const above = applied(salaryPaymentMethod({ asOf: TODAY, monthlyPayCents: 150_001, method: 'cash', cashRequestedByEmployee: true }))
    expect(above.chequeOrTransferRequired).toBe(true)
    expect(above.compliant).toBe(false)
    expect(applied(salaryPaymentMethod({ asOf: TODAY, monthlyPayCents: 300_000_000_000, method: 'transfer' })).compliant).toBe(true)
  })
  it('requires an account of the employee for a transfer from 27 December 2022', () => {
    expect(applied(salaryPaymentMethod({ asOf: TODAY, monthlyPayCents: 200_000, method: 'transfer', employeeAccount: false })).compliant).toBe(false)
    expect(applied(salaryPaymentMethod({ asOf: '2022-12-26', monthlyPayCents: 200_000, method: 'transfer', employeeAccount: false })).compliant).toBe(true)
  })
  it('allows cash advances when the whole pay is within the limit', () => {
    expect(applied(salaryCashAdvances({ asOf: TODAY, totalPayCents: 120_000, requestedByEmployee: true })).cashAdvancesAllowed).toBe(true)
    expect(applied(salaryCashAdvances({ asOf: TODAY, totalPayCents: 160_000, requestedByEmployee: true })).cashAdvancesAllowed).toBe(false)
  })
  it('pays at most one month after the previous payment, with a half-month advance on request', () => {
    const r = applied(monthlySalaryPayment({ asOf: TODAY, monthlyPayCents: 300_000, advanceRequested: true, previousPaymentOn: '2026-10-31', paymentOn: '2026-11-30' }))
    expect(r.latestPaymentOn).toBe('2026-11-30')
    expect(r.compliant).toBe(true)
    expect(r.advanceCents).toBe(150_000)
    expect(applied(monthlySalaryPayment({ asOf: TODAY, monthlyPayCents: 300_000, previousPaymentOn: '2026-10-31', paymentOn: '2026-12-01' })).compliant).toBe(false)
    expect(applied(monthlySalaryPayment({ asOf: TODAY, excluded: true, monthlyPayCents: 300_000, previousPaymentOn: '2026-10-31', paymentOn: '2026-12-15' })).applies).toBe(false)
  })
})

describe('rupture conventionnelle floor whatever the seniority (L1237-13, R1234-2)', () => {
  it('is the R1234-2 amount under eight months', () => {
    const r = applied(conventionalTerminationMinimum({ asOf: TODAY, agreedIndemnityCents: 20_000, referenceSalaryCents: 240_000, fullYears: 0, extraMonths: 5 }))
    expect(r.floorCents).toBe(25_000)
    expect(r.shortfallCents).toBe(5_000)
    expect(r.compliant).toBe(false)
  })
  it('works above 2^31 cents and not before R1234-2', () => {
    expect(applied(conventionalTerminationMinimum({ asOf: TODAY, agreedIndemnityCents: 950_000_000, referenceSalaryCents: 300_000_000, fullYears: 12 })).floorCents).toBe(950_000_000)
    expect(conventionalTerminationMinimum({ asOf: '2017-09-26', agreedIndemnityCents: 0, referenceSalaryCents: 240_000, fullYears: 1 }).applicable).toBe(false)
  })
})

describe('dismissal for occupational unfitness (L1226-14, L1226-16)', () => {
  it('averages the last three months', () => {
    expect(applied(unfitnessReferenceSalary({ asOf: TODAY, last3MonthsCents: 9_000_000_000 })).referenceCents).toBe(3_000_000_000)
  })
  it('doubles the legal indemnity and adds the notice indemnity', () => {
    const r = applied(unfitnessDismissalIndemnities({ asOf: TODAY, noticeIndemnityCents: 600_000_000, referenceSalaryCents: 300_000_000, fullYears: 4 }))
    expect(r.legalIndemnityCents).toBe(300_000_000)
    expect(r.specialIndemnityCents).toBe(600_000_000)
    expect(r.totalCents).toBe(1_200_000_000)
    expect(r.sources.map((s) => s.url)).toContain(`${LEGIFRANCE}LEGIARTI000006900981`)
  })
  it('keeps a higher conventional indemnity, and gives nothing on an abusive refusal', () => {
    expect(applied(unfitnessDismissalIndemnities({ asOf: TODAY, noticeIndemnityCents: 240_000, referenceSalaryCents: 240_000, fullYears: 0, extraMonths: 6, conventionalIndemnityCents: 100_000 })).specialIndemnityCents).toBe(100_000)
    expect(applied(unfitnessDismissalIndemnities({ asOf: TODAY, noticeIndemnityCents: 240_000, referenceSalaryCents: 240_000, fullYears: 3, abusiveRefusal: true })).totalCents).toBe(0)
  })
})

describe('paid leave maintained pay (L3141-24, II)', () => {
  it('is the month pay in proportion of the leave days of the schedule', () => {
    expect(applied(paidLeaveMaintainedPay({ asOf: TODAY, monthlyPayCents: 210_000, workingDaysInMonth: 21, leaveWorkingDays: 5 })).maintainedPayCents).toBe(50_000)
    expect(applied(paidLeaveMaintainedPay({ asOf: '2024-04-23', monthlyPayCents: 3_000_000_000, workingDaysInMonth: 20, leaveWorkingDays: 10 })).maintainedPayCents).toBe(1_500_000_000)
  })
})

describe('taxe sur les salaires', () => {
  it('exempts an apprentice in full up to ten employees, 11 % of the SMIC above', () => {
    expect(applied(payrollTaxExemption({ asOf: TODAY, payCents: 100_000, kind: 'apprentice', headcount: 10, smicCents: 182_303 })).exemptCents).toBe(100_000)
    const r = applied(payrollTaxExemption({ asOf: TODAY, payCents: 100_000, kind: 'apprentice', headcount: 10.5, smicCents: 182_303 }))
    expect(r.exemptCents).toBe(20_053)
    expect(r.taxableCents).toBe(79_947)
  })
  it('exempts partial activity allowances in full', () => {
    const r = applied(payrollTaxExemption({ asOf: TODAY, payCents: 5_000_000_000, kind: 'partial_activity_or_unemployment' }))
    expect(r.exemptCents).toBe(5_000_000_000)
    expect(r.sources[0].url).toBe(`${LEGIFRANCE}LEGIARTI000027565898`)
  })
  it('exempts an impatriate from 6 July 2016 only', () => {
    expect(applied(payrollTaxExemption({ asOf: TODAY, payCents: 1_000_000, kind: 'impatriate', tookOfficeOn: '2020-01-01', article155BConditions: true, flatRateOption: true, exemptUnder155BCents: 0 })).exemptCents).toBe(300_000)
    expect(applied(payrollTaxExemption({ asOf: TODAY, payCents: 1_000_000, kind: 'impatriate', tookOfficeOn: '2016-07-05', article155BConditions: true, flatRateOption: true, exemptUnder155BCents: 0 })).exemptCents).toBe(0)
  })
  it('computes a monthly relevé on the twelfths of the thresholds', () => {
    const r = applied(payrollTaxReleve({ asOf: '2026-03-31', year: 2026, payCents: 100_000, months: 1 }))
    expect(r.increaseCents).toBe(981)
    expect(r.taxCents).toBe(5_231)
    const q = applied(payrollTaxReleve({ asOf: '2026-03-31', year: 2026, payCents: 300_000, months: 3 }))
    expect(q.increaseCents).toBe(2_943)
    expect(q.taxCents).toBe(15_693)
    expect(payrollTaxReleve({ asOf: '2027-03-31', year: 2027, payCents: 100_000, months: 1 }).applicable).toBe(false)
  })
  it('regularises the higher rates for a part of the year', () => {
    const r = applied(payrollTaxRegularisation({ year: 2026, annualPayCents: 1_200_000, periodPayCents: 1_200_000, months: 12 }))
    expect(r.increaseCents).toBe(11_777)
    expect(r.lowerThresholdCents).toBe(922_900)
    expect(payrollTaxRegularisation({ year: 2022, annualPayCents: 1_200_000, periodPayCents: 1_200_000, months: 12 }).applicable).toBe(false)
  })
  it('sums the bases of distinct sectors', () => {
    const r = applied(payrollTaxSectorBase({
      asOf: TODAY,
      sectors: [{ payCents: 2_000_000_000, totalReceiptsCents: 1_000_000_000, nonDeductibleReceiptsCents: 1_000_000_000 }, { payCents: 1_000_000_000, totalReceiptsCents: 1_000_000_000, nonDeductibleReceiptsCents: 0 }],
      commonPayCents: 1_800_000_000,
      totalReceiptsCents: 2_000_000_000,
      nonDeductibleReceiptsCents: 1_000_000_000,
    }))
    expect(r.sectors.map((s) => s.baseCents)).toEqual([2_000_000_000, 0])
    expect(r.commonBaseCents).toBe(900_000_000)
    expect(r.baseCents).toBe(2_900_000_000)
  })
})

describe('headcount', () => {
  it('takes the end of the month of the first hire in that year', () => {
    expect(applied(yearHeadcount({ asOf: TODAY, firstHireYear: true, headcountAtEndOfFirstHireMonth: 1.5 })).headcount).toBe(1.5)
    expect(applied(yearHeadcount({ asOf: TODAY, firstHireYear: false, monthlyHeadcounts: Array(12).fill(1.8) })).headcount).toBe(1.8)
  })
  it('takes a decimal headcount in the threshold rules', () => {
    expect(applied(fnalContribution({ asOf: TODAY, headcount: 49.99, cappedBaseCents: 400_000, totalBaseCents: 500_000 })).capped).toBe(true)
    expect(applied(fnalContribution({ asOf: TODAY, headcount: 50, cappedBaseCents: 400_000, totalBaseCents: 500_000 })).capped).toBe(false)
    expect(applied(workAccidentPricingMode({ asOf: TODAY, headcount: 19.99 })).mode).toBe('collective')
    expect(applied(mobilityPaymentLiability({ asOf: TODAY, headcount: 10.99 })).liable).toBe(false)
    expect(applied(forfaitSocialLiability({ asOf: TODAY, sum: 'supplementary_benefits', headcount: 10.5, participationRequired: false })).liable).toBe(false)
    expect(applied(constructionEffort({ asOf: '2019-06-30', headcount: 19.5, payrollTaxLiable: true, payCents: 10_000_000 })).liable).toBe(false)
  })
})

describe('versement mobilité cap (L2333-67)', () => {
  it('gives the highest rate by population', () => {
    const r = applied(mobilityPaymentMaxRate({ asOf: TODAY, population: 60_000 }))
    expect(r.maxRateBp).toBeGreaterThan(0)
    expect(r).not.toHaveProperty('paymentCents')
  })
})
