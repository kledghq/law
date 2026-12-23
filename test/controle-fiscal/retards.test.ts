import { describe, expect, it } from 'vitest'
import type { Applicable, Dated } from '../../src/api/commun/common.js'
import {
  accountsApprovalDeadline,
  claimDeadline,
  directorTaxLiability,
  dsnLatePenalty,
  inaccuracySurcharge,
  lateFilingSurcharge,
  lateInterest,
  latePaymentSurcharge,
  officialAssessment,
  penaltyRemission,
  reassessmentLimit,
  rightToError,
  socialLateSurcharge,
  socialSurchargeRemission,
  taxFraudOffence,
} from '../../src/index.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}

describe('intérêt de retard (CGI 1727, LPF L62)', () => {
  it('counts months from the month after the due date to the month of payment', () => {
    // IS balance due 15 May 2025, paid 3 September 2025: June to September, 4 months.
    const r = applied(lateInterest({ asOf: '2025-09-03', dueDate: '2025-05-15', paidOn: '2025-09-03', baseCents: 1_000_000 }))
    expect(r.monthlyRateBp).toBe(20)
    expect(r.months).toBe(4)
    expect(r.countFrom).toBe('2025-06-01')
    expect(r.interestCents).toBe(8_000)
    expect(r.reductionPercent).toBe(0)
    expect(r.sources[0].url).toContain('LEGIARTI000051213330')
  })

  it('counts nothing when paid within the due month', () => {
    expect(applied(lateInterest({ asOf: '2025-05-31', dueDate: '2025-05-15', paidOn: '2025-05-31', baseCents: 1_000_000 })).interestCents).toBe(0)
  })

  it('halves it for a spontaneous corrective return from 12 August 2018 only', () => {
    const after = applied(lateInterest({ asOf: '2018-08-12', dueDate: '2018-05-03', paidOn: '2018-08-12', baseCents: 1_000_000, correction: 'spontaneous-return' }))
    expect(after.reductionPercent).toBe(50)
    expect(after.interestCents).toBe(3_000)
    const before = applied(lateInterest({ asOf: '2018-08-11', dueDate: '2018-05-03', paidOn: '2018-08-11', baseCents: 1_000_000, correction: 'spontaneous-return' }))
    expect(before.reductionPercent).toBe(0)
    expect(before.interestCents).toBe(6_000)
  })

  it('gives no reduction for a deliberate failure', () => {
    const r = applied(lateInterest({ asOf: '2026-03-01', dueDate: '2025-05-15', baseCents: 1_000_000, correction: 'spontaneous-return', deliberate: true }))
    expect(r.reductionPercent).toBe(0)
  })

  it('takes 30 % off in an audit regularisation (LPF L62)', () => {
    const r = applied(lateInterest({
      asOf: '2026-10-01', dueDate: '2025-05-15', paidOn: '2026-10-01', baseCents: 1_000_000, correction: 'audit-regularisation',
      audit: { frame: 'rectification-proposal', receivedOn: '2026-09-15', returnsFiledOnTime: true, complementaryReturnOn: '2026-10-01', paidInFull: true },
    }))
    expect(r.months).toBe(17)
    expect(r.interestBeforeReductionCents).toBe(34_000)
    expect(r.auditRegularisationApplies).toBe(true)
    expect(r.reductionPercent).toBe(30)
    expect(r.interestCents).toBe(23_800)
    expect(r.sources.map((s) => s.label)).toContain('LPF, art. L62')
  })

  it('is exempt when the IS shortfall is a twentieth of the base or less', () => {
    const r = applied(lateInterest({ asOf: '2026-03-01', dueDate: '2025-05-15', baseCents: 50_000, shortfallCents: 50_000, taxBaseCents: 1_000_000 }))
    expect(r.exempt).toBe(true)
    expect(r.interestCents).toBe(0)
  })

  it('holds no rule when the count starts before 2018', () => {
    expect(lateInterest({ asOf: '2018-06-01', dueDate: '2017-11-15', baseCents: 100 }).applicable).toBe(false)
    expect(lateInterest({ asOf: '2017-12-31', dueDate: '2017-11-15', baseCents: 100 }).applicable).toBe(false)
  })

  it('computes above 2^31 cents', () => {
    const r = applied(lateInterest({ asOf: '2026-12-19', dueDate: '2025-12-15', paidOn: '2026-12-19', baseCents: 3_000_000_000 }))
    expect(r.interestCents).toBe(72_000_000)
  })
})

