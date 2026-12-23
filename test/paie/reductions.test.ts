import { describe, expect, it } from 'vitest'
import type { Applicable, Dated } from '../../src/api/commun/common.js'
import {
  apprenticeExemption,
  generalReduction,
  generalReductionAllocation,
  generalReductionSplit,
  generalReductionLimit,
  generalReductionMaximum,
  generalReductionMinimumWage,
  generalReductionMonthly,
  generalReductionRegularisation,
  homeHelpExemptionConditions,
  overtimeEligiblePay,
  overtimeEmployeeReduction,
  overtimeEmployeeReductionRate,
  overtimeEmployerDeduction,
  overtimeTaxExemption,
} from '../../src/api/paie/reductions.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}

const SMIC_2024 = 2_120_300 // 11,65 € × 1 820
const SMIC_2026 = 2_187_640 // 12,02 € × 1 820

describe('generalReductionMaximum', () => {
  it('gives T by FNAL rate and period of employment', () => {
    expect(applied(generalReductionMaximum({ asOf: '2019-09-30', fnal: 'reduced' })).maximum).toBe(0.2809)
    expect(applied(generalReductionMaximum({ asOf: '2019-10-01', fnal: 'full' })).maximum).toBe(0.3254)
    expect(applied(generalReductionMaximum({ asOf: '2024-06-30', fnal: 'reduced' })).maximum).toBe(0.3194)
    expect(applied(generalReductionMaximum({ asOf: '2025-04-30', fnal: 'full' })).maximum).toBe(0.3234)
    expect(applied(generalReductionMaximum({ asOf: '2025-05-01', fnal: 'full' })).maximum).toBe(0.3233)
  })
  it('gives Tmin and Tdelta from 2026', () => {
    expect(applied(generalReductionMaximum({ asOf: '2026-01-01', fnal: 'reduced' }))).toMatchObject({ tMin: 0.02, tDelta: 0.3781, maximum: 0.3981, version: 'Securitesocialed2417_2026_01_01' })
    expect(applied(generalReductionMaximum({ asOf: '2026-12-12', fnal: 'full' })).maximum).toBe(0.4021)
  })
  it('has no rule before 2019', () => {
    expect(generalReductionMaximum({ asOf: '2018-12-31', fnal: 'reduced' }).applicable).toBe(false)
  })
  it('rejects a malformed day', () => {
    expect(() => generalReductionMaximum({ asOf: '2026-02-30', fnal: 'reduced' })).toThrow(RangeError)
  })
})

describe('generalReductionMinimumWage', () => {
  const base = { asOf: '2026-12-12', hourlySmicCents: 1_202 }
  it('is 1 820 hours a year, a twelfth a month', () => {
    expect(applied(generalReductionMinimumWage({ ...base, period: 'year' })).minimumWageCents).toBe(SMIC_2026)
    expect(applied(generalReductionMinimumWage({ ...base, period: 'month' })).minimumWageCents).toBe(182_303)
  })
  it('prorates part time and adds complementary hours', () => {
    expect(applied(generalReductionMinimumWage({ ...base, period: 'year', workingTimeShare: 0.8, overtimeHours: 10 })).minimumWageCents).toBe(1_762_132)
  })
  it('prorates a day agreement under 218 days and an absence', () => {
    expect(applied(generalReductionMinimumWage({ ...base, period: 'year', dayAgreementDays: 200 })).minimumWageCents).toBe(2_007_009)
    expect(applied(generalReductionMinimumWage({ ...base, period: 'month', absence: { payDueCents: 100_000, payWithoutAbsenceCents: 200_000 } })).minimumWageCents).toBe(91_152)
  })
})

