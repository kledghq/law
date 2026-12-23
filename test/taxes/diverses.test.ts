import { describe, expect, it } from 'vitest'
import type { Applicable, Dated } from '../../src/api/commun/common.js'
import {
  c3sContribution,
  c3sLiableForm,
  developmentTaxAmount,
  lowEmissionVehicle,
  printedAdvertisingReturn,
  commercialWastelandTax,
  cryptoAssetAccountsDeclaration,
  cryptoAssetAccountsFine,
  developmentTax,
  fleetIncentiveTax,
  insurancePremiumTax,
  printedAdvertisingTax,
  tascom,
} from '../../src/index.js'

function ok<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}

describe('3916-bis (CGI art. 1649 bis C) and its fine (art. 1736, X)', () => {
  const sas = { holder: 'commercialCompany' as const, establishedInFrance: true, foreignAccounts: true }
  it('binds a SAS only from 31 December 2023', () => {
    expect(cryptoAssetAccountsDeclaration({ asOf: '2019-12-31', ...sas }).applicable).toBe(false)
    expect(ok(cryptoAssetAccountsDeclaration({ asOf: '2023-12-30', ...sas })).required).toBe(false)
    const r = ok(cryptoAssetAccountsDeclaration({ asOf: '2023-12-31', ...sas }))
    expect(r.required).toBe(true)
    expect(r.form).toBe('3916-bis')
    expect(r.sources[0]!.url).toContain('LEGIARTI000048844130')
    expect(ok(cryptoAssetAccountsDeclaration({ asOf: '2020-01-01', ...sas, holder: 'nonCommercialCompany' })).required).toBe(true)
  })
  it('adds non-fungible crypto-assets from 1 July 2026', () => {
    const nft = { ...sas, foreignAccounts: false, foreignNonFungibleCryptoAssets: true }
    expect(ok(cryptoAssetAccountsDeclaration({ asOf: '2026-06-30', ...nft })).required).toBe(false)
    expect(ok(cryptoAssetAccountsDeclaration({ asOf: '2026-07-01', ...nft })).required).toBe(true)
  })
  it('fines 750 € per account, 1 500 € above 50 000 €, capped at 10 000 €', () => {
    expect(cryptoAssetAccountsFine({ asOf: '2019-12-31', undeclared: 2, omissions: 0, highestValueCents: 100_000 }).applicable).toBe(false)
    expect(ok(cryptoAssetAccountsFine({ asOf: '2020-01-01', undeclared: 2, omissions: 1, highestValueCents: 100_000 })).fineCents).toBe(162_500)
    expect(ok(cryptoAssetAccountsFine({ asOf: '2024-05-15', undeclared: 1, omissions: 1, highestValueCents: 5_000_000 })).fineCents).toBe(87_500)
    expect(ok(cryptoAssetAccountsFine({ asOf: '2025-05-15', undeclared: 1, omissions: 1, highestValueCents: 5_000_001 })).fineCents).toBe(175_000)
    const capped = ok(cryptoAssetAccountsFine({ asOf: '2030-01-01', undeclared: 3, omissions: 2, highestValueCents: 2_500_000_000 }))
    expect(capped.fineCents).toBe(500_000)
    expect(capped.capCents).toBe(1_000_000)
  })
})

describe('C3S (CSS art. L137-30 to L137-35, L651-1 to L651-5-3)', () => {
  it('reads the 2018 rules from CSS art. L651', () => {
    const r = ok(c3sContribution({ year: 2018, legalForm: 'SAS', turnoverCents: 2_500_000_000 }))
    expect(r.sources.map((s) => s.label)).toEqual(['CSS, art. L651-1', 'CSS, art. L651-3', 'CSS, art. L651-5-3'])
    expect(r.contributionCents).toBe(960_000)
    expect(r.deadline).toBe('2018-05-15')
  })
  it('charges 0.16 % above 19 M€, declared by 15 May', () => {
    const small = ok(c3sContribution({ year: 2026, legalForm: 'SAS', turnoverCents: 80_000_000 }))
    expect(small.contributionCents).toBe(0)
    expect(small.declarationRequired).toBe(false)
    expect(ok(c3sContribution({ year: 2026, legalForm: 'SAS', turnoverCents: 1_900_000_000 })).declarationRequired).toBe(false)
    const big = ok(c3sContribution({ year: 2026, legalForm: 'SAS', turnoverCents: 2_500_000_000 }))
    expect(big.rateBp).toBe(16)
    expect(big.baseCents).toBe(600_000_000)
    expect(big.contributionCents).toBe(960_000)
    expect(big.declarationRequired).toBe(true)
    expect(big.deadline).toBe('2026-05-15')
    expect(big.sources[0]!.label).toBe('CSS, art. L137-30')
    const paper = ok(c3sContribution({ year: 2027, legalForm: 'SAS', turnoverCents: 2_500_000_000, electronicFiling: false, paidOtherwiseCents: 960_000 }))
    expect(paper.filingSurchargeCents).toBe(1_920)
    expect(paper.paymentSurchargeCents).toBe(1_920)
    expect(ok(c3sContribution({ year: 2026, legalForm: 'other', turnoverCents: 2_500_000_000 })).contributionCents).toBe(0)
  })
})

