import { describe, expect, it } from 'vitest'
import type { Applicable, Dated } from '../../src/api/commun/common.js'
import {
  accommodationService,
  annualVatRegularisation,
  fixedAssetBookValue,
  furnishedRentalVat,
  globalVatRegularisation,
  investmentGoodYearlyDeduction,
  lowValueGift,
  nonprofitFranchise,
  nonprofitFranchiseEnd,
  nonprofitMemberSales,
  paidDirectorsAllowed,
  pressVatRate,
  regularisationPeriod,
  sectorMemberSales,
  vatRepaymentDeadline,
} from '../../src/api/tva/regularisations.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}

const full = { liabilityPercent: 100, taxationPercent: 100, admissionPercent: 100 }
const taxation = (taxationPercent: number) => ({ ...full, taxationPercent })

describe('regularisationPeriod', () => {
  it('is 5 years, 20 for a building, the lease years capped at 20', () => {
    expect(applied(regularisationPeriod({ asOf: '2026-12-31', asset: 'movable' })).years).toBe(5)
    expect(applied(regularisationPeriod({ asOf: '2026-12-31', asset: 'immovable' })).years).toBe(20)
    expect(applied(regularisationPeriod({ asOf: '2026-12-31', asset: { leaseYears: 12 } })).years).toBe(12)
    expect(applied(regularisationPeriod({ asOf: '2026-12-31', asset: { leaseYears: 25 } })).years).toBe(20)
  })
  it('has no rule before 2010-09-13', () => {
    expect(regularisationPeriod({ asOf: '2010-09-12', asset: 'movable' }).applicable).toBe(false)
  })
})

describe('annualVatRegularisation', () => {
  it('gives a fifth of the VAT times the gap of the coefficients', () => {
    const r = applied(annualVatRegularisation({ asOf: '2025-12-31', asset: 'movable', initialVatCents: 1_000_000, year: taxation(80), reference: taxation(60) }))
    expect(r).toMatchObject({ due: true, regularisationCents: 40_000, yearDeductionPercent: 80, referenceDeductionPercent: 60, deadline: '2026-04-24', version: 'Cgian2207_2023_01_01' })
    expect(r.sources[0].url).toContain('LEGIARTI000046086720')
  })
  it('gives a negative amount to pay back, and the version of the day', () => {
    const r = applied(annualVatRegularisation({ asOf: '2014-12-31', asset: 'movable', initialVatCents: 1_000_000, year: taxation(40), reference: taxation(60) }))
    expect(r).toMatchObject({ regularisationCents: -40_000, deadline: '2015-04-24', version: 'Cgian2207_2010_09_13' })
    expect(applied(annualVatRegularisation({ asOf: '2015-12-31', asset: 'movable', initialVatCents: 1_000_000, year: taxation(40), reference: taxation(60) })).version).toBe('Cgian2207_2015_08_06')
    expect(applied(annualVatRegularisation({ asOf: '2022-12-31', asset: 'movable', initialVatCents: 1_000_000, year: taxation(40), reference: taxation(60) })).version).toBe('Cgian2207_2016_01_01')
  })
  it('does nothing when the gap is a tenth or less', () => {
    expect(applied(annualVatRegularisation({ asOf: '2025-12-31', asset: 'movable', initialVatCents: 1_000_000, year: taxation(70), reference: taxation(60) }))).toMatchObject({ due: false, regularisationCents: 0 })
    expect(applied(annualVatRegularisation({ asOf: '2025-12-31', asset: 'movable', initialVatCents: 1_000_000, year: taxation(71), reference: taxation(60) })).regularisationCents).toBe(22_000)
  })
  it('does nothing when the reference liability coefficient is nil', () => {
    expect(applied(annualVatRegularisation({ asOf: '2025-12-31', asset: 'movable', initialVatCents: 1_000_000, year: full, reference: { ...full, liabilityPercent: 0 } })).due).toBe(false)
  })
  it('uses twentieths for a building, above 2^31 cents', () => {
    expect(applied(annualVatRegularisation({ asOf: '2025-12-31', asset: 'immovable', initialVatCents: 2 ** 33, year: taxation(57), reference: taxation(25) })).regularisationCents).toBe(137_438_953)
  })
  it('gives 24 May to the member of an assujetti unique, from 2023 only', () => {
    const input = { asset: 'movable' as const, initialVatCents: 1_000_000, year: taxation(80), reference: taxation(60), singleTaxablePersonOption: true }
    expect(applied(annualVatRegularisation({ asOf: '2025-12-31', ...input })).deadline).toBe('2026-05-24')
    expect(applied(annualVatRegularisation({ asOf: '2022-12-31', ...input })).deadline).toBe('2023-04-24')
  })
  it('refuses a coefficient that is not a whole percent', () => {
    expect(() => annualVatRegularisation({ asOf: '2025-12-31', asset: 'movable', initialVatCents: 1, year: taxation(80.5), reference: full })).toThrow(RangeError)
  })
})

