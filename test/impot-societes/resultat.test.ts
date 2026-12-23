import { describe, expect, it } from 'vitest'
import type { Applicable, Dated } from '../../src/api/commun/common.js'
import {
  corporateTaxLiability,
  decliningBalance,
  disposalGainRegime,
  dividendCostShare,
  familyCompanyOption,
  goodwillAmortisation,
  groupDividendDeduction,
  groupHolding,
  highestPaidHeadcount,
  innovativeSmeAmortisation,
  investmentGrantShare,
  netProfit,
  nonProfessionalAssetsTax,
  overseasInvestmentCredit,
  parentSubsidiaryRegime,
  partnerInterestLimit,
  partnersTaxation,
  patronageReduction,
  provisionDeductibility,
  provisionReversalTaxable,
  socialContributionAdvancePayment,
  socialContributionInstalments,
  taxBaseRounding,
  vehicleDepreciationCap,
} from '../../src/api/impot-societes/resultat.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}
const eur = (n: number) => Math.round(n * 100)

describe('partnersTaxation', () => {
  it('has no rule before 2012-05-07', () => {
    expect(partnersTaxation({ asOf: '2012-05-06', form: 'SNC', optedForCorporateTax: false }).applicable).toBe(false)
  })
  it('taxes the partners of an SNC, unless it opted for corporate tax', () => {
    const r = applied(partnersTaxation({ asOf: '2026-12-31', form: 'SNC', optedForCorporateTax: false }))
    expect(r).toMatchObject({ partnersTaxedPersonally: true, someOfThePartnersOnly: false, version: 'Cgi8_2012_05_07' })
    expect(r.sources[0].url).toContain('LEGIARTI000025842591')
    expect(applied(partnersTaxation({ asOf: '2026-12-31', form: 'SNC', optedForCorporateTax: true })).partnersTaxedPersonally).toBe(false)
  })
  it('reads each form', () => {
    const on = (input: Partial<Parameters<typeof partnersTaxation>[0]>) =>
      applied(partnersTaxation({ asOf: '2026-12-31', form: 'SARL', optedForCorporateTax: false, ...input }))
    expect(on({ form: 'SCS' })).toMatchObject({ partnersTaxedPersonally: true, someOfThePartnersOnly: true })
    expect(on({ form: 'civil' }).partnersTaxedPersonally).toBe(true)
    expect(on({ form: 'civil', commercialActivity: true }).partnersTaxedPersonally).toBe(false)
    expect(on({ form: 'SARL' }).partnersTaxedPersonally).toBe(false)
    expect(on({ form: 'SARL', soleNaturalPersonPartner: true }).partnersTaxedPersonally).toBe(true)
    expect(on({ form: 'SARL', optedForPartnershipRegime: true }).partnersTaxedPersonally).toBe(true)
    expect(on({ form: 'SAS', soleNaturalPersonPartner: true }).partnersTaxedPersonally).toBe(false)
    expect(on({ form: 'participation' }).partnersTaxedPersonally).toBe(false)
    expect(on({ form: 'participation', unlimitedPartnersKnown: true })).toMatchObject({ partnersTaxedPersonally: true, someOfThePartnersOnly: true })
  })
})

describe('netProfit', () => {
  const base = { closingAssetsCents: eur(500_000), closingLiabilitiesCents: 0, openingAssetsCents: eur(300_000), openingLiabilitiesCents: 0 }
  it('has no rule before 2019-01-01', () => {
    expect(netProfit({ asOf: '2018-12-31', ...base }).applicable).toBe(false)
  })
  it('is the change in net assets less contributions plus withdrawals', () => {
    const r = applied(
      netProfit({
        asOf: '2026-12-31',
        closingAssetsCents: eur(400_000),
        closingLiabilitiesCents: eur(240_000),
        openingAssetsCents: eur(300_000),
        openingLiabilitiesCents: eur(200_000),
        contributionsCents: eur(20_000),
        withdrawalsCents: eur(15_000),
      }),
    )
    expect(r).toMatchObject({ closingNetAssetsCents: eur(160_000), openingNetAssetsCents: eur(100_000), netProfitCents: eur(55_000) })
    expect(r.sources[0].url).toContain('LEGIARTI000051203585')
  })
  it('deducts merger incorporations from 2019-12-30 only', () => {
    expect(applied(netProfit({ asOf: '2019-12-29', ...base, mergerIncorporationsCents: eur(50_000) })).netProfitCents).toBe(eur(200_000))
    expect(applied(netProfit({ asOf: '2019-12-30', ...base, mergerIncorporationsCents: eur(50_000) })).netProfitCents).toBe(eur(150_000))
  })
  it('handles amounts above 2^31 cents and losses', () => {
    expect(applied(netProfit({ asOf: '2026-12-31', closingAssetsCents: 2 ** 33, closingLiabilitiesCents: 0, openingAssetsCents: 0, openingLiabilitiesCents: 0 })).netProfitCents).toBe(2 ** 33)
    expect(applied(netProfit({ asOf: '2026-12-31', closingAssetsCents: 0, closingLiabilitiesCents: 0, openingAssetsCents: eur(20_000), openingLiabilitiesCents: 0 })).netProfitCents).toBe(-eur(20_000))
  })
})

