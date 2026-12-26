import { describe, expect, it } from 'vitest'
import * as Cgi_220_quinquies from '../../src/modules/Cgi_220_quinquies.js'
import { cents, date, decimal, int, isoDate, money, textInForce } from '../../src/valeurs.js'

const eur = (n: number) => Math.round(n * 100)
const TWO_POW_31 = 2 ** 31

/** The annual legal interest rate as a fraction (0.04 for 4 %). */
const interest = (asOf: string, claimCents: number, requestOn: string, legalInterestRate: string) =>
  Cgi_220_quinquies.interetDuRemboursementAnticipe({
    dateAppreciationIn: date(asOf),
    creanceRestantAImputerIn: money(claimCents),
    dateDemandeIn: date(requestOn),
    tauxDeLInteretLegalIn: decimal(legalInterestRate),
  })

describe('interest on the early refund of the carry-back claim (CGI art. 220 quinquies, I)', () => {
  it('counts whole months from the month after the request to the end of the five years', () => {
    const r = interest('2022-12-31', eur(100_000), '2025-03-31', '0.04')
    expect(isoDate(r.debut)).toBe('2025-04-01')
    expect(isoDate(r.dateTerme)).toBe('2027-12-31')
    expect(int(r.nombreDeMois)).toBe(33)
    expect(cents(r.interet)).toBe(eur(11_000))
    expect(cents(r.remboursement)).toBe(eur(89_000))
  })
  it('takes one month for a request in November of the last year, and amounts above 2^31 cents', () => {
    const r = interest('2020-12-31', eur(30_000_000), '2025-11-15', '0.0371')
    expect(int(r.nombreDeMois)).toBe(1)
    expect(cents(r.interet)).toBe(eur(92_750))
    expect(cents(r.remboursement)).toBeGreaterThan(TWO_POW_31)
  })
  it('gives no interest after the term', () => {
    expect(cents(interest('2020-12-31', eur(1_000), '2026-01-10', '0.04').interet)).toBe(0)
  })
  it('has no rule before the wording of 2013', () => {
    expect(textInForce(Cgi_220_quinquies, '2013-06-06')).toBeNull()
  })
})
