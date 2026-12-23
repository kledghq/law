import { describe, expect, it } from 'vitest'
import type { Applicable, Dated } from '../../src/api/commun/common.js'
import {
  cappedBase,
  ceilingValues,
  crdsContribution,
  csgBase,
  csgContribution,
  csgDeductibleSplit,
  dailyCeiling,
  declaredAmount,
  familyContribution,
  familyRateReduction,
  fnalContribution,
  forfaitSocial,
  forfaitSocialLiability,
  healthContribution,
  healthRateReduction,
  mobilityPayment,
  mobilityPaymentLiability,
  oldAgeContributions,
  periodCeiling,
  severancePayBase,
  solidarityAutonomyContribution,
  workAccidentPricingMode,
} from '../../src/api/paie/cotisations.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}

// 2026: monthly ceiling 4 005 €, yearly 48 060 €.
const PMSS = 400_500

describe('periodCeiling', () => {
  it('is the monthly value for a whole month, half of it for half the days or twice-monthly pay', () => {
    expect(applied(periodCeiling({ asOf: '2026-06-30', monthlyCeilingCents: PMSS, daysInPeriod: 30, daysEmployed: 30 })).ceilingCents).toBe(PMSS)
    expect(applied(periodCeiling({ asOf: '2026-06-30', monthlyCeilingCents: PMSS, daysInPeriod: 30, daysEmployed: 15 })).ceilingCents).toBe(200_250)
    expect(applied(periodCeiling({ asOf: '2026-06-30', monthlyCeilingCents: PMSS, frequency: 'twice_monthly', daysInPeriod: 15, daysEmployed: 15 }))).toMatchObject({ frequencyCeilingCents: 200_250, ceilingCents: 200_250 })
  })
  it('reduces the ceiling for part time when the employer corrects it', () => {
    expect(applied(periodCeiling({ asOf: '2026-06-30', monthlyCeilingCents: PMSS, daysInPeriod: 30, daysEmployed: 30, partTime: { contractHours: 17.5, referenceHours: 35 } })).ceilingCents).toBe(200_250)
  })
  it('names the version of the article', () => {
    const r = applied(periodCeiling({ asOf: '2019-06-30', monthlyCeilingCents: 337_700, daysInPeriod: 30, daysEmployed: 30 }))
    expect(r.version).toBe('Securitesocialer2422_2018_01_01')
    expect(r.sources[0].url).toContain('LEGIARTI000034668676')
  })
  it('refuses a day that is no calendar day', () => {
    expect(() => periodCeiling({ asOf: '2026-02-30', monthlyCeilingCents: PMSS, daysInPeriod: 30, daysEmployed: 30 })).toThrow(RangeError)
  })
})

describe('cappedBase', () => {
  it('regularises on the pay and ceilings since 1 January', () => {
    // January 3 000 € (capped base 3 000 €), February 7 000 €: 10 000 € against 8 010 € of ceilings.
    expect(applied(cappedBase({ asOf: '2026-02-28', cumulativePayCents: 1_000_000, cumulativeCeilingsCents: 801_000, previousCappedBaseCents: 300_000 }))).toMatchObject({ cumulativeCappedBaseCents: 801_000, periodCappedBaseCents: 501_000 })
  })
})

describe('ceilingValues and dailyCeiling', () => {
  it('derives the other values from the monthly one, rounded to the euro', () => {
    expect(applied(ceilingValues({ asOf: '2026-06-30', monthlyCeilingCents: PMSS }))).toMatchObject({ hourlyCents: 3_000, weeklyCents: 92_400, fortnightlyCents: 200_300, quarterlyCents: 1_201_500, yearlyCents: 4_806_000 })
    expect(applied(dailyCeiling({ asOf: '2026-06-30', monthlyCeilingCents: PMSS })).dailyCents).toBe(22_000)
  })
})

describe('oldAgeContributions', () => {
  it('gives the four contributions of 2026', () => {
    const r = applied(oldAgeContributions({ asOf: '2026-06-30', cappedBaseCents: PMSS, totalBaseCents: 500_000 }))
    expect(r).toMatchObject({ cappedEmployerRateBp: 855, cappedEmployeeRateBp: 690, uncappedEmployerRateBp: 211, uncappedEmployeeRateBp: 40 })
    expect(r).toMatchObject({ cappedEmployerCents: 34_243, cappedEmployeeCents: 27_635, uncappedEmployerCents: 10_550, uncappedEmployeeCents: 2_000 })
    expect(r.sources[0].url).toContain('LEGIARTI000053302465')
  })
  it('follows the employer uncapped rate: 1,90 % until 2023, 2,02 % in 2024 and 2025', () => {
    expect(applied(oldAgeContributions({ asOf: '2023-12-31', cappedBaseCents: 0, totalBaseCents: 0 })).uncappedEmployerRateBp).toBe(190)
    expect(applied(oldAgeContributions({ asOf: '2024-01-01', cappedBaseCents: 0, totalBaseCents: 0 })).uncappedEmployerRateBp).toBe(202)
    expect(applied(oldAgeContributions({ asOf: '2025-12-31', cappedBaseCents: 0, totalBaseCents: 0 })).uncappedEmployerRateBp).toBe(202)
  })
})