describe('globalVatRegularisation', () => {
  it('pays back the years left on a sale without VAT, and gives the VAT of the attestation', () => {
    const r = applied(globalVatRegularisation({ asOf: '2025-07-01', asset: 'movable', initialVatCents: 1_000_000, firstYear: 2023, event: { kind: 'sale_without_vat' }, reference: full }))
    expect(r).toMatchObject({ remainingYears: 2, regularisationCents: -400_000, certificateVatCents: 400_000 })
    expect(r.sources[0].label).toContain('207, III')
  })
  it('deducts more on a sale with VAT of an asset partly deducted', () => {
    expect(applied(globalVatRegularisation({ asOf: '2025-07-01', asset: 'movable', initialVatCents: 1_000_000, firstYear: 2023, event: { kind: 'sale_with_vat' }, reference: taxation(40) }))).toMatchObject({ regularisationCents: 240_000, certificateVatCents: 0 })
  })
  it('counts the years after the year of the event (BOI-TVA-DED-60-20-10: 7 years for N+12 of 20)', () => {
    expect(applied(globalVatRegularisation({ asOf: '2022-03-15', asset: 'immovable', initialVatCents: 20_000_000, firstYear: 2010, event: { kind: 'no_longer_taxable' }, reference: full }))).toMatchObject({ remainingYears: 7, regularisationCents: -7_000_000 })
  })
  it('applies a new taxation coefficient to the years left', () => {
    expect(applied(globalVatRegularisation({ asOf: '2024-02-01', asset: 'movable', initialVatCents: 1_000_000, firstYear: 2023, event: { kind: 'taxation_change', newPercent: 25 }, reference: full })).regularisationCents).toBe(-450_000)
  })
  it('is nil the last year of the period and for an exempted transfer', () => {
    expect(applied(globalVatRegularisation({ asOf: '2027-12-31', asset: 'movable', initialVatCents: 1_000_000, firstYear: 2023, event: { kind: 'sale_without_vat' }, reference: full }))).toMatchObject({ remainingYears: 0, regularisationCents: 0 })
    expect(applied(globalVatRegularisation({ asOf: '2025-07-01', asset: 'movable', initialVatCents: 1_000_000, firstYear: 2023, event: { kind: 'sale_without_vat' }, reference: full, exempted: true }))).toMatchObject({ regularisationCents: 0, certificateVatCents: 0 })
  })
  it('handles amounts above 2^31 cents', () => {
    expect(applied(globalVatRegularisation({ asOf: '2026-06-30', asset: 'immovable', initialVatCents: 2 ** 33, firstYear: 2020, event: { kind: 'sale_without_vat' }, reference: full }))).toMatchObject({ remainingYears: 13, regularisationCents: -5_583_457_485, certificateVatCents: 5_583_457_485 })
  })
})

describe('vatRepaymentDeadline', () => {
  it('is the 24th of the following month', () => {
    expect(applied(vatRepaymentDeadline({ asOf: '2026-03-10' })).deadline).toBe('2026-04-24')
    expect(applied(vatRepaymentDeadline({ asOf: '2026-12-31' })).deadline).toBe('2027-01-24')
  })
})

