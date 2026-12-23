import { describe, expect, it } from 'vitest'
import type { Applicable, Dated } from '../../src/api/commun/common.js'
import {
  apprenticeMinimumPay,
  attachableWages,
  compensatoryRest,
  complementaryHoursFloor,
  complementaryHoursPremium,
  conventionalTerminationDates,
  conventionalTerminationFloor,
  dismissalIndemnity,
  dismissalIndemnityEntitlement,
  dismissalReferenceSalary,
  fixedTermEndIndemnity,
  legalWorkingTime,
  minimumWageHourlyPay,
  minimumWageTopUp,
  monthlyPay,
  overtimeAgreementFloors,
  overtimePremium,
  overtimeQuota,
  overtimeQuotaUsage,
  paidLeaveAccrual,
  paidLeaveIndemnity,
  periodOvertime,
  professionalisationMinimumPay,
  temporaryWorkEndIndemnity,
  trainingReportDeadline,
  weeklyOvertime,
  youngWorkerMinimumWage,
} from '../../src/api/paie/travail.js'

const TODAY = '2026-12-12'
const LEGIFRANCE = 'https://www.legifrance.gouv.fr/codes/article_lc/'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}

describe('working time', () => {
  it('is 35 hours a week, 151.67 a month, 1 607 a year', () => {
    const r = applied(legalWorkingTime({ asOf: TODAY }))
    expect(r.weeklyHours).toBe(35)
    expect(r.monthlyHours).toBeCloseTo(151.6667, 4)
    expect(r.annualHours).toBe(1607)
    expect(r.sources[0].url).toBe(`${LEGIFRANCE}LEGIARTI000033020376`)
  })
  it('has no rule before the 2016 wording', () => {
    expect(legalWorkingTime({ asOf: '2016-08-09' }).applicable).toBe(false)
  })
  it('gives the monthly SMIC published by decree from the hourly SMIC', () => {
    expect(applied(monthlyPay({ asOf: '2025-06-30', hourlyRateCents: 1_188 })).monthlyCents).toBe(180_180)
    expect(applied(monthlyPay({ asOf: '2024-06-30', hourlyRateCents: 1_165 })).monthlyCents).toBe(176_692)
    expect(applied(monthlyPay({ asOf: TODAY, hourlyRateCents: 30_000_000 })).monthlyCents).toBe(4_550_000_000)
  })
})

