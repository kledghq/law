import { describe, expect, it } from 'vitest'
import {
  apprenticeContractFilingDeadline,
  constructionEffort,
  constructionEffortContribution,
  disabledEmploymentContribution,
  disabledEmploymentObligation,
  equityGainContribution,
  equityGrantContribution,
  foreignWorkerTax,
  foreignWorkerTaxFiling,
  healthCoverDispense,
  healthCoverPortability,
  healthCoverWaiver,
  paidLeaveFundMembership,
  participationRequired,
  participationReserve,
  riskExposure,
  sickPay,
  sickPayEntitlement,
  terminationContribution,
  transportPassRefund,
  transportRefundSchedule,
  valueSharingRequired,
} from '../../src/api/paie/obligations.js'
import { forfaitSocial, forfaitSocialLiability } from '../../src/api/paie/cotisations.js'
import type { Applicable, Dated } from '../../src/api/commun/common.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}
const eur = (n: number) => Math.round(n * 100)

describe('terminationContribution', () => {
  it('taxes a mise à la retraite on the whole indemnity at 50 % before September 2023', () => {
    const r = applied(terminationContribution({ asOf: '2018-01-15', kind: 'forced_retirement', indemnityCents: eur(30_000), exemptCents: eur(20_000) }))
    expect(r).toMatchObject({ concerned: true, baseCents: eur(30_000), contributionCents: eur(15_000) })
    expect(r.sources[0].url).toContain('LEGIARTI000025009577')
  })

  it('reaches the rupture conventionnelle from 1 September 2023', () => {
    expect(applied(terminationContribution({ asOf: '2023-08-31', kind: 'agreed_termination', indemnityCents: eur(30_000), exemptCents: eur(20_000) })).concerned).toBe(false)
    const r = applied(terminationContribution({ asOf: '2023-09-01', kind: 'agreed_termination', indemnityCents: eur(30_000), exemptCents: eur(20_000) }))
    expect(r).toMatchObject({ concerned: true, baseCents: eur(20_000), rateBp: 3_000, contributionCents: eur(6_000) })
  })

  it('has no rule before 23 December 2011', () => {
    expect(terminationContribution({ asOf: '2011-12-22', kind: 'forced_retirement', indemnityCents: 1, exemptCents: 0 }).applicable).toBe(false)
  })
})

describe('equityGrantContribution', () => {
  it('charges 30 % on the fair value of options', () => {
    const r = applied(equityGrantContribution({ asOf: '2026-03-01', kind: 'stock_options', optionsBase: 'fair_value', optionsFairValueCents: eur(10_000) }))
    expect(r.contributionCents).toBe(eur(3_000))
  })

  it('raises the free-share rate from 20 % to 30 % for decisions from 1 March 2025', () => {
    const before = applied(equityGrantContribution({ asOf: '2025-02-28', kind: 'free_shares', acquisitionDate: '2026-02-28', acquiredSharesValueCents: eur(10_000) }))
    const after = applied(equityGrantContribution({ asOf: '2025-03-01', kind: 'free_shares', acquisitionDate: '2026-03-01', acquiredSharesValueCents: eur(10_000) }))
    expect(before.rateBp).toBe(2_000)
    expect(after.rateBp).toBe(3_000)
  })

  it('has no rule before 2018', () => {
    expect(equityGrantContribution({ asOf: '2017-12-31', kind: 'stock_options' }).applicable).toBe(false)
  })
})

describe('equityGainContribution', () => {
  it('takes 10 % of a gain taxed as salary', () => {
    expect(applied(equityGainContribution({ asOf: '2026-01-01', gainCents: eur(5_000), taxedAsSalary: true })).contributionCents).toBe(eur(500))
  })
})

describe('health cover', () => {
  it('keeps the cover as many months as the contract lasted, rounded up', () => {
    const r = applied(healthCoverPortability({ asOf: '2026-03-31', contractsStart: '2026-01-01', grossMisconduct: false, unemploymentEntitlement: true, rightsOpenedWithEmployer: true }))
    expect(r).toMatchObject({ entitled: true, months: 3, latestEnd: '2026-06-30' })
  })

  it('admits the ACS waiver until 31 October 2019 only', () => {
    expect(applied(healthCoverDispense({ asOf: '2019-10-31', reason: 'acs', coverRunning: true })).allowed).toBe(true)
    expect(applied(healthCoverDispense({ asOf: '2019-11-01', reason: 'acs', coverRunning: true })).allowed).toBe(false)
  })

  it('admits a fixed-term waiver of a short contract under R242-1-6', () => {
    const r = applied(healthCoverWaiver({ asOf: '2026-01-01', case: 'fixed_term_under_12_months', providedByAct: true, unilateralDecision: false, contractMonths: 6, proofGiven: false, coverRunning: false }))
    expect(r.allowed).toBe(true)
  })
})

