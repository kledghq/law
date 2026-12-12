import { describe, expect, it } from 'vitest'
import { deductibleVat, deductionCoefficient, fuelVatDeduction, proratedFranchiseCeiling, vatRates, vatFilingDay, vatFilingPlaceOfPostalCode, type Applicable, type Dated } from '../src/index.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}

describe('deductionCoefficient', () => {
  it('rounds the taxation coefficient up to the second decimal', () => {
    expect(applied(deductionCoefficient({ asOf: '2025-12-31', use: 'mixed', deductibleTurnoverCents: 5_333_000, taxableTurnoverCents: 10_000_000 }))).toMatchObject({ taxationPercent: 54, deductionPercent: 54, settleBy: '2026-04-24' })
  })
  it('rounds the product up again', () => {
    expect(applied(deductionCoefficient({ asOf: '2025-12-31', use: 'mixed', deductibleTurnoverCents: 8_400_000, taxableTurnoverCents: 10_000_000, liabilityShare: 0.66 })).deductionPercent).toBe(56)
  })
  it('is 1 or 0 for a single use, and gives the later deadline for a new liable', () => {
    expect(applied(deductionCoefficient({ asOf: '2025-12-31', use: 'non_deductible' })).deductionPercent).toBe(0)
    expect(applied(deductionCoefficient({ asOf: '2025-12-31', use: 'deductible', liableDuringYear: true }))).toMatchObject({ deductionPercent: 100, settleBy: '2026-12-30' })
  })
  it('handles turnovers above 2^31 cents', () => {
    expect(applied(deductionCoefficient({ asOf: '2025-12-31', use: 'mixed', deductibleTurnoverCents: 1, taxableTurnoverCents: 2 ** 33 })).taxationPercent).toBe(1)
  })
  it('has no rule before 2023', () => {
    expect(deductionCoefficient({ asOf: '2022-12-31', use: 'deductible' }).applicable).toBe(false)
  })
})

describe('deductibleVat', () => {
  it('applies the coefficient, rounded to the cent', () => {
    expect(applied(deductibleVat({ asOf: '2025-12-31', vatCents: 78_400, deductionPercent: 45 })).deductibleCents).toBe(35_280)
    expect(applied(deductibleVat({ asOf: '2025-12-31', vatCents: 2 ** 33, deductionPercent: 57 })).deductibleCents).toBe(4_896_262_717)
  })
})

describe('fuelVatDeduction', () => {
  it('keeps 80 % on diesel and petrol of a passenger car, 50 % on gas', () => {
    expect(applied(fuelVatDeduction({ asOf: '2026-06-30', fuel: 'diesel', excludedVehicle: true, vatCents: 1_235 }))).toMatchObject({ nonDeductiblePercent: 20, deductibleCents: 988 })
    expect(applied(fuelVatDeduction({ asOf: '2026-06-30', fuel: 'lpg', excludedVehicle: true, vatCents: 1_000 })).deductibleCents).toBe(500)
  })
  it('deducts all for a utility vehicle and nothing on lubricants of a car until 2026', () => {
    expect(applied(fuelVatDeduction({ asOf: '2026-06-30', fuel: 'diesel', excludedVehicle: false, vatCents: 1_000 })).deductibleCents).toBe(1_000)
    expect(applied(fuelVatDeduction({ asOf: '2026-06-30', fuel: 'lubricant', excludedVehicle: true, vatCents: 1_000 })).deductibleCents).toBe(0)
  })
  it('follows CIBS L221-38 from 2027', () => {
    const r = applied(fuelVatDeduction({ asOf: '2027-03-31', fuel: 'petrol', excludedVehicle: true, vatCents: 2 ** 33 }))
    expect(r.deductibleCents).toBe(6_871_947_674)
    expect(r.sources[0].label).toContain('L221-38')
    expect(fuelVatDeduction({ asOf: '2027-03-31', fuel: 'lubricant', excludedVehicle: true, vatCents: 1 }).applicable).toBe(false)
  })
})

describe('proratedFranchiseCeiling', () => {
  it('prorates the ceiling of the first year by days left', () => {
    expect(applied(proratedFranchiseCeiling({ asOf: '2026-06-30', year: 2026, activityStart: '2026-07-01', ceilingCents: 3_750_000 })).ceilingCents).toBe(1_890_411)
    expect(applied(proratedFranchiseCeiling({ asOf: '2024-12-31', year: 2024, activityStart: '2024-03-01', ceilingCents: 8_500_000 })).ceilingCents).toBe(7_106_557)
  })
  it('keeps the whole ceiling the following years', () => {
    expect(applied(proratedFranchiseCeiling({ asOf: '2026-06-30', year: 2026, activityStart: '2025-07-01', ceilingCents: 3_750_000 })).ceilingCents).toBe(3_750_000)
  })
  it('follows CIBS L233-13 from 2027, above 2^31 cents', () => {
    const r = applied(proratedFranchiseCeiling({ asOf: '2027-06-30', year: 2027, activityStart: '2027-12-31', ceilingCents: 2 ** 33 }))
    expect(r.ceilingCents).toBe(23_534_067)
    expect(r.sources[0].label).toContain('L233-13')
  })
})