describe('overtime', () => {
  it('counts weekly hours beyond 35 or the equivalent duration', () => {
    expect(applied(weeklyOvertime({ asOf: TODAY, hoursWorked: 39 }))).toMatchObject({ thresholdHours: 35, overtimeHours: 4 })
    expect(applied(weeklyOvertime({ asOf: TODAY, hoursWorked: 35 })).overtimeHours).toBe(0)
    expect(applied(weeklyOvertime({ asOf: TODAY, hoursWorked: 41.5, equivalentHours: 39 })).overtimeHours).toBe(2.5)
  })
  it('counts hours beyond 1 607 over a year, or a 35-hour average over weeks', () => {
    expect(applied(periodOvertime({ asOf: TODAY, hoursWorked: 1_650, period: 'year' }))).toMatchObject({ thresholdHours: 1607, overtimeHours: 43 })
    expect(applied(periodOvertime({ asOf: TODAY, hoursWorked: 146, period: { weeks: 4 } }))).toMatchObject({ thresholdHours: 140, overtimeHours: 6 })
  })
  it('pays 25 % on the first eight hours and 50 % after', () => {
    expect(applied(overtimePremium({ asOf: TODAY, overtimeHours: 4, hourlyRateCents: 1_202 }))).toMatchObject({ hoursAt25: 4, hoursAt50: 0, basePayCents: 4_808, premiumCents: 1_202, totalCents: 6_010 })
    expect(applied(overtimePremium({ asOf: TODAY, overtimeHours: 8, hourlyRateCents: 2_000 }))).toMatchObject({ hoursAt50: 0, premiumCents: 4_000 })
    expect(applied(overtimePremium({ asOf: TODAY, overtimeHours: 10, hourlyRateCents: 2_000 }))).toMatchObject({ hoursAt25: 8, hoursAt50: 2, premiumCents: 6_000, totalCents: 26_000 })
  })
  it('handles amounts above 2^31 cents', () => {
    expect(applied(overtimePremium({ asOf: TODAY, overtimeHours: 10, hourlyRateCents: 2 ** 31 })).premiumCents).toBe(3 * 2 ** 31)
  })
  it('checks the floors of an agreement, by version', () => {
    const r = applied(overtimeAgreementFloors({ asOf: '2019-06-30', agreedPremiumRate: 0.1, headcount: 20 }))
    expect(r).toMatchObject({ minimumPremiumRate: 0.1, premiumRateCompliant: true, minimumRestRate: 0.5, version: 'Travaill312133_2018_01_01' })
    expect(r.sources[0].url).toBe(`${LEGIFRANCE}LEGIARTI000035653042`)
    const now = applied(overtimeAgreementFloors({ asOf: TODAY, agreedPremiumRate: 0.09, headcount: 21 }))
    expect(now).toMatchObject({ premiumRateCompliant: false, minimumRestRate: 1 })
    expect(now.sources[0].url).toBe(`${LEGIFRANCE}LEGIARTI000038610166`)
  })
  it('gives the 220-hour quota, its use and the rest above it', () => {
    expect(applied(overtimeQuota({ asOf: TODAY }))).toMatchObject({ applies: true, hours: 220 })
    expect(applied(overtimeQuota({ asOf: TODAY, annualHoursForfait: true })).applies).toBe(false)
    expect(applied(overtimeQuotaUsage({ asOf: TODAY, overtimeHours: 250, replacedByRestHours: 10, urgentWorkHours: 5, quotaHours: 220 }))).toMatchObject({ countedHours: 235, hoursAboveQuota: 15 })
    expect(applied(compensatoryRest({ asOf: TODAY, hoursAboveQuota: 15, headcount: 20 }))).toMatchObject({ rate: 0.5, restHours: 7.5 })
    const rest = applied(compensatoryRest({ asOf: '2019-06-30', hoursAboveQuota: 15, headcount: 21 }))
    expect(rest.restHours).toBe(15)
    expect(rest.sources[0].url).toBe(`${LEGIFRANCE}LEGIARTI000033020334`)
  })
  it('refuses negative hours', () => {
    expect(() => weeklyOvertime({ asOf: TODAY, hoursWorked: -1 })).toThrow(RangeError)
  })
})

describe('part time', () => {
  it('pays 10 % up to a tenth of the contract and 25 % up to a third', () => {
    expect(applied(complementaryHoursPremium({ asOf: TODAY, contractHours: 20, complementaryHours: 2, hourlyRateCents: 1_500 }))).toMatchObject({ hoursAt10: 2, hoursAt25: 0, premiumCents: 300 })
    const r = applied(complementaryHoursPremium({ asOf: TODAY, contractHours: 24, complementaryHours: 10, hourlyRateCents: 2_000 }))
    expect(r.hoursAt10).toBeCloseTo(2.4)
    expect(r.hoursAt25).toBeCloseTo(5.6)
    expect(r.hoursAboveThird).toBe(2)
    expect(r.premiumCents).toBe(3_280)
  })
  it('checks the 10 % floor of an agreement', () => {
    expect(applied(complementaryHoursFloor({ asOf: TODAY, agreedRate: 0.1 })).compliant).toBe(true)
    expect(applied(complementaryHoursFloor({ asOf: TODAY, agreedRate: 0.08 })).compliant).toBe(false)
  })
})