describe('vehicleDepreciationCap', () => {
  it('has no rule before 2014-01-01', () => {
    expect(vehicleDepreciationCap({ asOf: '2013-12-31', acquiredOn: '2013-01-01', co2GramsPerKm: 100, wltp: false, acquisitionPriceCents: eur(30_000), depreciationCents: eur(6_000) }).applicable).toBe(false)
  })
  it('caps at 18 300 €, or 9 900 € above 200 g, until 2016', () => {
    const car = { acquiredOn: '2015-03-01', wltp: false, acquisitionPriceCents: eur(40_000), depreciationCents: eur(8_000) }
    const r = applied(vehicleDepreciationCap({ asOf: '2016-12-31', ...car, co2GramsPerKm: 10 }))
    expect(r).toMatchObject({ capCents: eur(18_300), version: 'Cgi39_2016_08_10' })
    expect(r.sources[0].url).toContain('LEGIARTI000033021566')
    expect(applied(vehicleDepreciationCap({ asOf: '2014-01-01', ...car, co2GramsPerKm: 201 })).capCents).toBe(eur(9_900))
    expect(applied(vehicleDepreciationCap({ asOf: '2017-01-01', ...car, co2GramsPerKm: 10, acquiredOn: '2017-01-01' })).capCents).toBe(eur(30_000))
  })
  it('caps at 9 900 € above 140 g for a car bought in 2019', () => {
    const r = applied(vehicleDepreciationCap({ asOf: '2019-12-31', acquiredOn: '2019-03-01', co2GramsPerKm: 145, wltp: true, acquisitionPriceCents: eur(40_000), depreciationCents: eur(8_000) }))
    expect(r).toMatchObject({ capCents: eur(9_900), nonDeductibleFraction: 0.7525, nonDeductibleCents: eur(6_020), deductibleCents: eur(1_980), version: 'Cgi39_2019_11_29' })
    expect(r.sources[0].url).toContain('LEGIARTI000039427637')
  })
  it('uses the WLTP thresholds from the version of 2020-03-01', () => {
    const car = { acquiredOn: '2024-02-01', co2GramsPerKm: 55, acquisitionPriceCents: eur(40_600), depreciationCents: eur(8_120) }
    expect(applied(vehicleDepreciationCap({ asOf: '2026-12-31', ...car, wltp: false }))).toMatchObject({ capCents: eur(20_300), nonDeductibleCents: eur(4_060) })
    expect(applied(vehicleDepreciationCap({ asOf: '2026-12-31', ...car, wltp: true })).capCents).toBe(eur(18_300))
    expect(applied(vehicleDepreciationCap({ asOf: '2026-12-31', acquiredOn: '2023-06-15', co2GramsPerKm: 161, wltp: true, acquisitionPriceCents: eur(50_000), depreciationCents: eur(10_000) }))).toMatchObject({ capCents: eur(9_900), nonDeductibleCents: eur(8_020) })
    expect(applied(vehicleDepreciationCap({ asOf: '2026-12-31', acquiredOn: '2021-01-01', co2GramsPerKm: 160, wltp: true, acquisitionPriceCents: eur(18_300), depreciationCents: eur(3_660) }))).toMatchObject({ capCents: eur(18_300), nonDeductibleCents: 0 })
  })
  it('caps an electric car at 30 000 €, above 2^31 cents', () => {
    const r = applied(vehicleDepreciationCap({ asOf: '2027-01-01', acquiredOn: '2026-05-01', co2GramsPerKm: 0, wltp: true, acquisitionPriceCents: 2 ** 33, depreciationCents: 2 ** 32 }))
    expect(r).toMatchObject({ capCents: eur(30_000), nonDeductibleCents: 4_293_467_296, version: 'Cgi39_2027_01_01' })
    expect(r.sources[0].url).toContain('LEGIARTI000053154402')
  })
  it('refuses a negative price', () => {
    expect(() => vehicleDepreciationCap({ asOf: '2026-12-31', acquiredOn: '2024-02-01', co2GramsPerKm: 55, wltp: true, acquisitionPriceCents: -1, depreciationCents: 0 })).toThrow(RangeError)
  })
})

describe('goodwillAmortisation', () => {
  it('has no temporary rule before the version of 2022-01-01', () => {
    expect(applied(goodwillAmortisation({ asOf: '2021-12-31', acquiredOn: '2021-06-01', acquiredFromRelatedCompany: false }))).toMatchObject({ ruleExists: false, deductible: false })
  })
  it('excludes goodwill bought from a related company from 2022-08-18', () => {
    expect(applied(goodwillAmortisation({ asOf: '2022-08-17', acquiredOn: '2022-01-01', acquiredFromRelatedCompany: true })).deductible).toBe(true)
    expect(applied(goodwillAmortisation({ asOf: '2022-08-18', acquiredOn: '2022-01-01', acquiredFromRelatedCompany: true })).deductible).toBe(false)
  })
  it('extends the window from 2025-12-31 to 2029-12-31 on 2026-02-21', () => {
    expect(applied(goodwillAmortisation({ asOf: '2026-02-20', acquiredOn: '2026-01-15', acquiredFromRelatedCompany: false }))).toMatchObject({ windowEnd: '2025-12-31', deductible: false })
    const r = applied(goodwillAmortisation({ asOf: '2026-12-31', acquiredOn: '2026-01-15', acquiredFromRelatedCompany: false }))
    expect(r).toMatchObject({ windowStart: '2022-01-01', windowEnd: '2029-12-31', deductible: true, version: 'Cgi39_2026_02_21' })
    expect(r.sources[0].url).toContain('LEGIARTI000053542680')
  })
})

describe('partnerInterestLimit', () => {
  const base = { asOf: '2026-12-31', interestPaidCents: eur(6_000), sumsLentCents: eur(100_000), limitRate: 0.045, yearFraction: 1, capitalFullyPaidUp: true }
  it('limits the interest to the limit rate', () => {
    expect(applied(partnerInterestLimit(base))).toMatchObject({ interestAtLimitRateCents: eur(4_500), deductibleCents: eur(4_500), nonDeductibleCents: eur(1_500) })
  })
  it('prorates by the part of the year', () => {
    expect(applied(partnerInterestLimit({ ...base, yearFraction: 0.5 })).deductibleCents).toBe(eur(2_250))
  })
  it('deducts nothing while the capital is not fully paid up', () => {
    expect(applied(partnerInterestLimit({ ...base, capitalFullyPaidUp: false }))).toMatchObject({ deductibleCents: 0, nonDeductibleCents: eur(6_000) })
  })
  it('keeps the interest paid when it is under the limit, above 2^31 cents', () => {
    expect(applied(partnerInterestLimit({ ...base, interestPaidCents: eur(1_000), sumsLentCents: 2 ** 33 }))).toMatchObject({ interestAtLimitRateCents: 386_547_057, deductibleCents: eur(1_000), nonDeductibleCents: 0 })
  })
  it('refuses a rate above 1', () => {
    expect(() => partnerInterestLimit({ ...base, limitRate: 4.5 })).toThrow(RangeError)
  })
})

describe('highestPaidHeadcount', () => {
  it('is 5 up to 200 employees and 10 above', () => {
    expect(applied(highestPaidHeadcount({ asOf: '2026-12-31', employees: 200 })).persons).toBe(5)
    expect(applied(highestPaidHeadcount({ asOf: '2026-12-31', employees: 201 })).persons).toBe(10)
    expect(applied(highestPaidHeadcount({ asOf: '2014-01-01', employees: 201 })).persons).toBe(10)
    expect(highestPaidHeadcount({ asOf: '2013-12-31', employees: 201 }).applicable).toBe(false)
  })
})

