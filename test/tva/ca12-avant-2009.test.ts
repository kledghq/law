import { describe, expect, it } from 'vitest'
import * as Cgian2_242_sexies from '../../src/modules/Cgian2_242_sexies.js'
import { date, isoDate, optional, textInForce } from '../../src/valeurs.js'

describe('annual simplified VAT return before 2009 (CGI ann. II art. 242 sexies)', () => {
  // Exercice closed on 31 December of `year`, appreciated on its closing.
  const ca12 = (year: number) => {
    const r = Cgian2_242_sexies.declarationAnnuelle({ dateAppreciationIn: date(`${year}-12-31`) })
    const d = optional(r.dateLimite)
    return { version: r.texteDuDepot.tag, dueDate: d === null ? null : isoDate(d) }
  }
  it('is due before 1 April under the wording of 1979', () => {
    expect(ca12(1997)).toEqual({ dueDate: '1998-03-31', version: 'Cgian2242sexies1979_07_01' })
  })
  it('follows the wording in force on 1 April of the year of filing', () => {
    expect(ca12(1998)).toEqual({ dueDate: '1999-04-30', version: 'Cgian2242sexies1999_03_31' })
    expect(ca12(2000)).toEqual({ dueDate: '2001-04-30', version: 'Cgian2242sexies2000_03_31' })
    expect(ca12(2007).dueDate).toBe('2008-04-30')
    expect(ca12(2008)).toEqual({ dueDate: '2009-05-05', version: 'Cgian2242sexies2009_03_23' })
  })
  it('has no rule for 1999 (no wording in LEGI) nor before July 1979', () => {
    expect(textInForce(Cgian2_242_sexies, '1999-12-31')).toBeNull()
    expect(textInForce(Cgian2_242_sexies, '1978-12-31')).toBeNull()
  })
})
