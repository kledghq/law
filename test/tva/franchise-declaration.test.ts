import { describe, expect, it } from 'vitest'
import { franchiseEligibility, vatReturnDue, type Applicable, type Dated } from '../../src/index.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}

const small = { allCents: 2_000_000, servicesCents: 2_000_000 }
const big = { allCents: 2 ** 31 + 1, servicesCents: 2 ** 31 + 1 }

describe('franchise en base: no VAT paid (CGI art. 293 B, I; CIBS L233-21)', () => {
  it('waives the payment of VAT under the franchise, first day and today', () => {
    for (const asOf of ['2025-03-01', '2026-12-13']) {
      expect(applied(franchiseEligibility({ asOf, activity: 'general', previousYear: small, currentYear: small }))).toMatchObject({ eligible: true, vatPaymentWaived: true, version: 'Cgi293B' })
    }
  })
  it('no waiver above the ceilings (amounts above 2^31 cents) or after the option for payment', () => {
    expect(applied(franchiseEligibility({ asOf: '2026-12-13', activity: 'general', previousYear: big, currentYear: small })).vatPaymentWaived).toBe(false)
    expect(applied(franchiseEligibility({ asOf: '2026-12-13', activity: 'general', previousYear: small, currentYear: small, waived: true })).vatPaymentWaived).toBe(false)
  })
  it('from 2027, the exonération dérogatoire of CIBS L233-21', () => {
    const r = applied(franchiseEligibility({ asOf: '2027-01-01', activity: 'general', previousYear: small, currentYear: small }))
    expect(r).toMatchObject({ version: 'Cibs', vatPaymentWaived: true })
    expect(r.sources.map((s) => s.label)).toContain('CIBS, art. L233-21')
  })
  it('has no rule the day before 293 B', () => {
    expect(franchiseEligibility({ asOf: '2025-02-28', activity: 'general', previousYear: small, currentYear: small }).applicable).toBe(false)
  })
})

describe('vatReturnDue (CGI art. 287, 1 and 6, c)', () => {
  it('a redevable files a return, from the first day of the 2025 version to 2027', () => {
    for (const asOf of ['2025-01-01', '2026-12-13', '2027-01-01']) {
      expect(applied(vatReturnDue({ asOf, identifiedTaxpayer: true, allOperationsUnderFranchise: false }))).toMatchObject({ returnDue: true, franchiseOperationsShown: false })
    }
  })
  it('nothing to file when every operation is under the franchise, nor for a company that is not a redevable', () => {
    expect(applied(vatReturnDue({ asOf: '2026-12-13', identifiedTaxpayer: true, allOperationsUnderFranchise: true })).returnDue).toBe(false)
    expect(applied(vatReturnDue({ asOf: '2026-12-13', identifiedTaxpayer: false, allOperationsUnderFranchise: false })).returnDue).toBe(false)
    expect(applied(vatReturnDue({ asOf: '2027-01-01', identifiedTaxpayer: true, allOperationsUnderFranchise: true })).version).toBe('Cgi287_2027')
  })
  it('has no rule before 2025', () => {
    expect(vatReturnDue({ asOf: '2024-12-31', identifiedTaxpayer: true, allOperationsUnderFranchise: false }).applicable).toBe(false)
  })
})
