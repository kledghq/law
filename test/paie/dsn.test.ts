import { describe, expect, it } from 'vitest'
import type { Applicable, Dated } from '../../src/api/commun/common.js'
import { contributionDueDate, dsnDeadline, earlyReturnReportDeadline, endOfContractReportDeadline, exemptOvertimeNet, socialNetAmount, workStoppageReportDeadline } from '../../src/api/paie/dsn.js'
import { familyContributionSplit, healthContributionSplit } from '../../src/api/paie/cotisations.js'
import { dialogueSocialContribution, healthCoverEmployerShare, unemploymentInsurance, unemploymentInsuranceRates } from '../../src/api/paie/autres.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}
const eur = (n: number) => Math.round(n * 100)

describe('socialNetAmount (arrêté du 25 février 2016, art. 1, II)', () => {
  it('has no montant net social before 8 February 2023', () => {
    expect(socialNetAmount({ asOf: '2023-02-07', grossCents: eur(3_000), employeeContributionsCents: eur(700) })).toEqual({ applicable: false, asOf: '2023-02-07' })
  })
  it('takes the sums due less the subrogated daily allowances and the health cover payment, less the employee contributions', () => {
    const r = applied(socialNetAmount({ asOf: '2026-12-31', grossCents: eur(3_265), subrogatedDailyAllowancesCents: eur(400), healthCoverPaymentCents: eur(15), employeeContributionsCents: eur(612.34) }))
    expect(r).toMatchObject({ version: 'Arrete201602251069231_2024_06_30', retainedCents: eur(2_850), socialNetCents: eur(2_237.66) })
    expect(r.sources[0]!.url).toContain('LEGIARTI000049854119')
    expect(applied(socialNetAmount({ asOf: '2023-02-08', grossCents: eur(3_000), employeeContributionsCents: eur(700) })).socialNetCents).toBe(eur(2_300))
  })
})

describe('exemptOvertimeNet (arrêté du 25 février 2016, art. 1, IV; CGI 154 quinquies)', () => {
  it('takes 6,8 points of CSG off the exempt hours, and none off the net taxable amount', () => {
    const r = applied(exemptOvertimeNet({ asOf: '2026-12-31', overtimeGrossCents: eur(1_000), csgBaseCents: eur(982.5), csgRateBp: 920 }))
    expect(r).toMatchObject({ csgDeductibleCents: eur(66.81), overtimeNetCents: eur(933.19), csgNotDeductedFromTaxableCents: eur(90.39) })
    expect(exemptOvertimeNet({ asOf: '2018-12-31', overtimeGrossCents: eur(200), csgBaseCents: eur(196.5), csgRateBp: 920 }).applicable).toBe(false)
  })
})

describe('contributionDueDate and dsnDeadline (CSS R243-6, R133-14)', () => {
  it('is the 5th for 50 employees or more paid within the month, the 15th otherwise', () => {
    expect(applied(contributionDueDate({ asOf: '2026-07-15', headcount: 50, paidInSameMonth: true }))).toMatchObject({ dayOfMonth: 5, dueDate: '2026-08-05' })
    expect(applied(contributionDueDate({ asOf: '2026-07-15', headcount: 49, paidInSameMonth: true }))).toMatchObject({ dayOfMonth: 15, dueDate: '2026-08-15' })
    expect(applied(contributionDueDate({ asOf: '2026-12-31', headcount: 300, paidInSameMonth: false }))).toMatchObject({ dayOfMonth: 15, dueDate: '2027-01-15' })
  })
  it('moves a deadline on a holiday or a weekend to the next working day', () => {
    expect(applied(dsnDeadline({ asOf: '2024-07-31', headcount: 10, paidInSameMonth: true }))).toMatchObject({ dueDate: '2024-08-15', deadline: '2024-08-16', postponed: true })
    expect(applied(dsnDeadline({ asOf: '2025-02-28', headcount: 10, paidInSameMonth: true }))).toMatchObject({ dueDate: '2025-03-15', deadline: '2025-03-17', postponed: true })
    const r = applied(dsnDeadline({ asOf: '2026-07-01', headcount: 60, paidInSameMonth: true }))
    expect(r).toMatchObject({ version: 'Securitesocialer13314_2026_07_01', deadline: '2026-08-05', postponed: false })
    expect(r.sources[0]!.url).toContain('LEGIARTI000054167679')
  })
  it('cites the rédactions of the décret 2026-1214, with the same deadline', () => {
    const dec = applied(dsnDeadline({ asOf: '2026-12-23', headcount: 10, paidInSameMonth: true }))
    expect(dec).toMatchObject({ version: 'Securitesocialer13314_2026_12_23', dueDate: '2027-01-15', deadline: '2027-01-15', postponed: false })
    expect(dec.sources[0]!.url).toContain('LEGIARTI000055315251')
    const july = applied(dsnDeadline({ asOf: '2027-07-01', headcount: 60, paidInSameMonth: true }))
    expect(july).toMatchObject({ version: 'Securitesocialer13314_2027_07_01', deadline: '2027-08-05', postponed: false })
    expect(july.sources[0]!.url).toContain('LEGIARTI000055315451')
  })
  it('has no rule before 2024 here', () => {
    expect(dsnDeadline({ asOf: '2023-12-31', headcount: 10, paidInSameMonth: true }).applicable).toBe(false)
  })
})

