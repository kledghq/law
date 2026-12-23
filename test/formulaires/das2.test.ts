import { describe, expect, it } from 'vitest'
import { das2AmountToDeclare, das2BeneficiaryListed, das2Columns } from '../../src/index.js'

describe('das2Columns (form DAS2-T-SD)', () => {
  it('lists the natures of the case Nat., then zones 6 to 9', () => {
    const r = das2Columns({ millesime: 2026 })
    if (!r.available) throw new Error('2026 held')
    expect(r.paymentYear).toBe(2026)
    expect(r.columns.map((c) => c.natureCode ?? c.zones[0])).toEqual(['H', 'C', 'CO', 'R', 'JP', 'DA', 'DI', 'AR', 6, 7, 8, 9])
    expect(r.sources[0].url).toContain('das2_5607.pdf')
  })
  it('puts honoraires and vacations in one column, gratifications under AR', () => {
    const r = das2Columns({ millesime: 2026 })
    if (!r.available) throw new Error('2026 held')
    const by = Object.fromEntries(r.columns.map((c) => [c.id, c]))
    expect(by.fees).toMatchObject({ label: 'Honoraires et vacations', zones: [4, 5], textNatures: ['fees', 'attendanceFees'], basis: 'paidTaxIncludedAfterWithholding', totalled: true })
    expect(by.other.textNatures).toEqual(['bonuses', 'other'])
    expect(by.directorsFees.textNatures).toEqual([])
    expect(by.allowances).toMatchObject({ zones: [7], textNatures: ['allowances'], basis: 'paidTaxIncludedAfterWithholding', totalled: true })
    expect(by.benefitsInKind).toMatchObject({ zones: [6], textNatures: ['benefitsInKind'] })
    expect(by.authorRightsNetVat).toMatchObject({ zones: [8], basis: 'netVatPaidToTreasury', totalled: false })
    expect(by.withholding).toMatchObject({ zones: [9], basis: 'withholding', totalled: true })
  })
  it('names no account', () => {
    const r = das2Columns({ millesime: 2025 })
    if (!r.available) throw new Error('2025 held')
    expect(r.paymentYear).toBe(2025)
    expect(r.columns.every((c) => c.accounts.length === 0)).toBe(true)
  })
  it('holds no other millésime', () => {
    expect(das2Columns({ millesime: 2024 })).toEqual({ available: false, millesime: 2024 })
    expect(das2Columns({ millesime: 2027 })).toEqual({ available: false, millesime: 2027 })
  })
})

describe('das2AmountToDeclare', () => {
  it('declares the sums VAT included, after the withholding', () => {
    expect(das2AmountToDeclare({ millesime: 2026, taxIncludedCents: 300_000 })).toMatchObject({ amountCents: 300_000 })
    expect(das2AmountToDeclare({ millesime: 2025, taxIncludedCents: 1_000_000, withholdingCents: 150_000 })).toMatchObject({ amountCents: 850_000 })
  })
  it('takes amounts above 2^31 cents', () => {
    expect(das2AmountToDeclare({ millesime: 2026, taxIncludedCents: 3_000_000_000, withholdingCents: 1 })).toMatchObject({ amountCents: 2_999_999_999 })
  })
  it('is not available outside the millésimes held', () => {
    expect(das2AmountToDeclare({ millesime: 2024, taxIncludedCents: 1 })).toEqual({ available: false, millesime: 2024 })
  })
})

describe('das2BeneficiaryListed', () => {
  it('lists sums above 2 400 € a year', () => {
    expect(das2BeneficiaryListed({ millesime: 2026, yearCents: 240_000 })).toMatchObject({ thresholdCents: 240_000, listed: false })
    expect(das2BeneficiaryListed({ millesime: 2026, yearCents: 240_001 })).toMatchObject({ listed: true })
    expect(das2BeneficiaryListed({ millesime: 2025, yearCents: 3_000_000_000 })).toMatchObject({ listed: true })
  })
})
