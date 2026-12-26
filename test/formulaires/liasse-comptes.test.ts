import { describe, expect, it } from 'vitest'
import * as E33_25 from '../../src/modules/F2033_2025_2033_e.js'
import * as E33 from '../../src/modules/F2033_2026_2033_e.js'
import * as D59_25 from '../../src/modules/F2050_2025_2059_d.js'
import * as E59_25 from '../../src/modules/F2050_2025_2059_e.js'
import * as D59 from '../../src/modules/F2050_2026_2059_d.js'
import * as E59 from '../../src/modules/F2050_2026_2059_e.js'
import { integer, percentOf } from '../../src/valeurs.js'

/** Numbers formed by the first digits of an account number, from the first digit to the whole number. */
const starts = (account: string) => Array.from({ length: account.length }, (_, k) => integer(Number(account.slice(0, k + 1))))
type CasesDuCompte = (i: { debutsDuNumeroIn: bigint[]; soldeDebiteurIn: boolean }) => { cases: readonly { caseDuTableau: { tag: string }; sousCondition: boolean }[] }
const boxes = (scope: CasesDuCompte, account: string, balance: 'debit' | 'credit') =>
  scope({ debutsDuNumeroIn: starts(account), soldeDebiteurIn: balance === 'debit' }).cases.map((c) => ({ box: c.caseDuTableau.tag.replace(/^Case/, ''), conditional: c.sousCondition }))

describe('the boxes of the value added table for an account (2032-NOT-SD, 2033-NOT-SD)', () => {
  it('2059-E 2026: sales, disposals, stocks, rents', () => {
    const e = E59.casesDuCompte
    expect(boxes(e, '706', 'credit')).toEqual([{ box: 'OA', conditional: false }])
    expect(boxes(e, '757', 'credit')).toEqual([
      { box: 'OL', conditional: true },
      { box: 'OH', conditional: true },
    ])
    expect(boxes(e, '6037', 'credit')).toEqual([{ box: 'OD', conditional: false }])
    expect(boxes(e, '6037', 'debit')).toEqual([{ box: 'OQ', conditional: false }])
    expect(boxes(e, '6132', 'debit')).toEqual([
      { box: 'OR', conditional: true },
      { box: 'OS', conditional: true },
    ])
    expect(boxes(e, '641', 'debit')).toEqual([])
    expect(boxes(e, '655', 'debit')).toEqual([])
  })

  it('2059-E 2025: transferts de charges and the former exceptional accounts', () => {
    const e = E59_25.casesDuCompte
    expect(boxes(e, '791', 'credit')).toEqual([
      { box: 'OT', conditional: true },
      { box: 'OI', conditional: true },
    ])
    expect(boxes(e, '775', 'credit')).toEqual([{ box: 'OL', conditional: true }])
    expect(boxes(e, '7714', 'credit')).toEqual([{ box: 'XT', conditional: true }])
  })

  it('2033-E: boxes by number', () => {
    expect(boxes(E33.casesDuCompte, '707', 'credit')).toEqual([{ box: '108', conditional: false }])
    expect(boxes(E33.casesDuCompte, '6122', 'debit')).toEqual([{ box: '310', conditional: true }])
    expect(boxes(E33_25.casesDuCompte, '791', 'credit')).toEqual([
      { box: '105', conditional: true },
      { box: '116', conditional: true },
    ])
  })
})

describe('the sub-accounts of the réserve spéciale (2059-D-SD)', () => {
  it('reads the five sub-accounts of the form', () => {
    for (const mod of [D59_25, D59]) expect(mod.sousComptesDeLaReserve({}).taux.map(percentOf)).toEqual([10, 15, 18, 19, 25])
  })
})
