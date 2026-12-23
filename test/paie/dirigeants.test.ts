import { describe, expect, it } from 'vitest'
import {
  csgRate,
  dividendAbatement,
  dividendFlatTax,
  employeeCsgBase,
  flatRateExpenseDeduction,
  incomeTaxByScale,
  managerTreatedAsEmployee,
  selfEmployedBasicPension,
  selfEmployedContributionBase,
  selfEmployedCsgBase,
  selfEmployedDailyAllowanceContribution,
  selfEmployedDisabilityDeath,
  selfEmployedDividendShare,
  selfEmployedFamilyAllowance,
  selfEmployedHealthContribution,
  selfEmployedSupplementaryPension,
  selfEmployedTrainingContribution,
  directTaxRounding,
  familyQuotientParts,
} from '../../src/api/paie/dirigeants.js'

const PASS_2026 = 4_806_000
const PASS_2023 = 4_399_200
const eur = (n: number) => Math.round(n * 100)

function ok<T extends { applicable: boolean }>(r: T): Extract<T, { applicable: true }> {
  if (!r.applicable) throw new Error('expected an applicable rule')
  return r as Extract<T, { applicable: true }>
}

describe('managerTreatedAsEmployee (CSS L311-3)', () => {
  it('SARL: minority and equal managers are employees, majority managers are not', () => {
    const half = ok(managerTreatedAsEmployee({ asOf: '2026-06-30', office: 'sarl_manager', capitalCents: eur(10_000), managersSharesCents: eur(5_000) }))
    expect(half.treatedAsEmployee).toBe(true)
    expect(half.item).toBe(11)
    expect(half.sources[0].url).toMatch(/LEGIARTI\d+$/)
    const majority = ok(managerTreatedAsEmployee({ asOf: '2026-06-30', office: 'sarl_manager', capitalCents: eur(10_000), managersSharesCents: eur(5_000) + 1 }))
    expect(majority.treatedAsEmployee).toBe(false)
    expect(majority.item).toBeNull()
  })
  it('SAS president, SA officer, SCOP officer', () => {
    expect(ok(managerTreatedAsEmployee({ asOf: '2019-06-30', office: 'sas_officer' })).item).toBe(23)
    expect(ok(managerTreatedAsEmployee({ asOf: '2026-06-30', office: 'sa_officer' })).item).toBe(12)
    expect(ok(managerTreatedAsEmployee({ asOf: '2026-06-30', office: 'scop_officer', paid: true })).item).toBe(13)
    expect(ok(managerTreatedAsEmployee({ asOf: '2026-06-30', office: 'scop_officer', paid: false })).treatedAsEmployee).toBe(false)
  })
  it('needs the capital for a SARL, and has no rule before the first version held', () => {
    expect(() => managerTreatedAsEmployee({ asOf: '2026-06-30', office: 'sarl_manager' })).toThrow(TypeError)
    expect(managerTreatedAsEmployee({ asOf: '2018-12-31', office: 'sas_officer' })).toEqual({ applicable: false, asOf: '2018-12-31' })
  })
})

describe('selfEmployedDividendShare (CSS L131-6, L136-3)', () => {
  const input = { dividendsCents: eur(20_000), capitalAndPremiumsCents: eur(10_000), currentAccountsCents: eur(5_000) }
  it('takes the part above 10 % of capital, premiums and current accounts', () => {
    const r = ok(selfEmployedDividendShare({ asOf: '2026-06-30', ...input }))
    expect(r.thresholdCents).toBe(eur(1_500))
    expect(r.subjectCents).toBe(eur(18_500))
    expect(r.capitalIncomeCents).toBe(eur(1_500))
    expect(r.sources[0].label).toBe('CSS, art. L136-3')
  })
  it('cites L131-6 before 28 December 2023', () => {
    const r = ok(selfEmployedDividendShare({ asOf: '2022-06-30', ...input }))
    expect(r.subjectCents).toBe(eur(18_500))
    expect(r.sources[0].label).toBe('CSS, art. L131-6')
  })
  it('dividends under the threshold stay capital income', () => {
    const r = ok(selfEmployedDividendShare({ asOf: '2026-06-30', dividendsCents: eur(1_000), capitalAndPremiumsCents: eur(10_000), currentAccountsCents: eur(5_000) }))
    expect(r.subjectCents).toBe(0)
    expect(r.capitalIncomeCents).toBe(eur(1_000))
  })
})