describe('vatRates', () => {
  it('gives the mainland rates of the CGI until 2026', () => {
    expect(applied(vatRates({ asOf: '2026-12-31', territory: 'mainland' }))).toMatchObject({ normalBp: 2000, intermediateBp: 1000, reducedBp: 550, version: 'Cgi278_2014_01_01' })
  })
  it('gives the overseas rates of CGI 296', () => {
    expect(applied(vatRates({ asOf: '2025-06-30', territory: 'overseas' }))).toMatchObject({ normalBp: 850, intermediateBp: 210, reducedBp: 210 })
  })
  it('reads the CIBS table from 2027', () => {
    expect(applied(vatRates({ asOf: '2027-01-01', territory: 'corsica' }))).toMatchObject({ normalBp: 2000, intermediateBp: 1000, reducedBp: 550, superReducedBp: 210, zeroBp: 0 })
    expect(applied(vatRates({ asOf: '2030-07-01', territory: 'overseas' }))).toMatchObject({ normalBp: 850, intermediateBp: 210, reducedBp: 210, superReducedBp: 210 })
  })
  it('has no rule before 2014', () => {
    expect(vatRates({ asOf: '2013-12-31', territory: 'mainland' }).applicable).toBe(false)
  })
})

describe('vatRates, taux particuliers', () => {
  it('gives none in mainland France', () => {
    expect(applied(vatRates({ asOf: '2025-06-30', territory: 'mainland' })).particularBp).toEqual([])
    expect(applied(vatRates({ asOf: '2027-06-30', territory: 'mainland' })).particularBp).toEqual([])
  })
  it('gives those of Corsica, CGI 297 then CIBS', () => {
    expect(applied(vatRates({ asOf: '2026-08-31', territory: 'corsica' })).particularBp).toEqual([1300, 90])
    expect(applied(vatRates({ asOf: '2027-01-01', territory: 'corsica' })).particularBp).toEqual([1300, 90])
  })
  it('leaves them out in Corsica while LEGI holds no version of CGI 297', () => {
    expect(applied(vatRates({ asOf: '2026-10-01', territory: 'corsica' })).particularBp).toBeUndefined()
  })
  it('gives those overseas, CGI 296 bis then CIBS', () => {
    expect(applied(vatRates({ asOf: '2026-12-31', territory: 'overseas' })).particularBp).toEqual([175, 105])
    expect(applied(vatRates({ asOf: '2027-01-01', territory: 'overseas' })).particularBp).toEqual([175, 105])
  })
})

describe('vatFilingDay', () => {
  const on = (i: Omit<Parameters<typeof vatFilingDay>[0], 'asOf'>) => applied(vatFilingDay({ asOf: '2026-12-12', ...i })).day
  it('follows the SIREN of a company in Paris', () => {
    expect(on({ place: 'paris_inner_ring', legalForm: 'company', siren: '681234567' })).toBe(19)
    expect(on({ place: 'paris_inner_ring', legalForm: 'company', siren: '001234567' })).toBe(19)
    expect(on({ place: 'paris_inner_ring', legalForm: 'company', siren: '781234567' })).toBe(20)
    expect(on({ place: 'paris_inner_ring', legalForm: 'company', siren: '901234567' })).toBe(21)
    expect(on({ place: 'paris_inner_ring', legalForm: 'sa', siren: '741234567' })).toBe(23)
    expect(on({ place: 'paris_inner_ring', legalForm: 'sa', siren: '751234567' })).toBe(24)
  })
  it('gives the 21st to a company elsewhere, the 24th to an SA', () => {
    expect(on({ place: 'other', legalForm: 'company' })).toBe(21)
    expect(on({ place: 'other', legalForm: 'sa' })).toBe(24)
  })
  it('follows the name of a sole trader', () => {
    expect(on({ place: 'paris_inner_ring', legalForm: 'sole_trader', surname: 'Hébert' })).toBe(15)
    expect(on({ place: 'paris_inner_ring', legalForm: 'sole_trader', surname: 'Imbert' })).toBe(17)
    expect(on({ place: 'other', legalForm: 'sole_trader', surname: 'Élie' })).toBe(16)
    expect(on({ place: 'other', legalForm: 'sole_trader', surname: 'Zola' })).toBe(19)
  })
  it('is the 24th with import VAT, the 19th for non-residents', () => {
    expect(on({ place: 'other', legalForm: 'company', importVat: true })).toBe(24)
    expect(on({ place: 'non_residents', legalForm: 'sa' })).toBe(19)
  })
  it('needs the SIREN in Paris and has no rule before 2025', () => {
    expect(() => on({ place: 'paris_inner_ring', legalForm: 'company' })).toThrow(TypeError)
    expect(vatFilingDay({ asOf: '2024-12-31', place: 'other', legalForm: 'company' }).applicable).toBe(false)
    expect(vatFilingPlaceOfPostalCode('92100')).toBe('paris_inner_ring')
    expect(vatFilingPlaceOfPostalCode('69001')).toBe('other')
  })
})
