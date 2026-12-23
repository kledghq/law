import { describe, expect, it } from 'vitest'
import type { Applicable, Dated } from '../../src/api/commun/common.js'
import { housingBenefit, mealBenefit, nticBenefit, vehicleBenefit } from '../../src/api/paie/avantages.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}

describe('benefits in kind (arrêté du 25 février 2025)', () => {
  it('values meals, with the contribution and the canteen rule', () => {
    expect(applied(mealBenefit({ asOf: '2025-06-30', meals: 20 }))).toMatchObject({ perDayCents: 1090, perMealCents: 545, benefitPerMealCents: 545, monthlyCents: 10900 })
    expect(applied(mealBenefit({ asOf: '2025-06-30', meals: 20, employeeContributionPerMealCents: 200 })).monthlyCents).toBe(6900)
    expect(applied(mealBenefit({ asOf: '2025-06-30', meals: 20, employeeContributionPerMealCents: 300, canteen: true })).monthlyCents).toBe(0)
    // Fictitious rate of 1,3 % for 2026: 11,00 a day.
    expect(applied(mealBenefit({ asOf: '2026-03-31', meals: 1, revaluationRatesBp: [130] }))).toMatchObject({ perDayCents: 1100, perMealCents: 550 })
    expect(() => mealBenefit({ asOf: '2026-03-31', meals: 1 })).toThrow(/revaluationRatesBp/)
    expect(mealBenefit({ asOf: '2025-01-31', meals: 1 }).applicable).toBe(false)
  })

  it('values housing by band and rooms', () => {
    expect(applied(housingBenefit({ asOf: '2025-06-30', monthlyGrossCents: 180000, monthlyCeilingCents: 392500, rooms: 3 }))).toMatchObject({ monthlyCents: 16290, weeklyCents: 4070 })
    expect(applied(housingBenefit({ asOf: '2025-06-30', monthlyGrossCents: 700000, monthlyCeilingCents: 392500, rooms: 2 })).monthlyCents).toBe(43230)
    // Ceiling from socialSecurityCeiling (3 925 € in 2025).
    expect(applied(housingBenefit({ asOf: '2025-06-30', monthlyGrossCents: 353250, rooms: 1 })).monthlyCents).toBe(14450)
  })

  it('values a company vehicle', () => {
    const bought = applied(vehicleBenefit({ asOf: '2025-06-30', providedOn: '2025-03-01', method: 'flat', leased: false, olderThanFiveYears: false, fuelPaidByEmployer: false, purchaseCostCents: 3000000 }))
    expect(bought).toMatchObject({ yearlyCents: 450000, monthlyCents: 37500 })
    expect(applied(vehicleBenefit({ asOf: '2025-06-30', providedOn: '2025-03-01', method: 'flat', leased: true, olderThanFiveYears: false, fuelPaidByEmployer: true, fuelInFlatRate: true, yearlyLeaseCostCents: 900000, yearlyFuelCents: 200000 })).yearlyCents).toBe(737000)
    expect(applied(vehicleBenefit({ asOf: '2025-06-30', providedOn: '2024-01-01', method: 'flat', leased: false, olderThanFiveYears: true, fuelPaidByEmployer: true, purchaseCostCents: 3000000, yearlyFuelCents: 200000 })).yearlyCents).toBe(380000)
    expect(applied(vehicleBenefit({ asOf: '2025-06-30', providedOn: '2025-03-01', method: 'flat', leased: true, olderThanFiveYears: false, fuelPaidByEmployer: false, electricEligible: true, yearlyLeaseCostCents: 1500000 }))).toMatchObject({ electricAllowanceCents: 458200, yearlyCents: 291800, monthlyCents: 24317 })
    expect(applied(vehicleBenefit({ asOf: '2025-06-30', providedOn: '2025-03-01', method: 'actual', leased: false, olderThanFiveYears: false, fuelPaidByEmployer: true, purchaseCostCents: 3000000, yearlyFuelCents: 200000, yearlyInsuranceAndMaintenanceCents: 150000 })).yearlyCents).toBe(950000)
  })

  it('values NTIC tools', () => {
    expect(applied(nticBenefit({ asOf: '2025-06-30', method: 'flat', costCents: 89900 }))).toMatchObject({ yearlyCents: 8990, monthlyCents: 749 })
  })
})
