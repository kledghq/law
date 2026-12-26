import { describe, expect, it } from 'vitest'
import * as Ca12_2025_cadre_ii from '../../src/modules/Ca12_2025_cadre_ii.js'
import * as Ca12_2026_cadre_ii from '../../src/modules/Ca12_2026_cadre_ii.js'
import * as Ca3_2025_cadre_b from '../../src/modules/Ca3_2025_cadre_b.js'
import * as Ca3_2026_cadre_b from '../../src/modules/Ca3_2026_cadre_b.js'
import * as Cgian2_207 from '../../src/modules/Cgian2_207.js'
import * as Cibs_l211_45 from '../../src/modules/Cibs_l211_45.js'
import * as Cibs_l221_17 from '../../src/modules/Cibs_l221_17.js'
import * as Cibs_l224_8 from '../../src/modules/Cibs_l224_8.js'
import { cents, date, decimal, isoDate, money, optional, textInForce } from '../../src/valeurs.js'

const TWO_POW_33 = 2 ** 33
const on = (day: string) => ({ dateAppreciationIn: date(day) })

// CGI ann. II art. 207, IV, 2 and VI (until 2026).
const E = Cgian2_207.EvenementAutresBiens
const C = Cgian2_207.CauseDeLaDisparition
const otherGoods = (
  day: string,
  event: Cgian2_207.EvenementAutresBiens,
  vatCents: number,
  o: { cause?: Cgian2_207.CauseDeLaDisparition; proven?: boolean; usedOrSoldBefore?: boolean } = {},
) =>
  Cgian2_207.regularisationAutresBiens({
    ...on(day),
    evenementIn: event,
    taxeIn: money(vatCents),
    causeIn: o.cause ?? C.AutreCause(null),
    justifieeIn: o.proven ?? false,
    utiliseOuCedeAvantIn: o.usedOrSoldBefore ?? false,
  })
const deadline = (r: ReturnType<typeof Cgian2_207.regularisationAutresBiens>) => {
  const d = optional(r.dateLimite)
  return d === null ? null : isoDate(d)
}

describe('regularisation of goods other than fixed assets until 2026 (CGI ann. II art. 207, IV, 2 and VI)', () => {
  it('has no rule before 2010-09-13', () => {
    expect(textInForce(Cgian2_207, '2010-09-12')).toBeNull()
  })
  it('pays back the whole VAT deducted on vanished goods, before the 25th of the next month', () => {
    expect(textInForce(Cgian2_207, '2026-03-10')?.version).toBe('Cgian2207_2023_01_01')
    expect(textInForce(Cgian2_207, '2026-03-10')?.text?.source).toBe('LEGIARTI000046086720')
    const r = otherGoods('2026-03-10', E.Disparition(null), 120_000)
    expect(r.dispense).toBe(false)
    expect(cents(r.reversement)).toBe(120_000)
    expect(cents(r.deduction)).toBe(0)
    expect(deadline(r)).toBe('2026-04-24')
    expect(isoDate(Cgian2_207.dateLimiteReversement(on('2026-03-10')).dateLimite)).toBe('2026-04-24')
  })
  it('sets the repayment aside for a proven theft, or a proven destruction or breakage before any use', () => {
    expect(textInForce(Cgian2_207, '2018-01-01')?.version).toBe('Cgian2207_2016_01_01')
    const theft = otherGoods('2018-01-01', E.Disparition(null), 120_000, { cause: C.Vol(null), proven: true })
    expect(theft.dispense).toBe(true)
    expect(cents(theft.reversement)).toBe(0)
    expect(deadline(theft)).toBeNull()
    // A breakage is a destruction.
    expect(otherGoods('2025-06-01', E.Disparition(null), 120_000, { cause: C.Destruction(null), proven: true }).dispense).toBe(true)
    expect(cents(otherGoods('2025-06-01', E.Disparition(null), 120_000, { cause: C.Vol(null) }).reversement)).toBe(120_000)
    expect(cents(otherGoods('2025-06-01', E.Disparition(null), 120_000, { cause: C.Destruction(null), proven: true, usedOrSoldBefore: true }).reversement)).toBe(120_000)
    // A loss is not a destruction nor a theft under the CGI.
    expect(cents(otherGoods('2025-06-01', E.Disparition(null), 120_000, { cause: C.AutreCause(null), proven: true }).reversement)).toBe(120_000)
  })
  it('pays back the VAT of goods or services used for an untaxed operation', () => {
    const r = otherGoods('2026-12-31', E.OperationNonSoumise(null), 30_000)
    expect(cents(r.reversement)).toBe(30_000)
    expect(deadline(r)).toBe('2027-01-24')
  })
  it('deducts the VAT of stock that comes to serve taxed operations, at the coefficient of the change', () => {
    const r = otherGoods('2025-05-15', E.UtilisationOuvrantDroit(decimal(0.75)), 100_000)
    expect(cents(r.deduction)).toBe(75_000)
    expect(cents(r.reversement)).toBe(0)
    expect(deadline(r)).toBeNull()
  })
  it('works above 2^31 cents', () => {
    expect(cents(otherGoods('2026-12-01', E.OperationNonSoumise(null), TWO_POW_33).reversement)).toBe(TWO_POW_33)
  })
})