describe('TASCOM (loi n° 72-657, art. 3 and 4)', () => {
  const shop = { salesAreaM2: 1000, openedFrom1960: true, turnoverCents: 200_000_000 }
  it('has no rule before 2015', () => {
    expect(tascom({ year: 2014, ...shop }).applicable).toBe(false)
  })
  it('applies the thresholds of 400 m² and 460 000 €', () => {
    expect(ok(tascom({ year: 2018, ...shop, salesAreaM2: 400 })).liable).toBe(false)
    expect(ok(tascom({ year: 2018, ...shop, salesAreaM2: 500, turnoverCents: 45_999_999 })).liable).toBe(false)
    expect(ok(tascom({ year: 2018, ...shop, salesAreaM2: 500, turnoverCents: 46_000_000 })).liable).toBe(true)
  })
  it('computes the rate per m² and the increases', () => {
    const low = ok(tascom({ year: 2018, ...shop }))
    expect(low.ratePerM2).toBe(5.74)
    expect(low.taxCents).toBe(574_000)
    expect(low.deadline).toBe('2018-06-14')
    expect(low.form).toBe('3350-SD')
    const mid = ok(tascom({ year: 2020, ...shop, turnoverCents: 800_000_000 }))
    expect(mid.ratePerM2).toBe(21.49)
    expect(mid.taxCents).toBe(2_149_000)
    const large = ok(tascom({ year: 2026, salesAreaM2: 10000, openedFrom1960: true, turnoverCents: 15_000_000_000 }))
    expect(large.baseCents).toBe(44_356_000)
    expect(large.additionalCents).toBe(22_178_000)
    expect(large.taxCents).toBe(66_534_000)
    expect(large.instalmentCents).toBe(33_267_000)
    const fuel = ok(tascom({ year: 2024, ...shop, salesAreaM2: 930, fuelSales: true, fuelPositions: 1 }))
    expect(fuel.taxableAreaM2).toBe(1000)
    expect(fuel.taxCents).toBe(832_000)
    const qpv = ok(tascom({ year: 2026, salesAreaM2: 500, openedFrom1960: true, turnoverCents: 100_000_000, priorityDistrict: true }))
    expect(qpv.reductionPercent).toBe(20)
    expect(qpv.franchiseCents).toBe(150_000)
    expect(qpv.taxCents).toBe(79_600)
  })
})

describe('Taxe sur les friches commerciales (CGI art. 1530)', () => {
  const base = { instituted: true, valuedUnder1498: true, yearsWithoutActivity: 2, unoccupied: true, vacancyBeyondControl: false, baseCents: 3_000_000_000 }
  it('rises from 10 % to 20 % with the year of imposition', () => {
    expect(commercialWastelandTax({ asOf: '2013-12-31', ...base, taxYearRank: 1 }).applicable).toBe(false)
    expect(ok(commercialWastelandTax({ asOf: '2026-01-01', ...base, taxYearRank: 2 })).taxCents).toBe(450_000_000)
    expect(ok(commercialWastelandTax({ asOf: '2026-01-01', ...base, taxYearRank: 1, vacancyBeyondControl: true })).due).toBe(false)
  })
})

