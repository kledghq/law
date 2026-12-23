import { describe, expect, it } from 'vitest'
import type { Applicable, Dated } from '../../src/api/commun/common.js'
import { pcgAccount, pcgAccountBefore2025, pcgAccountListBefore2025, pcgMinimalPlan, PCG_2019_ACCOUNT_LIST, PCG_ACCOUNT_LIST, PCG_OPTIONAL_ACCOUNTS } from '../../src/index.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}

describe('minimal plan of accounts (PCG art. 1121-1, accounts in italics optional)', () => {
  it('splits the list into the minimal plan and the optional accounts, in the order of the text', () => {
    const p = applied(pcgMinimalPlan('2026-01-01'))
    expect(p.minimal.length + p.optional.length).toBe(PCG_ACCOUNT_LIST.length)
    expect(p.optional.map((a) => a.number)).toEqual(PCG_ACCOUNT_LIST.map(([n]) => n).filter((n) => PCG_OPTIONAL_ACCOUNTS.has(n)))
    expect(p.minimal.map((a) => a.number)).toContain('512')
    expect(p.optional.map((a) => a.number)).toContain('102')
  })
  it('tells an optional account from one of the minimal plan', () => {
    expect(applied(pcgAccount('102', '2025-01-01'))).toMatchObject({ inList: true, optional: true, minimalPlan: false })
    expect(applied(pcgAccount('1061', '2025-01-01'))).toMatchObject({ optional: false, minimalPlan: true })
    expect(applied(pcgAccount('472', '2025-01-01')).optional).toBe(true)
    expect(applied(pcgAccount('51201', '2025-01-01'))).toMatchObject({ inList: false, optional: false, minimalPlan: false })
  })
  it('has no rule before fiscal years opened in 2025', () => {
    expect(pcgMinimalPlan('2024-12-31')).toEqual({ applicable: false, asOf: '2024-12-31' })
  })
})

describe('list of accounts before 2025 (PCG art. 932-1, consolidation of 1 January 2019)', () => {
  it('gives the three systems', () => {
    const at = (system: 'abridged' | 'base' | 'developed') => applied(pcgAccountListBefore2025({ asOf: '2024-01-01', system })).accounts
    expect(at('abridged')).toHaveLength(100)
    expect(at('base')).toHaveLength(461)
    expect(at('developed')).toHaveLength(990)
    expect(at('developed').map((a) => a.number)).toEqual(PCG_2019_ACCOUNT_LIST.map((a) => a.account))
    expect(at('abridged')[0]).toEqual({ number: '101', label: 'Capital' })
  })
  it('inserts 4786, 4787 and 524 from 2021 (règlement ANC n° 2020-05, art. 6)', () => {
    expect(applied(pcgAccountListBefore2025({ asOf: '2020-12-31', system: 'developed' })).accounts).toHaveLength(987)
    expect(applied(pcgAccountBefore2025('524', '2020-12-31')).inList).toBe(false)
    const r = applied(pcgAccountBefore2025('524', '2021-01-01'))
    expect(r).toMatchObject({ inList: true, label: 'Jetons empruntés', base: false, developed: true, version: 'Reglement2020_05' })
    expect(r.sources).toHaveLength(2)
  })
  it('tells the systems of an account', () => {
    expect(applied(pcgAccountBefore2025('101', '2019-01-01'))).toMatchObject({ abridged: true, base: true, developed: true })
    expect(applied(pcgAccountBefore2025('1062', '2019-01-01'))).toMatchObject({ abridged: false, base: true })
    expect(applied(pcgAccountBefore2025('6714', '2024-12-31'))).toMatchObject({ inList: true, base: false, developed: true, label: "Créances devenues irrécouvrables dans l'exercice" })
  })
  it('applies from 2019 to 2024 only', () => {
    expect(pcgAccountBefore2025('101', '2018-12-31').applicable).toBe(false)
    expect(pcgAccountBefore2025('101', '2025-01-01').applicable).toBe(false)
    expect(pcgAccountListBefore2025({ asOf: '2025-01-01', system: 'base' }).applicable).toBe(false)
  })
})
