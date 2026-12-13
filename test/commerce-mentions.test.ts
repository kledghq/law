import { describe, expect, it } from 'vitest'
import { latePaymentMentions } from '../src/index.js'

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