describe("Taxe d'aménagement and taxe d'archéologie préventive", () => {
  const warehouse = {
    completionDate: '2025-03-01',
    ileDeFrance: false,
    areaM2: 200,
    premises: 'industrialWarehouseOrParking' as const,
    communalRatePercent: 5,
    departmentalRatePercent: 2.5,
    affectsSubsoil: true,
  }
  it('has no rule in the CGI before 1 September 2022', () => {
    expect(developmentTax({ permitDate: '2022-08-31', ...warehouse }).applicable).toBe(false)
  })
  it('halves the value for a warehouse and declares within 90 days of completion', () => {
    const r = ok(developmentTax({ permitDate: '2024-07-01', ...warehouse }))
    expect(r.valuePerM2Cents).toBe(91_400)
    expect(r.reducedValuePerM2Cents).toBe(45_700)
    expect(r.baseCents).toBe(9_140_000)
    expect(r.archaeologyTaxCents).toBe(36_560)
    expect(r.ratesWithinBounds).toBe(true)
    expect(r.exigibleOn).toBe('2025-03-01')
    expect(r.declarationDeadline).toBe('2025-05-30')
    expect(r.instalmentDeclarationDeadline).toBeNull()
  })
  it('handles large sites and rates out of bounds', () => {
    const r = ok(developmentTax({ permitDate: '2026-07-01', ...warehouse, areaM2: 60000, communalRatePercent: 6, instalments: true }))
    expect(r.baseCents).toBe(2_676_000_000)
    expect(r.ratesWithinBounds).toBe(false)
    expect(r.instalmentDeclarationDeadline).toBe('2027-01-31')
  })
})

describe('Taxe sur les conventions d’assurances paid by the insured', () => {
  const policy = { category: 'fireIndustrialCommercialCraftProperty' as const, premiumsCents: 123_456, riskLocation: 'france' as const, subscriberEstablishedInFrance: true, insurerPays: false }
  it('moves the professional fire rate from 7 % to 12 % on 16 February 2025', () => {
    expect(insurancePremiumTax({ premiumDueDate: '2014-12-31', ...policy }).applicable).toBe(false)
    const before = ok(insurancePremiumTax({ premiumDueDate: '2025-02-15', ...policy }))
    expect(before.ratePercent).toBe(7)
    expect(before.taxCents).toBe(8_642)
    expect(before.paidByInsured).toBe(true)
    expect(before.paymentDeadline).toBe('2025-03-15')
    expect(before.form).toBe('2787')
    expect(ok(insurancePremiumTax({ premiumDueDate: '2025-02-16', ...policy })).taxCents).toBe(14_815)
  })
  it('exempts risks abroad and leaves the tax to a French insurer', () => {
    expect(ok(insurancePremiumTax({ premiumDueDate: '2026-01-31', ...policy, riskLocation: 'abroad' })).exempt).toBe(true)
    expect(ok(insurancePremiumTax({ premiumDueDate: '2026-01-31', ...policy, insurerPays: true })).paidByInsured).toBe(false)
    expect(ok(insurancePremiumTax({ premiumDueDate: '2026-07-01', ...policy, category: 'other', premiumsCents: 3_000_000_000 })).taxCents).toBe(270_000_000)
  })
})

describe('Taxe sur les imprimés publicitaires', () => {
  it('uses CGI art. 302 bis MA for expenses up to 2023, the CIBS from 2024', () => {
    const old = ok(printedAdvertisingTax({ expensesYear: 2023, expensesCents: 1_234_567, turnoverExpensesYearCents: 76_300_001, turnoverYearBeforeCents: 0 }))
    expect(old.sources[0]!.label).toBe('CGI, art. 302 bis MA')
    expect(old.taxCents).toBe(12_346)
    expect(old.marchReturnOf).toBe('2024-03-01')
    expect(ok(printedAdvertisingTax({ expensesYear: 2023, expensesCents: 1_234_567, turnoverExpensesYearCents: 76_300_000, turnoverYearBeforeCents: 0 })).liable).toBe(false)
    const cibs = ok(printedAdvertisingTax({ expensesYear: 2024, expensesCents: 1_234_567, turnoverExpensesYearCents: 0, turnoverYearBeforeCents: 200_000_000 }))
    expect(cibs.taxCents).toBe(12_346)
  })
  it('exempts exactly 763 000 € only from 2027', () => {
    const at = { expensesCents: 1_000_000, turnoverExpensesYearCents: 0, turnoverYearBeforeCents: 76_300_000 }
    expect(ok(printedAdvertisingTax({ expensesYear: 2026, ...at })).taxCents).toBe(10_000)
    expect(ok(printedAdvertisingTax({ expensesYear: 2027, ...at })).liable).toBe(false)
    expect(ok(printedAdvertisingTax({ expensesYear: 2027, expensesCents: 3_000_000_000, turnoverExpensesYearCents: 0, turnoverYearBeforeCents: 50_000_000_000 })).taxCents).toBe(30_000_000)
  })
})

