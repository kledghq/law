import { describe, expect, it } from 'vitest'
import type { Applicable, Dated } from '../../src/api/commun/common.js'
import {
  housingOccupancyDeclaration,
  housingOccupancyFine,
  idfOfficeTax,
  propertyChangeDeclaration,
  propertyDeclarationFine,
  propertyTaxLiability,
  realEstateTax3Percent,
  rollTaxLatePayment,
  secondHomeTaxScope,
  vacantDwellingTax,
} from '../../src/index.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}
const TWO_POW_31 = 2 ** 31

describe('propertyTaxLiability (CGI art. 1400, 1415)', () => {
  it('has no rule before the version of 1400 held (2017-03-02)', () => {
    expect(propertyTaxLiability({ year: 2017, right: 'owner', heldFrom: '2010-01-01' })).toEqual({ applicable: false, asOf: '2017-01-01' })
  })
  it('charges the owner on 1 January for the whole year, on 63512 by 447', () => {
    const r = applied(propertyTaxLiability({ year: 2026, right: 'owner', heldFrom: '2020-05-01', heldUntil: '2026-03-01' }))
    expect(r).toMatchObject({ factsOn: '2026-01-01', heldOnJanuary1: true, liable: true, forItsShare: false, version: 'Cgi1400_2017_03_02' })
    expect(r.chargeAccount.number).toBe('63512')
    expect(r.creditAccount.number).toBe('447')
    expect(r.sources.map((s) => s.url).join(' ')).toContain('LEGIARTI000034110958')
    expect(r.sources.map((s) => s.url).join(' ')).toContain('LEGIARTI000051219169')
  })
  it('is the buyer on 1 January, not a buyer of 2 January nor a seller of 1 January', () => {
    expect(applied(propertyTaxLiability({ year: 2026, right: 'owner', heldFrom: '2026-01-01' })).liable).toBe(true)
    expect(applied(propertyTaxLiability({ year: 2026, right: 'owner', heldFrom: '2026-01-02' })).liable).toBe(false)
    expect(applied(propertyTaxLiability({ year: 2026, right: 'owner', heldFrom: '2020-01-01', heldUntil: '2026-01-01' })).liable).toBe(false)
  })
  it('follows the right: usufruct, real-right leases, fiducie, copropriété', () => {
    const at = (right: Parameters<typeof propertyTaxLiability>[0]['right']) => applied(propertyTaxLiability({ year: 2026, right, heldFrom: '2020-01-01' }))
    expect(at('bareOwner').liable).toBe(false)
    expect(at('usufructuary').liable).toBe(true)
    expect(at('lessorUnderRealRightLease').liable).toBe(false)
    expect(at('lesseeUnderRealRightLease').liable).toBe(true)
    expect(at('trustSettlor').liable).toBe(false)
    expect(at('trustee').liable).toBe(true)
    expect(at('coownershipCompany').liable).toBe(false)
    expect(at('coownershipCompanyMember')).toMatchObject({ liable: true, forItsShare: true })
  })
})

describe('rollTaxLatePayment (CGI art. 1730)', () => {
  it('has no rule before 2019', () => {
    expect(rollTaxLatePayment({ tax: 'propertyTax', year: 2018, assessedOn: '2018-12-31' })).toEqual({ applicable: false, asOf: '2018-12-31' })
  })
  it('gives 15 October for a roll of 31 August, and 10 % after it', () => {
    const r = applied(rollTaxLatePayment({ tax: 'propertyTax', year: 2026, assessedOn: '2026-08-31', unpaidCents: 123_456, paidOn: '2026-10-16' }))
    expect(r).toMatchObject({ concerned: true, lastDayWithoutSurcharge: '2026-10-15', ratePercent: 10, surchargeCents: 12_346, version: 'Cgi1730_2025_02_16' })
    expect(applied(rollTaxLatePayment({ tax: 'propertyTax', year: 2026, assessedOn: '2026-08-31', unpaidCents: 123_456, paidOn: '2026-10-15' })).surchargeCents).toBe(0)
  })
  it('never surcharges before 15 September for a tax of the year of the roll', () => {
    expect(applied(rollTaxLatePayment({ tax: 'housingTax', year: 2026, assessedOn: '2026-06-30' })).lastDayWithoutSurcharge).toBe('2026-09-14')
    expect(applied(rollTaxLatePayment({ tax: 'propertyTax', year: 2025, assessedOn: '2026-06-30' })).lastDayWithoutSurcharge).toBe('2026-08-14')
  })
  it('switches version on 2023-01-01 and 2025-02-16', () => {
    expect(applied(rollTaxLatePayment({ tax: 'propertyTax', year: 2022, assessedOn: '2022-12-31' })).version).toBe('Cgi1730_2019_01_01')
    expect(applied(rollTaxLatePayment({ tax: 'propertyTax', year: 2023, assessedOn: '2023-01-01' })).version).toBe('Cgi1730_2023_01_01')
    expect(applied(rollTaxLatePayment({ tax: 'propertyTax', year: 2025, assessedOn: '2025-02-16' })).version).toBe('Cgi1730_2025_02_16')
  })
  it('does not apply to other taxes nor to sums surcharged under 1729 G', () => {
    expect(applied(rollTaxLatePayment({ tax: 'other', year: 2026, assessedOn: '2026-08-31', unpaidCents: 10_000, paidOn: '2026-12-01' }))).toMatchObject({ concerned: false, surchargeCents: 0 })
    expect(applied(rollTaxLatePayment({ tax: 'propertyTax', year: 2026, assessedOn: '2026-08-31', unpaidCents: 10_000, paidOn: '2026-12-01', alreadySurcharged: true })).surchargeCents).toBe(0)
  })
  it('handles amounts above 2^31 cents', () => {
    expect(applied(rollTaxLatePayment({ tax: 'assimilated', year: 2026, assessedOn: '2026-08-31', unpaidCents: 3_000_000_010, paidOn: '2026-12-01' })).surchargeCents).toBe(300_000_001)
  })
})

