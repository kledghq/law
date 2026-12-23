import { describe, expect, it } from 'vitest'
import type { Applicable, Dated } from '../../src/api/commun/common.js'
import { vatReturnDueDate } from '../../src/index.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}
const eur = (n: number) => Math.round(n * 100)
const TWO_POW_31 = 2 ** 31

describe('annual simplified VAT return before 2009 (CGI ann. II art. 242 sexies)', () => {
  const ca12 = (year: number) => vatReturnDueDate({ asOf: `${year}-12-31`, regime: 'simplified', period: 'calendar_year', periodEnd: `${year}-12-31`, exerciceEnd: `${year}-12-31` })
  it('is due before 1 April under the wording of 1979', () => {
    expect(applied(ca12(1997))).toMatchObject({ dueDate: '1998-03-31', version: 'Cgian2242sexies1979_07_01' })
  })
  it('follows the wording in force on 1 April of the year of filing', () => {
    expect(applied(ca12(1998))).toMatchObject({ dueDate: '1999-04-30', version: 'Cgian2242sexies1999_03_31' })
    expect(applied(ca12(2000))).toMatchObject({ dueDate: '2001-04-30', version: 'Cgian2242sexies2000_03_31' })
    expect(applied(ca12(2007)).dueDate).toBe('2008-04-30')
    expect(applied(ca12(2008))).toMatchObject({ dueDate: '2009-05-05', version: 'Cgian2242sexies2009_03_23' })
  })
  it('has no rule for 1999 (no wording in LEGI) nor before July 1979', () => {
    expect(ca12(1999).applicable).toBe(false)
    expect(ca12(1978).applicable).toBe(false)
  })
})