describe('SMIC', () => {
  it('abates 20 % before 17 and 10 % at 17, not with six months of practice', () => {
    expect(applied(youngWorkerMinimumWage({ asOf: TODAY, age: 16, sixMonthsPractice: false, smicCents: 1_202 }))).toMatchObject({ abatementRate: 0.2, minimumCents: 962 })
    expect(applied(youngWorkerMinimumWage({ asOf: TODAY, age: 17, sixMonthsPractice: false, smicCents: 1_202 }))).toMatchObject({ abatementRate: 0.1, minimumCents: 1_082 })
    expect(applied(youngWorkerMinimumWage({ asOf: TODAY, age: 16, sixMonthsPractice: true, smicCents: 1_202 })).minimumCents).toBe(1_202)
    expect(applied(youngWorkerMinimumWage({ asOf: TODAY, age: 18, sixMonthsPractice: false, smicCents: 1_202 })).minimumCents).toBe(1_202)
  })
  it('compares the hourly pay without refunds, overtime premiums and transport', () => {
    expect(applied(minimumWageHourlyPay({ asOf: TODAY, payCents: 200_000, expenseRefundsCents: 5_000, overtimePremiumsCents: 3_000, transportBonusCents: 2_000, hoursWorked: 160 }))).toMatchObject({ retainedCents: 190_000, hourlyCents: 1_188 })
    expect(() => minimumWageHourlyPay({ asOf: TODAY, payCents: 200_000, hoursWorked: 0 })).toThrow(RangeError)
  })
  it('tops up to the SMIC from 18', () => {
    expect(applied(minimumWageTopUp({ asOf: TODAY, age: 30, hourlyPayCents: 1_188, smicHourlyCents: 1_202, hoursWorked: 151.67 }))).toMatchObject({ concerned: true, hourlyTopUpCents: 14, topUpCents: 2_123 })
    expect(applied(minimumWageTopUp({ asOf: TODAY, age: 18, hourlyPayCents: 1_202, smicHourlyCents: 1_202, hoursWorked: 151.67 })).topUpCents).toBe(0)
    expect(applied(minimumWageTopUp({ asOf: TODAY, age: 17, hourlyPayCents: 1_000, smicHourlyCents: 1_202, hoursWorked: 100 }))).toMatchObject({ concerned: false, topUpCents: 0 })
  })
})

describe('apprentices and professionalisation', () => {
  it('pays an apprentice a share of the SMIC by age and year', () => {
    const rates: [number, number, number][] = [
      [15, 1, 0.27], [16, 1, 0.27], [17, 2, 0.39], [17, 3, 0.55],
      [18, 1, 0.43], [19, 2, 0.51], [20, 3, 0.67],
      [21, 1, 0.53], [23, 2, 0.61], [25, 3, 0.78],
      [26, 1, 1], [40, 3, 1],
    ]
    for (const [age, contractYear, rate] of rates) expect(applied(apprenticeMinimumPay({ asOf: TODAY, age, contractYear, smicCents: 100_000 })).rate).toBe(rate)
    expect(applied(apprenticeMinimumPay({ asOf: TODAY, age: 16, contractYear: 1, smicCents: 182_303, conventionalMinimumCents: 200_000 }))).toMatchObject({ baseCents: 182_303, minimumCents: 49_222 })
    expect(applied(apprenticeMinimumPay({ asOf: TODAY, age: 21, contractYear: 1, smicCents: 182_303, conventionalMinimumCents: 200_000 }))).toMatchObject({ baseCents: 200_000, minimumCents: 106_000 })
  })
  it('has no apprentice rule before 2019 and refuses a fourth year', () => {
    expect(apprenticeMinimumPay({ asOf: '2018-12-31', age: 18, contractYear: 1, smicCents: 100_000 }).applicable).toBe(false)
    expect(() => apprenticeMinimumPay({ asOf: TODAY, age: 18, contractYear: 4, smicCents: 100_000 })).toThrow(RangeError)
  })
  it('pays a professionalisation contract 55, 65, 70 or 80 % of the SMIC', () => {
    const pay = (age: number, vocationalBaccalaureate: boolean) => applied(professionalisationMinimumPay({ asOf: TODAY, age, vocationalBaccalaureate, smicCents: 100_000 })).minimumCents
    expect([pay(20, false), pay(20, true), pay(21, false), pay(25, true)]).toEqual([55_000, 65_000, 70_000, 80_000])
    expect(applied(professionalisationMinimumPay({ asOf: TODAY, age: 20, vocationalBaccalaureate: false, smicCents: 182_303 })).minimumCents).toBe(100_267)
    expect(() => professionalisationMinimumPay({ asOf: TODAY, age: 26, vocationalBaccalaureate: false, smicCents: 100_000 })).toThrow(RangeError)
  })
})