describe('selfEmployedCsgBase (CSS L136-3, D136-5)', () => {
  it('2026: 26 % abatement', () => {
    const r = ok(selfEmployedCsgBase({ asOf: '2026-06-30', amountCents: eur(50_000), ceilingCents: PASS_2026 }))
    expect(r.abatementApplies).toBe(true)
    expect(r.abatementCents).toBe(eur(13_000))
    expect(r.baseCents).toBe(eur(37_000))
    expect(r.abatementFloorCents).toBe(84_586)
    expect(r.abatementCapCents).toBe(eur(62_478))
    expect(r.sources.map(s => s.label)).toEqual(['CSS, art. L136-3', 'CSS, art. D136-5'])
  })
  it('2026: abatement capped at 130 % of the ceiling, above 2^31 cents', () => {
    const r = ok(selfEmployedCsgBase({ asOf: '2026-06-30', amountCents: eur(30_000_000), ceilingCents: PASS_2026 }))
    expect(r.abatementCents).toBe(eur(62_478))
    expect(r.baseCents).toBe(eur(29_937_522))
  })
  it('2024: the reform does not apply yet', () => {
    const r = ok(selfEmployedCsgBase({ asOf: '2024-12-31', amountCents: eur(50_000), ceilingCents: 4_636_800 }))
    expect(r.abatementApplies).toBe(false)
    expect(r.baseCents).toBe(eur(50_000))
    expect(r.abatementCapCents).toBeNull()
  })
})

describe('values of décret n° 2024-688 as outputs (8,5 %, 3 ceilings, 26 %)', () => {
  it('gives them from the first period of 2025, not the day before', () => {
    const health = (asOf: string) => ok(selfEmployedHealthContribution({ asOf, baseCents: 3_000_000_000, ceilingCents: PASS_2026 }))
    expect(health('2025-01-01')).toMatchObject({ baseRate: 0.085, thresholdCeilings: 3 })
    expect(health('2026-12-13')).toMatchObject({ baseRate: 0.085, thresholdCeilings: 3 })
    expect(health('2024-12-31')).toMatchObject({ baseRate: 0.072, thresholdCeilings: 5 })
    const csg = (asOf: string) => ok(selfEmployedCsgBase({ asOf, amountCents: 3_000_000_000, ceilingCents: PASS_2026 }))
    expect(csg('2025-01-01').abatementRate).toBe(0.26)
    expect(csg('2026-12-13').abatementRate).toBe(0.26)
    expect(csg('2024-12-31').abatementRate).toBe(0)
  })
})

describe('selfEmployedContributionBase (CSS L131-6)', () => {
  it('2026: the CSG base, less profit sharing', () => {
    const r = ok(selfEmployedContributionBase({ asOf: '2026-06-30', amountCents: eur(37_000), profitSharingCents: eur(1_000) }))
    expect(r.baseCents).toBe(eur(36_000))
  })
  it('2022: income less contributions computed with the sum of rates', () => {
    const r = ok(selfEmployedContributionBase({ asOf: '2022-06-30', amountCents: eur(50_000), rateSum: 0.25 }))
    expect(r.deductedContributionsCents).toBe(eur(10_000))
    expect(r.baseCents).toBe(eur(40_000))
  })
})

describe('employeeCsgBase (CSS L136-2)', () => {
  it('1,75 % reduction on gross pay, none on employer prévoyance', () => {
    const r = ok(employeeCsgBase({ asOf: '2026-06-30', grossCents: eur(5_000), withoutReductionCents: eur(100), ceilingCents: 400_500 }))
    expect(r.reductionCents).toBe(8_750)
    expect(r.baseCents).toBe(eur(5_012.5))
  })
  it('no reduction above four ceilings', () => {
    const r = ok(employeeCsgBase({ asOf: '2026-06-30', grossCents: eur(20_000), ceilingCents: 400_500 }))
    expect(r.reducedPartCents).toBe(eur(16_020))
    expect(r.reductionCents).toBe(28_035)
  })
})

