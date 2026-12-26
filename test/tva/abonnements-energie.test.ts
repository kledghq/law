import { describe, expect, it } from 'vitest'
import * as Cgi_278 from '../../src/modules/Cgi_278.js'
import * as Cgi_278_0_bis from '../../src/modules/Cgi_278_0_bis.js'
import * as Cibs_l213_151 from '../../src/modules/Cibs_l213_151.js'
import { date, decimal, percentOf, textInForce } from '../../src/valeurs.js'

const on = (day: string) => ({ dateAppreciationIn: date(day) })
const E = Cgi_278_0_bis.Energie
const abonnement = (day: string, energieIn: Cgi_278_0_bis.Energie) => Cgi_278_0_bis.abonnement({ ...on(day), energieIn })
const electricite = (kva: number) => E.Electricite(decimal(kva))

describe('energy subscriptions (CGI art. 278-0 bis, B; loi n° 2025-127, art. 20)', () => {
  it('takes electricity of 36 kVA at most and natural gas subscriptions at 5,5 % until 31 July 2025', () => {
    expect(textInForce(Cgi_278_0_bis, '2025-07-31')?.version).toBe('Cgi2780bis2025_03_01')
    expect(abonnement('2025-07-31', electricite(36)).tauxReduit).toBe(true)
    expect(percentOf(Cgi_278_0_bis.taux(on('2025-07-31')).taux)).toBe(5.5)
    // Above 36 kVA: the normal rate of CGI art. 278.
    expect(abonnement('2025-07-31', electricite(36.5)).tauxReduit).toBe(false)
    expect(percentOf(Cgi_278.taux(on('2025-07-31')).taux)).toBe(20)
    expect(abonnement('2025-07-31', E.GazNaturel(null)).tauxReduit).toBe(true)
  })

  it('takes them at the normal rate (CGI art. 278) from 1 August 2025, heat networks staying at 5,5 %', () => {
    for (const day of ['2025-08-01', '2026-12-13']) {
      expect(abonnement(day, electricite(6)).tauxReduit).toBe(false)
      expect(percentOf(Cgi_278.taux(on(day)).taux)).toBe(20)
      expect(abonnement(day, E.GazNaturel(null)).tauxReduit).toBe(false)
      expect(abonnement(day, E.EnergieCalorifique(null)).tauxReduit).toBe(true)
      expect(percentOf(Cgi_278_0_bis.taux(on(day)).taux)).toBe(5.5)
    }
  })

  it('has no rule before 2014 nor from 2027 (CIBS)', () => {
    expect(textInForce(Cgi_278_0_bis, '2013-12-31')).toBeNull()
    expect(textInForce(Cibs_l213_151, '2026-12-31')).toBeNull()
    expect(textInForce(Cibs_l213_151, '2027-01-01')).not.toBeNull()
  })
})