describe('provisionDeductibility', () => {
  const base = { asOf: '2026-12-31', allowanceCents: eur(10_000) }
  it('has no rule before 2014-01-01', () => {
    expect(provisionDeductibility({ ...base, asOf: '2013-12-31', nature: 'probableLossOrCharge' }).applicable).toBe(false)
  })
  it('deducts a provision for a probable loss booked in the accounts', () => {
    const r = applied(provisionDeductibility({ ...base, nature: 'probableLossOrCharge' }))
    expect(r).toMatchObject({ deductibleCents: eur(10_000), nonDeductibleCents: 0, version: 'Cgi39_2026_02_21' })
    expect(r.sources[0]).toMatchObject({ label: 'CGI, art. 39, 1, 5°' })
    expect(r.sources[0].url).toContain('LEGIARTI000053542680')
    expect(applied(provisionDeductibility({ ...base, asOf: '2014-01-01', nature: 'probableLossOrCharge' })).version).toBe('Cgi39_2014_01_01')
    expect(applied(provisionDeductibility({ ...base, nature: 'probableLossOrCharge', preciseAndProbable: false })).nonDeductibleCents).toBe(eur(10_000))
    expect(applied(provisionDeductibility({ ...base, nature: 'probableLossOrCharge', booked: false })).nonDeductibleCents).toBe(eur(10_000))
  })
  it('adds back retirement allowances and fines, above 2^31 cents', () => {
    for (const nature of ['retirement', 'finesAndPenalties', 'economicRedundancy', 'exchangeRiskOnOptedLoans', 'lentPledgedOrRepoSecurities', 'unsoldStockMarketing'] as const) {
      expect(applied(provisionDeductibility({ asOf: '2027-01-01', nature, allowanceCents: 2 ** 33 }))).toMatchObject({ deductibleCents: 0, nonDeductibleCents: 2 ** 33 })
    }
    expect(applied(provisionDeductibility({ ...base, nature: 'finesAndPenalties' })).sources[0].label).toBe('CGI, art. 39, 2')
  })
  it('limits a loss on a contract in progress to the excess of its cost over its price', () => {
    expect(applied(provisionDeductibility({ ...base, nature: 'lossOnContractInProgress', allowanceCents: eur(50_000), workCostCents: eur(130_000), workPriceCents: eur(100_000) }))).toMatchObject({ deductibleCents: eur(30_000), nonDeductibleCents: eur(20_000) })
  })
  it('asks for an expert above 7 600 € for a work of art', () => {
    expect(applied(provisionDeductibility({ ...base, nature: 'artwork', artworkCostCents: eur(7_600) })).deductibleCents).toBe(eur(10_000))
    expect(applied(provisionDeductibility({ ...base, nature: 'artwork', artworkCostCents: eur(7_600) + 1 })).deductibleCents).toBe(0)
    expect(applied(provisionDeductibility({ ...base, nature: 'artwork', artworkCostCents: eur(7_600) + 1, expertFinding: true })).deductibleCents).toBe(eur(10_000))
  })
  it('adds back investment property impairment up to the latent gains', () => {
    const set = { realValueCents: eur(30_000_000), correctedCostCents: eur(20_000_000), earlierNonDeductibleCents: eur(4_000_000) }
    expect(applied(provisionDeductibility({ ...base, nature: 'investmentPropertyImpairment', allowanceCents: eur(25_000_000), ...set }))).toMatchObject({ deductibleCents: eur(19_000_000), nonDeductibleCents: eur(6_000_000) })
    expect(applied(provisionDeductibility({ ...base, nature: 'realEstateCompanyShares', allowanceCents: eur(5_000_000), ...set })).nonDeductibleCents).toBe(eur(5_000_000))
  })
  it('refuses a negative allowance', () => {
    expect(() => provisionDeductibility({ ...base, nature: 'retirement', allowanceCents: -1 })).toThrow(RangeError)
  })
})

describe('provisionReversalTaxable', () => {
  it('does not tax the part already added back, above 2^31 cents', () => {
    expect(applied(provisionReversalTaxable({ asOf: '2026-12-31', reversalCents: 2 ** 33, nonDeductibleCents: 2 ** 32 }))).toMatchObject({ taxableCents: 2 ** 32, nonTaxableCents: 2 ** 32 })
    expect(applied(provisionReversalTaxable({ asOf: '2014-01-01', reversalCents: eur(1_000), nonDeductibleCents: eur(5_000) }))).toMatchObject({ taxableCents: 0, nonTaxableCents: eur(1_000) })
    expect(provisionReversalTaxable({ asOf: '2013-12-31', reversalCents: eur(1_000), nonDeductibleCents: 0 }).applicable).toBe(false)
  })
})

describe('decliningBalance', () => {
  it('has no rule before 2000-12-31, the version of 2003 the day before 2006-12-31', () => {
    expect(decliningBalance({ asOf: '2000-12-30', usefulLifeYears: 5 }).applicable).toBe(false)
    expect(decliningBalance({ asOf: '2006-12-30', usefulLifeYears: 5 })).toMatchObject({ applicable: true, version: 'Cgi39a2003_12_31' })
  })
  it('reads the versions of 2006, 2009 and 2018', () => {
    expect(applied(decliningBalance({ asOf: '2006-12-31', usefulLifeYears: 5 }))).toMatchObject({ coefficient: 1.75, raisedCoefficient: false, version: 'Cgi39a2006_12_31' })
    const r = applied(decliningBalance({ asOf: '2010-01-01', usefulLifeYears: 10 }))
    expect(r).toMatchObject({ coefficient: 2.25, raisedCoefficient: false, version: 'Cgi39a2009_12_31' })
    expect(r.sources[0].url).toContain('LEGIARTI000039094794')
    expect(applied(decliningBalance({ asOf: '2018-12-30', usefulLifeYears: 4 })).version).toBe('Cgi39a2009_12_31')
  })
  it('raises the coefficients by 0,5 for assets acquired from 2008-12-04 to 2009-12-31', () => {
    expect(applied(decliningBalance({ asOf: '2008-12-03', usefulLifeYears: 5 }))).toMatchObject({ coefficient: 1.75, raisedCoefficient: false })
    const first = applied(decliningBalance({ asOf: '2008-12-04', usefulLifeYears: 3, readOn: '2009-12-31' }))
    expect(first).toMatchObject({ coefficient: 1.75, raisedCoefficient: true, version: 'Cgi39a2008_12_04' })
    expect(first.sources.map((s) => s.url).join()).toContain('LEGIARTI000020042283')
    expect(applied(decliningBalance({ asOf: '2009-06-30', usefulLifeYears: 5 }))).toMatchObject({ coefficient: 2.25, decliningRate: 0.45 })
    // Acquired on 2009-12-31: LEGI ends the raised version that day, the loi still covers it
    expect(applied(decliningBalance({ asOf: '2009-12-31', usefulLifeYears: 10, readOn: '2010-12-31' }))).toMatchObject({ coefficient: 2.75, decliningRate: 0.275, raisedCoefficient: true, version: 'Cgi39a2008_12_04' })
    expect(applied(decliningBalance({ asOf: '2010-01-01', usefulLifeYears: 10 })).coefficient).toBe(2.25)
  })
  it('gives 1,25 for three and four years, 1,75 for five and six, 2,25 above', () => {
    const at = (years: number) => applied(decliningBalance({ asOf: '2026-12-31', usefulLifeYears: years }))
    expect(at(3).coefficient).toBe(1.25)
    expect(at(4)).toMatchObject({ coefficient: 1.25, decliningRate: 0.3125 })
    expect(at(5)).toMatchObject({ coefficient: 1.75, straightLineRate: 0.2, decliningRate: 0.35 })
    expect(at(6).coefficient).toBe(1.75)
    expect(at(6.5).coefficient).toBe(2.25)
    expect(at(10)).toMatchObject({ coefficient: 2.25, decliningRate: 0.225 })
    expect(at(10).sources[0].url).toContain('LEGIARTI000037987291')
  })
  it('gives no coefficient under three years', () => {
    expect(applied(decliningBalance({ asOf: '2026-12-31', usefulLifeYears: 2 }))).toMatchObject({ coefficientExists: false, decliningRate: 0.5 })
  })
})

