import { describe, expect, it } from 'vitest'
import type { Applicable, Dated } from '../../src/api/commun/common.js'
import {
  ca12BoxCodes,
  ca12Totals,
  ca3BoxCodes,
  latePaymentDefaultMarginPoints,
  latePaymentPenaltyRate,
  vatCreditRefundMinimum,
  vatRefund3519,
  vatRefundRequestFiling,
} from '../../src/index.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}

function held<T extends { available: boolean }>(r: T): Extract<T, { available: true }> {
  if (!r.available) throw new Error('no form for this millésime')
  return r as Extract<T, { available: true }>
}

describe('latePaymentDefaultMarginPoints (C. com. L441-10, II)', () => {
  it('is 10 points from the first day of L441-10, in both versions', () => {
    for (const asOf of ['2019-04-26', '2026-12-31', '2027-01-01']) {
      const r = applied(latePaymentDefaultMarginPoints({ asOf }))
      expect(r.marginPoints).toBe(10)
      expect(r.margin).toBeCloseTo(0.1, 12)
    }
    expect(applied(latePaymentDefaultMarginPoints({ asOf: '2026-12-31' })).version).toBe('Ccom2019')
    expect(applied(latePaymentDefaultMarginPoints({ asOf: '2027-01-01' })).version).toBe('Ccom2027')
  })

  it('cites L441-10, II', () => {
    const r = applied(latePaymentDefaultMarginPoints({ asOf: '2027-01-01' }))
    expect(r.sources[0].label).toContain('L441-10, II')
    expect(r.sources[0].url).toContain('LEGIARTI000054567689')
  })

  it('is not applicable before L441-10', () => {
    expect(latePaymentDefaultMarginPoints({ asOf: '2019-04-25' }).applicable).toBe(false)
  })

  it('does not need the legal interest rate of the semester', () => {
    // No arrêté of the legal interest rate is held this far ahead: the penalty rate is not applicable, the margin is.
    expect(latePaymentPenaltyRate({ asOf: '2030-03-15', ecbRate: 0.02 }).applicable).toBe(false)
    expect(applied(latePaymentDefaultMarginPoints({ asOf: '2030-03-15' })).marginPoints).toBe(10)
  })

  it('is the margin latePaymentPenaltyRate adds to the ECB rate', () => {
    const r = applied(latePaymentPenaltyRate({ asOf: '2026-03-15', ecbRate: 0.0215 }))
    expect(r.rate - 0.0215).toBeCloseTo(applied(latePaymentDefaultMarginPoints({ asOf: '2026-03-15' })).margin, 12)
  })
})

describe('vatRefund3519: the notarised mandate threshold', () => {
  it('prints 5 300 €: a mandate for more is an acte authentique', () => {
    const at = held(vatRefund3519({ millesime: 2017, filing: 'interim', refundRequestedCents: 530_000, creditCents: 1_000_000 }))
    expect(at.notarisedMandateAbove).toBe(5300)
    expect(at.notarisedMandateRequired).toBe(false)
    const above = held(vatRefund3519({ millesime: 2017, filing: 'interim', refundRequestedCents: 530_100, creditCents: 1_000_000 }))
    expect(above.notarisedMandateRequired).toBe(true)
  })

  it('handles amounts above 2^31 cents', () => {
    const r = held(vatRefund3519({ millesime: 2017, filing: 'yearEnd', refundRequestedCents: 3_000_000_000, creditCents: 3_000_000_000 }))
    expect(r.boxR).toBe(30_000_000)
    expect(r.notarisedMandateRequired).toBe(true)
  })
})