describe('investmentGoodYearlyDeduction', () => {
  it('has no rule before 2027', () => {
    expect(investmentGoodYearlyDeduction({ asOf: '2026-12-31', vatCents: 1_000_000, immovable: false, firstYear: 2026, deductiblePercent: 100 }).applicable).toBe(false)
  })
  it('allocates 20 % a year, times the share of the year', () => {
    const r = applied(investmentGoodYearlyDeduction({ asOf: '2027-12-31', vatCents: 1_000_000, immovable: false, firstYear: 2027, deductiblePercent: 80 }))
    expect(r).toMatchObject({ inPeriod: true, lastYear: 2031, allocatedCents: 200_000, deemedIdentical: false, appliedPercent: 80, deductibleCents: 160_000 })
    expect(r.sources.map((s) => s.label)).toEqual(['CIBS, art. L223-24', 'CIBS, art. L223-25', 'CIBS, art. L223-26'])
  })
  it('keeps the share of the first year when the gap is 10 points or less', () => {
    expect(applied(investmentGoodYearlyDeduction({ asOf: '2028-12-31', vatCents: 1_000_000, immovable: false, firstYear: 2027, deductiblePercent: 70, firstYearDeductiblePercent: 60 }))).toMatchObject({ deemedIdentical: true, appliedPercent: 60, deductibleCents: 120_000 })
    expect(applied(investmentGoodYearlyDeduction({ asOf: '2028-12-31', vatCents: 1_000_000, immovable: false, firstYear: 2027, deductiblePercent: 71, firstYearDeductiblePercent: 60 }))).toMatchObject({ deemedIdentical: false, deductibleCents: 142_000 })
    expect(applied(investmentGoodYearlyDeduction({ asOf: '2028-12-31', vatCents: 1_000_000, immovable: false, firstYear: 2027, deductiblePercent: 65, firstYearDeductiblePercent: 60, changeTakenIntoAccount: true }))).toMatchObject({ deemedIdentical: false, appliedPercent: 65 })
  })
  it('allocates 5 % a year over 20 years for a building, and nothing after the period', () => {
    const r = applied(investmentGoodYearlyDeduction({ asOf: '2046-06-30', vatCents: 20_000_000, immovable: true, firstYear: 2027, deductiblePercent: 50 }))
    expect(r).toMatchObject({ inPeriod: true, lastYear: 2046, allocatedCents: 1_000_000, deductibleCents: 500_000 })
    expect(r.sources.at(-1)?.label).toBe('CIBS, art. L231-31')
    expect(applied(investmentGoodYearlyDeduction({ asOf: '2032-06-30', vatCents: 1_000_000, immovable: false, firstYear: 2027, deductiblePercent: 100 }))).toMatchObject({ inPeriod: false, deductibleCents: 0 })
  })
  it('handles amounts above 2^31 cents', () => {
    expect(applied(investmentGoodYearlyDeduction({ asOf: '2027-12-31', vatCents: 2 ** 33, immovable: false, firstYear: 2027, deductiblePercent: 57 }))).toMatchObject({ allocatedCents: 1_717_986_918, deductibleCents: 979_252_543 })
  })
})

describe('fixedAssetBookValue and sectorMemberSales', () => {
  it('records the asset at its price less the deduction, corrected by regularisations', () => {
    expect(applied(fixedAssetBookValue({ asOf: '2026-12-31', priceInclVatCents: 1_200_000, deductionCents: 200_000 })).valueCents).toBe(1_000_000)
    expect(applied(fixedAssetBookValue({ asOf: '2026-12-31', priceInclVatCents: 1_200_000, deductionCents: 90_000 })).valueCents).toBe(1_110_000)
    expect(applied(fixedAssetBookValue({ asOf: '2026-12-31', priceInclVatCents: 1_200_000, deductionCents: 200_000, regularisationsCents: -40_000 })).valueCents).toBe(1_040_000)
    expect(applied(fixedAssetBookValue({ asOf: '2026-12-31', priceInclVatCents: 10_307_921_510, deductionCents: 1_717_986_918 })).valueCents).toBe(2 ** 33)
  })
  it('splits sales to members at 10 % of the receipts', () => {
    expect(applied(sectorMemberSales({ asOf: '2026-12-31', memberSalesCents: 800_000, totalReceiptsCents: 5_000_000 }))).toMatchObject({ limitCents: 500_000, withinLimitCents: 500_000, aboveLimitCents: 300_000 })
    expect(sectorMemberSales({ asOf: '2011-06-11', memberSalesCents: 1, totalReceiptsCents: 1 }).applicable).toBe(false)
  })
})

describe('lowValueGift', () => {
  it('follows the ceilings of 65, 69 and 73 euros', () => {
    expect(applied(lowValueGift({ asOf: '2016-06-12', valueInclVatCents: 6_500 }))).toMatchObject({ ceilingCents: 6_500, lowValue: true, version: 'Cgian42800a2011_06_12' })
    expect(applied(lowValueGift({ asOf: '2016-06-13', valueInclVatCents: 6_900 }))).toMatchObject({ ceilingCents: 6_900, lowValue: true })
    expect(applied(lowValueGift({ asOf: '2021-06-11', valueInclVatCents: 7_300 }))).toMatchObject({ ceilingCents: 6_900, lowValue: false })
    const r = applied(lowValueGift({ asOf: '2026-12-12', valueInclVatCents: 7_300 }))
    expect(r).toMatchObject({ ceilingCents: 7_300, lowValue: true })
    expect(r.sources[0].url).toContain('LEGIARTI000043644622')
    expect(applied(lowValueGift({ asOf: '2026-12-12', valueInclVatCents: 7_301 })).lowValue).toBe(false)
    expect(applied(lowValueGift({ asOf: '2026-12-12', valueInclVatCents: 2 ** 33 })).lowValue).toBe(false)
  })
  it('has no rule before 2011-06-12', () => {
    expect(lowValueGift({ asOf: '2011-06-11', valueInclVatCents: 100 }).applicable).toBe(false)
  })
})