describe('disposalGainRegime', () => {
  const land = { depreciable: false, depreciationDeductedCents: 0 }
  it('has no rule before 2018-12-01', () => {
    expect(disposalGainRegime({ asOf: '2018-11-30', acquiredOn: '2010-01-01', resultCents: eur(1_000), ...land }).applicable).toBe(false)
  })
  it('is short term under two years, long term from two years day for day', () => {
    expect(applied(disposalGainRegime({ asOf: '2026-03-14', acquiredOn: '2024-03-15', resultCents: eur(10_000), ...land }))).toMatchObject({ heldTwoYears: false, shortTermCents: eur(10_000), longTermCents: 0 })
    const r = applied(disposalGainRegime({ asOf: '2026-03-15', acquiredOn: '2024-03-15', resultCents: eur(10_000), ...land }))
    expect(r).toMatchObject({ twoYearsOn: '2026-03-15', heldTwoYears: true, shortTermCents: 0, longTermCents: eur(10_000), version: 'Cgi39duodecies2025_02_16' })
    expect(r.sources[0].url).toContain('LEGIARTI000051203546')
  })
  it('counts two years from 29 February to 28 February', () => {
    expect(applied(disposalGainRegime({ asOf: '2026-02-28', acquiredOn: '2024-02-29', resultCents: eur(500), ...land }))).toMatchObject({ twoYearsOn: '2026-02-28', heldTwoYears: true })
  })
  it('keeps the gain short term up to the depreciation deducted', () => {
    expect(applied(disposalGainRegime({ asOf: '2026-06-30', acquiredOn: '2019-01-01', depreciable: true, resultCents: eur(50_000), depreciationDeductedCents: eur(30_000) }))).toMatchObject({ shortTermCents: eur(30_000), longTermCents: eur(20_000) })
    expect(applied(disposalGainRegime({ asOf: '2019-06-30', acquiredOn: '2015-01-01', depreciable: true, resultCents: eur(5_000), depreciationDeductedCents: eur(30_000) }))).toMatchObject({ shortTermCents: eur(5_000), longTermCents: 0 })
  })
  it('sorts losses, above 2^31 cents', () => {
    expect(applied(disposalGainRegime({ asOf: '2026-06-30', acquiredOn: '2019-01-01', depreciable: true, resultCents: -eur(8_000), depreciationDeductedCents: eur(30_000) }))).toMatchObject({ shortTermCents: -eur(8_000), longTermCents: 0 })
    expect(applied(disposalGainRegime({ asOf: '2026-06-30', acquiredOn: '2019-01-01', resultCents: -(2 ** 33), ...land }))).toMatchObject({ shortTermCents: 0, longTermCents: -(2 ** 33) })
    expect(applied(disposalGainRegime({ asOf: '2026-06-30', acquiredOn: '2025-01-01', resultCents: -eur(1_000), ...land })).shortTermCents).toBe(-eur(1_000))
  })
})

describe('investmentGrantShare', () => {
  const land = { costCents: 0, depreciationCents: 0, disposedDuringExercice: false }
  it('has no rule before 2006-01-06', () => {
    expect(investmentGrantShare({ asOf: '2006-01-05', grantCents: eur(1_000), asset: { kind: 'nonDepreciable' }, grantYear: 2005, exerciceYear: 2006, alreadyTaxedCents: 0, ...land }).applicable).toBe(false)
  })
  it('follows the depreciation of a depreciable asset', () => {
    const r = applied(investmentGrantShare({ asOf: '2026-12-31', grantCents: eur(30_000), asset: { kind: 'depreciable' }, costCents: eur(100_000), depreciationCents: eur(20_000), grantYear: 2025, exerciceYear: 2026, disposedDuringExercice: false, alreadyTaxedCents: eur(6_000) }))
    expect(r.shareCents).toBe(eur(6_000))
    expect(r.sources[0].url).toContain('LEGIARTI000046868472')
    expect(applied(investmentGrantShare({ asOf: '2019-12-31', grantCents: eur(10_000), asset: { kind: 'depreciable' }, costCents: eur(20_000), depreciationCents: eur(3_333.33), grantYear: 2019, exerciceYear: 2019, disposedDuringExercice: false, alreadyTaxedCents: 0 })).shareCents).toBe(eur(1_666.67))
  })
  it('spreads over the ten years after the grant year without a clause', () => {
    const at = (year: number, grantCents: number, alreadyTaxedCents: number) =>
      applied(investmentGrantShare({ asOf: `${year}-12-31`, grantCents, asset: { kind: 'nonDepreciable' }, grantYear: 2025, exerciceYear: year, alreadyTaxedCents, ...land })).shareCents
    expect(at(2025, eur(50_000), 0)).toBe(0)
    expect(at(2026, eur(50_000), 0)).toBe(eur(5_000))
    expect(at(2035, eur(100_000.01), eur(90_000))).toBe(eur(100_000.01) - eur(90_000))
    expect(at(2036, eur(50_000), eur(50_000))).toBe(0)
  })
  it('spreads over the years of an inalienability clause from the grant year', () => {
    expect(applied(investmentGrantShare({ asOf: '2023-06-30', grantCents: eur(40_000), asset: { kind: 'nonDepreciableInalienable', years: 5 }, grantYear: 2023, exerciceYear: 2023, alreadyTaxedCents: 0, ...land })).shareCents).toBe(eur(8_000))
  })
  it('adds back the rest on disposal, above 2^31 cents', () => {
    expect(applied(investmentGrantShare({ asOf: '2026-12-31', grantCents: 2 ** 33, asset: { kind: 'depreciable' }, costCents: eur(200_000_000), depreciationCents: eur(20_000_000), grantYear: 2024, exerciceYear: 2026, disposedDuringExercice: true, alreadyTaxedCents: 1_717_986_918 })).shareCents).toBe(6_871_947_674)
  })
})