describe('csgRate (CSS L136-8)', () => {
  it('9,2 % on activity income; dividends 9,2 % then 10,6 % from 2026', () => {
    expect(ok(csgRate({ asOf: '2026-06-30', kind: 'activity' })).rate).toBeCloseTo(0.092, 12)
    expect(ok(csgRate({ asOf: '2025-12-31', kind: 'investment' })).rate).toBeCloseTo(0.092, 12)
    expect(ok(csgRate({ asOf: '2026-01-01', kind: 'investment' })).rate).toBeCloseTo(0.106, 12)
    expect(ok(csgRate({ asOf: '2026-01-01', kind: 'investment_kept_rate' })).rate).toBeCloseTo(0.092, 12)
  })
})

describe('contributions of the self-employed', () => {
  it('family allowance (D613-1): nil under 110 %, 3,10 % above 140 %', () => {
    const low = ok(selfEmployedFamilyAllowance({ asOf: '2026-06-30', baseCents: eur(50_000), ceilingCents: PASS_2026 }))
    expect(low.lowThresholdCents).toBe(eur(52_866))
    expect(low.highThresholdCents).toBe(eur(67_284))
    expect(low.contributionCents).toBe(0)
    const high = ok(selfEmployedFamilyAllowance({ asOf: '2026-06-30', baseCents: eur(70_000), ceilingCents: PASS_2026 }))
    expect(high.rate).toBeCloseTo(0.031, 12)
    expect(high.contributionCents).toBe(eur(2_170))
    const mid = ok(selfEmployedFamilyAllowance({ asOf: '2026-06-30', baseCents: eur(60_075), ceilingCents: PASS_2026 }))
    expect(mid.rate).toBeCloseTo(0.0155, 12)
  })
  it('health (D621-1, D621-2), 2026', () => {
    const three = ok(selfEmployedHealthContribution({ asOf: '2026-06-30', baseCents: 3 * PASS_2026, ceilingCents: PASS_2026 }))
    expect(three.rate).toBeCloseTo(0.085, 12)
    expect(three.contributionCents).toBe(eur(12_255.3))
    const above = ok(selfEmployedHealthContribution({ asOf: '2026-06-30', baseCents: eur(200_000), ceilingCents: PASS_2026 }))
    expect(above.thresholdCents).toBe(3 * PASS_2026)
    expect(above.contributionCents).toBe(eur(15_883.6))
    const low = ok(selfEmployedHealthContribution({ asOf: '2026-06-30', baseCents: PASS_2026 / 5, ceilingCents: PASS_2026 }))
    expect(low.rate).toBe(0)
    expect(low.contributionCents).toBe(0)
    expect(low.minimumBaseCents).toBe(0)
    const forty = ok(selfEmployedHealthContribution({ asOf: '2026-06-30', baseCents: eur(19_224), ceilingCents: PASS_2026 }))
    expect(forty.rate).toBeCloseTo(0.015, 12)
    expect(forty.reducedRateApplies).toBe(true)
    expect(forty.contributionCents).toBe(eur(288.36))
  })
  it('health, 2023: 0,5 % on the minimum base of 40 % of the ceiling', () => {
    const r = ok(selfEmployedHealthContribution({ asOf: '2023-06-30', baseCents: eur(10_000), ceilingCents: PASS_2023 }))
    expect(r.baseRate).toBeCloseTo(0.072, 12)
    expect(r.rate).toBeCloseTo(0.005, 12)
    expect(r.minimumBaseCents).toBe(eur(17_596.8))
    expect(r.contributionCents).toBe(8_798)
  })
  it('daily allowances (D621-3), 2026', () => {
    const r = ok(selfEmployedDailyAllowanceContribution({ asOf: '2026-06-30', category: 'craft_trade', baseCents: eur(30_000), ceilingCents: PASS_2026 }))
    expect(r.provided).toBe(true)
    expect(r.rate).toBeCloseTo(0.005, 12)
    expect(r.contributionCents).toBe(eur(150))
    const min = ok(selfEmployedDailyAllowanceContribution({ asOf: '2026-06-30', category: 'craft_trade', baseCents: 0, ceilingCents: PASS_2026 }))
    expect(min.baseKeptCents).toBe(eur(19_224))
    expect(min.contributionCents).toBe(eur(96.12))
  })
  it('daily allowances (D621-3), liberal professions: 0,30 % until 2026, 0,40 % for periods from 2027', () => {
    const y2026 = ok(selfEmployedDailyAllowanceContribution({ asOf: '2026-12-31', category: 'liberal', baseCents: eur(200_000), ceilingCents: PASS_2026 }))
    expect(y2026.version).toBe('Securitesocialed6213_2026_12_17')
    expect(y2026.rate).toBeCloseTo(0.003, 12)
    expect(y2026.contributionCents).toBe(eur(432.54))
    const y2027 = ok(selfEmployedDailyAllowanceContribution({ asOf: '2027-06-30', category: 'liberal', baseCents: eur(200_000), ceilingCents: PASS_2026 }))
    expect(y2027.rate).toBeCloseTo(0.004, 12)
    expect(y2027.baseKeptCents).toBe(eur(144_180))
    expect(y2027.contributionCents).toBe(eur(576.72))
    expect(y2027.sources.map(s => s.url)).toEqual([expect.stringContaining('LEGIARTI000055271346')])
    const craft = ok(selfEmployedDailyAllowanceContribution({ asOf: '2027-06-30', category: 'craft_trade', baseCents: eur(30_000), ceilingCents: PASS_2026 }))
    expect(craft.rate).toBeCloseTo(0.005, 12)
  })
  it('basic pension (D633-2, D633-3)', () => {
    const r = ok(selfEmployedBasicPension({ asOf: '2026-06-30', baseCents: eur(60_000), ceilingCents: PASS_2026, hourlyMinimumWageCents: 1_202 }))
    expect(r.cappedContributionCents).toBe(eur(8_242.29))
    expect(r.totalContributionCents).toBe(eur(432))
    expect(r.contributionCents).toBe(eur(8_674.29))
    expect(r.sources.map(s => s.label)).toEqual(['CSS, art. D633-3', 'CSS, art. D633-2'])
    const min = ok(selfEmployedBasicPension({ asOf: '2026-06-30', baseCents: 0, ceilingCents: PASS_2026, hourlyMinimumWageCents: 1_202 }))
    expect(min.minimumBaseCents).toBe(eur(5_409))
    expect(min.contributionCents).toBe(eur(927.64) + eur(38.94))
    const short = ok(selfEmployedBasicPension({ asOf: '2026-06-30', baseCents: 0, ceilingCents: PASS_2026, hourlyMinimumWageCents: 1_202, affiliationDays: 89 }))
    expect(short.contributionCents).toBe(0)
    const y2023 = ok(selfEmployedBasicPension({ asOf: '2023-06-30', baseCents: 0, ceilingCents: PASS_2023, hourlyMinimumWageCents: 1_127 }))
    expect(y2023.minimumBaseCents).toBe(eur(5_059.08))
    const y2024 = ok(selfEmployedBasicPension({ asOf: '2024-12-31', baseCents: eur(40_000), ceilingCents: 4_636_800, hourlyMinimumWageCents: 1_165 }))
    expect(y2024.totalRate).toBeCloseTo(0.006, 12)
    expect(y2024.contributionCents).toBe(eur(7_100))
  })
  it('supplementary pension (D635-7)', () => {
    const r = ok(selfEmployedSupplementaryPension({ asOf: '2026-06-30', baseCents: eur(60_000), ceilingCents: PASS_2026 }))
    expect(r.contributionCents).toBe(eur(4_979.4))
    const big = ok(selfEmployedSupplementaryPension({ asOf: '2026-06-30', baseCents: eur(30_000_000), ceilingCents: PASS_2026 }))
    expect(big.secondBracketCents).toBe(3 * PASS_2026)
    expect(big.contributionCents).toBe(eur(17_013.24))
    const y2024 = ok(selfEmployedSupplementaryPension({ asOf: '2024-09-30', baseCents: eur(50_000), ceilingCents: 4_636_800, firstBracketCeilingCents: eur(42_946) }))
    expect(y2024.firstBracketRate).toBeCloseTo(0.07, 12)
    expect(y2024.contributionCents).toBe(eur(3_570.54))
    expect(() => selfEmployedSupplementaryPension({ asOf: '2024-09-30', baseCents: eur(50_000), ceilingCents: 4_636_800 })).toThrow(TypeError)
  })
  it('disability and death (D632-1, D632-2)', () => {
    const min = ok(selfEmployedDisabilityDeath({ asOf: '2026-06-30', baseCents: 0, ceilingCents: PASS_2026 }))
    expect(min.baseKeptCents).toBe(eur(5_526.9))
    expect(min.contributionCents).toBe(7_185)
    const max = ok(selfEmployedDisabilityDeath({ asOf: '2026-06-30', baseCents: eur(30_000_000), ceilingCents: PASS_2026 }))
    expect(max.contributionCents).toBe(eur(624.78))
  })
  it('training (code du travail L6331-48)', () => {
    expect(ok(selfEmployedTrainingContribution({ asOf: '2026-06-30', craft: false, ceilingCents: PASS_2026 })).contributionCents).toBe(eur(120.15))
    expect(ok(selfEmployedTrainingContribution({ asOf: '2026-06-30', craft: false, collaboratingSpouse: true, ceilingCents: PASS_2026 })).contributionCents).toBe(eur(163.4))
    expect(ok(selfEmployedTrainingContribution({ asOf: '2026-06-30', craft: true, ceilingCents: PASS_2026 })).contributionCents).toBe(13_937)
  })
  it('no rule before the first version held', () => {
    expect(selfEmployedBasicPension({ asOf: '2015-12-31', baseCents: 0, ceilingCents: 1, hourlyMinimumWageCents: 1 }).applicable).toBe(false)
    expect(selfEmployedFamilyAllowance({ asOf: '2017-12-31', baseCents: 0, ceilingCents: 1 }).applicable).toBe(false)
    expect(() => selfEmployedFamilyAllowance({ asOf: '2026-02-30', baseCents: 0, ceilingCents: 1 })).toThrow(RangeError)
  })
})