describe('healthContributionSplit and familyContributionSplit (CSS L241-2-1, L241-6-1)', () => {
  const smic2025 = { smicCents: 180_180, smicEnd2023Cents: 174_721, smicStart2025Cents: 180_180, eligibleEmployer: true }
  it('puts every pay at the reduced rate, and the complement only above the limit', () => {
    expect(applied(healthContributionSplit({ asOf: '2025-06-30', payCents: eur(3_000), baseCents: eur(3_000), ...smic2025 }))).toMatchObject({ reductionApplies: true, reducedRateBp: 700, reducedCents: eur(210), complementRateBp: 0, complementCents: 0, totalCents: eur(210) })
    expect(applied(healthContributionSplit({ asOf: '2025-06-30', payCents: eur(5_000), baseCents: eur(5_000), ...smic2025 }))).toMatchObject({ reductionApplies: false, payLimitCents: 405_405, reducedRateBp: 700, reducedCents: eur(350), complementRateBp: 600, complementCents: eur(300), totalCents: eur(650) })
    expect(applied(familyContributionSplit({ asOf: '2025-06-30', payCents: eur(5_000), baseCents: eur(5_000), ...smic2025 }))).toMatchObject({ reductionApplies: true, reducedRateBp: 345, reducedCents: eur(172.5), complementCents: 0 })
    expect(applied(familyContributionSplit({ asOf: '2025-06-30', payCents: eur(7_000), baseCents: eur(7_000), ...smic2025 }))).toMatchObject({ reductionApplies: false, reducedCents: eur(241.5), complementRateBp: 180, complementCents: eur(126), totalCents: eur(367.5) })
  })
  it('gives the complement to an employer outside L241-13, II', () => {
    expect(applied(healthContributionSplit({ asOf: '2024-06-30', payCents: eur(2_000), baseCents: eur(2_000), ...smic2025, eligibleEmployer: false }))).toMatchObject({ reductionApplies: false, reducedCents: eur(140), complementCents: eur(120) })
  })
  it('has no rule from 2026, the reductions being repealed', () => {
    expect(healthContributionSplit({ asOf: '2026-01-01', payCents: eur(3_000), baseCents: eur(3_000), ...smic2025 }).applicable).toBe(false)
    expect(familyContributionSplit({ asOf: '2026-01-01', payCents: eur(3_000), baseCents: eur(3_000), ...smic2025 }).applicable).toBe(false)
  })
})

describe('unemploymentInsuranceRates', () => {
  it('gives the rates up to four ceilings in basis points', () => {
    expect(applied(unemploymentInsuranceRates({ asOf: '2025-04-30' }))).toMatchObject({ employerRateBp: 405, employeeRateBp: 0, agsRateBp: 25, ceilingMultiple: 4 })
    expect(applied(unemploymentInsuranceRates({ asOf: '2026-06-30' }))).toMatchObject({ employerRateBp: 400, employeeRateBp: 0, agsRateBp: 25 })
    expect(applied(unemploymentInsuranceRates({ asOf: '2024-06-30' })).agsRateBp).toBe(20)
    expect(applied(unemploymentInsuranceRates({ asOf: '2023-12-31' })).agsRateBp).toBe(15)
    expect(unemploymentInsuranceRates({ asOf: '2018-12-31' }).applicable).toBe(false)
  })
  it('adds the rates to unemploymentInsurance', () => {
    expect(applied(unemploymentInsurance({ asOf: '2026-06-30', grossCents: eur(3_000) }))).toMatchObject({ employerRateBp: 400, employeeRateBp: 0, agsRateBp: 25, employerCents: eur(120) })
  })
})

describe('dialogueSocialContribution (C. trav. D2135-34)', () => {
  it('is 0,016 % of the pay', () => {
    const r = applied(dialogueSocialContribution({ asOf: '2026-12-31', baseCents: eur(2_500) }))
    expect(r).toMatchObject({ rateBp: 1.6, contributionCents: 40 })
    expect(r.sources[1]!.url).toContain('LEGIARTI000051179031')
    expect(applied(dialogueSocialContribution({ asOf: '2020-01-31', baseCents: eur(3_000) })).sources[1]!.label).toContain('L2135-10')
    expect(dialogueSocialContribution({ asOf: '2014-12-31', baseCents: eur(3_000) }).applicable).toBe(false)
  })
})