describe('Taxe incitative véhicules à faibles émissions (CIBS art. L421-132-2)', () => {
  it('multiplies tariff, gap and renewal rate', () => {
    expect(fleetIncentiveTax({ year: 2024, vehicles: 120, fleetSize: 120, touristLowEmission: 0, touristLowCarbon: 0, otherLowEmission: 0, otherLowCarbon: 0, integratedVehicles: 0, shortLeaseDays: 0 }).applicable).toBe(false)
    const r = ok(fleetIncentiveTax({ year: 2025, vehicles: 125, fleetSize: 120, touristLowEmission: 4, touristLowCarbon: 2, otherLowEmission: 1.5, otherLowCarbon: 2, integratedVehicles: 20, shortLeaseDays: 1825, renewalFleetSize: 125 }))
    expect(r.liable).toBe(true)
    expect(r.adjustedLowEmissionSize).toBe(15)
    expect(r.gap).toBe(3)
    expect(r.renewalRate).toBe(0.2)
    expect(r.taxCents).toBe(120_000)
    const neg = ok(fleetIncentiveTax({ year: 2027, vehicles: 100, fleetSize: 100, touristLowEmission: 30, touristLowCarbon: 0, otherLowEmission: 0, otherLowCarbon: 0, integratedVehicles: 30, shortLeaseDays: 0 }))
    expect(neg.taxCents).toBe(0)
    const small = ok(fleetIncentiveTax({ year: 2026, vehicles: 10, fleetSize: 10, touristLowEmission: 0, touristLowCarbon: 0, otherLowEmission: 0, otherLowCarbon: 0, integratedVehicles: 5, shortLeaseDays: 0 }))
    expect(small.liable).toBe(false)
    expect(small.taxCents).toBe(0)
  })
})

describe('printedAdvertisingReturn (CIBS art. D454-9, D161-27, A161-28; CGI art. 302 bis MA, V)', () => {
  it('puts the expenses from 2025 on the CA3 of March or of the first quarter, due between the 15 and the 24 April', () => {
    const r = ok(printedAdvertisingReturn({ expensesYear: 2025, vatRegime: 'monthly', filingDay: 19 }))
    expect(r).toMatchObject({ form: 'CA3', return: 'CA3-march', annex: '3310-A', returnPeriodEnd: '2026-03-31', exerciceHolding: null, line: '47', code: 4213, dueDate: '2026-04-19' })
    expect(r.sources.map((x) => x.label)).toEqual(expect.arrayContaining(['CIBS, art. D454-9', 'CIBS, art. D161-27', 'CIBS, art. L454-34']))
    const q = ok(printedAdvertisingReturn({ expensesYear: 2025, vatRegime: 'quarterly' }))
    expect(q).toMatchObject({ return: 'CA3-first-quarter', dueDate: null })
    expect(() => printedAdvertisingReturn({ expensesYear: 2025, vatRegime: 'monthly', filingDay: 25 })).toThrow(RangeError)
  })
  it('puts them on the CA12 of the exercice running on 31 December at the simplified regime', () => {
    const r = ok(printedAdvertisingReturn({ expensesYear: 2026, vatRegime: 'simplified', exerciceEnd: '2026-12-31' }))
    expect(r).toMatchObject({ form: 'CA12', return: 'CA12', annex: null, exerciceHolding: '2026-12-31', returnPeriodEnd: '2026-12-31', dueDate: '2027-05-04', line: null })
    expect(ok(printedAdvertisingReturn({ expensesYear: 2025, vatRegime: 'simplified', exerciceEnd: '2026-06-30' })).dueDate).toBe('2026-09-30')
    expect(ok(printedAdvertisingReturn({ expensesYear: 2025, vatRegime: 'simplified' })).dueDate).toBeNull()
  })
  it('keeps the March return of CGI art. 302 bis MA for the expenses up to 2024', () => {
    const r = ok(printedAdvertisingReturn({ expensesYear: 2024, vatRegime: 'monthly', filingDay: 20 }))
    expect(r).toMatchObject({ return: 'CA3-march', returnPeriodEnd: '2025-03-31', line: '47', code: 4213, dueDate: '2025-04-20' })
    expect(r.sources[0]!.url).toContain('LEGIARTI000050084828')
    expect(r.sources[1]!.url).toContain('LEGIARTI000048626351')
    const ca12 = ok(printedAdvertisingReturn({ expensesYear: 2024, vatRegime: 'simplified', exerciceEnd: '2025-12-31' }))
    expect(ca12).toMatchObject({ exerciceHolding: '2025-03-31', dueDate: '2026-05-05' })
    const old = ok(printedAdvertisingReturn({ expensesYear: 2023, vatRegime: 'quarterly', filingDay: 16 }))
    expect(old).toMatchObject({ return: 'CA3-first-quarter', returnPeriodEnd: '2024-03-31', dueDate: null, line: null })
    expect(old.sources[0]!.url).toContain('LEGIARTI000006304574')
    expect(printedAdvertisingReturn({ expensesYear: 2000, vatRegime: 'monthly' }).applicable).toBe(false)
  })
})