describe('paid leave', () => {
  it('earns 2.5 days a month, 30 at most', () => {
    expect(applied(paidLeaveAccrual({ asOf: TODAY, monthsWorked: 7 })).days).toBe(17.5)
    expect(applied(paidLeaveAccrual({ asOf: TODAY, monthsWorked: 12 })).days).toBe(30)
  })
  it('earns 2 days a month of sick leave since 24 April 2024, 24 at most', () => {
    const r = applied(paidLeaveAccrual({ asOf: TODAY, monthsWorked: 9, sickLeaveMonths: 3 }))
    expect(r).toMatchObject({ days: 28.5, sickLeaveDays: 6 })
    expect(r.sources.map((s) => s.url)).toContain(`${LEGIFRANCE}LEGIARTI000049459068`)
    expect(applied(paidLeaveAccrual({ asOf: TODAY, monthsWorked: 0, sickLeaveMonths: 12 }))).toMatchObject({ days: 24, sickLeaveDays: 24 })
    const before = applied(paidLeaveAccrual({ asOf: '2024-04-23', monthsWorked: 9, sickLeaveMonths: 3 }))
    expect(before).toMatchObject({ days: 22.5, sickLeaveDays: 0 })
    expect(before.sources).toHaveLength(1)
  })
  it('pays the higher of the tenth and the maintained pay', () => {
    expect(applied(paidLeaveIndemnity({ asOf: TODAY, referencePayCents: 3_000_000, daysOwed: 30, daysTaken: 12, maintainedPayCents: 115_000 }))).toMatchObject({ tenthCents: 120_000, indemnityCents: 120_000, maintainedPayApplies: false })
    expect(applied(paidLeaveIndemnity({ asOf: TODAY, referencePayCents: 3_000_000, daysOwed: 30, daysTaken: 12, maintainedPayCents: 125_000 }))).toMatchObject({ indemnityCents: 125_000, maintainedPayApplies: true })
    expect(applied(paidLeaveIndemnity({ asOf: TODAY, referencePayCents: 3_000_000, daysOwed: 36, legalDays: 30, daysTaken: 36, maintainedPayCents: 0 })).indemnityCents).toBe(360_000)
  })
  it('counts sick-leave pay for 80 % since 24 April 2024 only', () => {
    const input = { referencePayCents: 2_400_000, sickLeavePayCents: 600_000, daysOwed: 28, daysTaken: 28, maintainedPayCents: 0 }
    const after = applied(paidLeaveIndemnity({ asOf: '2024-04-24', ...input }))
    expect(after).toMatchObject({ baseCents: 2_880_000, indemnityCents: 288_000, version: 'Travaill314124_2024_04_24' })
    expect(after.sources[0].url).toBe(`${LEGIFRANCE}LEGIARTI000049461568`)
    expect(applied(paidLeaveIndemnity({ asOf: '2024-04-23', ...input }))).toMatchObject({ baseCents: 2_400_000, indemnityCents: 240_000 })
  })
})