describe('healthCoverEmployerShare (CSS L911-7, III)', () => {
  it('requires the employer to finance at least half', () => {
    expect(applied(healthCoverEmployerShare({ asOf: '2026-12-31', totalCents: eur(100), employerCents: eur(50) }))).toMatchObject({ minimumShareBp: 5_000, minimumEmployerCents: eur(50), compliant: true })
    expect(applied(healthCoverEmployerShare({ asOf: '2026-12-31', totalCents: eur(100), employerCents: eur(49.99) })).compliant).toBe(false)
    expect(healthCoverEmployerShare({ asOf: '2015-12-31', totalCents: eur(100), employerCents: 0 }).applicable).toBe(false)
  })
})

describe('event DSN deadlines (CSS R133-14, II; arrêté du 2 juillet 2013)', () => {
  const small = { headcount: 10, paidInSameMonth: true }

  it('work stoppage: 5 jours ouvrés when the employer is not subrogated', () => {
    const r = applied(workStoppageReportDeadline({ knownOn: '2026-12-14', employerSubrogated: false, ...small }))
    expect(r).toMatchObject({ shortDeadline: true, workingDays: 5, deadline: '2026-12-21', monthlyDsnDeadline: '2027-01-15', previousMonthDsnDeadline: null })
    expect(r.sources.map((s) => s.url).join(' ')).toContain('LEGIARTI000027684779')
    // 25 December is a public holiday; 1 and 8 May too.
    expect(applied(workStoppageReportDeadline({ knownOn: '2026-12-22', employerSubrogated: false, ...small })).deadline).toBe('2026-12-30')
    expect(applied(workStoppageReportDeadline({ knownOn: '2025-04-30', employerSubrogated: false, ...small })).deadline).toBe('2025-05-09')
  })

  it('work stoppage: with the monthly DSN when subrogated or without deduction', () => {
    expect(applied(workStoppageReportDeadline({ knownOn: '2026-03-10', employerSubrogated: true, ...small }))).toMatchObject({ shortDeadline: false, workingDays: null, deadline: '2026-04-15' })
    expect(applied(workStoppageReportDeadline({ knownOn: '2026-03-10', employerSubrogated: false, salaryWithheldInStartMonth: false, ...small }))).toMatchObject({ shortDeadline: false, deadline: '2026-04-15' })
  })

  it('brings the previous monthly DSN forward (R133-14, I, second paragraph)', () => {
    expect(applied(workStoppageReportDeadline({ knownOn: '2026-03-02', employerSubrogated: false, ...small })).previousMonthDsnDeadline).toBe('2026-03-09')
    expect(applied(workStoppageReportDeadline({ knownOn: '2026-03-02', employerSubrogated: false, headcount: 60, paidInSameMonth: true })).previousMonthDsnDeadline).toBe('2026-03-05')
    expect(applied(workStoppageReportDeadline({ knownOn: '2026-03-10', employerSubrogated: false, ...small })).previousMonthDsnDeadline).toBeNull()
  })

  it('early return: reported only before the expected end', () => {
    const early = applied(earlyReturnReportDeadline({ returnedOn: '2026-12-14', expectedEndOn: '2026-12-18', employerSubrogated: false, ...small }))
    expect(early.early).toBe(true)
    expect(early.report).toMatchObject({ shortDeadline: true, deadline: '2026-12-21' })
    const onTime = applied(earlyReturnReportDeadline({ returnedOn: '2026-12-19', expectedEndOn: '2026-12-18', employerSubrogated: false, ...small }))
    expect(onTime).toMatchObject({ early: false, report: null })
  })

  it('end of contract: 5 jours ouvrés, temporary work with the monthly DSN', () => {
    const r = applied(endOfContractReportDeadline({ endedOn: '2026-12-14', ...small }))
    expect(r).toMatchObject({ shortDeadline: true, deadline: '2026-12-21' })
    expect(r.sources.map((s) => s.url).join(' ')).toContain('LEGIARTI000049816309')
    expect(applied(endOfContractReportDeadline({ endedOn: '2026-12-14', temporaryOrUsageContract: true, ...small }))).toMatchObject({ shortDeadline: false, deadline: '2027-01-15' })
    expect(applied(endOfContractReportDeadline({ endedOn: '2026-12-14', temporaryOrUsageContract: true, employeeAskedShortDeadline: true, ...small })).deadline).toBe('2026-12-21')
  })

  it('no rule before 2024', () => {
    expect(endOfContractReportDeadline({ endedOn: '2023-12-01', ...small }).applicable).toBe(false)
  })
})