describe('health and family contributions', () => {
  const smic2025 = { smicCents: 180_180, smicEnd2023Cents: 174_721, smicStart2025Cents: 180_180, eligibleEmployer: true }
  it('applies 13 % and 5,25 % in 2026, when the reduced rates are repealed', () => {
    expect(applied(healthContribution({ asOf: '2026-06-30', baseCents: 300_000 }))).toMatchObject({ employerRateBp: 1_300, employerCents: 39_000, employeeRateBp: 0, employeeCents: 0 })
    expect(applied(familyContribution({ asOf: '2026-06-30', baseCents: 200_000 }))).toMatchObject({ rateBp: 525, contributionCents: 10_500 })
    expect(healthRateReduction({ asOf: '2026-01-01', payCents: 300_000, ...smic2025 }).applicable).toBe(false)
    expect(familyRateReduction({ asOf: '2026-01-01', payCents: 300_000, ...smic2025 }).applicable).toBe(false)
  })
  it('reduces the rates in 2025 up to 2,25 and 3,3 SMIC of 1 January 2025', () => {
    const health = applied(healthRateReduction({ asOf: '2025-06-30', payCents: 300_000, ...smic2025 }))
    expect(health).toMatchObject({ applies: true, reductionBp: 600, payLimitCents: 405_405 })
    expect(applied(healthContribution({ asOf: '2025-06-30', baseCents: 300_000, rateReductionBp: health.reductionBp }))).toMatchObject({ employerRateBp: 700, employerCents: 21_000 })
    const family = applied(familyRateReduction({ asOf: '2025-06-30', payCents: 300_000, ...smic2025 }))
    expect(family).toMatchObject({ applies: true, reductionBp: 180, payLimitCents: 594_594 })
    expect(applied(familyContribution({ asOf: '2025-06-30', baseCents: 300_000, rateReductionBp: family.reductionBp }))).toMatchObject({ rateBp: 345, contributionCents: 10_350 })
    expect(applied(healthRateReduction({ asOf: '2025-06-30', payCents: 500_000, ...smic2025 }))).toMatchObject({ applies: false, reductionBp: 0 })
  })
  it('charges 5,50 % to the employee of art. L131-9', () => {
    expect(applied(healthContribution({ asOf: '2026-06-30', baseCents: 300_000, employeeOfL131_9: true }))).toMatchObject({ employeeRateBp: 550, employeeCents: 16_500 })
  })
})

describe('solidarityAutonomyContribution, fnalContribution, workAccidentPricingMode', () => {
  it('charges 0,3 % from 2021', () => {
    expect(applied(solidarityAutonomyContribution({ asOf: '2026-06-30', baseCents: 300_000 }))).toMatchObject({ rateBp: 30, contributionCents: 900 })
    expect(solidarityAutonomyContribution({ asOf: '2020-12-31', baseCents: 300_000 }).applicable).toBe(false)
  })
  it('caps the FNAL base under 50 employees, 20 in 2019', () => {
    const bases = { cappedBaseCents: PMSS, totalBaseCents: 500_000 }
    expect(applied(fnalContribution({ asOf: '2026-06-30', headcount: 49, ...bases }))).toMatchObject({ capped: true, rateBp: 10, baseCents: PMSS, contributionCents: 401 })
    expect(applied(fnalContribution({ asOf: '2026-06-30', headcount: 50, ...bases }))).toMatchObject({ capped: false, rateBp: 50, contributionCents: 2_500 })
    expect(applied(fnalContribution({ asOf: '2026-06-30', headcount: 300, agriculturalEmployer: true, ...bases })).capped).toBe(true)
    expect(applied(fnalContribution({ asOf: '2019-12-31', headcount: 20, ...bases }))).toMatchObject({ headcountThreshold: 20, capped: false })
    expect(fnalContribution({ asOf: '2019-08-31', headcount: 5, ...bases }).applicable).toBe(false)
  })
  it('gives the AT/MP pricing mode by headcount', () => {
    expect(applied(workAccidentPricingMode({ asOf: '2026-06-30', headcount: 19 })).mode).toBe('collective')
    expect(applied(workAccidentPricingMode({ asOf: '2026-06-30', headcount: 20 })).mode).toBe('mixed')
    expect(applied(workAccidentPricingMode({ asOf: '2026-06-30', headcount: 150 })).mode).toBe('individual')
  })
})