describe('developmentTaxAmount (CGI art. 1635 quater L to N)', () => {
  it('has no rule before 1 September 2022', () => {
    expect(developmentTaxAmount({ permitDate: '2022-08-31', baseCents: 4_460_000, communalRateBp: 500, departmentalRateBp: 250 }).applicable).toBe(false)
  })
  it('multiplies the base by each rate voted', () => {
    const r = ok(developmentTaxAmount({ permitDate: '2024-07-01', baseCents: 4_460_000, communalRateBp: 500, departmentalRateBp: 250, regionalRateBp: 100 }))
    expect(r).toMatchObject({ communalRateBp: 500, communalTaxCents: 223_000, departmentalTaxCents: 111_500, regionalTaxCents: 44_600, taxCents: 379_100, communalMinRateBp: 100, communalMaxRateBp: 500, departmentalMaxRateBp: 250, regionalMaxRateBp: 100, ratesWithinBounds: true })
    expect(r.sources[0]!.url).toContain('LEGIARTI000047623408')
    expect(ok(developmentTaxAmount({ permitDate: '2023-06-02', baseCents: 100, communalRateBp: 100, departmentalRateBp: 0 })).sources[0]!.url).toContain('LEGIARTI000045913783')
  })
  it('applies 1 % without a deliberation where the tax is instituted by right, nothing elsewhere', () => {
    expect(ok(developmentTaxAmount({ permitDate: '2026-01-01', baseCents: 4_460_000, departmentalRateBp: 150 }))).toMatchObject({ communalRateBp: 100, communalTaxCents: 44_600, taxCents: 111_500 })
    expect(ok(developmentTaxAmount({ permitDate: '2026-01-01', baseCents: 4_460_000, communalRateBp: null, instituteByRight: false, departmentalRateBp: 150 }))).toMatchObject({ communalRateBp: 0, communalTaxCents: 0, taxCents: 66_900, ratesWithinBounds: true })
  })
  it('allows up to 20 % in a raised sector', () => {
    expect(ok(developmentTaxAmount({ permitDate: '2026-01-01', baseCents: 4_460_000, communalRateBp: 2000, departmentalRateBp: 250 })).ratesWithinBounds).toBe(false)
    const raised = ok(developmentTaxAmount({ permitDate: '2026-01-01', baseCents: 4_460_000, communalRateBp: 2000, raisedSector: true, departmentalRateBp: 250 }))
    expect(raised).toMatchObject({ communalMaxRateBp: 2000, ratesWithinBounds: true, communalTaxCents: 892_000 })
    expect(raised.sources.map((x) => x.label)).toContain('CGI, art. 1635 quater N')
  })
  it('computes above 2^31 cents', () => {
    const r = ok(developmentTaxAmount({ permitDate: '2026-07-01', baseCents: 5_000_000_010, communalRateBp: 450, departmentalRateBp: 250, regionalRateBp: 100 }))
    expect(r).toMatchObject({ communalTaxCents: 225_000_000, departmentalTaxCents: 125_000_000, regionalTaxCents: 50_000_000, taxCents: 400_000_000 })
    expect(() => developmentTaxAmount({ permitDate: '2026-07-01', baseCents: 1, communalRateBp: 4.5, departmentalRateBp: 0 })).toThrow(RangeError)
  })
})