describe('housingOccupancyDeclaration and housingOccupancyFine (CGI art. 1418, 1770 terdecies)', () => {
  it('has no rule before 2023', () => {
    expect(housingOccupancyDeclaration({ year: 2022, ownsDwellings: true, declaredBefore: false, changedSinceLastDeclaration: true })).toEqual({ applicable: false, asOf: '2022-06-30' })
    expect(housingOccupancyFine({ asOf: '2022-12-31', undeclaredPremises: 1 })).toEqual({ applicable: false, asOf: '2022-12-31' })
  })
  it('is due by 30 June unless nothing changed since the last declaration', () => {
    const first = applied(housingOccupancyDeclaration({ year: 2023, ownsDwellings: true, declaredBefore: false, changedSinceLastDeclaration: false }))
    expect(first).toMatchObject({ due: true, dueDate: '2023-06-30', managerDeclares: false, finePerPremisesCents: 15_000, version: 'Cgi1418_2023_01_01' })
    expect(applied(housingOccupancyDeclaration({ year: 2026, ownsDwellings: true, declaredBefore: true, changedSinceLastDeclaration: false })).due).toBe(false)
    expect(applied(housingOccupancyDeclaration({ year: 2026, ownsDwellings: true, declaredBefore: true, changedSinceLastDeclaration: true })).due).toBe(true)
    expect(applied(housingOccupancyDeclaration({ year: 2026, ownsDwellings: false, declaredBefore: false, changedSinceLastDeclaration: true })).due).toBe(false)
  })
  it('lets the manager declare from 2026-02-21', () => {
    expect(applied(housingOccupancyDeclaration({ year: 2025, ownsDwellings: true, declaredBefore: true, changedSinceLastDeclaration: true, delegatedToManager: true }))).toMatchObject({ managerDeclares: false, version: 'Cgi1418_2025_02_16' })
    const r = applied(housingOccupancyDeclaration({ year: 2026, ownsDwellings: true, declaredBefore: true, changedSinceLastDeclaration: true, delegatedToManager: true }))
    expect(r).toMatchObject({ managerDeclares: true, version: 'Cgi1418_2026_02_21' })
    expect(r.sources[0].url).toContain('LEGIARTI000053546060')
  })
  it('fines 150 € per local, none when a higher sanction applies, above 2^31 cents', () => {
    expect(applied(housingOccupancyFine({ asOf: '2025-02-15', undeclaredPremises: 2, inaccuratePremises: 1 }))).toMatchObject({ fineCents: 45_000, version: 'Cgi1770terdecies2023_01_01' })
    expect(applied(housingOccupancyFine({ asOf: '2025-02-16', undeclaredPremises: 1 })).version).toBe('Cgi1770terdecies2025_02_16')
    expect(applied(housingOccupancyFine({ asOf: '2026-07-01', undeclaredPremises: 2, higherSanctionApplies: true })).fineCents).toBe(0)
    expect(applied(housingOccupancyFine({ asOf: '2026-07-01', undeclaredPremises: 20_000_000 })).fineCents).toBe(300_000_000_000)
    expect(applied(housingOccupancyFine({ asOf: '2026-07-01', undeclaredPremises: 20_000_000 })).fineCents).toBeGreaterThan(TWO_POW_31)
  })
})

