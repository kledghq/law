import { describe, expect, it } from 'vitest'
import * as Cgi_223 from '../../src/modules/Cgi_223.js'
import { date, int, isoDate, textInForce } from '../../src/valeurs.js'

const dueDate = (closing: string) => isoDate(Cgi_223.delaiDeclaration({ dateAppreciationIn: date(closing) }).dateLimite)
const version = (closing: string) => textInForce(Cgi_223, closing)?.version
/** The delays of the wording in force on the closing: months after it, and the rank of the working day after 1 May (0 when there is no 1 May rule). */
function delays(closing: string) {
  const p = Cgi_223.parametresDelai({ dateAppreciationIn: date(closing) })
  return { monthsAfterClosing: int(p.delaiMois), workingDayAfterMay1: p.regleDu1erMai ? int(p.rangJourOuvre) : 0 }
}

describe('return of the IS due before 2009 (CGI art. 223, 1)', () => {
  it('gives three months after the closing, 31 March for 31 December', () => {
    expect(dueDate('2008-12-31')).toBe('2009-03-31')
    expect(version('2008-12-31')).toBe('Cgi223_1999_03_31')
    expect(dueDate('2005-06-30')).toBe('2005-09-30')
    expect(version('1999-03-30')).toBe('Cgi223_1983_12_30')
    expect(version('1999-03-31')).toBe('Cgi223_1999_03_31')
  })
  it('switches to the second working day of May from closings of 2009', () => {
    expect(version('2009-12-31')).toBe('Cgi223_2009_01_01')
  })
  it('gives the delays as values: three months, second working day after 1 May from 2009', () => {
    expect(delays('2008-12-31')).toEqual({ monthsAfterClosing: 3, workingDayAfterMay1: 0 })
    expect(delays('2009-01-01')).toEqual({ monthsAfterClosing: 3, workingDayAfterMay1: 2 })
    expect(delays('2026-12-13')).toEqual({ monthsAfterClosing: 3, workingDayAfterMay1: 2 })
    expect(dueDate('2026-12-13')).toBe('2027-03-13')
  })
  it('has no rule before 30 December 1983', () => {
    expect(textInForce(Cgi_223, '1983-12-29')).toBeNull()
    expect(dueDate('1983-12-30')).toBe('1984-03-30')
  })
})