describe('dismissal', () => {
  it('needs a CDI, 8 months and no faute grave', () => {
    const ok = { permanentContract: true, seniorityMonths: 8, seriousMisconduct: false }
    expect(applied(dismissalIndemnityEntitlement({ asOf: TODAY, ...ok }))).toMatchObject({ entitled: true, minimumSeniorityMonths: 8 })
    expect(applied(dismissalIndemnityEntitlement({ asOf: TODAY, ...ok, seniorityMonths: 7 })).entitled).toBe(false)
    expect(applied(dismissalIndemnityEntitlement({ asOf: TODAY, ...ok, seriousMisconduct: true })).entitled).toBe(false)
    expect(applied(dismissalIndemnityEntitlement({ asOf: TODAY, ...ok, permanentContract: false })).entitled).toBe(false)
  })
  it('takes the better of the 12-month average and the third of 3 months', () => {
    expect(applied(dismissalReferenceSalary({ asOf: TODAY, last12MonthsCents: 3_600_000, last3MonthsCents: 960_000 }))).toMatchObject({ average12Cents: 300_000, third3Cents: 320_000, referenceCents: 320_000 })
    expect(applied(dismissalReferenceSalary({ asOf: TODAY, last12MonthsCents: 4_000_000, last3MonthsCents: 900_000 })).referenceCents).toBe(333_333)
    expect(applied(dismissalReferenceSalary({ asOf: TODAY, last12MonthsCents: 1_800_000, months: 9, last3MonthsCents: 570_000 })).referenceCents).toBe(200_000)
  })
  it('gives a quarter of a month per year up to 10 years and a third beyond', () => {
    expect(applied(dismissalIndemnity({ asOf: TODAY, referenceSalaryCents: 300_000, fullYears: 5 })).indemnityCents).toBe(375_000)
    expect(applied(dismissalIndemnity({ asOf: TODAY, referenceSalaryCents: 200_000, fullYears: 12, extraMonths: 6 })).indemnityCents).toBe(666_667)
    expect(applied(dismissalIndemnity({ asOf: TODAY, referenceSalaryCents: 240_000, fullYears: 0, extraMonths: 8 })).indemnityCents).toBe(40_000)
    expect(applied(dismissalIndemnity({ asOf: TODAY, referenceSalaryCents: 3_000_000_000, fullYears: 10 }))).toMatchObject({ monthsOfSalary: 2.5, indemnityCents: 7_500_000_000 })
    expect(() => dismissalIndemnity({ asOf: TODAY, referenceSalaryCents: 1, fullYears: 1, extraMonths: 12 })).toThrow(RangeError)
  })
})

describe('rupture conventionnelle', () => {
  it('floors the indemnity at the legal dismissal indemnity', () => {
    expect(applied(conventionalTerminationFloor({ asOf: TODAY, agreedIndemnityCents: 375_000, legalDismissalIndemnityCents: 375_000 }))).toMatchObject({ compliant: true, shortfallCents: 0 })
    expect(applied(conventionalTerminationFloor({ asOf: TODAY, agreedIndemnityCents: 300_000, legalDismissalIndemnityCents: 375_000 }))).toMatchObject({ compliant: false, shortfallCents: 75_000 })
  })
  it('gives 15 calendar days to retract and ends the day after homologation at the earliest', () => {
    expect(applied(conventionalTerminationDates({ asOf: '2026-06-01', signedOn: '2026-06-01', homologatedOn: '2026-06-30' }))).toMatchObject({ retractionEnds: '2026-06-16', earliestEnd: '2026-07-01' })
    expect(applied(conventionalTerminationDates({ asOf: '2024-02-20', signedOn: '2024-02-20', homologatedOn: '2024-02-29' }))).toMatchObject({ retractionEnds: '2024-03-06', earliestEnd: '2024-03-01' })
  })
})

describe('end of contract', () => {
  it('pays 10 % of the total gross pay of a CDD or a mission', () => {
    expect(applied(fixedTermEndIndemnity({ asOf: TODAY, totalGrossPayCents: 1_093_818 }))).toMatchObject({ rate: 0.1, indemnityCents: 109_382 })
    expect(applied(temporaryWorkEndIndemnity({ asOf: TODAY, totalGrossPayCents: 182_303 })).indemnityCents).toBe(18_230)
    expect(applied(fixedTermEndIndemnity({ asOf: TODAY, totalGrossPayCents: 10 * 2 ** 31 })).indemnityCents).toBe(2 ** 31)
  })
})

