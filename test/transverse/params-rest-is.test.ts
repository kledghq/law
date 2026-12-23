import { describe, expect, it } from 'vitest'
import type { Applicable, Dated } from '../../src/api/commun/common.js'
import { businessRealEstateGainAllowance, businessTransmissionGainExemption, companyBorneVehicleMinorationAmount, employeeCsgReductionRules, fleetIncentiveTaxLiability } from '../../src/index.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}
const eur = (n: number) => Math.round(n * 100)
const TWO_POW_31 = 2 ** 31

describe('businessTransmissionGainExemption (CGI art. 238 quindecies)', () => {
  const sasu = { activityHeldFiveYears: true, transferor: 'corporate_tax_company' as const, employees: 3, turnoverCents: eur(800_000), totalAssetsCents: eur(600_000), deMinimisMet: true }
  it('exempts the whole gain up to 500 000 € for a small company at the IS', () => {
    expect(applied(businessTransmissionGainExemption({ asOf: '2025-02-16', gainCents: eur(120_000), transmittedValueCents: eur(500_000), ...sasu }))).toMatchObject({ conditionsMet: true, exemptRate: 1, exemptCents: eur(120_000), taxableCents: 0 })
  })
  it('exempts part of it between 500 000 € and 1 000 000 €, none beyond', () => {
    expect(applied(businessTransmissionGainExemption({ asOf: '2026-12-31', gainCents: eur(120_000), transmittedValueCents: eur(750_000), ...sasu }))).toMatchObject({ exemptRate: 0.5, exemptCents: eur(60_000) })
    expect(applied(businessTransmissionGainExemption({ asOf: '2026-12-31', gainCents: eur(120_000), transmittedValueCents: eur(1_000_000), ...sasu })).exemptCents).toBe(0)
  })
  it('refuses a company of 250 employees or more, and handles gains above 2^31 cents', () => {
    expect(applied(businessTransmissionGainExemption({ asOf: '2026-12-31', gainCents: eur(120_000), transmittedValueCents: eur(400_000), ...sasu, employees: 250 }))).toMatchObject({ conditionsMet: false, taxableCents: eur(120_000) })
    expect(applied(businessTransmissionGainExemption({ asOf: '2026-12-31', gainCents: TWO_POW_31, transmittedValueCents: eur(900_000), activityHeldFiveYears: true, transferor: 'income_tax_business' })).exemptCents).toBe(429_496_730)
  })
  it('has no rule before 16 February 2025', () => {
    expect(businessTransmissionGainExemption({ asOf: '2025-02-15', gainCents: 1, transmittedValueCents: 1, ...sasu }).applicable).toBe(false)
  })
})

describe('businessRealEstateGainAllowance (CGI art. 151 septies B)', () => {
  it('allows 10 % a year beyond the fifth, up to 100 %', () => {
    expect(applied(businessRealEstateGainAllowance({ asOf: '2026-06-30', longTermGainCents: eur(100_000), operatingRealEstate: true, yearsHeld: 8 }))).toMatchObject({ allowanceRate: 0.3, taxableCents: eur(70_000) })
    expect(applied(businessRealEstateGainAllowance({ asOf: '2026-06-30', longTermGainCents: eur(100_000), operatingRealEstate: true, yearsHeld: 20 })).taxableCents).toBe(0)
    expect(applied(businessRealEstateGainAllowance({ asOf: '2009-04-10', longTermGainCents: eur(100_000), operatingRealEstate: true, yearsHeld: 5 })).taxableCents).toBe(eur(100_000))
    expect(applied(businessRealEstateGainAllowance({ asOf: '2026-06-30', longTermGainCents: TWO_POW_31, operatingRealEstate: true, yearsHeld: 6 })).taxableCents).toBe(1_932_735_283)
  })
  it('has no rule before 10 April 2009', () => {
    expect(businessRealEstateGainAllowance({ asOf: '2009-04-09', longTermGainCents: 1, operatingRealEstate: true, yearsHeld: 9 }).applicable).toBe(false)
  })
})

describe('vehicle taxes figures (CIBS art. L421-94 and L421-111)', () => {
  it('gives the 15 000 € minoration from 2022', () => {
    expect(applied(companyBorneVehicleMinorationAmount({ asOf: '2022-01-01' })).minorationCents).toBe(eur(15_000))
    expect(companyBorneVehicleMinorationAmount({ asOf: '2021-12-31' }).applicable).toBe(false)
  })
  it('subjects fleets of 100 vehicles to the incentive tax from 1 March 2025', () => {
    expect(applied(fleetIncentiveTaxLiability({ asOf: '2025-03-01', vehicles: 100 }))).toMatchObject({ thresholdVehicles: 100, liable: true })
    expect(applied(fleetIncentiveTaxLiability({ asOf: '2026-12-31', vehicles: 99 })).liable).toBe(false)
    expect(applied(fleetIncentiveTaxLiability({ asOf: '2025-02-28', vehicles: 500 }))).toMatchObject({ thresholdVehicles: 0, liable: false })
    expect(fleetIncentiveTaxLiability({ asOf: '2021-12-31', vehicles: 100 }).applicable).toBe(false)
  })
})

describe('employeeCsgReductionRules (CSS L136-2, I)', () => {
  it('gives 1,75 % up to four ceilings from September 2018', () => {
    expect(applied(employeeCsgReductionRules({ asOf: '2018-09-01' }))).toMatchObject({ rate: 0.0175, ceilings: 4 })
    expect(employeeCsgReductionRules({ asOf: '2018-08-31' }).applicable).toBe(false)
  })
})