describe('the return lines of the regularisations (CA3 lines 15 and 21, CA12 lines 18 and 25)', () => {
  it('puts the VAT to pay back on CA3 line 15 and CA12 line 18, the deduction on CA3 line 21 and CA12 line 25', () => {
    for (const [ca3, ca12] of [[Ca3_2025_cadre_b, Ca12_2025_cadre_ii], [Ca3_2026_cadre_b, Ca12_2026_cadre_ii]] as const) {
      const repay = ca3.ligneDeRegularisation({ regularisationIn: ca3.Regularisation.ReversementDeTaxeDeduite(null) })
      expect(optional(repay.ligne)?.tag).toBe('Ligne15')
      expect(optional(ca3.ligneDeRegularisation({ regularisationIn: ca3.Regularisation.ComplementDeDeduction(null) }).ligne)?.tag).toBe('Ligne21')
      expect(ca12.ligneDeLaRegularisation({ regularisationIn: ca12.Regularisation.ReversementDeTaxeDeduite(null) }).ligne.tag).toBe('Ligne18DuCadreI')
      expect(ca12.ligneDeLaRegularisation({ regularisationIn: ca12.Regularisation.ComplementDeDeduction(null) }).ligne.tag).toBe('Ligne25DuCadreII')
    }
  })
})

// CIBS L221-17, L224-8, L211-45 (from 2027).
const V = Cibs_l221_17.CauseDeLaDisparition
const A = Cibs_l224_8.Evenement
const vanished = (day: string, cause: Cibs_l221_17.CauseDeLaDisparition, proven: boolean, inTheBusiness = true) =>
  Cibs_l221_17.disparition({ ...on(day), causeIn: cause, causeEtablieIn: proven, lieeAuxActivitesEconomiquesIn: inTheBusiness })
const adjust = (day: string, event: Cibs_l224_8.Evenement, vatCents: number, deductedCents: number, deductiblePercent: number) =>
  Cibs_l224_8.complementOuMinoration({ ...on(day), evenementIn: event, taxeIn: money(vatCents), taxeDeduiteIn: money(deductedCents), partDeductibleIn: decimal(deductiblePercent / 100) })

describe('regularisation of goods other than fixed assets from 2027 (CIBS L221-17, L224-8, L211-45)', () => {
  it('breaks the link of vanished goods: the whole VAT deducted, chargeable on the day', () => {
    expect(textInForce(Cibs_l224_8, '2027-01-01')?.version).toBe('Cibsl2248_2027_01_01')
    expect(textInForce(Cibs_l221_17, '2027-01-01')?.text?.source).toBe('LEGIARTI000054525250')
    expect(vanished('2027-01-01', V.AutreCause(null), false).lienRompu).toBe(true)
    const r = adjust('2027-01-01', A.RuptureDuLien(null), 120_000, 120_000, 0)
    expect(r.applicable).toBe(true)
    expect(cents(r.montant)).toBe(-120_000)
    expect(r.exigible).toBe(true)
  })
  it('keeps the deduction for an established theft, or a destruction or loss tied to the business', () => {
    expect(vanished('2027-03-01', V.Vol(null), true).lienRompu).toBe(false)
    expect(cents(adjust('2027-03-01', A.AutreEvenement(null), 120_000, 120_000, 0).montant)).toBe(0)
    expect(vanished('2027-03-01', V.Perte(null), true).lienRompu).toBe(false)
    expect(vanished('2027-03-01', V.Perte(null), true, false).lienRompu).toBe(true)
  })
  it('reduces the deduction on a use without a right to deduct, by the share no longer deductible', () => {
    expect(cents(adjust('2027-06-30', A.UtilisationNOuvrantPasDroit(null), 20_000, 20_000, 0).montant)).toBe(-20_000)
    expect(cents(adjust('2027-06-30', A.UtilisationNOuvrantPasDroit(null), 20_000, 20_000, 40).montant)).toBe(-12_000)
    expect(cents(adjust('2027-06-30', A.UtilisationOuvrantDroit(null), 20_000, 0, 100).montant)).toBe(20_000)
  })
  it('treats goods held on cessation as a final consumption, a deemed supply', () => {
    expect(textInForce(Cibs_l211_45, '2027-01-01')?.version).toBe('Cibsl21145_2027_01_01')
    const r = Cibs_l211_45.consommationFinale({ ...on('2027-01-01'), evenementIn: Cibs_l211_45.Evenement.CessationDesActivites(null), ouvertDroitADeductionIn: true })
    expect(r).toMatchObject({ applicable: true, consommationFinale: true })
  })
  it('has no rule for goods left on cessation before 2027', () => {
    expect(textInForce(Cibs_l211_45, '2026-06-30')).toBeNull()
  })
  it('works above 2^31 cents', () => {
    expect(cents(adjust('2027-06-30', A.RuptureDuLien(null), TWO_POW_33, TWO_POW_33, 0).montant)).toBe(-TWO_POW_33)
  })
})