describe('generalReduction', () => {
  it('is T times the pay at the SMIC until 2025', () => {
    expect(applied(generalReduction({ asOf: '2024-06-30', fnal: 'reduced', minimumWageCents: SMIC_2024, remunerationCents: SMIC_2024 }))).toMatchObject({
      smicMultiple: 1.6,
      eligible: true,
      coefficient: 0.3194,
      amountCents: 677_224,
      version: 'Securitesocialel24113_2021_01_01',
    })
  })
  it('is nil from 1,6 SMIC until 2025', () => {
    expect(applied(generalReduction({ asOf: '2024-06-30', fnal: 'reduced', minimumWageCents: SMIC_2024, remunerationCents: 2 * SMIC_2024 }))).toMatchObject({ eligible: false, coefficient: 0, amountCents: 0 })
  })
  it('follows the 2026 formula up to 3 SMIC', () => {
    expect(applied(generalReduction({ asOf: '2026-12-12', fnal: 'reduced', minimumWageCents: SMIC_2026, remunerationCents: SMIC_2026 }))).toMatchObject({ smicMultiple: 3, coefficient: 0.3981, amountCents: 870_899 })
    const twice = applied(generalReduction({ asOf: '2026-12-12', fnal: 'reduced', minimumWageCents: SMIC_2026, remunerationCents: 2 * SMIC_2026 }))
    expect(twice.eligible).toBe(true)
    expect(twice.coefficient).toBeGreaterThan(0.02)
    expect(applied(generalReduction({ asOf: '2026-12-12', fnal: 'reduced', minimumWageCents: SMIC_2026, remunerationCents: 3 * SMIC_2026 })).amountCents).toBe(0)
  })
  it('applies the factors of article D241-10', () => {
    const at = { asOf: '2024-06-30', fnal: 'reduced' as const, minimumWageCents: SMIC_2024 }
    expect(applied(generalReduction({ ...at, remunerationCents: SMIC_2024, category: 'temporary_work' })).coefficient).toBe(0.3513)
    expect(applied(generalReduction({ ...at, remunerationCents: SMIC_2024, category: 'paid_leave_fund' }))).toMatchObject({ coefficient: 0.3549, amountCents: 752_494 })
    expect(applied(generalReduction({ ...at, remunerationCents: 2_756_390, category: 'equivalence_45' })).coefficient).toBe(0.31)
    expect(applied(generalReduction({ ...at, remunerationCents: 2_756_390, category: 'equivalence_40', equivalentDurationShare: 0.95 })).coefficient).toBe(0.179)
    expect(applied(generalReduction({ asOf: '2026-12-12', fnal: 'reduced', minimumWageCents: SMIC_2026, remunerationCents: 3_281_460, category: 'temporary_work' })).coefficient).toBe(0.1457)
  })
  it('handles amounts above 2^31 cents', () => {
    expect(applied(generalReduction({ asOf: '2026-12-12', fnal: 'reduced', minimumWageCents: 2_500_000_000, remunerationCents: 3_000_000_000, category: 'temporary_work' }))).toMatchObject({ coefficient: 0.2734, amountCents: 820_200_000 })
  })
  it('has no rule before 2019', () => {
    expect(generalReduction({ asOf: '2018-12-31', fnal: 'reduced', minimumWageCents: 1, remunerationCents: 1 }).applicable).toBe(false)
  })
})

describe('generalReductionMonthly and regularisation', () => {
  it('computes the month with the same formula', () => {
    expect(applied(generalReductionMonthly({ asOf: '2026-12-12', fnal: 'reduced', minimumWageCents: 182_303, remunerationCents: 182_303 }))).toMatchObject({ coefficient: 0.3981, amountCents: 72_575 })
  })
  it('gives the difference to apply or to pay back', () => {
    expect(applied(generalReductionRegularisation({ asOf: '2026-12-31', computedCents: 100_000, appliedCents: 120_000 })).differenceCents).toBe(-20_000)
    expect(applied(generalReductionRegularisation({ asOf: '2026-12-31', computedCents: 120_000, appliedCents: 100_000 })).differenceCents).toBe(20_000)
  })
})

