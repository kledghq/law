import { describe, expect, it } from 'vitest'
import { deductibleVat, deductionCoefficient, fuelVatDeduction, proratedFranchiseCeiling, vatRates, vatFilingDay, vatFilingPlaceOfPostalCode, type Applicable, type Dated } from '../../src/index.js'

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
  it('keeps CGI 297 in Corsica until 2026-12-31 (ordonnance n° 2025-1247, art. 49)', () => {
    expect(applied(vatRates({ asOf: '2026-09-01', territory: 'corsica' })).particularBp).toEqual([1300, 90])
    expect(applied(vatRates({ asOf: '2026-12-31', territory: 'corsica' })).particularBp).toEqual([1300, 90])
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
  it('treats petroleum VAT as import VAT from 2025 (A161-30, 1°)', () => {
    expect(on({ place: 'other', legalForm: 'company', petroleumVat: true })).toBe(24)
    expect(applied(vatFilingDay({ asOf: '2026-12-12', place: 'other', legalForm: 'company', petroleumVat: true })).sources.map((x) => x.url.slice(-20))).toEqual(['LEGIARTI000051359495', 'LEGIARTI000049803722'])
  })
  it('uses CGI ann. IV art. 39 until 2024', () => {
    const at = (asOf: string, i: Omit<Parameters<typeof vatFilingDay>[0], 'asOf'>) => applied(vatFilingDay({ asOf, ...i }))
    expect(at('2024-12-31', { place: 'other', legalForm: 'company' })).toMatchObject({ day: 21, version: 'Cgian439_2022_02_05', sources: [{ label: 'CGI, annexe IV, art. 39', url: 'https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000045120090' }] })
    expect(at('2025-01-01', { place: 'other', legalForm: 'company' })).toMatchObject({ day: 21, version: 'Cibsa16129_2025_01_01' })
    expect(at('2014-01-01', { place: 'paris_inner_ring', legalForm: 'company', siren: '691234567' })).toMatchObject({ day: 20, version: 'Cgian439_2012_02_23' })
    expect(at('2019-06-30', { place: 'paris_inner_ring', legalForm: 'sa', siren: '741234567' })).toMatchObject({ day: 23, version: 'Cgian439_2015_01_01' })
    expect(at('2019-06-30', { place: 'paris_inner_ring', legalForm: 'sole_trader', surname: 'Hébert' }).day).toBe(15)
    expect(at('2019-06-30', { place: 'other', legalForm: 'sole_trader', surname: 'Imbert' }).day).toBe(19)
    expect(at('2019-06-30', { place: 'non_residents', legalForm: 'sa' }).day).toBe(19)
    expect(at('2019-06-30', { place: 'other', legalForm: 'other' }).day).toBe(24)
  })
  it('gives the 24th to petroleum VAT from 16 January 2021 and to imports from 5 February 2022', () => {
    const d = (asOf: string, i: { importVat?: boolean; petroleumVat?: boolean }) => applied(vatFilingDay({ asOf, place: 'other', legalForm: 'company', ...i })).day
    expect(d('2021-01-15', { petroleumVat: true })).toBe(21)
    expect(d('2021-01-16', { petroleumVat: true })).toBe(24)
    expect(d('2022-02-04', { importVat: true })).toBe(21)
    expect(d('2022-02-05', { importVat: true })).toBe(24)
    expect(d('2024-12-31', { importVat: true })).toBe(24)
  })
  it('needs the SIREN in Paris and has no rule before 23 February 2012', () => {
    expect(() => on({ place: 'paris_inner_ring', legalForm: 'company' })).toThrow(TypeError)
    expect(() => vatFilingDay({ asOf: '2020-01-01', place: 'paris_inner_ring', legalForm: 'company' })).toThrow(TypeError)
    expect(vatFilingDay({ asOf: '2012-02-22', place: 'other', legalForm: 'company' }).applicable).toBe(false)
    expect(vatFilingDay({ asOf: '2012-02-23', place: 'other', legalForm: 'company' }).applicable).toBe(true)
    expect(vatFilingPlaceOfPostalCode('92100')).toBe('paris_inner_ring')
    expect(vatFilingPlaceOfPostalCode('69001')).toBe('other')
  })
})