describe('late filing (CGI 1728)', () => {
  it('is 10 % when late, 40 % after 30 days of a mise en demeure', () => {
    const late = applied(lateFilingSurcharge({ asOf: '2026-06-10', dueDate: '2026-05-19', filedOn: '2026-06-10', dutiesCents: 100_000 }))
    expect(late.stage).toBe('late')
    expect(late.surchargeCents).toBe(10_000)
    expect(late.noticeDeadline).toBeNull()
    const within = applied(lateFilingSurcharge({ asOf: '2026-08-31', dueDate: '2026-05-19', filedOn: '2026-08-31', formalNoticeReceivedOn: '2026-08-01', dutiesCents: 100_000 }))
    expect(within.noticeDeadline).toBe('2026-08-31')
    expect(within.stage).toBe('late')
    const after = applied(lateFilingSurcharge({ asOf: '2026-09-01', dueDate: '2026-05-19', formalNoticeReceivedOn: '2026-08-01', dutiesCents: 100_000 }))
    expect(after.stage).toBe('late-after-notice')
    expect(after.ratePercent).toBe(40)
  })

  it('is 80 % for a hidden activity and nothing on time', () => {
    expect(applied(lateFilingSurcharge({ asOf: '2026-12-19', dueDate: '2026-05-19', dutiesCents: 100_000, hiddenActivity: true })).surchargeCents).toBe(80_000)
    expect(applied(lateFilingSurcharge({ asOf: '2026-05-19', dueDate: '2026-05-19', filedOn: '2026-05-19', dutiesCents: 100_000 })).stage).toBe('on-time')
  })

  it('holds no rule before 2018', () => {
    expect(lateFilingSurcharge({ asOf: '2017-12-31', dueDate: '2017-05-19', dutiesCents: 1 }).applicable).toBe(false)
  })
})

describe('inaccuracy and late payment (CGI 1729, 1731)', () => {
  it('sets 0, 40 and 80 %', () => {
    expect(applied(inaccuracySurcharge({ asOf: '2026-12-19', conduct: 'good-faith', dutiesCents: 100_000 })).surchargeCents).toBe(0)
    expect(applied(inaccuracySurcharge({ asOf: '2026-12-19', conduct: 'deliberate', dutiesCents: 100_000 })).ratePercent).toBe(40)
    expect(applied(inaccuracySurcharge({ asOf: '2026-12-19', conduct: 'fraud', dutiesCents: 3_000_000_000 })).surchargeCents).toBe(2_400_000_000)
    expect(applied(inaccuracySurcharge({ asOf: '2026-12-19', conduct: 'abuse-of-law', dutiesCents: 100_000, instigatorOrMainBeneficiary: false })).ratePercent).toBe(40)
  })

  it('adds 5 % to a late VAT payment, not to a late return paid in full', () => {
    expect(applied(latePaymentSurcharge({ asOf: '2026-12-19', tax: 'vat', dueDate: '2026-11-24', paidOn: '2026-11-30', unpaidCents: 200_000 })).surchargeCents).toBe(10_000)
    expect(applied(latePaymentSurcharge({ asOf: '2026-12-19', tax: 'vat', dueDate: '2026-11-24', paidOn: '2026-11-30', unpaidCents: 200_000, lateReturnWithFullPayment: true })).surchargeCents).toBe(0)
    expect(applied(latePaymentSurcharge({ asOf: '2026-12-19', tax: 'is', dueDate: '2026-12-15', paidOn: '2026-12-15', unpaidCents: 200_000 })).ratePercent).toBe(0)
  })
})