describe('generalReductionLimit', () => {
  it('bounds the reduction by the contributions in its scope', () => {
    expect(applied(generalReductionLimit({ asOf: '2026-12-12', reductionCents: 870_899, contributionsInScopeCents: 860_000, employerContributionsDueCents: 950_000 })).reductionCents).toBe(860_000)
  })
  it('raises the limit by factor b, within the employer contributions since 2023', () => {
    const input = { reductionCents: 752_494, contributionsInScopeCents: 677_224, factorB: 100 / 90, employerContributionsDueCents: 740_000 }
    expect(applied(generalReductionLimit({ asOf: '2020-12-31', ...input })).limitCents).toBe(752_471)
    expect(applied(generalReductionLimit({ asOf: '2024-12-31', ...input })).limitCents).toBe(740_000)
  })
  it('keeps only the employer contributions with a reduced unemployment rate', () => {
    expect(applied(generalReductionLimit({ asOf: '2026-12-12', reductionCents: 870_899, contributionsInScopeCents: 860_000, employerContributionsDueCents: 950_000, reducedUnemploymentRate: true })).reductionCents).toBe(870_899)
  })
})

describe('generalReductionAllocation', () => {
  it('splits the whole reduction', () => {
    const r = applied(generalReductionAllocation({ asOf: '2026-12-12', reductionCents: 870_899, urssafRatesSum: 0.338, maximum: 0.3981 }))
    expect(r.urssafCents + r.supplementaryPensionCents).toBe(870_899)
    expect(r.urssafCents).toBeGreaterThan(r.supplementaryPensionCents)
  })
})

describe('overtime, employee side', () => {
  it('caps the rate at 11,31 %', () => {
    expect(applied(overtimeEmployeeReductionRate({ asOf: '2026-12-12', oldAgeRatesSum: 0.1131 })).rate).toBe(0.1131)
    expect(applied(overtimeEmployeeReductionRate({ asOf: '2026-12-12', oldAgeRatesSum: 0.125 }))).toMatchObject({ maximumRate: 0.1131, rate: 0.1131 })
    expect(applied(overtimeEmployeeReductionRate({ asOf: '2026-12-12', oldAgeRatesSum: 0.1 })).rate).toBe(0.1)
    expect(overtimeEmployeeReductionRate({ asOf: '2018-12-31', oldAgeRatesSum: 0.1131 }).applicable).toBe(false)
  })
  it('retains the increase within the conventional or legal rate', () => {
    expect(applied(overtimeEligiblePay({ asOf: '2026-12-12', basePayCents: 15_000, increaseRate: 0.4, increaseRateLimit: 0.25 }))).toMatchObject({ increaseCents: 3_750, payCents: 18_750 })
  })
  it('reduces by the rate, within the contributions due', () => {
    const input = { asOf: '2026-12-12', overtimePayCents: 18_750, oldAgeRatesSum: 0.1131 }
    expect(applied(overtimeEmployeeReduction({ ...input, contributionsOnOvertimeCents: 4_000, oldAgeContributionsDueCents: 30_000 })).amountCents).toBe(2_121)
    expect(applied(overtimeEmployeeReduction({ ...input, contributionsOnOvertimeCents: 4_000, oldAgeContributionsDueCents: 1_500 })).amountCents).toBe(1_500)
    expect(applied(overtimeEmployeeReduction({ ...input, contributionsOnOvertimeCents: 0, oldAgeContributionsDueCents: 0 })).amountCents).toBe(0)
  })
  it('handles amounts above 2^31 cents', () => {
    expect(applied(overtimeEmployeeReduction({ asOf: '2026-12-12', overtimePayCents: 3_000_000_000, oldAgeRatesSum: 0.1131, contributionsOnOvertimeCents: 600_000_000, oldAgeContributionsDueCents: 600_000_000 })).amountCents).toBe(339_300_000)
  })
})

