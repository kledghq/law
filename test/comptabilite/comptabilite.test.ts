import { describe, expect, it } from 'vitest'
import {
  annexRequirements,
  companySize,
  depreciableAmount,
  depreciationMethod,
  depreciationPeriod,
  type Applicable,
  type Dated,
  type FiscalYearFigures,
} from '../../src/index.js'

const TWO_POW_31 = 2 ** 31

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}

const eur = (n: number) => n * 100
const year = (assets: number, revenue: number, employees: number | null, months?: number): FiscalYearFigures => ({
  totalAssetsCents: eur(assets),
  revenueCents: eur(revenue),
  employees,
  ...(months === undefined ? {} : { months }),
})

describe('companySize', () => {
  it('has no rule for fiscal years opened before 2014-02-20', () => {
    expect(companySize({ asOf: '2014-02-19', year: year(1, 1, 1), previousYear: null })).toEqual({ applicable: false, asOf: '2014-02-19' })
  })

  it('reads the 2014 thresholds, without medium companies, until 2019-05-30', () => {
    const r = applied(companySize({ asOf: '2016-01-01', year: year(5_000_000, 10_000_000, 30), previousYear: year(5_000_000, 10_000_000, 30) }))
    expect(r.version).toBe('Ccom2014')
    expect(r.thresholds.small).toEqual({ totalAssetsCents: eur(4_000_000), revenueCents: eur(8_000_000), employees: 50 })
    expect(r.thresholds.medium).toBeNull()
    expect(r.category).toBe('large')
    expect(r.sources.map((s) => s.url.slice(-20))).toEqual(['LEGIARTI000028556283', 'LEGIARTI000028556285', 'LEGIARTI000028620622'])
    expect(applied(companySize({ asOf: '2019-05-30', year: year(1, 1, 1), previousYear: null })).version).toBe('Ccom2014')
  })

  it('reads the 2019 thresholds for fiscal years opened from 2019-05-31 to 2020-02-08', () => {
    const r = applied(companySize({ asOf: '2019-06-01', year: year(5_000_000, 10_000_000, 30), previousYear: year(5_000_000, 10_000_000, 30) }))
    expect(r.version).toBe('Ccom2019')
    expect(r.thresholds.small.totalAssetsCents).toBe(eur(6_000_000))
    expect(r.thresholds.medium).toEqual({ totalAssetsCents: eur(20_000_000), revenueCents: eur(40_000_000), employees: 250 })
    expect(r.category).toBe('small')
    expect(applied(companySize({ asOf: '2020-02-08', year: year(1, 1, 1), previousYear: null })).version).toBe('Ccom2019')
    expect(applied(companySize({ asOf: '2020-02-09', year: year(1, 1, 1), previousYear: null })).version).toBe('Ccom2020')
  })

  it('compares amounts above 2^31 cents with the 2014 thresholds', () => {
    expect(applied(companySize({ asOf: '2015-01-01', year: year(3_999_999, 30_000_000, 60), previousYear: null })).categoryOfYear).toBe('large')
    expect(applied(companySize({ asOf: '2015-01-01', year: year(3_999_999, 7_999_999, 60), previousYear: null })).categoryOfYear).toBe('small')
  })

  it('reads the thresholds of D123-200 at the opening day of the fiscal year', () => {
    const y2023 = applied(companySize({ asOf: '2023-01-01', year: year(400_000, 800_000, 5), previousYear: null }))
    expect(y2023.version).toBe('Ccom2020')
    expect(y2023.thresholds.micro).toEqual({ totalAssetsCents: eur(350_000), revenueCents: eur(700_000), employees: 10 })
    expect(y2023.category).toBe('small')
    // Opened on 1 January 2024, before the décret came into force: 2024 thresholds (its article 4).
    const y2024 = applied(companySize({ asOf: '2024-01-01', year: year(400_000, 800_000, 5), previousYear: null }))
    expect(y2024.version).toBe('Ccom2024')
    expect(y2024.thresholds.medium).toEqual({ totalAssetsCents: eur(25_000_000), revenueCents: eur(50_000_000), employees: 250 })
    expect(y2024.category).toBe('micro')
    expect(y2024.sources.map((s) => s.url)).toContain('https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000049216681')
  })

  it('needs two of three thresholds exceeded', () => {
    expect(applied(companySize({ asOf: '2025-01-01', year: year(500_000, 900_000, 10), previousYear: null })).category).toBe('micro')
    expect(applied(companySize({ asOf: '2025-01-01', year: year(500_000, 900_001, 10), previousYear: null })).category).toBe('small')
  })

  it('brings revenue to twelve months', () => {
    const r = applied(companySize({ asOf: '2025-01-01', year: year(500_000, 600_000, 3, 6), previousYear: null }))
    expect(r.annualRevenueCents).toBe(eur(1_200_000))
    expect(r.category).toBe('small')
  })

  it('counts an unknown headcount as exceeded', () => {
    expect(applied(companySize({ asOf: '2025-01-01', year: year(100_000, 950_000, null), previousYear: null })).category).toBe('small')
    expect(applied(companySize({ asOf: '2025-01-01', year: year(100_000, 850_000, null), previousYear: null })).category).toBe('micro')
  })

  it('keeps the category when the thresholds are crossed on one fiscal year only', () => {
    const r = applied(companySize({ asOf: '2025-01-01', year: year(8_000_000, 16_000_000, 30), previousYear: year(5_000_000, 10_000_000, 30) }))
    expect(r.categoryOfYear).toBe('medium')
    expect(r.category).toBe('small')
  })

  it('changes category after two consecutive fiscal years', () => {
    const r = applied(companySize({ asOf: '2025-01-01', year: year(8_000_000, 16_000_000, 30), previousYear: year(7_600_000, 15_500_000, 30) }))
    expect(r.category).toBe('medium')
  })

  it('takes the previous category when given', () => {
    // Medium until now; one small year then one medium year: still medium.
    const r = applied(companySize({ asOf: '2025-01-01', year: year(8_000_000, 16_000_000, 30), previousYear: year(5_000_000, 10_000_000, 30), previousCategory: 'medium' }))
    expect(r.category).toBe('medium')
  })

  it('handles amounts above 2^31 cents', () => {
    const big = { totalAssetsCents: 30 * TWO_POW_31, revenueCents: 30 * TWO_POW_31 + 17, employees: 300 }
    expect(big.revenueCents).toBeGreaterThan(eur(50_000_000))
    const r = applied(companySize({ asOf: '2025-01-01', year: big, previousYear: big }))
    expect(r.category).toBe('large')
    expect(r.annualRevenueCents).toBe(30 * TWO_POW_31 + 17)
  })

  it('rejects bad input', () => {
    expect(() => companySize({ asOf: '2025-01-01', year: year(1, 1, -1), previousYear: null })).toThrow(RangeError)
    expect(() => companySize({ asOf: '2025-01-01', year: year(1, 1, 1, 0), previousYear: null })).toThrow(RangeError)
  })
})