describe('propertyChangeDeclaration and propertyDeclarationFine (CGI art. 1406, 1729 C)', () => {
  it('has no rule before 2020', () => {
    expect(propertyChangeDeclaration({ completedOn: '2019-12-31' })).toEqual({ applicable: false, asOf: '2019-12-31' })
    expect(propertyDeclarationFine({ asOf: '2020-12-30', notFiledInTime: true })).toEqual({ applicable: false, asOf: '2020-12-30' })
  })
  it('is due ninety days after completion', () => {
    const r = applied(propertyChangeDeclaration({ completedOn: '2026-03-15' }))
    expect(r).toMatchObject({ dueDate: '2026-06-13', late: false, exemptionResumesOn: null, lateFilingFineCents: 15_000, version: 'Cgi1406_2020_01_01' })
    expect(applied(propertyChangeDeclaration({ completedOn: '2026-03-15', filedOn: '2026-06-13' })).late).toBe(false)
  })
  it('limits the temporary exemption when filed late', () => {
    expect(applied(propertyChangeDeclaration({ completedOn: '2026-03-15', filedOn: '2026-06-14' }))).toMatchObject({ late: true, exemptionResumesOn: '2028-01-01' })
    // A first version without the 1729 C fine held (before 2020-12-31).
    expect(applied(propertyChangeDeclaration({ completedOn: '2020-01-01' }))).toMatchObject({ dueDate: '2020-03-31', lateFilingFineCents: null })
  })
  it('fines 150 €, 15 € per omission between 60 € and 150 €', () => {
    expect(applied(propertyDeclarationFine({ asOf: '2020-12-31', notFiledInTime: true })).fineCents).toBe(15_000)
    expect(applied(propertyDeclarationFine({ asOf: '2026-01-01', omissions: 1 })).fineCents).toBe(6_000)
    expect(applied(propertyDeclarationFine({ asOf: '2026-01-01', omissions: 5 })).fineCents).toBe(7_500)
    expect(applied(propertyDeclarationFine({ asOf: '2026-01-01', omissions: 200_000_000 })).fineCents).toBe(15_000)
    expect(applied(propertyDeclarationFine({ asOf: '2026-01-01' })).fineCents).toBe(0)
  })
})

describe('idfOfficeTax (CGI art. 231 ter)', () => {
  it('has no rule for 2024 (first version held from 2024-06-02)', () => {
    expect(idfOfficeTax({ year: 2024, category: 'offices', district: 1, surfaceSquareMeters: 1000 })).toEqual({ applicable: false, asOf: '2024-01-01' })
  })
  it('takes the tariffs the text sets for the year', () => {
    const r2025 = applied(idfOfficeTax({ year: 2025, category: 'offices', district: 1, surfaceSquareMeters: 1000 }))
    expect(r2025).toMatchObject({ tariffsYear: 2025, tariffsSet: true, rateCents: 2577, taxCents: 2_577_000, returnDueDate: '2025-02-28', deductible: false, version: 'Cgi231ter2024_06_02' })
    expect(r2025.sources.map((s) => s.url).join(' ')).toContain('LEGIARTI000051764940')
    const r2026 = applied(idfOfficeTax({ year: 2026, category: 'offices', district: 1, surfaceSquareMeters: 1000 }))
    expect(r2026).toMatchObject({ rateCents: 2611, taxCents: 2_611_000, version: 'Cgi231ter2026_01_01' })
  })
  it('gives no amount for a year whose tariffs the text does not set yet', () => {
    expect(applied(idfOfficeTax({ year: 2027, category: 'offices', district: 1, surfaceSquareMeters: 1000 }))).toMatchObject({ tariffsSet: false, tariffsYear: 2026, rateCents: null, taxCents: null, returnDueDate: '2027-02-28' })
  })
  it('exempts under the surface thresholds', () => {
    expect(applied(idfOfficeTax({ year: 2026, category: 'offices', district: 1, surfaceSquareMeters: 99.9 }))).toMatchObject({ exempt: true, taxCents: 0, exemptBelowSquareMeters: 100 })
    expect(applied(idfOfficeTax({ year: 2026, category: 'offices', district: 1, surfaceSquareMeters: 100 }))).toMatchObject({ exempt: false, taxCents: 261_100 })
    expect(applied(idfOfficeTax({ year: 2026, category: 'shops', district: 2, surfaceSquareMeters: 2499 })).exempt).toBe(true)
    expect(applied(idfOfficeTax({ year: 2026, category: 'storage', district: 3, surfaceSquareMeters: 4999 })).exempt).toBe(true)
    expect(applied(idfOfficeTax({ year: 2026, category: 'parking', district: 4, surfaceSquareMeters: 499 })).exempt).toBe(true)
  })
  it('moves a third-district commune eligible to DSU-CS and FSRIF to the fourth, cuts 10 % in the second', () => {
    expect(applied(idfOfficeTax({ year: 2026, category: 'shops', district: 3, dsuAndFsrif: true, surfaceSquareMeters: 3000 }))).toMatchObject({ tariffDistrict: 4, rateCents: 239, taxCents: 717_000 })
    expect(applied(idfOfficeTax({ year: 2026, category: 'offices', district: 2, dsuAndFsrif: true, surfaceSquareMeters: 1000 }))).toMatchObject({ tariffDistrict: 2, rateCents: 1980 })
    expect(applied(idfOfficeTax({ year: 2026, category: 'offices', district: 2, dsuAndFsrif: true, reducedOfficeRate: true, surfaceSquareMeters: 1000 })).rateCents).toBe(985)
  })
  it('handles amounts above 2^31 cents', () => {
    const r = applied(idfOfficeTax({ year: 2026, category: 'offices', district: 1, surfaceSquareMeters: 1_000_000 }))
    expect(r.taxCents).toBe(2_611_000_000)
    expect(r.taxCents).toBeGreaterThan(TWO_POW_31)
  })
})