describe('CSG and CRDS', () => {
  it('takes 98,25 % of the pay up to 4 ceilings', () => {
    expect(applied(csgBase({ asOf: '2026-06-30', payCents: 300_000, ceilingCents: PMSS })).baseCents).toBe(294_750)
    expect(applied(csgBase({ asOf: '2026-06-30', payCents: 2_000_000, ceilingCents: PMSS }))).toMatchObject({ reducedPartCents: 1_602_000, reductionCents: 28_035, baseCents: 1_971_965 })
    expect(applied(csgBase({ asOf: '2026-06-30', payCents: 300_000, otherIncomeCents: 5_000, ceilingCents: PMSS })).baseCents).toBe(299_750)
  })
  it('charges 9,2 %, of which 6,8 points deductible, and 0,5 % of CRDS', () => {
    const csg = applied(csgContribution({ asOf: '2026-06-30', baseCents: 294_750 }))
    expect(csg).toMatchObject({ rateBp: 920, contributionCents: 27_117, version: 'Securitesocialel1368_2026_06_27' })
    expect(applied(csgDeductibleSplit({ asOf: '2026-06-30', rateBp: csg.rateBp, baseCents: 294_750 }))).toMatchObject({ deductibleBp: 680, nonDeductibleBp: 240, deductibleCents: 20_043, nonDeductibleCents: 7_074 })
    expect(applied(crdsContribution({ asOf: '2026-06-30', baseCents: 294_750 }))).toMatchObject({ rateBp: 50, contributionCents: 1_474 })
  })
  it('charges 6,2 % on unemployment benefits and sick pay, 3,8 points deductible', () => {
    expect(applied(csgContribution({ asOf: '2026-06-30', income: 'unemployment', baseCents: 100_000 }))).toMatchObject({ rateBp: 620, contributionCents: 6_200 })
    expect(applied(csgContribution({ asOf: '2026-06-30', income: 'sick_pay', baseCents: 100_000 })).rateBp).toBe(620)
    expect(applied(csgContribution({ asOf: '2026-06-30', income: 'pension', baseCents: 100_000 })).rateBp).toBe(830)
    expect(applied(csgDeductibleSplit({ asOf: '2026-06-30', replacementIncome: true, rateBp: 620, baseCents: 100_000 }))).toMatchObject({ deductibleBp: 380, nonDeductibleBp: 240, deductibleCents: 3_800 })
  })
  it('handles bases above 2^31 cents and has no rule before 2019', () => {
    expect(applied(csgContribution({ asOf: '2026-06-30', baseCents: 3_000_000_000 })).contributionCents).toBe(276_000_000)
    expect(csgContribution({ asOf: '2018-12-31', baseCents: 100_000 }).applicable).toBe(false)
  })
})

describe('forfait social', () => {
  it('spares supplementary benefits under 11 employees and agreed terminations from September 2023', () => {
    expect(applied(forfaitSocialLiability({ asOf: '2026-06-30', sum: 'supplementary_benefits', headcount: 10, participationRequired: false })).liable).toBe(false)
    expect(applied(forfaitSocialLiability({ asOf: '2026-06-30', sum: 'supplementary_benefits', headcount: 11, participationRequired: false })).liable).toBe(true)
    expect(applied(forfaitSocialLiability({ asOf: '2026-06-30', sum: 'incentive_bonus', headcount: 249, participationRequired: true })).liable).toBe(false)
    expect(applied(forfaitSocialLiability({ asOf: '2026-06-30', sum: 'incentive_bonus', headcount: 250, participationRequired: true })).liable).toBe(true)
    expect(applied(forfaitSocialLiability({ asOf: '2023-08-31', sum: 'agreed_termination', headcount: 5, participationRequired: false })).liable).toBe(true)
    expect(applied(forfaitSocialLiability({ asOf: '2023-09-01', sum: 'agreed_termination', headcount: 5, participationRequired: false })).liable).toBe(false)
  })
  it('charges 20 %, 8 %, 10 % or 16 %', () => {
    expect(applied(forfaitSocial({ asOf: '2026-06-30', baseCents: 100_000 }))).toMatchObject({ rateBp: 2_000, contributionCents: 20_000 })
    expect(applied(forfaitSocial({ asOf: '2026-06-30', category: 'supplementary_benefits', baseCents: 5_000 }))).toMatchObject({ rateBp: 800, contributionCents: 400 })
    expect(applied(forfaitSocial({ asOf: '2026-06-30', category: 'retirement_savings_sme', baseCents: 100_000 })).rateBp).toBe(1_600)
    expect(applied(forfaitSocial({ asOf: '2020-12-30', category: 'company_shares_unilateral', baseCents: 100_000 })).rateBp).toBe(2_000)
    expect(applied(forfaitSocial({ asOf: '2020-12-31', category: 'company_shares_unilateral', baseCents: 100_000 })).rateBp).toBe(1_000)
  })
})

