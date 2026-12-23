import { describe, expect, it } from 'vitest'
import {
  csgMinimumWageFloor,
  decliningDepreciationAllowed,
  longTermGainRate,
  longTermGainTax,
  payrollTaxAnnualReturnDueDate,
  payrollTaxFilingExemption,
  payrollTaxPaymentDueDate,
  payrollTaxPaymentFrequency,
  type LongTermGainKind,
} from '../../src/api/impot-societes/derniers.js'
import type { Applicable, Dated } from '../../src/api/commun/common.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}

describe('decliningDepreciationAllowed (CGI ann. II art. 22)', () => {
  const on = (normalDurationYears: number, usedWhenAcquired = false, listedCategory = true) => applied(decliningDepreciationAllowed({ asOf: '2026-12-12', listedCategory, usedWhenAcquired, normalDurationYears }))
  it('opens the method from three years of normal use', () => {
    expect(on(3)).toMatchObject({ allowed: true, minimumDurationYears: 3, excludedByDuration: false, excludedAsUsed: false })
    expect(on(2.5)).toMatchObject({ allowed: false, excludedByDuration: true })
    expect(on(2)).toMatchObject({ allowed: false, excludedByDuration: true })
  })
  it('excludes an asset already used when acquired, and one outside the list', () => {
    expect(on(5, true)).toMatchObject({ allowed: false, excludedAsUsed: true, excludedByDuration: false })
    expect(on(5, false, false).allowed).toBe(false)
  })
  it('cites the version in force and has no rule before 18 July 1996', () => {
    expect(on(5).sources).toEqual([{ label: 'CGI, annexe II, art. 22', url: 'https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000006293688' }])
    expect(decliningDepreciationAllowed({ asOf: '1996-07-17', listedCategory: true, usedWhenAcquired: false, normalDurationYears: 5 }).applicable).toBe(false)
    expect(() => on(0)).toThrow(RangeError)
  })
})

