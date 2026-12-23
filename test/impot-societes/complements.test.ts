import { describe, expect, it } from 'vitest'
import {
  activityChange,
  cessationDeadlines,
  cessationTaxation,
  deferredGainsStatements,
  exceptionalContribution,
  exceptionalContributionPayment,
  missingStatementFine,
  researchCreditClaimRefund,
  researchCreditClaimUse,
  researchCreditImputation,
  researchTaxCredit,
  socialContributionBalance,
  type Applicable,
  type Dated,
} from '../../src/index.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}
const eur = (n: number) => n * 100

describe('exceptionalContribution', () => {
  const base = { earlierClosings: 0, turnoverCents: eur(1_045_000_000), previousTurnoverCents: eur(1_020_000_000), taxCents: eur(5_250_000), previousTaxCents: eur(5_000_000) }

  it('has no rule before 16 February 2025', () => {
    expect(exceptionalContribution({ asOf: '2025-02-15', ...base }).applicable).toBe(false)
    expect(applied(exceptionalContribution({ asOf: '2025-02-16', ...base })).concerned).toBe(false)
  })

  it('follows the example of BOI-IS-AUT-60 (smoothed rate 9,27 %)', () => {
    const r = applied(exceptionalContribution({ asOf: '2025-12-31', ...base }))
    expect(r).toMatchObject({ version: 'Loi202512748_2025_02_16', concerned: true, liable: true, ratePercent: 9.27, baseCents: eur(5_125_000), contributionCents: eur(475_088) })
    expect(r.sources[0].url).toContain('LEGIARTI000051173173')
  })

  it('concerns only exercices closed from 31 December 2025', () => {
    expect(applied(exceptionalContribution({ asOf: '2025-12-30', ...base }))).toMatchObject({ concerned: false, contributionCents: 0 })
  })

  it('reaches the second exercice from the version of 21 February 2026', () => {
    const second = { ...base, earlierClosings: 1, turnoverCents: eur(2_000_000_000), previousTurnoverCents: eur(2_000_000_000) }
    expect(applied(exceptionalContribution({ asOf: '2026-02-20', ...second })).concerned).toBe(false)
    expect(applied(exceptionalContribution({ asOf: '2026-02-21', ...second }))).toMatchObject({ version: 'Loi202512748_2026_02_21', concerned: true, secondExercice: true, ratePercent: 20.6 })
    expect(applied(exceptionalContribution({ asOf: '2026-12-31', ...second, turnoverCents: eur(1_550_000_000), previousTurnoverCents: eur(1_930_000_000), previousTaxCents: eur(9_000_000) }))).toMatchObject({ ratePercent: 10.3, baseCents: eur(7_125_000), contributionCents: eur(733_875) })
    expect(applied(exceptionalContribution({ asOf: '2026-12-31', ...second, turnoverCents: eur(1_499_999_999) })).liable).toBe(false)
    expect(applied(exceptionalContribution({ asOf: '2027-12-31', ...second, earlierClosings: 2 })).concerned).toBe(false)
  })

  it('applies 41,2 % above 3 Md€ and smooths between 3 and 3,1 Md€, above 2^31 cents', () => {
    const big = { earlierClosings: 0, taxCents: eur(400_000_000), previousTaxCents: eur(300_000_000) }
    expect(applied(exceptionalContribution({ asOf: '2025-12-31', ...big, turnoverCents: eur(3_050_000_000), previousTurnoverCents: eur(2_000_000_000) }))).toMatchObject({ ratePercent: 30.9, contributionCents: eur(108_150_000) })
    expect(applied(exceptionalContribution({ asOf: '2025-12-31', ...big, turnoverCents: eur(900_000_000), previousTurnoverCents: eur(3_100_000_000) })).ratePercent).toBe(41.2)
  })

  it('is not due below 1 Md€ on both exercices', () => {
    expect(applied(exceptionalContribution({ asOf: '2025-12-31', ...base, turnoverCents: eur(999_999_999), previousTurnoverCents: eur(800_000_000) }))).toMatchObject({ liable: false, contributionCents: 0 })
  })
})

