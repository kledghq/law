import { describe, expect, it } from 'vitest'
import {
  ca12BoxCodes,
  ca12ImportLine,
  ca12Totals,
  ca3Totals,
  ca12RateLine,
  ca12RegularisationLine,
  ca3BoxCodes,
  ca3RateLine,
  ca3RegularisationLine,
  isInstalmentCreditLine,
  touristVehicleTaxLine,
} from '../../src/index.js'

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
    // Millésime 2025: the cadre III codes are not printed; the page of cadre IV prints the codes of the net result lines 28, 29, 30 and 35.
    expect(c25).toMatchObject({ '28': 8900, '29': 705, '30': 18, '35': 20 })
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

describe('where the CA3 and the CA12 put the refund, the excise and the assimilated taxes (OùSeDéclarent)', () => {
  it.each([2025, 2026])('CA3 %i: refund on line 26, form 3519, at most line 25, carried on 27 then 22, in euros', (m) => {
    const r = held(ca3BoxCodes(m))
    expect(r.refund).toEqual({ line: '26', form: '3519', cadre: null, creditLine: '25', statementLine: '25', carriedLine: '27', nextReturnLine: '22', unit: 'euro' })
    expect(r.excise).toEqual({ creditTotalLine: 'X4', imputedLine: 'X5', remainderTotalLine: 'Y4', dueTotalLine: 'Z4', dueLine: 'Z5' })
    expect(r.assimilatedTaxes).toEqual({ line: '29', annex: '3310 A' })
    expect(r.instalmentBaseLine).toBeNull()
    expect(r.labels['26']).toBe('Remboursement de crédit de TVA demandé sur formulaire n°3519')
    expect(r.labels['29']).toBe('Taxes assimilées calculées sur l’annexe n° 3310 A')
  })

  it('CA3: the labels of X4 follow the millésime', () => {
    expect(held(ca3BoxCodes(2025)).labels.X4).toBe('TOTAL (X1 + X2 + X3 + M1 + M2 + M3 + XA) à reporter ligne X5')
    expect(held(ca3BoxCodes(2026)).labels.X4).toBe('TOTAL (X1 + X2 + X3 + XA + M1 + M2 + M3) à reporter ligne X5')
  })

  it.each([2025, 2026])('CA12 %i: refund on line 50 in cadre VII, at most line 49 (report of 35), carried on 51 then 24', (m) => {
    const r = held(ca12BoxCodes(m))
    expect(r.refund).toEqual({ line: '50', form: null, cadre: 'VII', creditLine: '49', statementLine: '35', carriedLine: '51', nextReturnLine: '24', unit: 'euro' })
    expect(r.excise).toEqual({ creditTotalLine: 'X4', imputedLine: 'X5', remainderTotalLine: 'Y4', dueTotalLine: 'Z4', dueLine: 'Z5' })
    expect(r.assimilatedTaxes).toEqual({ line: '55', annex: null })
    expect(r.instalmentBaseLine).toBe('57')
    expect(r.labels['50']).toBe('Remboursement de crédit de TVA demandé au cadre VII')
  })

  it('holds 2025 and 2026 only', () => {
    expect(ca3BoxCodes(2024).available).toBe(false)
    expect(ca12BoxCodes(2027).available).toBe(false)
  })
})

describe('the request a CA3 makes (CGI ann. II art. 242-0 C, notice of line 26)', () => {
  it.each([2025, 2026])('annual in December or the fourth quarter, periodic otherwise (%i)', (m) => {
    const ca3 = (yearEnd: boolean) => held(ca3Totals({ millesime: m, grossVatCents: [], deductibleVatCents: [100_000], yearEnd }))
    expect(ca3(true).refundRequest).toBe('annual')
    expect(ca3(false).refundRequest).toBe('periodic')
  })
})

describe('admissibility of a CA12 refund request (cadre VII and CGI ann. II art. 242-0 C)', () => {
  const ca12 = (asOf: string | undefined, line29Cents: number, line34Cents: number, refundCents: number) =>
    held(ca12Totals({
      millesime: 2026,
      taxDueCents: [],
      invoiceDeductionsCents: line29Cents,
      instalmentsPaidCents: line34Cents,
      refundRequestedCents: refundCents,
      asOf,
    }))

  it('needs 150 € beyond the overpayment, within box c', () => {
    expect(ca12('2026-12-13', 100_000, 0, 15_000)).toMatchObject({ refundAdmissible: true, refundUnderMinimum: false, refundAboveMaximum: false, refundMinimum: 150 })
    expect(ca12('2026-12-13', 100_000, 0, 14_900)).toMatchObject({ refundAdmissible: false, refundUnderMinimum: true })
    expect(ca12('2026-12-13', 14_900, 6_000, 6_000)).toMatchObject({ boxB: 60, refundAdmissible: true })
    expect(ca12('2026-12-13', 14_900, 6_000, 6_100)).toMatchObject({ refundAdmissible: false, refundAboveMaximum: true })
    expect(ca12('2026-12-13', 3_000_000_000, 0, 2_500_000_000).refundAdmissible).toBe(true)
  })

  it('applies art. 242-0 C from 7 June 2013, and only with a date', () => {
    expect(ca12('2013-06-07', 100_000, 0, 50_000).refundAdmissible).toBe(true)
    expect(ca12('2013-06-06', 100_000, 0, 50_000)).toMatchObject({ refundAdmissible: null, refundMinimum: null, refundAboveMaximum: false })
    expect(ca12(undefined, 100_000, 0, 50_000)).toMatchObject({ refundAdmissible: null, refundAboveMaximum: null })
  })
})

describe('ca12ImportLine (notice of the 3517-S-SD)', () => {
  it.each([2025, 2026])('sends imports to the CA3, millésime %i', (millesime) => {
    const r = ca12ImportLine(millesime)
    expect(r).toMatchObject({ available: true, line: null, form: '3310-CA3-SD' })
  })
  it('holds no other millésime', () => {
    expect(ca12ImportLine(2024)).toEqual({ available: false, millesime: 2024 })
  })
})