describe('overtimeEmployerDeduction', () => {
  const ten = { overtimeHours: 10, contributionsDueCents: 50_000 }
  it('is 1,50 € an hour under 20 employees', () => {
    expect(applied(overtimeEmployerDeduction({ asOf: '2026-12-12', headcount: 19, ...ten }))).toMatchObject({ article: 'L241-18', eligible: true, perHourCents: 150, deductionCents: 1_500 })
  })
  it('is 0,50 € an hour from 20 employees', () => {
    expect(applied(overtimeEmployerDeduction({ asOf: '2026-12-12', headcount: 20, ...ten }))).toMatchObject({ article: 'L241-18-1', eligible: true, perHourCents: 50, deductionCents: 500 })
    expect(applied(overtimeEmployerDeduction({ asOf: '2023-06-30', headcount: 249, ...ten })).deductionCents).toBe(500)
  })
  it('stops at 250 employees for periods before 2026 only', () => {
    expect(applied(overtimeEmployerDeduction({ asOf: '2025-12-31', headcount: 250, ...ten }))).toMatchObject({ eligible: false, deductionCents: 0 })
    expect(applied(overtimeEmployerDeduction({ asOf: '2026-01-01', headcount: 250, ...ten })).deductionCents).toBe(500)
  })
  it('has no rule from 20 employees before 25 December 2022', () => {
    expect(overtimeEmployerDeduction({ asOf: '2022-12-24', headcount: 50, ...ten }).applicable).toBe(false)
  })
  it('keeps the 1,50 € after the threshold in 2019 only', () => {
    expect(applied(overtimeEmployerDeduction({ asOf: '2019-12-31', headcount: 22, keptAfterThreshold: true, ...ten }))).toMatchObject({ article: 'L241-18', deductionCents: 1_500 })
    expect(applied(overtimeEmployerDeduction({ asOf: '2023-06-30', headcount: 22, keptAfterThreshold: true, ...ten }))).toMatchObject({ article: 'L241-18-1', deductionCents: 500 })
  })
  it('counts seven hours a rest day and stays within the contributions due', () => {
    expect(applied(overtimeEmployerDeduction({ asOf: '2026-12-12', headcount: 5, overtimeHours: 0, restDaysGivenUp: 2, contributionsDueCents: 50_000 })).deductionCents).toBe(2_100)
    expect(applied(overtimeEmployerDeduction({ asOf: '2026-12-12', headcount: 5, overtimeHours: 10, contributionsDueCents: 900 }))).toMatchObject({ computedCents: 1_500, deductionCents: 900 })
  })
  it('handles amounts above 2^31 cents', () => {
    expect(applied(overtimeEmployerDeduction({ asOf: '2026-12-12', headcount: 19, overtimeHours: 20_000_000, contributionsDueCents: 8_589_934_592 })).deductionCents).toBe(3_000_000_000)
  })
})

describe('overtimeTaxExemption', () => {
  it('is limited to 5 000 € for 2019', () => {
    expect(applied(overtimeTaxExemption({ asOf: '2019-12-31', overtimePayCents: 600_000 }))).toMatchObject({ limitCents: 500_000, exemptCents: 500_000, taxableCents: 100_000 })
  })
  it('goes to 7 500 € with the hours of the health emergency', () => {
    expect(applied(overtimeTaxExemption({ asOf: '2020-12-31', overtimePayCents: 800_000 })).exemptCents).toBe(500_000)
    expect(applied(overtimeTaxExemption({ asOf: '2020-12-31', overtimePayCents: 300_000, healthEmergencyOvertimePayCents: 600_000 }))).toMatchObject({ limitCents: 750_000, exemptCents: 750_000, taxableCents: 150_000 })
    expect(applied(overtimeTaxExemption({ asOf: '2021-05-31', overtimePayCents: 600_000, healthEmergencyOvertimePayCents: 100_000 })).exemptCents).toBe(600_000)
  })
  it('is limited to 7 500 € for hours from 1 January 2022', () => {
    expect(applied(overtimeTaxExemption({ asOf: '2022-01-01', overtimePayCents: 800_000 })).exemptCents).toBe(750_000)
    expect(applied(overtimeTaxExemption({ asOf: '2026-12-12', overtimePayCents: 8_589_934_592 })).taxableCents).toBe(8_589_184_592)
  })
  it('has no rule before 2019', () => {
    expect(overtimeTaxExemption({ asOf: '2018-12-31', overtimePayCents: 1 }).applicable).toBe(false)
  })
})