describe('versement mobilité', () => {
  it('starts at 11 employees', () => {
    expect(applied(mobilityPaymentLiability({ asOf: '2026-06-30', headcount: 10 }))).toMatchObject({ liable: false, dueShareBp: 0 })
    expect(applied(mobilityPaymentLiability({ asOf: '2026-06-30', headcount: 11 }))).toMatchObject({ liable: true, dueShareBp: 10_000 })
    expect(applied(mobilityPaymentLiability({ asOf: '2026-06-30', headcount: 200, recognisedSocialNonProfit: true }))).toMatchObject({ liable: false, exempt: true })
  })
  it('reduced the payment after crossing the threshold in the 2019 wording', () => {
    expect(applied(mobilityPaymentLiability({ asOf: '2019-06-30', headcount: 12, yearRankSinceThreshold: 2 })).dueShareBp).toBe(0)
    expect(applied(mobilityPaymentLiability({ asOf: '2019-06-30', headcount: 12, yearRankSinceThreshold: 5 })).dueShareBp).toBe(5_000)
    expect(applied(mobilityPaymentLiability({ asOf: '2020-01-01', headcount: 12, yearRankSinceThreshold: 2 })).dueShareBp).toBe(10_000)
  })
  it('applies the local rate and checks it against the highest rate allowed', () => {
    expect(applied(mobilityPayment({ asOf: '2026-06-30', baseCents: 10_000_000, rateBp: 175, population: 500_000, infrastructureDecided: true }))).toMatchObject({ paymentCents: 175_000, maxRateBp: 175, rateWithinLimit: true })
    expect(applied(mobilityPayment({ asOf: '2026-06-30', baseCents: 10_000_000, rateBp: 120, population: 100_001 }))).toMatchObject({ maxRateBp: 100, rateWithinLimit: false })
    expect(applied(mobilityPayment({ asOf: '2026-06-30', baseCents: 10_000_000, rateBp: 200, population: 500_000, infrastructureDecided: true, canIncrease: true, touristCommune: true })).maxRateBp).toBe(200)
    expect(applied(mobilityPayment({ asOf: '2019-06-30', baseCents: 10_000_000, rateBp: 100, dueShareBp: 5_000, population: 200_000 })).paymentCents).toBe(50_000)
  })
})

describe('severancePayBase', () => {
  it('excludes the non-taxable part within 2 yearly ceilings', () => {
    expect(applied(severancePayBase({ asOf: '2026-06-30', severanceCents: 15_000_000, nonTaxableCents: 15_000_000, yearlyCeilingCents: 4_806_000 }))).toMatchObject({ fullySubject: false, excludedCents: 9_612_000, subjectCents: 5_388_000 })
  })
  it('subjects everything above 10 yearly ceilings, 5 for a corporate officer', () => {
    expect(applied(severancePayBase({ asOf: '2026-06-30', severanceCents: 48_060_001, nonTaxableCents: 20_000_000, yearlyCeilingCents: 4_806_000 }))).toMatchObject({ fullySubject: true, excludedCents: 0, subjectCents: 48_060_001 })
    expect(applied(severancePayBase({ asOf: '2026-06-30', severanceCents: 48_060_000, nonTaxableCents: 20_000_000, yearlyCeilingCents: 4_806_000 })).excludedCents).toBe(9_612_000)
    expect(applied(severancePayBase({ asOf: '2026-06-30', severanceCents: 0, officerTerminationCents: 25_000_000, nonTaxableCents: 10_000_000, yearlyCeilingCents: 4_806_000 })).fullySubject).toBe(true)
  })
})

describe('declaredAmount', () => {
  it('rounds to the nearest euro, 0,50 counting as 1', () => {
    expect(applied(declaredAmount({ asOf: '2026-06-30', amountCents: 34_249 })).roundedCents).toBe(34_200)
    expect(applied(declaredAmount({ asOf: '2026-06-30', amountCents: 34_250 })).roundedCents).toBe(34_300)
  })
})