describe('parentSubsidiaryRegime', () => {
  const base = { capitalShare: 0.05, votingShare: 0.05, registeredOrDeposited: true, fullOrBareOwnership: true, acquiredOn: '2025-03-31' }
  it('has no rule before 2019-01-01', () => {
    expect(parentSubsidiaryRegime({ asOf: '2018-12-31', ...base }).applicable).toBe(false)
  })
  it('requires 5 % of the capital and a two-year holding', () => {
    const r = applied(parentSubsidiaryRegime({ asOf: '2026-06-30', ...base }))
    expect(r).toMatchObject({ eligible: true, ordinaryThresholdMet: true, holdingYears: 2, holdingPeriodEnd: '2027-03-31', holdingPeriodDone: false, version: 'Cgi145_2025_02_16' })
    expect(r.sources[0].url).toContain('LEGIARTI000051203497')
    expect(applied(parentSubsidiaryRegime({ asOf: '2019-06-30', ...base, capitalShare: 0.0499, votingShare: 0.1 })).eligible).toBe(false)
  })
  it('accepts 2,5 % and 5 % of the votes under non-profit control, held five years', () => {
    const holding = { ...base, capitalShare: 0.025, votingShare: 0.05, acquiredOn: '2021-06-30' }
    expect(applied(parentSubsidiaryRegime({ asOf: '2026-06-30', ...holding, controlledByNonProfitBodies: true }))).toMatchObject({ eligible: true, nonProfitThresholdMet: true, holdingYears: 5, holdingPeriodEnd: '2026-06-30', holdingPeriodDone: true })
    expect(applied(parentSubsidiaryRegime({ asOf: '2026-06-30', ...holding })).eligible).toBe(false)
  })
  it('excludes usufruct and bearer securities', () => {
    expect(applied(parentSubsidiaryRegime({ asOf: '2026-06-30', ...base, capitalShare: 0.6, fullOrBareOwnership: false })).eligible).toBe(false)
    expect(applied(parentSubsidiaryRegime({ asOf: '2026-06-30', ...base, registeredOrDeposited: false })).eligible).toBe(false)
  })
})

describe('dividendCostShare', () => {
  it('has no rule before 2011-01-01', () => {
    expect(dividendCostShare({ asOf: '2010-12-31', dividendsCents: eur(100_000) }).applicable).toBe(false)
  })
  it('is 5 % within a group before 2016, 1 % from 2016-01-01', () => {
    const group = { dividendsCents: eur(100_000), sameTaxGroup: true }
    const r2015 = applied(dividendCostShare({ asOf: '2015-12-31', ...group }))
    expect(r2015).toMatchObject({ rate: 0.05, reducedRateApplies: false, version: 'Cgi216_2014_12_30' })
    expect(r2015.sources[0].url).toContain('LEGIARTI000030062246')
    expect(applied(dividendCostShare({ asOf: '2016-01-01', ...group }))).toMatchObject({ rate: 0.01, version: 'Cgi216_2016_01_01' })
    expect(applied(dividendCostShare({ asOf: '2014-06-30', dividendsCents: 2 ** 33 }))).toMatchObject({ rate: 0.05, costShareCents: 429_496_730, version: 'Cgi216_2011_01_01' })
  })
  it('is 5 % of the dividends', () => {
    const r = applied(dividendCostShare({ asOf: '2026-12-31', dividendsCents: eur(100_000) }))
    expect(r).toMatchObject({ reducedRateApplies: false, rate: 0.05, costShareCents: eur(5_000), deductedCents: eur(95_000) })
    expect(r.sources[0].url).toContain('LEGIARTI000048831340')
  })
  it('is 1 % within a group, after more than one exercice from 2023-12-31', () => {
    const group = { dividendsCents: eur(100_000), sameTaxGroup: true }
    expect(applied(dividendCostShare({ asOf: '2026-12-31', ...group, membersForMoreThanOneExercice: true }))).toMatchObject({ rate: 0.01, costShareCents: eur(1_000) })
    expect(applied(dividendCostShare({ asOf: '2023-12-31', ...group })).rate).toBe(0.05)
    const before = applied(dividendCostShare({ asOf: '2023-12-30', ...group }))
    expect(before).toMatchObject({ rate: 0.01, version: 'Cgi216_2020_07_25' })
    expect(before.sources[0].url).toContain('LEGIARTI000042159298')
  })
  it('is 1 % for an eligible European subsidiary, above 2^31 cents', () => {
    expect(applied(dividendCostShare({ asOf: '2019-01-01', dividendsCents: 2 ** 33, eligibleEuropeanSubsidiary: true }))).toMatchObject({ costShareCents: 85_899_346, deductedCents: 8_504_035_246, version: 'Cgi216_2019_01_01' })
  })
})

describe('corporateTaxLiability', () => {
  const on = (input: Partial<Parameters<typeof corporateTaxLiability>[0]>) => applied(corporateTaxLiability({ asOf: '2026-12-31', form: 'SARL', ...input }))
  it('has no rule before 2018-06-23', () => {
    expect(corporateTaxLiability({ asOf: '2018-06-22', form: 'SA' }).applicable).toBe(false)
  })
  it('is by law for companies with share capital', () => {
    const r = on({ form: 'SA' })
    expect(r).toMatchObject({ liability: 'byLaw', version: 'Cgi206_2026_07_01' })
    expect(r.sources[0].url).toContain('LEGIARTI000054373514')
    expect(on({ form: 'SAS' }).liability).toBe('byLaw')
    expect(on({ form: 'SAS', optedForPartnershipRegime: true }).liability).toBe('none')
    expect(on({}).liability).toBe('byLaw')
    expect(on({ optedForPartnershipRegime: true }).liability).toBe('none')
    expect(applied(corporateTaxLiability({ asOf: '2019-01-01', form: 'SARL' })).version).toBe('Cgi206_2018_06_23')
  })
  it('is by option for partnerships', () => {
    expect(on({ soleNaturalPersonPartner: true }).liability).toBe('none')
    expect(on({ soleNaturalPersonPartner: true, optedForCorporateTax: true }).liability).toBe('byOption')
    expect(on({ form: 'SNC' }).liability).toBe('none')
    expect(on({ form: 'civil', optedForCorporateTax: true }).liability).toBe('byOption')
    expect(on({ form: 'civil', commercialActivity: true }).liability).toBe('byLaw')
  })
  it('covers the limited partners of an SCS without option', () => {
    expect(on({ form: 'SCS' }).liability).toBe('limitedPartnersShare')
    expect(on({ form: 'SCS', optedForCorporateTax: true }).liability).toBe('byOption')
  })
})