describe('apprenticeExemption', () => {
  const smic = 180_180
  it('exempts up to 79 % of the SMIC for contracts before March 2025', () => {
    expect(applied(apprenticeExemption({ asOf: '2026-12-12', contractDate: '2024-09-01', remunerationCents: 160_000, monthlyMinimumWageCents: smic }))).toMatchObject({ smicShare: 0.79, ceilingCents: 142_342, exemptCents: 142_342, subjectCents: 17_658 })
    expect(applied(apprenticeExemption({ asOf: '2025-04-30', contractDate: '2025-02-28', remunerationCents: 95_495, monthlyMinimumWageCents: smic })).subjectCents).toBe(0)
  })
  it('exempts up to 50 % for contracts from 1 March 2025', () => {
    expect(applied(apprenticeExemption({ asOf: '2025-03-15', contractDate: '2025-03-01', remunerationCents: 95_495, monthlyMinimumWageCents: smic }))).toMatchObject({ smicShare: 0.5, ceilingCents: 90_090, exemptCents: 90_090, subjectCents: 5_405 })
  })
  it('handles amounts above 2^31 cents', () => {
    expect(applied(apprenticeExemption({ asOf: '2026-12-12', contractDate: '2025-09-01', remunerationCents: 8_589_934_592, monthlyMinimumWageCents: 182_303 }))).toMatchObject({ exemptCents: 91_152, subjectCents: 8_589_843_440 })
  })
})

describe('homeHelpExemptionConditions', () => {
  it('requires 70 years, 80 from 11 April 2026', () => {
    expect(applied(homeHelpExemptionConditions({ asOf: '2026-04-10', age: 75, hourlySmicCents: 1_202 }))).toMatchObject({ requiredAge: 70, ageConditionMet: true })
    expect(applied(homeHelpExemptionConditions({ asOf: '2026-04-11', age: 75, hourlySmicCents: 1_202 }))).toMatchObject({ requiredAge: 80, ageConditionMet: false, monthlyCeilingCents: 78_130 })
  })
})

describe('generalReductionSplit', () => {
  it('splits with the AGIRC-ARRCO rate of the day (pension and CEG of tranche 1, 6,01 %)', () => {
    const max = applied(generalReductionMaximum({ asOf: '2026-03-31', fnal: 'reduced' })).maximum
    const r = applied(generalReductionSplit({ asOf: '2026-03-31', reductionCents: 42_975, fnal: 'reduced' }))
    expect(r.supplementaryPensionRate).toBe(0.0601)
    expect(r.maximum).toBe(max)
    expect(r.urssafRatesSum).toBeCloseTo(max - 0.0601, 6)
    expect(r.urssafCents + r.supplementaryPensionCents).toBe(42_975)
    const direct = applied(generalReductionAllocation({ asOf: '2026-03-31', reductionCents: 42_975, urssafRatesSum: r.urssafRatesSum, maximum: max }))
    expect(r.urssafCents).toBe(direct.urssafCents)
    expect(r.sources.some((s) => s.label.includes('AGIRC-ARRCO'))).toBe(true)
  })
  it('keeps amounts above 2^31 cents exact', () => {
    const r = applied(generalReductionSplit({ asOf: '2026-03-31', reductionCents: 2 ** 33, fnal: 'full' }))
    expect(r.urssafCents + r.supplementaryPensionCents).toBe(2 ** 33)
  })
  it('has no rule before the AGIRC-ARRCO rates held (2019)', () => {
    expect(generalReductionSplit({ asOf: '2018-12-31', reductionCents: 1_000, fnal: 'reduced' }).applicable).toBe(false)
  })
})