describe('transportPassRefund', () => {
  it('pays half of the pass', () => {
    expect(applied(transportPassRefund({ asOf: '2026-01-01', passCostCents: eur(88.8) })).refundCents).toBe(eur(44.4))
  })

  it('reduces the share of a part-timer below half time', () => {
    const r = applied(transportPassRefund({ asOf: '2026-01-01', passCostCents: eur(88.8), weeklyHours: 10, fullTimeHours: 35 }))
    expect(r.refundCents).toBe(eur(25.37))
    expect(r.sources).toHaveLength(2)
  })

  it('refunds by the end of the next month', () => {
    expect(applied(transportRefundSchedule({ asOf: '2026-01-15' })).deadline).toBe('2026-02-28')
  })
})

describe('sick pay', () => {
  it('needs one year of service', () => {
    const base = { hireDate: '2025-03-02', certifiedWithin48Hours: true, coveredBySocialSecurity: true, treatedInFranceOrEea: true }
    expect(applied(sickPayEntitlement({ asOf: '2026-03-02', ...base })).entitled).toBe(true)
    expect(applied(sickPayEntitlement({ asOf: '2026-03-01', ...base })).entitled).toBe(false)
  })

  it('starts after seven days, at 90 %, and tops up the daily allowances', () => {
    const r = applied(sickPay({ asOf: '2026-02-02', origin: 'other', daysOff: 10, yearsOfService: 2, dailyPayCents: eur(100), dailyAllowancesCents: eur(150) }))
    expect(r).toMatchObject({ waitingDays: 7, daysAt90: 3, daysAtTwoThirds: 0, guaranteeCents: eur(270), topUpCents: eur(120) })
  })
})

describe('employment of disabled workers', () => {
  it('binds 20 employees and requires 6 % of them, rounded down', () => {
    const r = applied(disabledEmploymentObligation({ asOf: '2026-12-31', headcount: 116.5, thresholdCrossed: true }))
    expect(r).toMatchObject({ bound: true, declares: true, rateBp: 600, requiredCount: 6 })
  })

  it('has every employer declare from 2020 and no required count before', () => {
    expect(applied(disabledEmploymentObligation({ asOf: '2020-01-01', headcount: 19, thresholdCrossed: false }))).toMatchObject({ bound: false, declares: true })
    expect(applied(disabledEmploymentObligation({ asOf: '2019-12-31', headcount: 25, thresholdCrossed: false }))).toMatchObject({ bound: true, requiredCount: null })
  })

  it('computes the contribution and its deductions', () => {
    const r = applied(disabledEmploymentContribution({ asOf: '2026-12-31', headcount: 30, beneficiariesUnder50: 0, hourlyMinimumWageCents: 1202, expensesCents: eur(1_000) }))
    expect(r).toMatchObject({ requiredCount: 1, missing: 1, wageMultiple: 400, grossCents: eur(4_808), expensesDeductionCents: eur(480.8), dueCents: eur(4_327.2) })
  })

  it('counts beneficiaries of 50 or more one and a half times', () => {
    const r = applied(disabledEmploymentContribution({ asOf: '2026-12-31', headcount: 100, beneficiariesUnder50: 4, beneficiaries50AndOver: 2, hourlyMinimumWageCents: 1202 }))
    expect(r).toMatchObject({ beneficiaries: 7, dueCents: 0 })
  })

  it('has no contribution rule before 2020', () => {
    expect(disabledEmploymentContribution({ asOf: '2019-12-31', headcount: 30, beneficiariesUnder50: 0, hourlyMinimumWageCents: 1003 }).applicable).toBe(false)
  })
})

describe('participation and value sharing', () => {
  it('requires participation after five years at 50 from 2019', () => {
    expect(applied(participationRequired({ asOf: '2019-01-01', consecutiveYearsAt50: 5 })).required).toBe(true)
    expect(applied(participationRequired({ asOf: '2018-12-31', monthsAt50LastThreeExercises: 11 })).required).toBe(false)
  })

  it('computes the special reserve', () => {
    const r = applied(participationReserve({ asOf: '2026-12-31', netProfitCents: eur(500_000), equityCents: eur(1_000_000), salariesCents: eur(2_000_000), valueAddedCents: eur(4_000_000) }))
    expect(r.reserveCents).toBe(eur(112_500))
  })

  it('requires value sharing from the exercises opened in 2025', () => {
    const facts = { headcount: 11, participationRequired: false, lastThreeProfitsCents: [eur(10_000), eur(20_000), eur(30_000)], lastThreeTurnoversCents: [eur(1_000_000), eur(1_000_000), eur(1_000_000)], schemeInPlace: false }
    expect(applied(valueSharingRequired({ asOf: '2025-01-01', ...facts })).required).toBe(true)
    expect(applied(valueSharingRequired({ asOf: '2024-12-31', ...facts })).required).toBe(false)
    expect(valueSharingRequired({ asOf: '2023-11-30', ...facts }).applicable).toBe(false)
  })
})