describe('pressVatRate', () => {
  it('is 2,1 % on the mainland and 1,05 % in Guadeloupe, Martinique and La Réunion', () => {
    const r = applied(pressVatRate({ asOf: '2026-12-31', territory: 'mainland', conditionsMet: true }))
    expect(r).toMatchObject({ eligible: true, rateBasisPoints: 210, version: 'Cgi298septies2022_01_01' })
    expect(r.sources[0].url).toContain('LEGIARTI000044983740')
    expect(applied(pressVatRate({ asOf: '2021-06-30', territory: 'overseas', conditionsMet: true })).rateBasisPoints).toBe(105)
    expect(applied(pressVatRate({ asOf: '2026-12-31', territory: 'mainland', conditionsMet: false }))).toMatchObject({ eligible: false, rateBasisPoints: 0 })
  })
  it('covers online press from 2014-02-01 and digitised versions from 2018-03-01', () => {
    expect(applied(pressVatRate({ asOf: '2014-01-31', medium: 'online_service', territory: 'mainland', conditionsMet: true })).eligible).toBe(false)
    expect(applied(pressVatRate({ asOf: '2014-02-01', medium: 'online_service', territory: 'mainland', conditionsMet: true })).rateBasisPoints).toBe(210)
    expect(applied(pressVatRate({ asOf: '2018-02-28', medium: 'digitised', territory: 'mainland', conditionsMet: true })).eligible).toBe(false)
    expect(applied(pressVatRate({ asOf: '2018-03-01', medium: 'digitised', territory: 'overseas', conditionsMet: true })).rateBasisPoints).toBe(105)
  })
  it('follows CIBS L213-212 from 2027, with its other lines', () => {
    const r = applied(pressVatRate({ asOf: '2027-01-01', territory: 'mainland', conditionsMet: true }))
    expect(r.rateBasisPoints).toBe(210)
    expect(r.sources[0].label).toContain('L213-212')
    expect(applied(pressVatRate({ asOf: '2027-01-01', territory: 'overseas', conditionsMet: true })).rateBasisPoints).toBe(105)
    expect(applied(pressVatRate({ asOf: '2027-01-01', operation: 'typesetting_printing', territory: 'mainland', conditionsMet: true })).rateBasisPoints).toBe(1_000)
    expect(applied(pressVatRate({ asOf: '2027-01-01', operation: 'typesetting_printing', territory: 'overseas', conditionsMet: true })).rateBasisPoints).toBe(210)
    expect(applied(pressVatRate({ asOf: '2027-01-01', operation: 'distribution_by_agent', territory: 'mainland', conditionsMet: true }))).toMatchObject({ eligible: true, rateBasisPoints: 0 })
    expect(pressVatRate({ asOf: '2026-12-31', operation: 'typesetting_printing', territory: 'mainland', conditionsMet: true }).applicable).toBe(false)
  })
})

