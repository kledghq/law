import { describe, expect, it } from 'vitest'
import type { Applicable, Dated } from '../../src/api/commun/common.js'
import { cibsVatEntryIntoForce } from '../../src/index.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}
const eur = (n: number) => Math.round(n * 100)
const TWO_POW_31 = 2 ** 31

describe('cibsVatEntryIntoForce (ordonnance n° 2025-1247, art. 49)', () => {
  it('gives 1 September 2026 in the original wording', () => {
    expect(applied(cibsVatEntryIntoForce('2025-12-21'))).toMatchObject({ entryIntoForce: '2026-09-01', inForce: false, version: 'Ordonnance2025124749_2025_12_21' })
    expect(applied(cibsVatEntryIntoForce('2026-07-28')).entryIntoForce).toBe('2026-09-01')
  })
  it('gives 1 January 2027 from the wording of 29 July 2026', () => {
    expect(applied(cibsVatEntryIntoForce('2026-07-29'))).toMatchObject({ entryIntoForce: '2027-01-01', inForce: false })
    expect(applied(cibsVatEntryIntoForce('2026-12-31')).inForce).toBe(false)
    expect(applied(cibsVatEntryIntoForce('2027-01-01')).inForce).toBe(true)
    expect(applied(cibsVatEntryIntoForce('2027-01-01')).sources[0].url).toContain('LEGIARTI000054587047')
  })
  it('has no rule before the ordonnance', () => {
    expect(cibsVatEntryIntoForce('2025-12-20')).toEqual({ applicable: false, asOf: '2025-12-20' })
  })
})