describe('innovativeSmeAmortisation', () => {
  it('has no rule before 2016-01-01', () => {
    expect(innovativeSmeAmortisation({ asOf: '2015-12-31', paidCents: eur(100_000), securitiesValueCents: eur(100_000), totalAssetsCents: eur(10_000_000), shareHeld: 0.2 }).applicable).toBe(false)
  })
  it('amortises over five years within 1 % of the assets and 20 % of the SME', () => {
    const r = applied(innovativeSmeAmortisation({ asOf: '2026-12-31', paidCents: eur(100_000), securitiesValueCents: eur(100_000), totalAssetsCents: eur(10_000_000), shareHeld: 0.2 }))
    expect(r).toMatchObject({ years: 5, annuityCents: eur(20_000), securitiesCapCents: eur(100_000), capRespected: true, holdingRespected: true, allowed: true })
    expect(r.sources[0].url).toContain('LEGIARTI000031817157')
  })
  it('refuses above either limit, above 2^31 cents', () => {
    expect(applied(innovativeSmeAmortisation({ asOf: '2019-01-01', paidCents: eur(100_000), securitiesValueCents: eur(100_000) + 1, totalAssetsCents: eur(10_000_000), shareHeld: 0.1 }))).toMatchObject({ capRespected: false, allowed: false })
    expect(applied(innovativeSmeAmortisation({ asOf: '2026-12-31', paidCents: eur(500_000), securitiesValueCents: eur(500_000), totalAssetsCents: 2 ** 33, shareHeld: 0.2001 }))).toMatchObject({ securitiesCapCents: 85_899_346, capRespected: true, holdingRespected: false, allowed: false })
  })
})

describe('groupHolding', () => {
  it('has no rule before 2015-08-08', () => {
    expect(groupHolding({ asOf: '2013-12-31', capitalSecurities: 1000, heldSecurities: 950 }).applicable).toBe(false)
  })
  it('holds the versions of 2014, at the same 95 % threshold', () => {
    const r = applied(groupHolding({ asOf: '2014-01-01', capitalSecurities: 1000, heldSecurities: 950 }))
    expect(r).toMatchObject({ thresholdRate: 0.95, thresholdMet: true, version: 'Cgi223a2014_01_01' })
    expect(r.sources[0].url).toContain('LEGIARTI000021781788')
    expect(applied(groupHolding({ asOf: '2015-08-07', capitalSecurities: 1000, heldSecurities: 949 }))).toMatchObject({ thresholdMet: false, version: 'Cgi223a2014_12_30' })
  })
  it('requires 95 % at least', () => {
    const r = applied(groupHolding({ asOf: '2026-12-31', capitalSecurities: 1000, heldSecurities: 950 }))
    expect(r).toMatchObject({ holdingRate: 0.95, thresholdMet: true, optionExercices: 5, version: 'Cgi223a2023_12_31' })
    expect(r.sources[0].url).toContain('LEGIARTI000048834056')
    const before = applied(groupHolding({ asOf: '2019-12-31', capitalSecurities: 1000, heldSecurities: 949 }))
    expect(before).toMatchObject({ thresholdMet: false, version: 'Cgi223a2015_08_08' })
    expect(applied(groupHolding({ asOf: '2022-12-31', capitalSecurities: 1000, heldSecurities: 949 })).version).toBe('Cgi223a2021_01_01')
  })
  it('sets aside employees securities up to 10 % of the capital', () => {
    expect(applied(groupHolding({ asOf: '2022-12-31', capitalSecurities: 1000, heldSecurities: 920, employeeSecurities: 40 }))).toMatchObject({ setAsideSecurities: 40, thresholdMet: true })
    expect(applied(groupHolding({ asOf: '2026-12-31', capitalSecurities: 1000, heldSecurities: 850, employeeSecurities: 150 }))).toMatchObject({ setAsideSecurities: 100, thresholdMet: false })
  })
  it('refuses more securities held than the capital has', () => {
    expect(() => groupHolding({ asOf: '2026-12-31', capitalSecurities: 1000, heldSecurities: 1001 })).toThrow(RangeError)
  })
})

describe('nonProfessionalAssetsTax', () => {
  const base = { asOf: '2026-12-31', assetsMarketValueCents: eur(5_000_000), naturalPersonShare: 0.5, passiveIncomeCents: eur(600_000), operatingAndFinancialIncomeCents: eur(1_000_000), baseCents: eur(800_000) }
  it('has no rule before 2026-02-21', () => {
    expect(nonProfessionalAssetsTax({ ...base, asOf: '2026-02-20' }).applicable).toBe(false)
  })
  it('is due for exercices closed from 2026-12-31 only (loi n° 2026-103, art. 7, II)', () => {
    expect(applied(nonProfessionalAssetsTax({ ...base, asOf: '2026-12-30' }))).toMatchObject({ firstClosing: '2026-12-31', exerciceConcerned: false, assetsConditionMet: true, due: false, taxCents: 0 })
    const r = applied(nonProfessionalAssetsTax(base))
    expect(r).toMatchObject({ exerciceConcerned: true, due: true })
    expect(r.sources[1].url).toContain('LEGIARTI000053511615')
  })
  it('is 20 % of the base when the three conditions are met', () => {
    const r = applied(nonProfessionalAssetsTax(base))
    expect(r).toMatchObject({ assetsConditionMet: true, holdingConditionMet: true, passiveIncomeConditionMet: true, due: true, rate: 0.2, taxCents: eur(160_000) })
    expect(r.sources[0].url).toContain('LEGIARTI000053542687')
  })
  it('is not due under 5 M€ of assets, at 50 % of passive income, or under 50 % held', () => {
    expect(applied(nonProfessionalAssetsTax({ ...base, assetsMarketValueCents: eur(5_000_000) - 1 }))).toMatchObject({ assetsConditionMet: false, taxCents: 0 })
    expect(applied(nonProfessionalAssetsTax({ ...base, passiveIncomeCents: eur(500_000) }))).toMatchObject({ passiveIncomeConditionMet: false, due: false })
    expect(applied(nonProfessionalAssetsTax({ ...base, naturalPersonShare: 0.4999 }))).toMatchObject({ holdingConditionMet: false, due: false })
  })
  it('counts decision power in fact, above 2^31 cents', () => {
    expect(applied(nonProfessionalAssetsTax({ ...base, asOf: '2027-06-30', naturalPersonShare: 0.4999, decisionPowerInFact: true, baseCents: 2 ** 33 }))).toMatchObject({ due: true, taxCents: 1_717_986_918 })
  })
})

