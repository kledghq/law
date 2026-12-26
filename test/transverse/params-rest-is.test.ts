import { describe, expect, it } from 'vitest'
import * as Cgi_151_septies_b from '../../src/modules/Cgi_151_septies_b.js'
import * as Cgi_238_quindecies from '../../src/modules/Cgi_238_quindecies.js'
import * as Cibs_l421_111 from '../../src/modules/Cibs_l421_111.js'
import * as Cibs_l421_94 from '../../src/modules/Cibs_l421_94.js'
import * as Securite_sociale_l136_2 from '../../src/modules/Securite_sociale_l136_2.js'
import { cents, date, decimalOf, int, integer, money, textInForce } from '../../src/valeurs.js'

const on = (day: string) => ({ dateAppreciationIn: date(day) })
const eur = (n: number) => Math.round(n * 100)
const TWO_POW_31 = 2 ** 31

describe('exemption of the gain on a transmission (CGI art. 238 quindecies)', () => {
  const C = Cgi_238_quindecies.Cedant
  const sasu = { activiteCinqAnsIn: true, cedantIn: C.SocieteImpotSurLesSocietes(null), salariesIn: integer(3), chiffreAffairesIn: money(eur(800_000)), totalBilanIn: money(eur(600_000)), detenueParGrandesEntreprisesIn: false, deMinimisRespecteIn: true, conditionCessionnaireRemplieIn: true }
  const exemption = (day: string, gainCents: number, valueCents: number, company: Partial<Cgi_238_quindecies.ExonerationTransmissionIn> = {}) => {
    const r = Cgi_238_quindecies.exonerationTransmission({ ...on(day), ...sasu, ...company, plusValueIn: money(gainCents), valeurElementsTransmisIn: money(valueCents) })
    return { conditionsMet: r.conditionsRemplies, exemptRate: decimalOf(r.tauxExoneration), exemptCents: cents(r.montantExonere), taxableCents: cents(r.montantImposable) }
  }
  it('exempts the whole gain up to 500 000 € for a small company at the IS', () => {
    expect(exemption('2025-02-16', eur(120_000), eur(500_000))).toEqual({ conditionsMet: true, exemptRate: 1, exemptCents: eur(120_000), taxableCents: 0 })
  })
  it('exempts part of it between 500 000 € and 1 000 000 €, none beyond', () => {
    expect(exemption('2026-12-31', eur(120_000), eur(750_000))).toMatchObject({ exemptRate: 0.5, exemptCents: eur(60_000) })
    expect(exemption('2026-12-31', eur(120_000), eur(1_000_000)).exemptCents).toBe(0)
  })
  it('refuses a company of 250 employees or more, and handles gains above 2^31 cents', () => {
    expect(exemption('2026-12-31', eur(120_000), eur(400_000), { salariesIn: integer(250) })).toMatchObject({ conditionsMet: false, taxableCents: eur(120_000) })
    const business = { cedantIn: C.EntrepriseImpotSurLeRevenu(null), salariesIn: integer(0), chiffreAffairesIn: money(0), totalBilanIn: money(0), deMinimisRespecteIn: false }
    expect(exemption('2026-12-31', TWO_POW_31, eur(900_000), business).exemptCents).toBe(429_496_730)
  })
  it('has no rule before 16 February 2025', () => {
    expect(textInForce(Cgi_238_quindecies, '2025-02-15')).toBeNull()
  })
})

describe('allowance on a business real estate gain (CGI art. 151 septies B)', () => {
  const allowance = (day: string, gainCents: number, yearsHeld: number) => {
    const r = Cgi_151_septies_b.abattement({ ...on(day), plusValueLongTermeIn: money(gainCents), bienImmobilierDExploitationIn: true, anneesDetentionIn: integer(yearsHeld) })
    return { allowanceRate: decimalOf(r.tauxAbattement), taxableCents: cents(r.montantImposable) }
  }
  it('allows 10 % a year beyond the fifth, up to 100 %', () => {
    expect(allowance('2026-06-30', eur(100_000), 8)).toEqual({ allowanceRate: 0.3, taxableCents: eur(70_000) })
    expect(allowance('2026-06-30', eur(100_000), 20).taxableCents).toBe(0)
    expect(allowance('2009-04-10', eur(100_000), 5).taxableCents).toBe(eur(100_000))
    expect(allowance('2026-06-30', TWO_POW_31, 6).taxableCents).toBe(1_932_735_283)
  })
  it('has no rule before 10 April 2009', () => {
    expect(textInForce(Cgi_151_septies_b, '2009-04-09')).toBeNull()
  })
})

describe('vehicle taxes figures (CIBS art. L421-94 and L421-111)', () => {
  it('gives the 15 000 € minoration from 2022', () => {
    expect(cents(Cibs_l421_111.parametresMinoration(on('2022-01-01')).montant)).toBe(eur(15_000))
    expect(textInForce(Cibs_l421_111, '2021-12-31')).toBeNull()
  })
  it('subjects fleets of 100 vehicles to the incentive tax from 1 March 2025', () => {
    const fleet = (day: string, vehicles: number) => {
      const r = Cibs_l421_94.taxeFlotte({ ...on(day), vehiculesIn: integer(vehicles) })
      return { thresholdVehicles: int(r.seuilVehicules), liable: r.soumise }
    }
    expect(fleet('2025-03-01', 100)).toEqual({ thresholdVehicles: 100, liable: true })
    expect(fleet('2026-12-31', 99).liable).toBe(false)
    expect(fleet('2025-02-28', 500)).toEqual({ thresholdVehicles: 0, liable: false })
    expect(textInForce(Cibs_l421_94, '2021-12-31')).toBeNull()
  })
})

describe('reduction of the CSG base on pay (CSS L136-2, I)', () => {
  it('gives 1,75 % up to four ceilings from September 2018', () => {
    const r = Securite_sociale_l136_2.parametresReduction(on('2018-09-01'))
    expect(decimalOf(r.taux)).toBe(0.0175)
    expect(decimalOf(r.nombreDePlafonds)).toBe(4)
    expect(textInForce(Securite_sociale_l136_2, '2018-08-31')).toBeNull()
  })
})