describe('taxation d\'office (LPF L66 to L68)', () => {
  it('needs a mise en demeure for IS and opens after 30 days', () => {
    const before = applied(officialAssessment({ asOf: '2026-08-01', returnKind: 'is', dueDate: '2026-05-19' }))
    expect(before.notFiledInTime).toBe(true)
    expect(before.formalNoticeRequired).toBe(true)
    expect(before.formalNoticeArticle).toBe('L68')
    expect(before.taxationOfficeOpen).toBe(false)
    expect(before.regularisationDeadline).toBeNull()
    const after = applied(officialAssessment({ asOf: '2026-09-01', returnKind: 'is', dueDate: '2026-05-19', formalNoticeReceivedOn: '2026-08-01' }))
    expect(after.regularisationDeadline).toBe('2026-08-31')
    expect(after.taxationOfficeOpen).toBe(true)
  })

  it('needs no notice for VAT', () => {
    const r = applied(officialAssessment({ asOf: '2026-12-19', returnKind: 'vat', dueDate: '2026-11-24' }))
    expect(r.formalNoticeRequired).toBe(false)
    expect(r.taxationOfficeOpen).toBe(true)
  })

  it('is closed for a return filed in time', () => {
    expect(applied(officialAssessment({ asOf: '2026-12-19', returnKind: 'is', dueDate: '2026-05-19', filedOn: '2026-05-19' })).taxationOfficeOpen).toBe(false)
  })
})

describe('reassessment limits (LPF L169 to L186)', () => {
  it('gives three years for IS and VAT, ten for a hidden activity', () => {
    expect(applied(reassessmentLimit({ asOf: '2026-12-19', tax: 'is', periodEnd: '2025-12-31' })).lastDay).toBe('2028-12-31')
    expect(applied(reassessmentLimit({ asOf: '2026-12-19', tax: 'is', periodEnd: '2025-12-31', hiddenActivity: true })).lastDay).toBe('2035-12-31')
    expect(applied(reassessmentLimit({ asOf: '2026-12-19', tax: 'vat', periodEnd: '2025-03-31' })).lastDay).toBe('2028-12-31')
    expect(applied(reassessmentLimit({ asOf: '2026-12-19', tax: 'vat', periodEnd: '2025-11-30', fiscalYearEnd: '2026-06-30' })).lastDay).toBe('2029-12-31')
    const cfe = applied(reassessmentLimit({ asOf: '2026-12-19', tax: 'cfe', periodEnd: '2025-01-01' }))
    expect(cfe.article).toBe('L174')
    expect(cfe.lastDay).toBe('2028-12-31')
  })

  it('follows the versions of L174 of 2027 and 2030: CVAE until 2029, ten years with a hidden activity in each', () => {
    const cvae2027 = applied(reassessmentLimit({ asOf: '2027-01-01', tax: 'cvae', periodEnd: '2026-01-01', hiddenActivity: true }))
    expect(cvae2027).toMatchObject({ version: 'Lpfl174_2027_01_01', lastDay: '2036-12-31' })
    expect(cvae2027.sources.map((s) => s.url)).toEqual([expect.stringContaining('LEGIARTI000055235113')])
    expect(reassessmentLimit({ asOf: '2030-01-01', tax: 'cvae', periodEnd: '2029-01-01' }).applicable).toBe(false)
    expect(applied(reassessmentLimit({ asOf: '2030-01-01', tax: 'cfe', periodEnd: '2029-01-01', hiddenActivity: true })).lastDay).toBe('2039-12-31')
  })

  it('falls back on L186 for registration duties the deed hid', () => {
    const r = applied(reassessmentLimit({ asOf: '2026-12-19', tax: 'registration', periodEnd: '2024-02-10', dutiesRevealed: false }))
    expect(r.article).toBe('L186')
    expect(r.lastDay).toBe('2030-12-31')
  })
})