describe('patronageReduction', () => {
  const small = { giftsCents: eur(5_000), turnoverCents: eur(800_000) }
  it('has no rule before 2018-12-31', () => {
    expect(patronageReduction({ asOf: '2018-12-30', ...small }).applicable).toBe(false)
  })
  it('is 60 % of the gifts within 20 000 € or 5 per mille of the turnover', () => {
    const r = applied(patronageReduction({ asOf: '2026-12-31', ...small }))
    expect(r).toMatchObject({ ceilingCents: eur(20_000), reductionCents: eur(3_000), carriedForwardCents: 0, declarationRequired: false, version: 'Cgi238bis2026_07_10' })
    expect(r.sources[0].url).toContain('LEGIARTI000054402913')
    expect(applied(patronageReduction({ asOf: '2022-01-01', giftsCents: eur(40_000), giftsToAidBodiesCents: eur(10_000), turnoverCents: eur(10_000_000) }))).toMatchObject({ ceilingCents: eur(50_000), reductionCents: eur(30_000) })
  })
  it('carries the excess forward', () => {
    expect(applied(patronageReduction({ asOf: '2026-12-31', giftsCents: eur(30_000), turnoverCents: eur(800_000) }))).toMatchObject({ retainedGiftsCents: eur(20_000), reductionCents: eur(12_000), carriedForwardCents: eur(10_000), declarationRequired: true })
  })
  it('had no floor in the version of 2018, 10 000 € in that of 2019', () => {
    expect(applied(patronageReduction({ asOf: '2019-12-30', ...small }))).toMatchObject({ ceilingCents: eur(4_000), reductionCents: eur(2_400), carriedForwardCents: eur(1_000), version: 'Cgi238bis2018_12_31' })
    expect(applied(patronageReduction({ asOf: '2019-12-31', giftsCents: eur(15_000), turnoverCents: eur(800_000) }))).toMatchObject({ ceilingCents: eur(10_000), reductionCents: eur(6_000), version: 'Cgi238bis2019_12_31' })
  })
  it('drops to 40 % above 2 M€ from 2020-12-31, aid bodies aside', () => {
    const big = { giftsCents: eur(3_000_000), giftsToAidBodiesCents: eur(500_000), turnoverCents: eur(2_000_000_000) }
    expect(applied(patronageReduction({ asOf: '2020-12-30', ...big })).reductionCents).toBe(eur(2_100_000))
    expect(applied(patronageReduction({ asOf: '2020-12-31', ...big }))).toMatchObject({ ceilingCents: eur(10_000_000), reductionCents: eur(1_900_000) })
  })
  it('drops the declaration in the version of 2027-01-01', () => {
    const r = applied(patronageReduction({ asOf: '2027-12-31', giftsCents: eur(15_000), turnoverCents: eur(800_000) }))
    expect(r).toMatchObject({ reductionCents: eur(9_000), declarationRequired: false, version: 'Cgi238bis2027_01_01' })
    expect(r.sources[0].url).toContain('LEGIARTI000054140350')
  })
})

describe('familyCompanyOption', () => {
  const base = { asOf: '2026-12-31', isSarl: true, eligibleActivity: true, allPartnersFamily: true, allPartnersAgree: true }
  it('has no rule before 2005-01-01', () => {
    expect(familyCompanyOption({ ...base, asOf: '2004-12-31' }).applicable).toBe(false)
  })
  it('needs a family SARL with an eligible activity and the agreement of all', () => {
    const r = applied(familyCompanyOption(base))
    expect(r.optionPossible).toBe(true)
    expect(r.sources[0].url).toContain('LEGIARTI000006309269')
    expect(applied(familyCompanyOption({ ...base, allPartnersFamily: false })).optionPossible).toBe(false)
    expect(applied(familyCompanyOption({ ...base, eligibleActivity: false })).optionPossible).toBe(false)
    expect(applied(familyCompanyOption({ ...base, allPartnersAgree: false })).optionPossible).toBe(false)
    expect(applied(familyCompanyOption({ ...base, isSarl: false })).optionPossible).toBe(false)
  })
})

describe('overseasInvestmentCredit', () => {
  it('has no rule before 2018-12-31', () => {
    expect(overseasInvestmentCredit({ asOf: '2018-12-30', baseCents: eur(100_000), subjectToCorporateTax: true }).applicable).toBe(false)
  })
  it('is 35 % under corporate tax, in Guyane too', () => {
    const r = applied(overseasInvestmentCredit({ asOf: '2026-12-31', baseCents: eur(100_000), subjectToCorporateTax: true, inGuyaneOrMayotte: true }))
    expect(r).toMatchObject({ rate: 0.35, creditCents: eur(35_000), version: 'Cgi244quaterw2026_01_01' })
    expect(r.sources[0].url).toContain('LEGIARTI000053544344')
  })
  it('is 38,25 % under income tax, 45,9 % in Guyane and Mayotte', () => {
    expect(applied(overseasInvestmentCredit({ asOf: '2019-01-01', baseCents: 2 ** 33, subjectToCorporateTax: false }))).toMatchObject({ rate: 0.3825, creditCents: 3_285_649_981, version: 'Cgi244quaterw2018_12_31' })
    expect(applied(overseasInvestmentCredit({ asOf: '2022-06-30', baseCents: eur(100_000), subjectToCorporateTax: false, inGuyaneOrMayotte: true })).creditCents).toBe(eur(45_900))
    expect(applied(overseasInvestmentCredit({ asOf: '2022-06-30', baseCents: eur(100_000), subjectToCorporateTax: false, inGuyaneOrMayotte: true, excludedFromIncrease: true })).creditCents).toBe(eur(38_250))
  })
  it('is 25 % for some fishing vessels from 2024-03-29', () => {
    const vessel = { baseCents: eur(100_000), subjectToCorporateTax: true, reducedRateFishingVessel: true }
    expect(applied(overseasInvestmentCredit({ asOf: '2024-03-28', ...vessel })).rate).toBe(0.35)
    const r = applied(overseasInvestmentCredit({ asOf: '2024-03-29', ...vessel }))
    expect(r).toMatchObject({ rate: 0.25, creditCents: eur(25_000) })
    expect(r.sources[0].url).toContain('LEGIARTI000049333125')
  })
})

