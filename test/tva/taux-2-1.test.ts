import { describe, expect, it } from 'vitest'
import type { Applicable, Dated } from '../../src/api/commun/common.js'
import { vatRates } from '../../src/index.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}
const eur = (n: number) => Math.round(n * 100)
const TWO_POW_31 = 2 ** 31

describe('vatRates: 2,1 % before 2027 (CGI art. 281 quater and 281 sexies)', () => {
  it('gives the 2,1 % in mainland France and Corsica', () => {
    const r = applied(vatRates({ asOf: '2026-12-31', territory: 'mainland' }))
    expect(r.superReducedBp).toBe(210)
    expect(r.zeroBp).toBeUndefined()
    expect(r.sources.map((s) => s.label)).toEqual(expect.arrayContaining(['CGI, art. 281 quater', 'CGI, art. 281 sexies']))
    expect(applied(vatRates({ asOf: '2020-01-01', territory: 'corsica' }))).toMatchObject({ superReducedBp: 210, particularBp: [1300, 90] })
  })
  it('switches to CIBS L213-151 on 1 January 2027', () => {
    expect(applied(vatRates({ asOf: '2027-01-01', territory: 'mainland' }))).toMatchObject({ superReducedBp: 210, zeroBp: 0 })
  })
  it('gives none overseas before 2027', () => {
    expect(applied(vatRates({ asOf: '2026-06-30', territory: 'overseas' })).superReducedBp).toBeUndefined()
  })
})