describe('remission, claim, droit à l\'erreur, director, fraud', () => {
  it('allows a transaction on surcharges not final, a remission once final', () => {
    const open = applied(penaltyRemission({ asOf: '2026-12-19', item: 'surcharge', final: false }))
    expect(open.transactionPossible).toBe(true)
    expect(open.transactionClosesLitigation).toBe(true)
    expect(open.graciousRemissionPossible).toBe(false)
    expect(applied(penaltyRemission({ asOf: '2026-12-19', item: 'interest' })).graciousRemissionPossible).toBe(true)
    expect(applied(penaltyRemission({ asOf: '2026-12-19', item: 'duty', indirectTax: true, hardship: true })).graciousRemissionPossible).toBe(false)
  })

  it('gives the réclamation deadline', () => {
    expect(applied(claimDeadline({ asOf: '2026-12-19', kind: 'payment', eventDate: '2025-05-15' })).lastDay).toBe('2027-12-31')
    expect(applied(claimDeadline({ asOf: '2026-12-19', kind: 'withholding', eventDate: '2025-05-15' })).lastDay).toBeNull()
  })

  it('waives the sanction of a first good-faith error regularised', () => {
    const r = applied(rightToError({ asOf: '2026-12-19', firstOffence: true, goodFaith: true, regularisedSpontaneously: true }))
    expect(r.surchargeWaived).toBe(true)
    expect(r.interestReductionPercent).toBe(50)
    expect(rightToError({ asOf: '2018-08-11', firstOffence: true, goodFaith: true, regularisedSpontaneously: true }).applicable).toBe(false)
  })

  it('names the court for a director held liable', () => {
    const r = applied(directorTaxLiability({ asOf: '2026-12-19', fraudOrSeriousRepeatedBreach: true, recoveryMadeImpossible: true }))
    expect(r.jointLiabilityPossible).toBe(true)
    expect(r.court).toBe('tribunal-judiciaire')
    expect(applied(directorTaxLiability({ asOf: '2019-12-31' })).court).toBe('tribunal-de-grande-instance')
  })

  it('reads the 1741 thresholds', () => {
    const r = applied(taxFraudOffence({ asOf: '2026-12-19', dutiesCents: 15_301, dutiesShareBp: 100 }))
    expect(r.thresholdExceeded).toBe(true)
    expect(r.maxFineCents).toBe(50_000_000)
    expect(applied(taxFraudOffence({ asOf: '2026-12-19', dutiesCents: 15_300, dutiesShareBp: 1_000 })).thresholdExceeded).toBe(false)
  })
})

describe('social contributions (CSS R243-12, R243-16, R243-18, R243-20)', () => {
  it('adds 5 % and 0.2 % a month or fraction', () => {
    const r = applied(socialLateSurcharge({ asOf: '2026-03-16', dueDate: '2026-02-15', paidOn: '2026-03-16', contributionsCents: 1_000_000 }))
    expect(r.initialRateBp).toBe(500)
    expect(r.monthlyRateBp).toBe(20)
    expect(r.months).toBe(2)
    expect(r.surchargeCents).toBe(54_000)
    expect(r.sources[0].label).toBe('CSS, art. R243-16')
  })

  it('reads R243-18 before 2020, with 0.4 % until 11 March 2018', () => {
    const r = applied(socialLateSurcharge({ asOf: '2018-03-11', dueDate: '2018-01-15', paidOn: '2018-03-11', contributionsCents: 1_000_000 }))
    expect(r.monthlyRateBp).toBe(40)
    expect(r.surchargeCents).toBe(58_000)
    expect(socialLateSurcharge({ asOf: '2017-12-31', dueDate: '2017-11-15', contributionsCents: 1 }).applicable).toBe(false)
  })

  it('remits the complementary surcharge only when paid within 30 days', () => {
    expect(applied(socialSurchargeRemission({ asOf: '2026-12-19', paidWithinDays: 30 })).remissionPossible).toBe(true)
    const late = applied(socialSurchargeRemission({ asOf: '2026-12-19', paidWithinDays: 31 }))
    expect(late.remissionPossible).toBe(false)
    expect(applied(socialSurchargeRemission({ asOf: '2026-12-19', item: 'initial' })).fullRemission).toBe(true)
    expect(applied(socialSurchargeRemission({ asOf: '2019-12-31', item: 'initial' })).fullRemission).toBe(false)
  })

  it('computes the DSN penalty with the five-day cap', () => {
    const r = applied(dsnLatePenalty({ asOf: '2026-03-07', employees: 120, dueDate: '2026-03-05', filedOn: '2026-03-07', monthlyCeilingCents: 400_500 }))
    expect(r.capped).toBe(true)
    expect(r.penaltyCents).toBe(600_750)
    const small = applied(dsnLatePenalty({ asOf: '2026-04-06', employees: 1, dueDate: '2026-03-05', filedOn: '2026-04-06', monthlyCeilingCents: 400_500 }))
    expect(small.monthsLate).toBe(2)
    expect(small.penaltyCents).toBe(12_015)
    expect(dsnLatePenalty({ asOf: '2019-12-31', employees: 1, dueDate: '2019-12-05', monthlyCeilingCents: 337_700 }).applicable).toBe(false)
  })

  it('takes the ceiling of the due date when not given', () => {
    const r = applied(dsnLatePenalty({ asOf: '2026-03-07', employees: 3, dueDate: '2026-03-05', filedOn: '2026-03-07' }))
    expect(r.monthlyCeilingCents).toBeGreaterThan(0)
    expect(r.penaltyCents).toBe(Math.round(r.monthlyCeilingCents * 0.045))
  })
})

