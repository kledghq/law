import { describe, expect, it } from 'vitest'
import { feesReturnThreshold } from '../../src/index.js'

describe('feesReturnThreshold (BOI-BIC-DECLA-30-70-20, § 140)', () => {
  it('declares sums above 2 400 € from the 2024 income', () => {
    expect(feesReturnThreshold({ paymentYear: 2026, paidCents: 240_000 })).toMatchObject({ thresholdCents: 240_000, toDeclare: false })
    expect(feesReturnThreshold({ paymentYear: 2026, paidCents: 240_001 })).toMatchObject({ toDeclare: true })
  })
  it('used 1 200 € before', () => {
    expect(feesReturnThreshold({ paymentYear: 2023, paidCents: 200_000 })).toMatchObject({ thresholdCents: 120_000, toDeclare: true })
  })
})