describe('taxe sur les salaires (CGI ann. III art. 369)', () => {
  const frequency = (previousYearTaxCents: number) => applied(payrollTaxPaymentFrequency({ asOf: '2026-12-12', previousYearTaxCents })).frequency
  it('sets the frequency from the tax of the year before', () => {
    expect(frequency(0)).toBe('annual')
    expect(frequency(399_999)).toBe('annual')
    expect(frequency(400_000)).toBe('quarterly')
    expect(frequency(1_000_000)).toBe('quarterly')
    expect(frequency(1_000_001)).toBe('monthly')
    expect(frequency(2 ** 33)).toBe('monthly')
    expect(applied(payrollTaxPaymentFrequency({ asOf: '2026-12-12', previousYearTaxCents: 0 }))).toMatchObject({ quarterlyFromCents: 400_000, monthlyAboveCents: 1_000_000, version: 'Cgian3369_2013_01_01' })
  })
  it('dates a payment on the 15th after the period', () => {
    const due = (periodEnd: string) => applied(payrollTaxPaymentDueDate({ asOf: periodEnd, periodEnd })).dueDate
    expect(due('2026-01-31')).toBe('2026-02-15')
    expect(due('2024-02-29')).toBe('2024-03-15')
    expect(due('2026-03-31')).toBe('2026-04-15')
    expect(due('2026-12-31')).toBe('2027-01-15')
  })
  it('dates the annual return on 15 January, sooner after an end of business or a death', () => {
    const due = (year: number, event?: { kind: 'transfer_or_end' | 'death'; date: string }) => applied(payrollTaxAnnualReturnDueDate({ asOf: `${year}-12-31`, year, event })).dueDate
    expect(due(2026)).toBe('2027-01-15')
    expect(due(2026, { kind: 'transfer_or_end', date: '2026-06-30' })).toBe('2026-08-29')
    expect(due(2026, { kind: 'transfer_or_end', date: '2026-11-16' })).toBe('2027-01-15')
    expect(due(2026, { kind: 'transfer_or_end', date: '2026-11-15' })).toBe('2027-01-14')
    expect(due(2026, { kind: 'death', date: '2026-03-10' })).toBe('2026-09-10')
    expect(due(2025, { kind: 'death', date: '2025-08-31' })).toBe('2026-01-15')
    expect(due(2024, { kind: 'death', date: '2024-02-29' })).toBe('2024-08-29')
    expect(due(2026, { kind: 'death', date: '2026-07-15' })).toBe('2027-01-15')
    expect(() => due(2026, { kind: 'death', date: '2025-07-15' })).toThrow(RangeError)
  })
  it('gives the delays of 369, 3 and 4 as values (15 January, 60 days, 6 months)', () => {
    const on = (asOf: string) => payrollTaxAnnualReturnDueDate({ asOf, year: Number(asOf.slice(0, 4)) })
    expect(applied(on('2026-12-13'))).toMatchObject({ januaryDay: 15, daysAfterTransfer: 60, monthsAfterDeath: 6 })
    expect(applied(on('2013-01-01'))).toMatchObject({ januaryDay: 15, daysAfterTransfer: 60, monthsAfterDeath: 6 })
    expect(on('2012-12-31').applicable).toBe(false)
  })
  it('adds the 31 January the administration admits (BOI-TPS-TS-40, publication of 2020-06-24)', () => {
    const r = applied(payrollTaxAnnualReturnDueDate({ asOf: '2026-12-31', year: 2026 }))
    expect(r).toMatchObject({ dueDate: '2027-01-15', admittedDueDate: '2027-01-31' })
    expect(r.sources[1].url).toContain('BOI-TPS-TS-40-20200624')
    expect(applied(payrollTaxAnnualReturnDueDate({ asOf: '2026-12-31', year: 2026, event: { kind: 'transfer_or_end', date: '2026-12-01' } })).admittedDueDate).toBe('2027-01-30')
    expect(applied(payrollTaxAnnualReturnDueDate({ asOf: '2026-12-31', year: 2026, event: { kind: 'death', date: '2026-03-10' } })).admittedDueDate).toBe('2026-09-10')
    const before = applied(payrollTaxAnnualReturnDueDate({ asOf: '2020-06-23', year: 2019 }))
    expect(before).toMatchObject({ dueDate: '2020-01-15', admittedDueDate: null })
    expect(before.sources).toHaveLength(1)
  })
  it('exempts from filing up to the franchise or the abattement', () => {
    const exempt = (annualTaxCents: number, abatementCents?: number) => applied(payrollTaxFilingExemption({ asOf: '2026-12-12', annualTaxCents, franchiseCents: 120_000, abatementCents })).exempt
    expect(exempt(120_000)).toBe(true)
    expect(exempt(120_001)).toBe(false)
    expect(exempt(2_425_600, 2_425_600)).toBe(true)
    expect(exempt(2_425_601, 2_425_600)).toBe(false)
    expect(exempt(2_425_600)).toBe(false)
  })
  it('has no rule before 2013', () => {
    expect(payrollTaxPaymentFrequency({ asOf: '2012-12-31', previousYearTaxCents: 0 }).applicable).toBe(false)
    expect(payrollTaxPaymentDueDate({ asOf: '2012-12-31', periodEnd: '2012-12-31' }).applicable).toBe(false)
    expect(payrollTaxAnnualReturnDueDate({ asOf: '2012-12-31', year: 2012 }).applicable).toBe(false)
    expect(payrollTaxFilingExemption({ asOf: '2012-12-31', annualTaxCents: 0, franchiseCents: 120_000 }).applicable).toBe(false)
  })
})

describe('csgMinimumWageFloor (CSS art. L136-1-2, II, 4°)', () => {
  const on = (amountBeforeContributionCents: number, computedContributionCents: number, asOf = '2026-12-12') => applied(csgMinimumWageFloor({ asOf, amountBeforeContributionCents, computedContributionCents, minimumWageCents: 180_180 }))
  it('leaves the contribution when the net stays above the SMIC', () => {
    expect(on(250_000, 15_228)).toMatchObject({ dueCents: 15_228, netCents: 234_772, maximumContributionCents: 69_820 })
  })
  it('cuts the contribution to the part above the SMIC', () => {
    expect(on(185_000, 11_269)).toMatchObject({ dueCents: 4_820, netCents: 180_180 })
    expect(on(180_180, 10_975)).toMatchObject({ dueCents: 0, netCents: 180_180 })
    expect(on(150_000, 9_137)).toMatchObject({ dueCents: 0, netCents: 150_000 })
  })
  it('handles amounts above 2^31 cents and cites the version', () => {
    expect(on(2 ** 33, 2 ** 29).dueCents).toBe(2 ** 29)
    expect(on(250_000, 15_228).sources[0].url).toBe('https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000051289679')
    expect(on(250_000, 15_228, '2019-01-01')).toMatchObject({ version: 'Securitesocialel13612_2018_09_01', sources: [{ url: 'https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000037065622' }] })
    expect(on(250_000, 15_228, '2023-06-30').version).toBe('Securitesocialel13612_2023_03_11')
  })
  it('has no rule before 1 September 2018', () => {
    expect(csgMinimumWageFloor({ asOf: '2018-08-31', amountBeforeContributionCents: 1, computedContributionCents: 1, minimumWageCents: 1 }).applicable).toBe(false)
    expect(() => on(-1, 0)).toThrow(RangeError)
  })
})