describe('socialContributionInstalments', () => {
  it('has no rule before 2010-05-01', () => {
    expect(socialContributionInstalments({ asOf: '2010-04-30', previousCorporateTaxCents: eur(1_763_000), allowanceCents: eur(763_000) }).applicable).toBe(false)
  })
  it('is 3,3 % of the previous corporate tax above the allowance', () => {
    const r = applied(socialContributionInstalments({ asOf: '2026-12-31', previousCorporateTaxCents: eur(1_763_000), allowanceCents: eur(763_000), alreadyPaidCents: eur(16_500), expectedContributionCents: eur(30_000) }))
    expect(r).toMatchObject({ baseCents: eur(1_000_000), totalCents: eur(33_000), instalments: 4, mayStopPaying: false })
    expect(r.sources[0].url).toContain('LEGIARTI000022178453')
    expect(applied(socialContributionInstalments({ asOf: '2026-12-31', previousCorporateTaxCents: eur(763_000), allowanceCents: eur(763_000) })).totalCents).toBe(0)
  })
  it('lets the company stop once the expected contribution is paid, above 2^31 cents', () => {
    expect(applied(socialContributionInstalments({ asOf: '2026-12-31', previousCorporateTaxCents: 2 ** 33, allowanceCents: eur(763_000), alreadyPaidCents: eur(16_500), expectedContributionCents: eur(16_500) }))).toMatchObject({ totalCents: 280_949_942, mayStopPaying: true })
  })
})

describe('groupDividendDeduction', () => {
  const base = { dividendsCents: eur(100_000), parentSubsidiaryRegime: false, payerMemberForMoreThanOneExercice: true }
  it('has no rule before 2014-01-01', () => {
    expect(groupDividendDeduction({ ...base, asOf: '2013-12-31' }).applicable).toBe(false)
  })
  it('takes off all the dividends outside the parent-subsidiary regime to 2018, 99 % from 2019', () => {
    expect(applied(groupDividendDeduction({ ...base, asOf: '2018-12-31' }))).toMatchObject({ deductedRate: 1, deductedCents: eur(100_000), version: 'Cgi223b2016_01_01' })
    const r = applied(groupDividendDeduction({ ...base, asOf: '2019-01-01' }))
    expect(r).toMatchObject({ deductedRate: 0.99, deductedCents: eur(99_000), version: 'Cgi223b2019_01_01' })
    expect(r.sources[0].url).toContain('LEGIARTI000037987511')
    expect(applied(groupDividendDeduction({ ...base, asOf: '2026-12-31' })).version).toBe('Cgi223b2023_12_31')
  })
  it('takes off the 5 % quote-part of the parent-subsidiary regime in 2014 and 2015 only', () => {
    const mere = { ...base, parentSubsidiaryRegime: true }
    expect(applied(groupDividendDeduction({ ...mere, asOf: '2015-12-31' }))).toMatchObject({ costShareDeductedCents: eur(5_000), deductedCents: eur(5_000) })
    expect(applied(groupDividendDeduction({ ...mere, asOf: '2016-01-01' }))).toMatchObject({ costShareDeductedCents: 0, deductedCents: 0 })
  })
  it('takes off nothing when the payer is not a member for more than one exercice, above 2^31 cents', () => {
    expect(applied(groupDividendDeduction({ ...base, asOf: '2026-12-31', payerMemberForMoreThanOneExercice: false })).deductedCents).toBe(0)
    expect(applied(groupDividendDeduction({ ...base, asOf: '2026-12-31', dividendsCents: 2 ** 33 })).deductedCents).toBe(8_504_035_246)
  })
})

describe('socialContributionAdvancePayment', () => {
  const base = { allowanceCents: eur(763_000) }
  it('has no rule before 2005-01-01', () => {
    expect(socialContributionAdvancePayment({ ...base, asOf: '2004-12-31', referenceTaxCents: eur(1_000_000) }).applicable).toBe(false)
  })
  it('dispenses the versements when the contribution is 3 000 € or less', () => {
    expect(applied(socialContributionAdvancePayment({ ...base, asOf: '2026-03-15', referenceTaxCents: eur(853_000) }))).toMatchObject({ baseCents: eur(90_000), contributionCents: eur(2_970), exempt: true, instalmentCents: 0 })
    expect(applied(socialContributionAdvancePayment({ ...base, asOf: '2026-03-15', referenceTaxCents: eur(853_909.09) }))).toMatchObject({ contributionCents: eur(3_000), exempt: true })
    const r = applied(socialContributionAdvancePayment({ ...base, asOf: '2026-06-15', referenceTaxCents: eur(1_063_000) }))
    expect(r).toMatchObject({ contributionCents: eur(9_900), exempt: false, instalmentCents: eur(2_475), version: 'Cgian3366l2005_01_01' })
    expect(r.sources[0].url).toContain('LEGIARTI000006299617')
  })
  it('brings the reference tax to twelve months, above 2^31 cents', () => {
    expect(applied(socialContributionAdvancePayment({ ...base, asOf: '2026-06-15', referenceTaxCents: eur(1_500_000), referenceMonths: 15 }))).toMatchObject({ referenceTaxTwelveMonthsCents: eur(1_200_000), baseCents: eur(437_000), instalmentCents: 360_525 })
    expect(applied(socialContributionAdvancePayment({ ...base, asOf: '2026-12-15', referenceTaxCents: 2 ** 33 })).instalmentCents).toBe(70_237_485)
  })
})

describe('taxBaseRounding', () => {
  it('has no rule before 2002-03-31', () => {
    expect(taxBaseRounding({ asOf: '2002-03-30', amountCents: 150 }).applicable).toBe(false)
  })
  it('rounds to the nearest euro, 0,50 counting for one, negative amounts like their absolute value', () => {
    expect(applied(taxBaseRounding({ asOf: '2026-12-31', amountCents: 123_449 }))).toMatchObject({ roundedCents: 123_400, euros: 1_234 })
    const r = applied(taxBaseRounding({ asOf: '2002-03-31', amountCents: 123_450 }))
    expect(r).toMatchObject({ roundedCents: 123_500, version: 'Cgi1649undecies2002_03_31' })
    expect(r.sources[0].url).toContain('LEGIARTI000006306979')
    expect(applied(taxBaseRounding({ asOf: '2026-12-31', amountCents: -250 })).roundedCents).toBe(-300)
    expect(applied(taxBaseRounding({ asOf: '2026-12-31', amountCents: -249 })).roundedCents).toBe(-200)
  })
  it('handles amounts above 2^31 cents', () => {
    expect(applied(taxBaseRounding({ asOf: '2026-12-31', amountCents: 2 ** 33 })).roundedCents).toBe(8_589_934_600)
  })
})