describe('non-profit bodies (CGI 261, 7, 1°)', () => {
  it('follows the indexed limit of the franchise', () => {
    const limits: [string, number][] = [
      ['2014-01-01', 60_000],
      ['2015-06-06', 60_540],
      ['2016-06-13', 61_145],
      ['2017-05-05', 61_634],
      ['2018-06-23', 62_250],
      ['2019-06-08', 63_059],
      ['2020-01-01', 72_000],
      ['2021-06-12', 72_432],
      ['2022-05-07', 73_518],
      ['2023-06-03', 76_679],
      ['2024-06-02', 78_596],
      ['2025-06-19', 80_011],
      ['2026-06-30', 80_011],
      ['2026-07-01', 81_051],
    ]
    for (const [asOf, euros] of limits) {
      expect(applied(nonprofitFranchise({ asOf, previousYearReceiptsCents: euros * 100 })), asOf).toMatchObject({ limitCents: euros * 100, exempt: true })
      expect(applied(nonprofitFranchise({ asOf, previousYearReceiptsCents: euros * 100 + 1 })).exempt, asOf).toBe(false)
    }
    const r = applied(nonprofitFranchise({ asOf: '2026-12-12', previousYearReceiptsCents: 2 ** 33 }))
    expect(r.exempt).toBe(false)
    expect(r.sources[0].url).toContain('LEGIARTI000054374042')
    expect(nonprofitFranchise({ asOf: '2013-07-23', previousYearReceiptsCents: 0 }).applicable).toBe(false)
  })
  it('ends the franchise on the first day of the month after the limit is exceeded', () => {
    expect(applied(nonprofitFranchiseEnd({ asOf: '2026-06-17' })).firstTaxedDay).toBe('2026-07-01')
    expect(applied(nonprofitFranchiseEnd({ asOf: '2025-12-03' })).firstTaxedDay).toBe('2026-01-01')
  })
  it('exempts sales to members within 10 % of the receipts', () => {
    expect(applied(nonprofitMemberSales({ asOf: '2026-12-12', memberSalesCents: 800_000, totalReceiptsCents: 5_000_000 }))).toMatchObject({ limitCents: 500_000, withinLimitCents: 500_000, aboveLimitCents: 300_000 })
    expect(applied(nonprofitMemberSales({ asOf: '2026-12-12', memberSalesCents: 3_000_000_000, totalReceiptsCents: 2 ** 33 }))).toMatchObject({ limitCents: 858_993_459, aboveLimitCents: 2_141_006_541 })
  })
  it('allows 1, 2 or 3 paid directors above 200 000, 500 000 and 1 000 000 euros', () => {
    expect(applied(paidDirectorsAllowed({ asOf: '2026-12-12', averageResourcesCents: 20_000_000 })).directors).toBe(0)
    expect(applied(paidDirectorsAllowed({ asOf: '2026-12-12', averageResourcesCents: 20_000_001 })).directors).toBe(1)
    expect(applied(paidDirectorsAllowed({ asOf: '2026-12-12', averageResourcesCents: 50_000_001 })).directors).toBe(2)
    expect(applied(paidDirectorsAllowed({ asOf: '2026-12-12', averageResourcesCents: 100_000_000 })).directors).toBe(2)
    expect(applied(paidDirectorsAllowed({ asOf: '2026-12-12', averageResourcesCents: 2 ** 33 })).directors).toBe(3)
  })
})

describe('furnishedRentalVat and accommodationService', () => {
  const none = { breakfast: false, regularCleaning: false, linen: false, reception: false }
  const three = { breakfast: true, regularCleaning: true, linen: true, reception: false }
  it('exempts a furnished letting without services', () => {
    expect(applied(furnishedRentalVat({ asOf: '2026-12-12', ...none, habitual: true, hotelSector: false, nightsOffered: 7 }))).toMatchObject({ services: 0, exempt: true })
  })
  it('taxes three services given habitually, until 2023-12-30', () => {
    expect(applied(furnishedRentalVat({ asOf: '2023-12-30', ...three, habitual: true, hotelSector: true, nightsOffered: 90 }))).toMatchObject({ exempt: false, version: 'Cgi261d2017_05_05' })
    expect(applied(furnishedRentalVat({ asOf: '2022-06-30', ...three, habitual: false, hotelSector: true, nightsOffered: 7 })).exempt).toBe(true)
  })
  it('taxes hotel-like stays of 30 nights at most and serviced residences, from 2023-12-31', () => {
    expect(applied(furnishedRentalVat({ asOf: '2023-12-31', ...three, habitual: false, hotelSector: true, nightsOffered: 30 })).exempt).toBe(false)
    expect(applied(furnishedRentalVat({ asOf: '2024-06-30', ...three, habitual: true, hotelSector: true, nightsOffered: 31 })).exempt).toBe(true)
    expect(applied(furnishedRentalVat({ asOf: '2026-12-12', ...three, habitual: true, hotelSector: false, nightsOffered: 365 })).exempt).toBe(false)
  })
  it('has no rule from 2027, when the CIBS takes over', () => {
    expect(furnishedRentalVat({ asOf: '2027-01-01', ...three, habitual: true, hotelSector: true, nightsOffered: 3 }).applicable).toBe(false)
    expect(accommodationService({ asOf: '2026-12-31', ...three, furnished: true, hotelSector: true, nightsOffered: 3 }).applicable).toBe(false)
    expect(applied(accommodationService({ asOf: '2027-01-01', ...three, furnished: true, hotelSector: true, nightsOffered: 30 }))).toMatchObject({ services: 3, accommodation: true, touristOrBusinessUse: true })
    expect(applied(accommodationService({ asOf: '2027-01-01', ...three, furnished: true, hotelSector: true, nightsOffered: 31 }))).toMatchObject({ accommodation: true, touristOrBusinessUse: false })
    expect(applied(accommodationService({ asOf: '2027-01-01', ...none, furnished: true, hotelSector: true, nightsOffered: 3 }))).toMatchObject({ accommodation: false, touristOrBusinessUse: false })
  })
})