describe('attachable wages', () => {
  it('applies the 2026 scale to a month', () => {
    const r = applied(attachableWages({ asOf: TODAY, netPayCents: 200_000 }))
    expect(r.thresholdsCents).toEqual([37_333, 72_750, 108_333, 143_583, 178_917, 215_083])
    expect(r).toMatchObject({ scaleCents: 47_172, attachableCents: 47_172, dependantIncreaseCents: 174_000, version: 'Travailr32522_2026_01_01' })
    expect(r.sources.map((s) => s.url)).toEqual([`${LEGIFRANCE}LEGIARTI000053193584`, `${LEGIFRANCE}LEGIARTI000053193590`])
  })
  it('applies the yearly scale and raises thresholds per dependant', () => {
    expect(applied(attachableWages({ asOf: TODAY, netPayCents: 3_000_000, months: 12 })).scaleCents).toBe(1_105_716)
    expect(applied(attachableWages({ asOf: TODAY, netPayCents: 60_000, dependants: 2 }))).toMatchObject({ scaleCents: 3_000 })
    expect(applied(attachableWages({ asOf: TODAY, netPayCents: 3_000_000_000, months: 12 })).scaleCents).toBe(2_998_105_716)
  })
  it('holds every yearly scale since 2019', () => {
    const first = (asOf: string) => applied(attachableWages({ asOf, netPayCents: 0, months: 12 })).thresholdsCents[0]
    expect(['2019-06-30', '2020-06-30', '2021-06-30', '2022-06-30', '2023-06-30', '2024-06-30', '2025-06-30', '2026-06-30'].map(first)).toEqual([383_000, 387_000, 387_000, 394_000, 417_000, 437_000, 444_000, 448_000])
    const increase = (asOf: string) => applied(attachableWages({ asOf, netPayCents: 0, months: 12 })).dependantIncreaseCents
    expect(['2019-06-30', '2020-06-30', '2022-06-30', '2023-06-30', '2024-06-30', '2025-06-30', '2026-06-30'].map(increase)).toEqual([147_000, 149_000, 152_000, 161_000, 169_000, 172_000, 174_000])
    const r2019 = applied(attachableWages({ asOf: '2019-06-30', netPayCents: 383_000, months: 12 }))
    expect(r2019.scaleCents).toBe(19_150)
    expect(r2019.sources.map((s) => s.url)).toEqual([`${LEGIFRANCE}LEGIARTI000037821358`, `${LEGIFRANCE}LEGIARTI000037821361`])
  })
  it('leaves the RSA amount to the employee', () => {
    expect(applied(attachableWages({ asOf: TODAY, netPayCents: 66_000, rsaCents: 64_652 }))).toMatchObject({ scaleCents: 4_734, attachableCents: 1_348 })
    expect(applied(attachableWages({ asOf: TODAY, netPayCents: 60_000, rsaCents: 64_652 })).attachableCents).toBe(0)
    expect(applied(attachableWages({ asOf: TODAY, netPayCents: 200_000, rsaCents: 64_652 })).sources).toHaveLength(3)
  })
  it('has no rule held before 2019', () => {
    expect(attachableWages({ asOf: '2018-12-31', netPayCents: 100_000 }).applicable).toBe(false)
  })
})

describe('training report', () => {
  it('is due before 30 April, in each wording', () => {
    expect(applied(trainingReportDeadline({ asOf: '2026-04-01', filingYear: 2026 }))).toMatchObject({ before: '2026-04-30', lastDay: '2026-04-29', version: 'Travailr635223_2021_07_08' })
    expect(applied(trainingReportDeadline({ asOf: '2019-04-01', filingYear: 2019 })).version).toBe('Travailr635223_2008_05_01')
    expect(applied(trainingReportDeadline({ asOf: '2020-04-01', filingYear: 2020 })).sources[0].url).toBe(`${LEGIFRANCE}LEGIARTI000039355604`)
  })
})