describe('exceptionalContributionPayment', () => {
  it('has no rule before 16 February 2025', () => {
    expect(exceptionalContributionPayment({ asOf: '2025-02-15', estimatedCents: 1, dueCents: 1, paidCents: 1 }).applicable).toBe(false)
  })
  it('refunds the excess within thirty days of the balance day', () => {
    expect(applied(exceptionalContributionPayment({ asOf: '2026-12-31', estimatedCents: eur(10_000_000), dueCents: eur(9_000_000), paidCents: eur(9_800_000) }))).toMatchObject({ advancePaymentCents: eur(9_800_000), balanceDue: '2027-05-15', balanceCents: 0, refundCents: eur(800_000), refundBy: '2027-06-14' })
  })
  it('charges interest and surcharge on a shortfall above 20 % and 1,2 M€, unless from forecast accounts', () => {
    const short = { asOf: '2025-12-31', estimatedCents: eur(2_000_000), dueCents: eur(10_000_000), paidCents: eur(1_960_000) }
    expect(applied(exceptionalContributionPayment(short))).toMatchObject({ balanceCents: eur(8_040_000), shortfallCents: eur(7_840_000), lateInterestAndSurcharge: true })
    expect(applied(exceptionalContributionPayment({ ...short, fromForecastAccounts: true })).lateInterestAndSurcharge).toBe(false)
    expect(applied(exceptionalContributionPayment({ asOf: '2026-06-30', estimatedCents: eur(3_900_000), dueCents: eur(5_000_000), paidCents: eur(3_822_000) }))).toMatchObject({ shortfallCents: eur(1_078_000), lateInterestAndSurcharge: false })
  })
})

describe('socialContributionBalance', () => {
  it('has no rule before 1 May 2010', () => {
    expect(socialContributionBalance({ asOf: '2010-04-30', contributionCents: 1, instalmentsPaidCents: 0 }).applicable).toBe(false)
    expect(applied(socialContributionBalance({ asOf: '2010-05-01', contributionCents: eur(100), instalmentsPaidCents: 0 })).balanceCents).toBe(eur(100))
  })
  it('is paid with the IS balance', () => {
    expect(applied(socialContributionBalance({ asOf: '2026-12-31', contributionCents: eur(30_000), instalmentsPaidCents: eur(22_000) }))).toMatchObject({ dueDate: '2027-05-15', balanceCents: eur(8_000), excessCents: 0 })
    expect(applied(socialContributionBalance({ asOf: '2026-06-30', contributionCents: eur(20_000), instalmentsPaidCents: eur(22_000) }))).toMatchObject({ dueDate: '2026-10-15', balanceCents: 0, excessCents: eur(2_000) })
    expect(applied(socialContributionBalance({ asOf: '2026-12-31', contributionCents: 2 ** 33, instalmentsPaidCents: 2 ** 32 })).balanceCents).toBe(2 ** 32)
  })
})

describe('researchTaxCredit', () => {
  const sme = { size: 'small' as const, depreciationCents: eur(100_000), staffCents: eur(400_000), innovationCents: eur(200_000) }

  it('has no rule before 1 January 2023', () => {
    expect(researchTaxCredit({ asOf: '2022-12-31', ...sme }).applicable).toBe(false)
  })

  it('answers each version at its first day', () => {
    expect(applied(researchTaxCredit({ asOf: '2023-01-01', ...sme })).version).toBe('Cgi244quaterb2023_01_01')
    expect(applied(researchTaxCredit({ asOf: '2025-02-15', ...sme })).version).toBe('Cgi244quaterb2023_01_01')
    expect(applied(researchTaxCredit({ asOf: '2025-02-16', ...sme })).version).toBe('Cgi244quaterb2025_02_16')
    expect(applied(researchTaxCredit({ asOf: '2025-12-31', ...sme })).version).toBe('Cgi244quaterb2025_02_16')
    expect(applied(researchTaxCredit({ asOf: '2026-01-01', ...sme })).version).toBe('Cgi244quaterb2026_01_01')
  })

  it('computes the research and innovation credits of an SME', () => {
    const r2024 = applied(researchTaxCredit({ asOf: '2024-12-31', ...sme }))
    expect(r2024).toMatchObject({ operatingCents: eur(247_000), researchCreditCents: eur(224_100), innovationCreditCents: eur(60_000) })
    const r2026 = applied(researchTaxCredit({ asOf: '2026-12-31', ...sme }))
    expect(r2026.operatingCents).toBe(eur(75_000 + 160_000))
    expect(r2026.innovationCreditCents).toBe(eur(40_000))
    expect(r2026.creditCents).toBe(r2026.researchCreditCents + r2026.innovationCreditCents)
  })

  it('gives no innovation credit to a large company and handles amounts above 2^31 cents', () => {
    const big = applied(researchTaxCredit({ asOf: '2026-12-31', size: 'other', staffCents: eur(150_000_000), innovationCents: eur(200_000) }))
    expect(big.innovationCreditCents).toBe(0)
    expect(big.researchCreditCents).toBeGreaterThan(2 ** 31)
    expect(big.detailedStatement).toBe(true)
  })
})

