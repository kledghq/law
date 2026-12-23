import { describe, expect, it } from 'vitest'
import { exportPurchasePaymentTerm, latePaymentMentions, sireneNumberForm } from '../../src/index.js'

describe('latePaymentMentions (C. com. L441-9, I; D441-5)', () => {
  it('requires the payment mentions and a 40 € indemnity on professional sales', () => {
    expect(latePaymentMentions({ asOf: '2026-06-30', professionalPurchase: true })).toMatchObject({ applicable: true, paymentMentionsRequired: true, purchaseOrderNumberRequired: false, recoveryIndemnityCents: 4000, maxFineCents: 37_500_000 })
    expect(latePaymentMentions({ asOf: '2027-01-01', professionalPurchase: true, purchaseOrder: true, repeated: true })).toMatchObject({ purchaseOrderNumberRequired: true, maxFineCents: 75_000_000, version: 'Ccoml4419_2027_01_01' })
  })
  it('does not apply to a sale to a consumer, nor before 26 April 2019', () => {
    expect(latePaymentMentions({ asOf: '2026-06-30', professionalPurchase: false })).toMatchObject({ paymentMentionsRequired: false })
    expect(latePaymentMentions({ asOf: '2019-04-25', professionalPurchase: true }).applicable).toBe(false)
  })
})

describe('sireneNumberForm (C. com. R123-221)', () => {
  it('checks nine digits and the five-digit establishment number', () => {
    expect(sireneNumberForm({ asOf: '2026-06-30', siren: '732829320', siret: '73282932000074' })).toMatchObject({ sirenConforming: true, siretConforming: true })
    expect(sireneNumberForm({ asOf: '2026-06-30', siren: '73282932', siret: '7328293200007' })).toMatchObject({ sirenConforming: false, siretConforming: false })
    expect(sireneNumberForm({ asOf: '2026-06-30', siren: '732829320', siret: '55208131700012' })).toMatchObject({ siretConforming: false })
    expect(sireneNumberForm({ asOf: '2026-06-30', siren: '732 829 320' })).toMatchObject({ sirenConforming: false, siretConforming: null })
  })
  it('admitted two to five digits before 2023', () => {
    expect(sireneNumberForm({ asOf: '2022-12-31', siren: '732829320', siret: '732829320001' })).toMatchObject({ siretConforming: true })
    expect(sireneNumberForm({ asOf: '2023-01-01', siren: '732829320', siret: '732829320001' })).toMatchObject({ siretConforming: false })
  })
  it('gives the lengths: SIREN 9, SIRET 14 from 2023, 11 to 14 before', () => {
    expect(sireneNumberForm({ asOf: '2026-12-13', siren: '' })).toMatchObject({ sirenDigits: 9, siretDigitsMin: 14, siretDigitsMax: 14 })
    expect(sireneNumberForm({ asOf: '2023-01-01', siren: '' })).toMatchObject({ sirenDigits: 9, siretDigitsMin: 14, siretDigitsMax: 14 })
    expect(sireneNumberForm({ asOf: '2022-12-31', siren: '' })).toMatchObject({ sirenDigits: 9, siretDigitsMin: 11, siretDigitsMax: 14 })
    expect(sireneNumberForm({ asOf: '2007-03-27', siren: '' })).toMatchObject({ sirenDigits: 9 })
    expect(sireneNumberForm({ asOf: '2007-03-26', siren: '' }).applicable).toBe(false)
  })
})

describe('exportPurchasePaymentTerm (C. com. L441-12)', () => {
  it('allows 90 days, not for large companies', () => {
    expect(exportPurchasePaymentTerm({ asOf: '2026-03-01', franchiseExportPurchase: true, largeCompany: false, expresslyStipulated: true, exportedAsSuch: true })).toMatchObject({ derogation: true, maxDueDate: '2026-05-30', penaltiesDue: false })
    expect(exportPurchasePaymentTerm({ asOf: '2026-03-01', franchiseExportPurchase: true, largeCompany: false, expresslyStipulated: false, exportedAsSuch: true })).toMatchObject({ penaltiesDue: true })
    expect(exportPurchasePaymentTerm({ asOf: '2027-03-01', franchiseExportPurchase: true, largeCompany: true, expresslyStipulated: true, exportedAsSuch: true })).toMatchObject({ derogation: false })
  })
})