describe('construction effort', () => {
  it('moves the threshold from 20 to 50 employees in 2020', () => {
    const facts = { payrollTaxLiable: true, payCents: eur(1_000_000) }
    expect(applied(constructionEffort({ asOf: '2019-12-31', headcount: 20, ...facts }))).toMatchObject({ liable: true, minimumCents: eur(4_500) })
    expect(applied(constructionEffort({ asOf: '2020-01-01', headcount: 49, thresholdCrossed: false, ...facts })).liable).toBe(false)
  })

  it('charges 2 % on the uninvested part and gives the deadlines', () => {
    const r = applied(constructionEffortContribution({ asOf: '2025-06-30', payCents: eur(1_000_000), obligationCents: eur(4_500), investedCents: 0 }))
    expect(r).toMatchObject({ contributionCents: eur(20_000), investmentDeadline: '2026-12-31', filingDeadline: '2027-04-30' })
  })

  it('handles amounts above 2^31 cents', () => {
    expect(applied(constructionEffort({ asOf: '2026-06-30', thresholdCrossed: true, payrollTaxLiable: true, payCents: eur(2_000_000_000) })).minimumCents).toBe(eur(9_000_000))
  })
})

describe('foreign worker tax', () => {
  it('takes 55 % of the monthly pay for a contract of twelve months', () => {
    const r = applied(foreignWorkerTax({ asOf: '2026-03-10', contractMonths: 12, monthlyGrossCents: eur(3_000), monthlyMinimumWageCents: eur(1_823.03), firstWorkDay: '2026-04-15' }))
    expect(r).toMatchObject({ taxCents: eur(1_650), dueDateSet: true, dueDate: '2026-04-30' })
  })

  it('uses the decree bands between three and twelve months', () => {
    expect(applied(foreignWorkerTax({ asOf: '2026-03-10', contractMonths: 6, monthlyGrossCents: eur(2_000), monthlyMinimumWageCents: eur(1_823.03), firstWorkDay: '2026-04-15' })).taxCents).toBe(eur(210))
  })

  it('files by 25 February when outside the VAT returns', () => {
    expect(applied(foreignWorkerTaxFiling({ asOf: '2026-04-30', vatRegime: 'other' }))).toMatchObject({ filingDeadline: '2027-02-25', paymentDeadline: null })
    expect(applied(foreignWorkerTaxFiling({ asOf: '2022-11-30', vatRegime: 'other' })).paymentDeadline).toBe('2023-02-28')
  })
})

describe('riskExposure', () => {
  it('lowers the night-work threshold to 100 nights on 1 September 2023', () => {
    expect(applied(riskExposure({ asOf: '2023-08-31', nightWorkNights: 100 })).toDeclare).toBe(false)
    expect(applied(riskExposure({ asOf: '2023-09-01', nightWorkNights: 100 })).nightWork).toBe(true)
    expect(riskExposure({ asOf: '2018-12-31', nightWorkNights: 200 }).applicable).toBe(false)
  })
})

describe('paidLeaveFundMembership and apprenticeContractFilingDeadline', () => {
  it('binds building companies to the caisse', () => {
    expect(applied(paidLeaveFundMembership({ asOf: '2026-01-01', constructionActivity: true })).mustJoin).toBe(true)
    expect(applied(paidLeaveFundMembership({ asOf: '2026-01-01', constructionActivity: true, mainActivityOtherAgreement: true, d3141_15Agreement: true }))).toMatchObject({ mustJoin: false, mayPayItself: true })
  })

  it('counts five working days, skipping Sundays and public holidays', () => {
    expect(applied(apprenticeContractFilingDeadline({ asOf: '2026-12-22' })).deadline).toBe('2026-12-29')
    expect(apprenticeContractFilingDeadline({ asOf: '2019-12-31' }).applicable).toBe(false)
  })
})

describe('forfait social before 2019', () => {
  it('subjects participation of a company not bound to it until 2018', () => {
    expect(applied(forfaitSocialLiability({ asOf: '2018-12-31', sum: 'profit_sharing', headcount: 30, participationRequired: false })).liable).toBe(true)
    expect(applied(forfaitSocialLiability({ asOf: '2019-01-01', sum: 'profit_sharing', headcount: 30, participationRequired: false })).liable).toBe(false)
    expect(forfaitSocialLiability({ asOf: '2015-12-31', sum: 'other', headcount: 30, participationRequired: false }).applicable).toBe(false)
  })

  it('applies 8 % to a first agreement until 2018 and 20 % to the matching of company shares', () => {
    const r = applied(forfaitSocial({ asOf: '2018-12-31', category: 'first_agreement_sme', baseCents: eur(1_000) }))
    expect(r.contributionCents).toBe(eur(80))
    expect(r.sources[0].url).toContain('LEGIARTI000031012057')
    expect(applied(forfaitSocial({ asOf: '2018-12-31', category: 'company_shares_matching', baseCents: eur(1_000) })).rateBp).toBe(2_000)
    expect(applied(forfaitSocial({ asOf: '2019-01-01', category: 'company_shares_matching', baseCents: eur(1_000) })).rateBp).toBe(1_000)
  })
})
