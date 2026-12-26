import { describe, expect, it } from 'vitest'
import * as Cgi_281_quater from '../../src/modules/Cgi_281_quater.js'
import * as Cgi_281_sexies from '../../src/modules/Cgi_281_sexies.js'
import * as Cgi_297 from '../../src/modules/Cgi_297.js'
import * as Cibs_l213_151 from '../../src/modules/Cibs_l213_151.js'
import { date, percentOf, textInForce } from '../../src/valeurs.js'

const on = (day: string) => ({ dateAppreciationIn: date(day) })
const percents = (rs: readonly Parameters<typeof percentOf>[0][]) => rs.map(percentOf)

describe('2,1 % before 2027 (CGI art. 281 quater and 281 sexies)', () => {
  it('gives the 2,1 % in mainland France and Corsica, and the particular rates of Corsica (CGI art. 297)', () => {
    expect(percentOf(Cgi_281_quater.taux(on('2026-12-31')).taux)).toBe(2.1)
    expect(percentOf(Cgi_281_sexies.taux(on('2026-12-31')).taux)).toBe(2.1)
    expect(percentOf(Cgi_281_quater.taux(on('2020-01-01')).taux)).toBe(2.1)
    expect(percents(Cgi_297.tauxParticuliers(on('2020-01-01')).corse)).toEqual(expect.arrayContaining([13, 0.9]))
  })
  it('switches to CIBS L213-151 on 1 January 2027', () => {
    expect(textInForce(Cgi_281_quater, '2027-01-01')).toBeNull()
    expect(textInForce(Cibs_l213_151, '2027-01-01')?.version).toBe('Cibsl213151_2027_01_01')
    const r = Cibs_l213_151.niveauxTaux({ ...on('2027-01-01'), territoireIn: Cibs_l213_151.Territoire.Metropole(null) })
    expect(percentOf(r.tresReduit)).toBe(2.1)
    expect(percentOf(r.nul)).toBe(0)
  })
})