describe('income tax (CGI 83, 158, 197, 200 A)', () => {
  it('10 % deduction with its minimum and cap', () => {
    const r = ok(flatRateExpenseDeduction({ asOf: '2026-12-12', payCents: eur(40_000) }))
    expect(r.deductionCents).toBe(eur(4_000))
    expect(r.capCents).toBe(eur(14_555))
    expect(r.minimumCents).toBe(eur(509))
    expect(ok(flatRateExpenseDeduction({ asOf: '2026-12-12', payCents: eur(3_000) })).deductionCents).toBe(eur(509))
    expect(ok(flatRateExpenseDeduction({ asOf: '2026-12-12', payCents: eur(300) })).netCents).toBe(0)
    expect(ok(flatRateExpenseDeduction({ asOf: '2026-03-01', payCents: eur(200_000) })).deductionCents).toBe(eur(14_426))
    expect(ok(flatRateExpenseDeduction({ asOf: '2019-03-01', payCents: eur(200_000) })).deductionCents).toBe(eur(12_305))
  })
  it('40 % abatement and 12,8 % flat rate on dividends', () => {
    expect(ok(dividendAbatement({ asOf: '2026-12-12', dividendsCents: eur(10_000) })).taxableCents).toBe(eur(6_000))
    const flat = ok(dividendFlatTax({ asOf: '2026-12-12', grossCents: eur(10_000) }))
    expect(flat.rate).toBeCloseTo(0.128, 12)
    expect(flat.taxCents).toBe(eur(1_280))
    expect(flat.scaleOptionIrrevocable).toBe(false)
    expect(ok(dividendFlatTax({ asOf: '2026-02-20', grossCents: eur(10_000) })).scaleOptionIrrevocable).toBe(true)
  })
  it('scale of the income of 2025', () => {
    const single = ok(incomeTaxByScale({ asOf: '2026-06-30', taxableIncomeCents: eur(30_000), parts: 1, jointTaxation: false }))
    expect(single.taxCents).toBe(eur(2_103.99))
    expect(single.marginalRate).toBeCloseTo(0.3, 12)
    const couple = ok(incomeTaxByScale({ asOf: '2026-06-30', taxableIncomeCents: eur(40_000), parts: 2, jointTaxation: true }))
    expect(couple.grossTaxCents).toBe(eur(1_848))
    expect(couple.discountCents).toBe(eur(646.78))
    expect(couple.taxCents).toBe(eur(1_201.22))
    const family = ok(incomeTaxByScale({ asOf: '2026-06-30', taxableIncomeCents: eur(150_000), parts: 3, jointTaxation: true }))
    expect(family.quotientCapApplied).toBe(true)
    expect(family.taxCents).toBe(eur(27_593.98))
    const big = ok(incomeTaxByScale({ asOf: '2026-06-30', taxableIncomeCents: eur(30_000_000), parts: 1, jointTaxation: false }))
    expect(big.taxCents).toBe(eur(13_476_523.84))
  })
  it('earlier scales, and the décote of three quarters until 2020', () => {
    expect(ok(incomeTaxByScale({ asOf: '2025-06-30', taxableIncomeCents: eur(30_000), parts: 1, jointTaxation: false })).taxCents).toBe(eur(2_165.48))
    const y2019 = ok(incomeTaxByScale({ asOf: '2019-03-01', taxableIncomeCents: eur(20_000), parts: 1, jointTaxation: false }))
    expect(y2019.discountCents).toBe(eur(142.22))
    expect(y2019.taxCents).toBe(eur(1_262.82))
  })
  it('rejects parts that are not quarters, and has no rule before 2018-12-31', () => {
    expect(() => incomeTaxByScale({ asOf: '2026-06-30', taxableIncomeCents: 0, parts: 1.1, jointTaxation: false })).toThrow(RangeError)
    expect(() => incomeTaxByScale({ asOf: '2026-06-30', taxableIncomeCents: 0, parts: 1, jointTaxation: true })).toThrow(RangeError)
    expect(incomeTaxByScale({ asOf: '2018-12-30', taxableIncomeCents: 0, parts: 1, jointTaxation: false }).applicable).toBe(false)
  })
})