describe('c3sLiableForm (CSS art. L137-30, L651-1)', () => {
  it('reads a SASU as a SAS, an EURL as a SARL, an SCS as a société en commandite', () => {
    expect(ok(c3sLiableForm({ year: 2026, legalForm: 'SASU' }))).toMatchObject({ c3sForm: 'SAS', liable: true })
    expect(ok(c3sLiableForm({ year: 2026, legalForm: 'SELAS' }))).toMatchObject({ c3sForm: 'SAS', liable: true })
    expect(ok(c3sLiableForm({ year: 2026, legalForm: 'EURL' }))).toMatchObject({ c3sForm: 'SARL', liable: true })
    expect(ok(c3sLiableForm({ year: 2027, legalForm: 'SELARL' }))).toMatchObject({ c3sForm: 'SARL', liable: true })
    expect(ok(c3sLiableForm({ year: 2026, legalForm: 'SCS' }))).toMatchObject({ c3sForm: 'SCA', liable: true })
    expect(ok(c3sLiableForm({ year: 2026, legalForm: 'GIE' }))).toMatchObject({ c3sForm: 'GIE', liable: true })
    const sci = ok(c3sLiableForm({ year: 2026, legalForm: 'SCI' }))
    expect(sci).toMatchObject({ c3sForm: 'other', liable: false })
    expect(sci.sources[0]!.url).toContain('LEGIARTI000037054263')
    expect(ok(c3sLiableForm({ year: 2026, legalForm: 'EI' })).liable).toBe(false)
  })
  it('reads CSS art. L651-1 for 2018 and nothing before 8 April 2017', () => {
    const r = ok(c3sLiableForm({ year: 2018, legalForm: 'SASU' }))
    expect(r).toMatchObject({ c3sForm: 'SAS', liable: true })
    expect(r.sources[0]!.label).toBe('CSS, art. L651-1')
    expect(c3sLiableForm({ year: 2017, legalForm: 'SASU' }).applicable).toBe(false)
    const sasu = ok(c3sLiableForm({ year: 2026, legalForm: 'SASU' }))
    expect(ok(c3sContribution({ year: 2026, legalForm: sasu.c3sForm, turnoverCents: 2_500_000_000 })).contributionCents).toBe(960_000)
  })
})

describe('lowEmissionVehicle (CIBS art. L421-3-1; C. env. art. L224-6-2 and L224-6-4)', () => {
  const phev = { category: 'M1' as const, wltp: true, co2GramsPerKm: 30, pollutantsWithin80Percent: true, energy: 'other' as const }
  it('has no rule before 1 March 2025', () => {
    expect(lowEmissionVehicle({ asOf: '2025-02-28', ...phev }).applicable).toBe(false)
  })
  it('takes WLTP at most 50 g/km with pollutants within 80 % of the limit', () => {
    expect(ok(lowEmissionVehicle({ asOf: '2025-03-01', ...phev }))).toMatchObject({ lowEmission: true, veryLowEmission: false })
    expect(ok(lowEmissionVehicle({ asOf: '2025-12-31', ...phev, category: 'N1', co2GramsPerKm: 50 })).lowEmission).toBe(true)
    expect(ok(lowEmissionVehicle({ asOf: '2025-12-31', ...phev, co2GramsPerKm: 51 })).lowEmission).toBe(false)
    expect(ok(lowEmissionVehicle({ asOf: '2025-12-31', ...phev, pollutantsWithin80Percent: false })).lowEmission).toBe(false)
    expect(ok(lowEmissionVehicle({ asOf: '2025-12-31', ...phev, category: 'other' })).lowEmission).toBe(false)
  })
  it('takes electric and hydrogen vehicles, very low emission', () => {
    const ev = ok(lowEmissionVehicle({ asOf: '2026-06-30', category: 'M1', wltp: true, co2GramsPerKm: null, pollutantsWithin80Percent: true, energy: 'electricity' }))
    expect(ev).toMatchObject({ lowEmission: true, veryLowEmission: true })
    expect(ev.sources.map((x) => x.label)).toEqual(['CIBS, art. L421-3-1', 'C. env., art. L224-6-2', 'C. env., art. L224-6-4'])
    expect(ok(lowEmissionVehicle({ asOf: '2026-06-30', category: 'N1', wltp: false, co2GramsPerKm: null, pollutantsWithin80Percent: false, energy: 'hydrogen' })).veryLowEmission).toBe(true)
    expect(ok(lowEmissionVehicle({ asOf: '2026-06-30', category: 'M1', wltp: false, co2GramsPerKm: 40, pollutantsWithin80Percent: true, energy: 'other' })).lowEmission).toBe(false)
  })
  it('adds L6e and L7e on 1 March 2026', () => {
    const quad = { category: 'L7e' as const, wltp: false, co2GramsPerKm: null, pollutantsWithin80Percent: false, energy: 'electricity' as const }
    expect(ok(lowEmissionVehicle({ asOf: '2026-02-28', ...quad })).lowEmission).toBe(false)
    const r = ok(lowEmissionVehicle({ asOf: '2026-03-01', ...quad }))
    expect(r.lowEmission).toBe(true)
    expect(r.sources[1]!.url).toContain('LEGIARTI000053545044')
  })
})

