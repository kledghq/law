import { describe, expect, it } from 'vitest'
import type { Applicable, Dated } from '../../src/api/commun/common.js'
import { corporateTaxReturnDue } from '../../src/index.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}
const eur = (n: number) => Math.round(n * 100)
const TWO_POW_31 = 2 ** 31

describe('corporateTaxReturnDue before 2009 (CGI art. 223, 1)', () => {
  it('gives three months after the closing, 31 March for 31 December', () => {
    expect(applied(corporateTaxReturnDue('2008-12-31'))).toMatchObject({ dueDate: '2009-03-31', version: 'Cgi223_1999_03_31' })
    expect(applied(corporateTaxReturnDue('2005-06-30')).dueDate).toBe('2005-09-30')
    expect(applied(corporateTaxReturnDue('1999-03-30')).version).toBe('Cgi223_1983_12_30')
    expect(applied(corporateTaxReturnDue('1999-03-31')).version).toBe('Cgi223_1999_03_31')
  })
  it('switches to the second working day of May from closings of 2009', () => {
    expect(applied(corporateTaxReturnDue('2009-12-31')).version).toBe('Cgi223_2009_01_01')
  })
  it('gives the delays as values: three months, second working day after 1 May from 2009', () => {
    expect(applied(corporateTaxReturnDue('2008-12-31'))).toMatchObject({ monthsAfterClosing: 3, workingDayAfterMay1: 0 })
    expect(applied(corporateTaxReturnDue('2009-01-01'))).toMatchObject({ monthsAfterClosing: 3, workingDayAfterMay1: 2 })
    expect(applied(corporateTaxReturnDue('2026-12-13'))).toMatchObject({ monthsAfterClosing: 3, workingDayAfterMay1: 2, dueDate: '2027-03-13' })
  })
  it('has no rule before 30 December 1983', () => {
    expect(corporateTaxReturnDue('1983-12-29')).toEqual({ applicable: false, asOf: '1983-12-29' })
    expect(applied(corporateTaxReturnDue('1983-12-30')).dueDate).toBe('1984-03-30')
  })
})
