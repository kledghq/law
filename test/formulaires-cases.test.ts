import { describe, expect, it } from 'vitest'
import {
  ca12BoxCodes,
  ca12RateLine,
  ca12RegularisationLine,
  ca3BoxCodes,
  ca3RateLine,
  ca3RegularisationLine,
  isInstalmentCreditLine,
  touristVehicleTaxLine,
} from '../src/index.js'

function held<T extends { available: boolean }>(r: T): Extract<T, { available: true }> {
  expect(r.available).toBe(true)
  return r as Extract<T, { available: true }>
}

describe('CA3 box codes and lines (3310-CA3-SD)', () => {
  it.each([2025, 2026])('gives the codes of cadres A and B, millésime %i', (m) => {
    const { codes } = held(ca3BoxCodes(m))
    expect(codes).toMatchObject({ A1: 979, A2: 981, F9: 61, I1: 210, I6: 215, '15': 600, '21': 59, '22': 8001, TD: 8900, '32': 9992 })
  })

  it('holds no other millésime', () => {
    expect(ca3BoxCodes(2024)).toEqual({ available: false, millesime: 2024 })
    expect(ca3RateLine({ millesime: 2027, place: 'mainland', ratePercent: 20 }).available).toBe(false)
  })

  it('finds the gross VAT line of a rate', () => {
    const line = (place: Parameters<typeof ca3RateLine>[0]['place'], ratePercent: number) => held(ca3RateLine({ millesime: 2026, place, ratePercent })).line
    expect(line('mainland', 20)).toBe('08')
    expect(line('mainland', 5.5)).toBe('09')
    expect(line('mainland', 10)).toBe('9B')
    expect(line('mainland', 2.1)).toBe('T6')
    expect(line('overseas', 8.5)).toBe('10')
    expect(line('overseas', 2.1)).toBe('11')
    expect(line('corsica', 13)).toBe('TC')
    expect(line('corsica', 0.9)).toBe('T5')
    expect(line('mainland', 7)).toBeNull()
  })

  it('sends regularisations to 15, 21 or the frame of 22A', () => {
    expect(held(ca3RegularisationLine({ millesime: 2026, regularisation: 'deductedVatToRepay' }))).toMatchObject({ line: '15', frame22A: false })
    expect(held(ca3RegularisationLine({ millesime: 2026, regularisation: 'collectedVatToRecover' }))).toMatchObject({ line: '21', collectedVat: true })
    expect(held(ca3RegularisationLine({ millesime: 2025, regularisation: 'additionalDeduction' }))).toMatchObject({ line: '21', collectedVat: false })
    expect(held(ca3RegularisationLine({ millesime: 2026, regularisation: 'flatRateCoefficient' }))).toMatchObject({ line: null, frame22A: true })
  })
})

describe('CA12 box codes and lines (3517-S-SD)', () => {
  it('gives the codes of cadres I, II, III and VI', () => {
    const c26 = held(ca12BoxCodes(2026)).codes
    expect(c26).toMatchObject({ '01': 37, '5A': 207, '09': 950, AD: 602, '20': 702, '25': 59, '28': 8900, '35': 20, X5: 8103, '56': 9992 })
    const c25 = held(ca12BoxCodes(2025)).codes
    expect(c25['01']).toBe(37)
    expect(c25['35']).toBeUndefined()
  })

  it('finds the line of a rate and of a regularisation', () => {
    expect(held(ca12RateLine({ millesime: 2026, place: 'metropolitan', ratePercent: 20 })).line).not.toBeNull()
    expect(held(ca12RateLine({ millesime: 2026, place: 'metropolitan', ratePercent: 7 })).line).toBeNull()
    expect(held(ca12RegularisationLine({ millesime: 2026, regularisation: 'deductedVatToRepay' })).line).toBe('18')
    expect(held(ca12RegularisationLine({ millesime: 2025, regularisation: 'collectedVatToRecover' })).line).toBe('25')
    expect(held(ca12RegularisationLine({ millesime: 2026, regularisation: 'flatRateCoefficient' })).line).toBe('25A')
  })
})

describe('tourist vehicle taxes and 2571 credits', () => {
  it.each([2025, 2026])('gives lines 117/118 and 70B/70C with codes 4323 and 4313, millésime %i', (m) => {
    expect(held(touristVehicleTaxLine({ form: '3310-A', millesime: m, tax: 'co2' }))).toMatchObject({ line: '117', code: 4323 })
    expect(held(touristVehicleTaxLine({ form: '3310-A', millesime: m, tax: 'pollutants' }))).toMatchObject({ line: '118', code: 4313 })
    expect(held(touristVehicleTaxLine({ form: '3517-S', millesime: m, tax: 'co2' }))).toMatchObject({ line: '70B', code: 4323 })
    expect(held(touristVehicleTaxLine({ form: '3517-S', millesime: m, tax: 'pollutants' }))).toMatchObject({ line: '70C', code: 4313 })
  })

  it('gives the 2571 line of a credit', () => {
    expect(held(isInstalmentCreditLine({ millesime: 2026, credit: 'research' }))).toMatchObject({ line: 'A10', code: 23 })
    expect(held(isInstalmentCreditLine({ millesime: 2025, credit: 'previousYearSurplus' }))).toMatchObject({ line: 'A16', code: 25 })
    expect(isInstalmentCreditLine({ millesime: 2024, credit: 'cice' }).available).toBe(false)
  })
})