describe('approval of the accounts (accountsApprovalDeadline, planned shape)', () => {
  it('gives six months for a SASU, without court extension', () => {
    const r = applied(accountsApprovalDeadline({ asOf: '2026-12-19', fiscalYearEnd: '2025-12-31' }))
    expect(r.approvalBy).toBe('2026-06-30')
    expect(r.extensionPossible).toBe(false)
  })

  it('takes the extended day for an SA with a court order', () => {
    const r = applied(accountsApprovalDeadline({ form: 'SA', closing: '2025-12-31', extensionGranted: true, extendedUntil: '2026-09-30' }))
    expect(r.deadline).toBe('2026-06-30')
    expect(r.approvalBy).toBe('2026-09-30')
  })
})

describe('CFE late payment (CGI 1731 B) and local réclamation deadline (LPF R*196-2)', () => {
  it('surcharges the roll sums unpaid after 45 days', () => {
    const base = { asOf: '2026-12-16', tax: 'cfe' as const, dueDate: '2026-12-15', unpaidCents: 2_500_000_000, rollCollectionDate: '2026-10-31' }
    const late = applied(latePaymentSurcharge(base))
    expect(late.lastDayWithoutSurcharge).toBe('2026-12-15')
    expect(late.ratePercent).toBe(5)
    expect(late.surchargeCents).toBe(125_000_000)
    expect(late.sources[0].label).toBe('CGI, art. 1731 B')
    expect(applied(latePaymentSurcharge({ ...base, paidOn: '2026-12-15' })).surchargeCents).toBe(0)
    expect(applied(latePaymentSurcharge({ ...base, alreadySurchargedAsInstalment: true })).surchargeCents).toBe(0)
  })

  it('surcharges an instalment unpaid on the 15th of the next month and a waived one short by a tenth', () => {
    const inst = applied(latePaymentSurcharge({ asOf: '2026-06-16', tax: 'cfe', dueDate: '2026-06-15', unpaidCents: 100_000, instalment: { dueSince: '2026-05-31' } }))
    expect(inst.lastDayWithoutSurcharge).toBe('2026-06-15')
    expect(inst.surchargeCents).toBe(5_000)
    const waived = { asOf: '2026-12-16', tax: 'cfe' as const, dueDate: '2026-06-15', unpaidCents: 200_000 }
    expect(applied(latePaymentSurcharge({ ...waived, instalment: { waived: true, paymentsShortByMoreThanTenth: true } })).surchargeCents).toBe(10_000)
    expect(applied(latePaymentSurcharge({ ...waived, instalment: { waived: true, paymentsShortByMoreThanTenth: true, lawAfterReductionNotice: true } })).surchargeCents).toBe(0)
  })

  it('holds no CFE rule without a roll or an instalment, nor before 2011', () => {
    expect(latePaymentSurcharge({ asOf: '2026-12-16', tax: 'cfe', dueDate: '2026-12-15', unpaidCents: 1 }).applicable).toBe(false)
    expect(latePaymentSurcharge({ asOf: '2010-12-16', tax: 'cfe', dueDate: '2010-12-15', unpaidCents: 1, rollCollectionDate: '2010-10-31' }).applicable).toBe(false)
  })

  it('gives 31 December of the year after for a local direct tax', () => {
    const r = applied(claimDeadline({ asOf: '2026-12-19', kind: 'assessment', eventDate: '2025-10-31', localDirectTax: true }))
    expect(r.lastDay).toBe('2026-12-31')
    expect(r.sources[0].label).toBe('LPF, art. R*196-2')
    expect(applied(claimDeadline({ asOf: '2026-07-29', kind: 'new-notice', eventDate: '2026-01-15', localDirectTax: true })).lastDay).toBe('2027-12-31')
    expect(applied(claimDeadline({ asOf: '2026-07-30', kind: 'new-notice', eventDate: '2026-01-15', localDirectTax: true })).lastDay).toBeNull()
    expect(applied(claimDeadline({ asOf: '2026-12-19', kind: 'withholding', eventDate: '2025-01-15', localDirectTax: true })).lastDay).toBeNull()
    expect(claimDeadline({ asOf: '2013-07-20', kind: 'assessment', eventDate: '2012-10-31', localDirectTax: true }).applicable).toBe(false)
  })
})