describe('vacantDwellingTax (CGI art. 232)', () => {
  const base = { instituted: true, vacantSince: '2024-06-01', occupiedOver90ConsecutiveDays: false, heldSinceVacancyStart: true, firstYearOfImposition: true, rentalValueCents: 400_000 }
  it('has no rule before 2023 nor from 2027', () => {
    expect(vacantDwellingTax({ ...base, year: 2022 })).toEqual({ applicable: false, asOf: '2022-01-01' })
    expect(vacantDwellingTax({ ...base, year: 2027 })).toEqual({ applicable: false, asOf: '2027-01-01' })
  })
  it('taxes 17 % then 34 % of the rental value', () => {
    expect(applied(vacantDwellingTax({ ...base, year: 2026 }))).toMatchObject({ due: true, ratePercent: 17, taxCents: 68_000, version: 'Cgi232_2023_01_01' })
    expect(applied(vacantDwellingTax({ ...base, year: 2026, firstYearOfImposition: false }))).toMatchObject({ ratePercent: 34, taxCents: 136_000 })
  })
  it('needs a vacancy of at least one year on 1 January', () => {
    expect(applied(vacantDwellingTax({ ...base, year: 2026, vacantSince: '2025-01-01' })).due).toBe(true)
    expect(applied(vacantDwellingTax({ ...base, year: 2026, vacantSince: '2025-01-02' })).due).toBe(false)
    expect(applied(vacantDwellingTax({ ...base, year: 2026, occupiedOver90ConsecutiveDays: true })).vacant).toBe(false)
    expect(applied(vacantDwellingTax({ ...base, year: 2026, involuntary: true })).due).toBe(false)
    expect(applied(vacantDwellingTax({ ...base, year: 2026, heldSinceVacancyStart: false })).due).toBe(false)
    expect(applied(vacantDwellingTax({ ...base, year: 2026, instituted: false })).due).toBe(false)
  })
  it('handles amounts above 2^31 cents', () => {
    expect(applied(vacantDwellingTax({ ...base, year: 2023, vacantSince: '2020-01-01', firstYearOfImposition: false, rentalValueCents: 10_000_000_000 })).taxCents).toBe(3_400_000_000)
  })
})

describe('secondHomeTaxScope (CGI art. 1407)', () => {
  it('has no rule before 2023', () => {
    expect(secondHomeTaxScope({ year: 2022, furnishedDwellingNotMainResidence: true })).toEqual({ applicable: false, asOf: '2022-01-01' })
  })
  it('taxes a furnished flat kept for the director', () => {
    expect(applied(secondHomeTaxScope({ year: 2024, furnishedDwellingNotMainResidence: true }))).toMatchObject({ inScope: true, factsOn: '2024-01-01', version: 'Cgi1407_2023_01_01' })
    expect(applied(secondHomeTaxScope({ year: 2027, furnishedDwellingNotMainResidence: true }))).toMatchObject({ inScope: true, version: 'Cgi1407_2026_02_21' })
  })
  it('leaves out CFE premises until 2025, then only premises used exclusively for the business', () => {
    expect(applied(secondHomeTaxScope({ year: 2025, furnishedDwellingNotMainResidence: true, cfeLiable: true }))).toMatchObject({ inScope: false, version: 'Cgi1407_2025_01_01' })
    expect(applied(secondHomeTaxScope({ year: 2026, furnishedDwellingNotMainResidence: true, cfeLiable: true }))).toMatchObject({ inScope: true, version: 'Cgi1407_2025_02_16' })
    expect(applied(secondHomeTaxScope({ year: 2026, furnishedDwellingNotMainResidence: true, exclusivelyProfessional: true })).inScope).toBe(false)
    expect(applied(secondHomeTaxScope({ year: 2024, furnishedDwellingNotMainResidence: false, furnishedPrivateUse: true })).inScope).toBe(true)
    expect(applied(secondHomeTaxScope({ year: 2026, furnishedDwellingNotMainResidence: false, furnishedPrivateUse: true })).inScope).toBe(false)
  })
})