describe('vatRefundRequestFiling (CGI ann. II art. 242-0 C)', () => {
  it('files the annual request in the January after the credit of 31 December', () => {
    const r = applied(vatRefundRequestFiling({ asOf: '2026-12-31', request: 'annual', periodEnd: '2026-12-31' }))
    expect(r.when).toBe('january')
    expect(r.window).toEqual({ from: '2027-01-01', to: '2027-01-31' })
    expect(r.version).toBe('Cgian22420c2015_01_01')
    expect(r.sources.map((s) => s.label)).toEqual(['CGI, ann. II, art. 242-0 C', 'CGI, ann. II, art. 242-0 A'])
  })

  it('files the simplified and periodic requests with the return, without a window', () => {
    expect(applied(vatRefundRequestFiling({ asOf: '2026-12-31', request: 'simplified', periodEnd: '2026-12-31' }))).toMatchObject({ when: 'with_annual_return', window: null })
    expect(applied(vatRefundRequestFiling({ asOf: '2026-06-30', request: 'periodic', periodEnd: '2026-06-30' }))).toMatchObject({ when: 'with_return_showing_credit', window: null })
  })

  it('reads III per version: quarterly in 2013-2014, with the instalment statement from 2015', () => {
    expect(applied(vatRefundRequestFiling({ asOf: '2014-12-31', request: 'instalments_fixed_assets', periodEnd: '2014-12-31' })).when).toBe('quarterly')
    expect(applied(vatRefundRequestFiling({ asOf: '2015-01-01', request: 'instalments_fixed_assets', periodEnd: '2015-01-01' })).when).toBe('with_instalment_statement')
  })

  it('is not applicable before the first version held', () => {
    expect(vatRefundRequestFiling({ asOf: '2013-06-06', request: 'annual', periodEnd: '2012-12-31' }).applicable).toBe(false)
    expect(applied(vatRefundRequestFiling({ asOf: '2013-06-07', request: 'annual', periodEnd: '2012-12-31' })).version).toBe('Cgian22420c2013_06_07')
  })

  it('refuses an unknown request', () => {
    expect(() => vatRefundRequestFiling({ asOf: '2026-01-15', request: 'other' as never, periodEnd: '2025-12-31' })).toThrow(RangeError)
  })
})

describe('the CA12 cadre VII minimum (CGI ann. II art. 242-0 C, I, 2 and 1)', () => {
  it('is 150 € for the request of the simplified regime, already given by vatCreditRefundMinimum and ca12Totals', () => {
    const m = applied(vatCreditRefundMinimum({ asOf: '2026-12-31', request: 'simplified', creditCents: 14_999 }))
    expect(m.minimumCents).toBe(15_000)
    expect(m.admissible).toBe(false)
  })
})

describe('payment lines of the VAT returns (VatReturnLines.payment)', () => {
  it('CA3: TD, 28, 32, AA and AB, with their box codes', () => {
    for (const millesime of [2025, 2026]) {
      const r = held(ca3BoxCodes(millesime))
      expect(r.payment).toEqual({ dueLine: 'TD', netDueLine: '28', totalLine: '32', groupCreditTransferLine: 'AA', groupPaidLine: 'AB' })
      expect([r.codes.TD, r.codes['28'], r.codes['32'], r.codes.AA, r.codes.AB]).toEqual([8900, 8901, 9992, 8005, 9991])
      expect(r.labels['28']).toBe('TVA nette due (ligne TD – ligne X5)')
    }
  })

  it('CA12: 33, 54 and 56, no group lines', () => {
    for (const millesime of [2025, 2026]) {
      const r = held(ca12BoxCodes(millesime))
      expect(r.payment).toEqual({ dueLine: '33', netDueLine: '54', totalLine: '56', groupCreditTransferLine: null, groupPaidLine: null })
      expect(r.codes['54']).toBe(8901)
      expect(r.codes['56']).toBe(9992)
      expect(r.labels['33']).toBe('SOLDE DÛ si ligne 28 – (lignes 29 + 30) ≥ 0')
    }
  })

  it('names lines that ca12Totals computes', () => {
    const lines = held(ca12BoxCodes(2026)).payment
    const t: object = held(ca12Totals({ millesime: 2026, taxDueCents: [10_000] }))
    for (const line of [lines.dueLine, lines.netDueLine, lines.totalLine]) expect(t).toHaveProperty(`line${line}`)
  })
})