describe('research credit claim (CGI art. 199 ter B)', () => {
  it('has no rule before 1 January 2019', () => {
    expect(researchCreditImputation({ asOf: '2018-12-31', creditCents: 1, taxDueCents: 1 }).applicable).toBe(false)
    expect(researchCreditClaimUse({ asOf: '2018-12-31', availableCents: 1, exerciceClosing: '2019-12-31', taxDueCents: 1 }).applicable).toBe(false)
    expect(researchCreditClaimRefund({ asOf: '2018-12-31', unusedCents: 1, requestOn: '2019-01-01' }).applicable).toBe(false)
  })
  it('sets the credit off against the tax, the excess becoming a claim', () => {
    expect(applied(researchCreditImputation({ asOf: '2019-01-01', creditCents: eur(50_000), taxDueCents: eur(20_000) }))).toMatchObject({ imputedCents: eur(20_000), taxLeftCents: 0, claimCents: eur(30_000) })
    expect(applied(researchCreditImputation({ asOf: '2026-12-31', creditCents: 2 ** 32, taxDueCents: 2 ** 33 })).taxLeftCents).toBe(2 ** 32)
  })
  it('uses the claim over the three following years', () => {
    const at = (exerciceClosing: string) => applied(researchCreditClaimUse({ asOf: '2024-12-31', availableCents: eur(30_000), exerciceClosing, taxDueCents: eur(10_000) }))
    expect(at('2027-12-31')).toMatchObject({ lastClosing: '2027-12-31', usable: true, usedCents: eur(10_000), remainingCents: eur(20_000) })
    expect(at('2028-01-01')).toMatchObject({ usable: false, usedCents: 0 })
  })
  it('refunds after the term, or at once for an SME', () => {
    const at = (requestOn: string, immediate?: Parameters<typeof researchCreditClaimRefund>[0]['immediate']) => applied(researchCreditClaimRefund({ asOf: '2024-12-31', unusedCents: eur(20_000), requestOn, immediate }))
    expect(at('2027-12-31')).toMatchObject({ term: '2027-12-31', refundableAtTerm: false, refundableCents: 0 })
    expect(at('2028-01-01')).toMatchObject({ refundableAtTerm: true, refundableCents: eur(20_000) })
    expect(at('2025-05-15', { kind: 'sme' })).toMatchObject({ refundableNow: true, refundableCents: eur(20_000) })
  })
})

describe('cessationDeadlines', () => {
  it('has no rule before 24 May 2019', () => {
    expect(cessationDeadlines({ event: { kind: 'closure', closedOn: '2019-05-23' } }).applicable).toBe(false)
  })
  it('gives 45 days for the notice and 60 for the return', () => {
    expect(applied(cessationDeadlines({ event: { kind: 'closure', closedOn: '2019-05-24' } }))).toMatchObject({ startsOn: '2019-05-24', noticeBy: '2019-07-08', returnBy: '2019-07-23' })
    expect(applied(cessationDeadlines({ event: { kind: 'death', diedOn: '2026-01-31' } })).heirsBy).toBe('2026-07-31')
  })
})