describe('annexRequirements', () => {
  it('makes the annex optional for a micro company (PCG 811-7)', () => {
    const r = annexRequirements({ category: 'micro', simplifiedRegime: true })
    expect(r.list).toBe('micro')
    expect(r.optional).toBe(true)
    expect(r.mentionsAfterBalanceSheet).toEqual(['regulationReference', 'offBalanceSheetCommitments', 'pensionCommitments', 'relatedEntityCommitments', 'directorAdvances', 'ownShares'])
  })

  it('requires an annex from a micro company managing securities (L123-16-1)', () => {
    expect(annexRequirements({ category: 'micro', simplifiedRegime: false, securitiesHolding: true }).list).toBe('small')
  })

  it('gives the lists of 811-8 and 811-9', () => {
    const simplified = annexRequirements({ category: 'small', simplifiedRegime: true })
    expect(simplified.list).toBe('simplified')
    expect(simplified.articles).toEqual(['831-1', '831-2', '832-1', '832-3', '832-8', '832-9', '832-12', '832-13', '832-15', '834-2', '836-1', '836-3', '836-5', '838-1 et suivants'])
    const small = annexRequirements({ category: 'small', simplifiedRegime: false })
    expect(small.list).toBe('small')
    expect(small.articles).toHaveLength(30)
    expect(small.articles.at(-1)).toBe('838-1 et suivants')
    expect(annexRequirements({ category: 'medium', simplifiedRegime: false }).list).toBe('full')
  })
})

describe('depreciation (PCG 214-3, 214-4, 214-13)', () => {
  it('caps development costs at 5 years and limited goodwill at 10', () => {
    expect(depreciationPeriod({ nature: 'developmentCosts', estimatedYears: null }).years).toBe(5)
    expect(depreciationPeriod({ nature: 'developmentCosts', estimatedYears: 3 }).years).toBe(3)
    expect(depreciationPeriod({ nature: 'goodwill', estimatedYears: null })).toMatchObject({ depreciated: false, years: null })
    expect(depreciationPeriod({ nature: 'goodwill', estimatedYears: null, limitedLife: true }).years).toBe(10)
    expect(depreciationPeriod({ nature: 'goodwill', estimatedYears: 7, tenYearOption: true }).years).toBe(10)
  })

  it('deducts a significant and measurable residual value', () => {
    expect(depreciableAmount({ grossCents: eur(30_000), residualCents: eur(6_000), residualSignificantAndMeasurable: true }).amountCents).toBe(eur(24_000))
    expect(depreciableAmount({ grossCents: eur(30_000), residualCents: eur(6_000), residualSignificantAndMeasurable: false }).amountCents).toBe(eur(30_000))
    expect(depreciableAmount({ grossCents: 3 * TWO_POW_31, residualCents: TWO_POW_31, residualSignificantAndMeasurable: true }).amountCents).toBe(2 * TWO_POW_31)
  })

  it('defaults to straight line and allows the tax useful life to small companies', () => {
    expect(depreciationMethod({ betterSuitedMethod: false, individualAccounts: true, smallCompanyAtEntry: true })).toMatchObject({ method: 'straightLine', taxUsefulLifeAllowed: true })
    expect(depreciationMethod({ betterSuitedMethod: true, individualAccounts: true, smallCompanyAtEntry: false })).toMatchObject({ method: 'betterSuited', taxUsefulLifeAllowed: false })
  })
})