describe('realEstateTax3Percent (CGI art. 990 D to 990 G)', () => {
  const sasu = { ownsFrenchRealEstate: true, marketValueCents: 90_000_000, qualifyingSeat: true, frenchRealEstateAssetsCents: 90_000_000, frenchAssetsCents: 100_000_000 }
  it('has no rule before 2015 (990 F held from 2015-01-01)', () => {
    expect(realEstateTax3Percent({ ...sasu, year: 2014 })).toEqual({ applicable: false, asOf: '2014-01-01' })
  })
  it('taxes 3 % of the market value when no exemption applies, by 15 May', () => {
    const r = applied(realEstateTax3Percent({ ...sasu, year: 2026 }))
    expect(r).toMatchObject({ exemption: 'none', liable: true, ratePercent: 3, taxCents: 2_700_000, returnDue: true, returnDueDate: '2026-05-15', deductible: false, version: 'Cgi990e2014_01_04' })
    expect(r.sources.map((s) => s.url).join(' ')).toContain('LEGIARTI000018014411')
  })
  it('exempts a company whose own office is its only real estate', () => {
    expect(applied(realEstateTax3Percent({ ...sasu, year: 2026, frenchRealEstateAssetsCents: 0 }))).toMatchObject({ exemption: 'minorRealEstateAssets', exempt: true, liable: false, taxCents: 0, returnDue: false })
  })
  it('exempts a share under 100 000 € or under 5 %', () => {
    expect(applied(realEstateTax3Percent({ ...sasu, year: 2026, marketValueCents: 9_999_999, frenchRealEstateAssetsCents: 9_999_999, frenchAssetsCents: 9_999_999 })).exemption).toBe('smallShare')
  })
  it('exempts by the annual 2746, and requires that return from 2027', () => {
    expect(applied(realEstateTax3Percent({ ...sasu, year: 2026, filesAnnualReturn: true }))).toMatchObject({ exemption: 'annualReturn', exempt: true, returnDue: false })
    expect(applied(realEstateTax3Percent({ ...sasu, year: 2027, filesAnnualReturn: true }))).toMatchObject({ exemption: 'annualReturn', exempt: true, returnDue: true, returnDueDate: '2027-05-15', version: 'Cgi990e2026_06_27' })
  })
  it('accepts the commitment until 2026 only', () => {
    expect(applied(realEstateTax3Percent({ ...sasu, year: 2026, commitment: true })).exemption).toBe('commitment')
    expect(applied(realEstateTax3Percent({ ...sasu, year: 2027, commitment: true })).exemption).toBe('none')
  })
  it('taxes the undeclared share under 3°, e', () => {
    expect(applied(realEstateTax3Percent({ ...sasu, year: 2026, filesProrata: true, declaredShare: 0.75 }))).toMatchObject({ exemption: 'prorata', exempt: false, taxableShare: 0.25, taxCents: 675_000, returnDue: true })
  })
  it('does not tax a dealer stock nor a company with no French real estate', () => {
    expect(applied(realEstateTax3Percent({ ...sasu, year: 2026, dealerStock: true }))).toMatchObject({ inScope: false, taxCents: 0, returnDue: false })
    expect(applied(realEstateTax3Percent({ ...sasu, year: 2026, ownsFrenchRealEstate: false }))).toMatchObject({ liable: false, taxCents: 0 })
  })
  it('handles amounts above 2^31 cents', () => {
    const r = applied(realEstateTax3Percent({ ...sasu, year: 2026, marketValueCents: 123_456_789_010, frenchRealEstateAssetsCents: 123_456_789_010, frenchAssetsCents: 123_456_789_010 }))
    expect(r.taxCents).toBe(3_703_703_670)
    expect(r.taxCents).toBeGreaterThan(TWO_POW_31)
  })
})