describe('familyQuotientParts', () => {
  it('counts the parts of the table of CGI 194, I', () => {
    expect(ok(familyQuotientParts({ asOf: '2026-06-30', situation: 'married', mainChildren: 2 })).parts).toBe(3)
    expect(ok(familyQuotientParts({ asOf: '2026-06-30', situation: 'married', mainChildren: 3 })).parts).toBe(4)
    expect(ok(familyQuotientParts({ asOf: '2026-06-30', situation: 'single', mainChildren: 0 })).parts).toBe(1)
    expect(ok(familyQuotientParts({ asOf: '2026-06-30', situation: 'widowed', mainChildren: 1 })).parts).toBe(2.5)
  })
  it('adds the increases for alternating residence and for a single parent living alone', () => {
    const r = ok(familyQuotientParts({ asOf: '2026-06-30', situation: 'single', mainChildren: 1, alternatingChildren: 2, livesAlone: true }))
    expect(r).toMatchObject({ tableParts: 1.5, alternatingIncrease: 0.75, singleParentIncrease: 0.5, parts: 2.75 })
  })
  it('has no rule before 2018', () => {
    expect(familyQuotientParts({ asOf: '2017-12-31', situation: 'single', mainChildren: 0 }).applicable).toBe(false)
  })
})

describe('directTaxRounding', () => {
  it('rounds to the nearest euro, half a euro counted as one (CGI 1657, 1)', () => {
    expect(ok(directTaxRounding({ asOf: '2026-06-30', amountCents: 1_234_550 })).roundedCents).toBe(1_234_600)
    expect(ok(directTaxRounding({ asOf: '2026-06-30', amountCents: 1_234_549 })).roundedCents).toBe(1_234_500)
    expect(ok(directTaxRounding({ asOf: '2026-06-30', amountCents: 2 ** 33 + 50 })).roundedCents).toBe(2 ** 33 + 100 - (2 ** 33 % 100))
    expect(directTaxRounding({ asOf: '2022-12-31', amountCents: 100 }).applicable).toBe(false)
  })
})