describe('long-term capital gains (CGI art. 219, I, a to a sexies)', () => {
  const rate = (kind: LongTermGainKind, asOf = '2026-12-31') => applied(longTermGainRate({ asOf, kind }))
  it('gives the rate of each kind of gain', () => {
    expect(rate('venture_capital_units')).toMatchObject({ longTermRegime: true, rateBp: 1_500, costShareBp: 0 })
    expect(rate('venture_capital_eligible_part')).toMatchObject({ longTermRegime: true, rateBp: 0, costShareBp: 0 })
    expect(rate('patent_income')).toMatchObject({ longTermRegime: true, rateBp: 1_000 })
    expect(rate('listed_real_estate_shares')).toMatchObject({ longTermRegime: true, rateBp: 1_900 })
    expect(rate('broadcasting_licence_shares')).toMatchObject({ longTermRegime: true, rateBp: 2_500 })
    expect(rate('participation_shares')).toMatchObject({ longTermRegime: true, rateBp: 0, costShareBp: 1_200 })
  })
  it('puts the other gains outside the regime, at the normal rate', () => {
    for (const kind of ['high_cost_shares', 'unlisted_real_estate_shares', 'non_cooperative_state_shares', 'other_asset'] as const) {
      expect(rate(kind)).toMatchObject({ longTermRegime: false, rateBp: 2_500, costShareBp: 0 })
    }
  })
  it('cites the version of the closing day', () => {
    expect(rate('patent_income', '2026-02-20')).toMatchObject({ version: 'Cgi219_2023', sources: [{ url: 'https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000046868562' }] })
    expect(rate('patent_income', '2026-02-21')).toMatchObject({ version: 'Cgi219_2026', sources: [{ url: 'https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000053542939' }] })
    expect(longTermGainRate({ asOf: '2022-12-31', kind: 'patent_income' }).applicable).toBe(false)
    expect(() => longTermGainRate({ asOf: '2026-12-31', kind: 'shares' as LongTermGainKind })).toThrow(TypeError)
  })
  it('taxes the net gain apart', () => {
    const tax = (kind: LongTermGainKind, netGainCents: number, grossGainsCents?: number) => applied(longTermGainTax({ asOf: '2026-12-31', kind, netGainCents, grossGainsCents }))
    expect(tax('venture_capital_units', 1_000_000)).toMatchObject({ separateTaxCents: 150_000, costShareCents: 0, normalRateBaseCents: 0 })
    expect(tax('patent_income', 12_345_678)).toMatchObject({ separateTaxCents: 1_234_568, rateBp: 1_000 })
    expect(tax('listed_real_estate_shares', 3_000_000_000)).toMatchObject({ separateTaxCents: 570_000_000 })
    expect(tax('venture_capital_units', -1_000_000)).toMatchObject({ separateTaxCents: 0, normalRateBaseCents: 0 })
  })
  it('adds 12 % of the gross gains on titres de participation to the ordinary result', () => {
    const tax = (netGainCents: number, grossGainsCents?: number) => applied(longTermGainTax({ asOf: '2026-12-31', kind: 'participation_shares', netGainCents, grossGainsCents }))
    expect(tax(10_000_000)).toMatchObject({ separateTaxCents: 0, costShareCents: 1_200_000, normalRateBaseCents: 1_200_000, costShareBp: 1_200 })
    expect(tax(-2_000_000, 10_000_000)).toMatchObject({ separateTaxCents: 0, costShareCents: 1_200_000 })
    expect(tax(-2_000_000)).toMatchObject({ costShareCents: 0 })
    expect(tax(4_000_000_000, 5_000_000_000)).toMatchObject({ costShareCents: 600_000_000 })
  })
  it('leaves a gain outside the regime in the ordinary result', () => {
    expect(applied(longTermGainTax({ asOf: '2026-12-31', kind: 'other_asset', netGainCents: 800_000 }))).toMatchObject({ longTermRegime: false, separateTaxCents: 0, normalRateBaseCents: 800_000, rateBp: 2_500 })
    expect(applied(longTermGainTax({ asOf: '2026-12-31', kind: 'other_asset', netGainCents: -800_000 })).normalRateBaseCents).toBe(-800_000)
    expect(longTermGainTax({ asOf: '2022-12-31', kind: 'other_asset', netGainCents: 1 }).applicable).toBe(false)
  })
})