describe('cessationTaxation', () => {
  it('has no rule before 1 January 2020', () => {
    expect(cessationTaxation({ asOf: '2019-12-31', event: 'dissolution' }).applicable).toBe(false)
  })
  it('taxes a dissolution as a cessation, return within 60 days', () => {
    const r = applied(cessationTaxation({ asOf: '2020-01-01', event: 'dissolution' }))
    expect(r).toMatchObject({ version: 'Cgi221_2020_01_01', cessation: true, returnBy: '2020-03-01' })
    expect(applied(cessationTaxation({ asOf: '2025-06-19', event: 'dissolution' })).version).toBe('Cgi221_2025_06_19')
  })
  it('lets a transfer within the EU pay by fifths', () => {
    const r = applied(cessationTaxation({ asOf: '2026-03-10', event: 'transfer-within-eu', gainsTaxCents: 2 ** 33 + 3, payByFifths: true }))
    expect(r).toMatchObject({ paidWithinTwoMonths: true, payBy: '2026-05-10', fractions: 4 })
    expect(r.firstPaymentCents + 3 * r.yearlyFractionCents + r.lastFractionCents).toBe(2 ** 33 + 3)
  })
  it('measures a change of real activity', () => {
    const before = { turnoverCents: eur(1_000_000), headcount: 10, grossFixedAssetsCents: eur(500_000) }
    expect(applied(activityChange({ asOf: '2026-12-31', operation: 'added', before, after: { ...before, turnoverCents: eur(1_600_000) } }))).toMatchObject({ turnoverTest: true, change: true })
    expect(applied(activityChange({ asOf: '2026-12-31', operation: 'added', before, after: { ...before, turnoverCents: eur(1_500_000) } })).change).toBe(false)
    expect(activityChange({ asOf: '2019-12-31', operation: 'added', before, after: before }).applicable).toBe(false)
  })
})

describe('deferredGainsStatements and missingStatementFine', () => {
  it('has no rule before 1 January 2022', () => {
    expect(deferredGainsStatements({ asOf: '2021-12-31', deferralRegime: true, deferredGainsOnNonDepreciableAssets: true }).applicable).toBe(false)
    expect(missingStatementFine({ asOf: '2021-12-31', document: 'deferral-statement', omittedCents: 1 }).applicable).toBe(false)
  })
  it('asks for the statement and the register', () => {
    expect(applied(deferredGainsStatements({ asOf: '2022-01-01', deferralRegime: true, deferredGainsOnNonDepreciableAssets: true }))).toMatchObject({ statementRequired: true, registerRequired: true, keepRegisterUntil: null })
    expect(applied(deferredGainsStatements({ asOf: '2026-12-31', deferralRegime: false, deferredGainsOnNonDepreciableAssets: true, lastAssetLeftOn: '2026-03-01' })).keepRegisterUntil).toBe('2029-12-31')
  })
  it('fines 5 % of the sums omitted', () => {
    expect(applied(missingStatementFine({ asOf: '2026-05-20', document: 'deferral-statement', omittedCents: eur(100_000) }))).toMatchObject({ covered: true, ratePercent: 5, fineCents: eur(5_000) })
    expect(applied(missingStatementFine({ asOf: '2026-05-20', document: 'provisions-table', omittedCents: eur(100_000), reallyDeductible: true })).ratePercent).toBe(1)
    expect(applied(missingStatementFine({ asOf: '2026-05-20', document: 'register-54-septies', omittedCents: eur(100_000), firstOffence: true, repairedOn: '2027-12-31' }))).toMatchObject({ repairedInTime: true, fineCents: 0 })
    expect(applied(missingStatementFine({ asOf: '2026-05-20', document: 'register-54-septies', omittedCents: 2 ** 40 })).fineCents).toBe(Math.round(2 ** 40 / 20))
  })
  it('covers the documents of k and l only from 21 February 2026', () => {
    expect(applied(missingStatementFine({ asOf: '2026-02-20', document: 'statements-210-e-bis', omittedCents: eur(1_000) })).covered).toBe(false)
    expect(applied(missingStatementFine({ asOf: '2026-02-21', document: 'statements-210-e-bis', omittedCents: eur(1_000) })).covered).toBe(true)
  })
})
