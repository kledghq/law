import { describe, expect, it } from 'vitest'
import type { Applicable, Dated } from '../../src/api/commun/common.js'
import { commitmentAccounts, discountedBillCommitments, pcgSpecialAccounts } from '../../src/index.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}

describe('class 8 accounts (PCG art. 1231-80, 1231-88, 1231-89)', () => {
  it('lists the commitments accounts, 88, 890 and 891', () => {
    const r = applied(pcgSpecialAccounts('2025-01-01'))
    expect(r.commitments.map((a) => a.number)).toEqual(['80', '801', '8011', '8014', '8016', '80161', '80165', '8018', '802', '8021', '8024', '8026', '80261', '80265', '8028', '809', '8091', '8092'])
    expect(r.resultPendingAllocation).toEqual({ number: '88', label: "Résultat en instance d'affectation" })
    expect(r.openingBalance?.number).toBe('890')
    expect(r.closingBalance).toEqual({ number: '891', label: 'Bilan de clôture' })
  })
  it('names class 8 and account 89 (art. 1111-1, 1231-89) on the first day, and today', () => {
    for (const asOf of ['2025-01-01', '2026-12-13']) {
      const r = applied(pcgSpecialAccounts(asOf))
      expect(r.specialClass).toEqual({ number: '8', label: 'Comptes spéciaux' })
      expect(r.balanceSheet).toEqual({ number: '89', label: 'Bilan' })
      expect(r.sources.map((s) => s.label)).toContain('PCG, art. 1111-1')
    }
  })
  it('gives the counterpart of a commitment and the accounts of a discounted bill', () => {
    expect(applied(commitmentAccounts({ asOf: '2026-01-01', commitment: 'given' }))).toMatchObject({ account: { number: '801' }, counterpart: { number: '8091' } })
    expect(applied(commitmentAccounts({ asOf: '2026-01-01', commitment: 'received' })).counterpart.number).toBe('8092')
    expect(applied(discountedBillCommitments('2026-01-01'))).toMatchObject({ debit: { number: '8024' }, credit: { number: '8014' } })
  })
  it('has no rule before fiscal years opened in 2025', () => {
    expect(pcgSpecialAccounts('2024-12-31')).toEqual({ applicable: false, asOf: '2024-12-31' })
    expect(discountedBillCommitments('2024-12-31').applicable).toBe(false)
  })
})
