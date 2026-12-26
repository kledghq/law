import { describe, expect, it } from 'vitest'
import * as A3310 from '../../src/modules/A3310_taxes.js'
import { TaxeSurLesVehiculesDeTourisme as A3310Taxe } from '../../src/modules/A3310_taxes_types.js'
import * as Acompte2571 from '../../src/modules/Acompte2571_releve.js'
import { Imputation } from '../../src/modules/Acompte2571_releve_types.js'
import * as Ca12_2025_IV from '../../src/modules/Ca12_2025_cadre_iv.js'
import * as Ca12_2026_III from '../../src/modules/Ca12_2026_cadre_iii.js'
import * as Ca12I from '../../src/modules/Ca12_cadre_i.js'
import { Lieu as Ca12Lieu, LigneDuCadreI } from '../../src/modules/Ca12_cadre_i_types.js'
import * as Ca12II from '../../src/modules/Ca12_cadre_ii.js'
import { LigneDuCadreII, Regularisation as Ca12Regularisation } from '../../src/modules/Ca12_cadre_ii_types.js'
import * as Ca12IV from '../../src/modules/Ca12_cadre_iv.js'
import { TaxeSurLesVehiculesDeTourisme as Ca12Taxe } from '../../src/modules/Ca12_cadre_iv_types.js'
import * as Ca12VI from '../../src/modules/Ca12_cadre_vi.js'
import { LigneDuCadreVI } from '../../src/modules/Ca12_cadre_vi_types.js'
import * as Ca12VII from '../../src/modules/Ca12_cadre_vii.js'
import * as Ca12Imports from '../../src/modules/Ca12_importations.js'
import * as Ca3A from '../../src/modules/Ca3_cadre_a.js'
import { LigneDuCadreA } from '../../src/modules/Ca3_cadre_a_types.js'
import * as Ca3B from '../../src/modules/Ca3_cadre_b.js'
import { Lieu as Ca3Lieu, LigneDuCadreB, Regularisation as Ca3Regularisation } from '../../src/modules/Ca3_cadre_b_types.js'
import { CatalaError, cents, date, decimal, int, integer, money, optional, UNIT } from '../../src/valeurs.js'

const m = (y: number) => ({ millesimeIn: integer(y) })
/** A line as the form prints it ('A1', '08', '9B'), from the tag of its enumeration case. */
const lineName = (l: { tag: string }) => l.tag.replace(/^Ligne/, '').replace(/^L(?=[0-9A-Z])/, '')

/** The code of every line of an enumeration, without leading zeros, keyed by the line as printed. */
function codesOf<E extends { tag: string }>(lines: Record<string, (v: null) => E>, codeOf: (line: E) => bigint): Record<string, number> {
  return Object.fromEntries(Object.values(lines).map((ctor) => {
    const line = ctor(UNIT)
    return [lineName(line), int(codeOf(line))]
  }))
}

const ca3Codes = (y: number) => ({
  ...codesOf(LigneDuCadreA, (l) => Ca3A.codeDeCase({ ...m(y), ligneIn: l }).code),
  ...codesOf(LigneDuCadreB, (l) => Ca3B.codeDeCase({ ...m(y), ligneIn: l }).code),
})

const ca12Codes = (y: number) => ({
  ...codesOf(LigneDuCadreI, (l) => Ca12I.codeDeCase({ ...m(y), ligneIn: l }).code),
  ...codesOf(LigneDuCadreII, (l) => Ca12II.codeDeCase({ ...m(y), ligneIn: l }).code),
  // Millésime 2025: the cadre III codes are not printed; the page of cadre IV prints the codes of the net result lines.
  ...(y === 2025
    ? codesOf(Ca12_2025_IV.LigneDuResultatNet, (l) => Ca12_2025_IV.codeDuResultatNet({ ligneIn: l }).code)
    : codesOf(Ca12_2026_III.LigneDuCadreIII, (l) => Ca12_2026_III.codeDeCase({ ligneIn: l }).code)),
  ...codesOf(LigneDuCadreVI, (l) => Ca12VI.codeDeCase({ ...m(y), ligneIn: l }).code),
})

describe('CA3 box codes and lines (3310-CA3-SD)', () => {
  it.each([2025, 2026])('gives the codes of cadres A and B, millésime %i', (y) => {
    expect(ca3Codes(y)).toMatchObject({ A1: 979, A2: 981, F9: 61, I1: 210, I6: 215, '15': 600, '21': 59, '22': 8001, TD: 8900, '32': 9992 })
  })

  it('holds no other millésime', () => {
    expect(Ca3B.millesimesDisponibles({}).millesimes.map(int)).toEqual([2025, 2026])
    expect(() => Ca3B.codeDeCase({ ...m(2024), ligneIn: LigneDuCadreB.Ligne08(UNIT) })).toThrow(CatalaError)
    expect(() => Ca3B.ligneDuTaux({ ...m(2027), lieuIn: Ca3Lieu.FranceContinentale(UNIT), tauxIn: decimal(20) })).toThrow(CatalaError)
  })

  it('finds the gross VAT line of a rate', () => {
    const line = (lieu: Ca3Lieu, rate: number) => {
      const l = optional(Ca3B.ligneDuTaux({ ...m(2026), lieuIn: lieu, tauxIn: decimal(rate) }).ligne)
      return l === null ? null : lineName(l)
    }
    expect(line(Ca3Lieu.FranceContinentale(UNIT), 20)).toBe('08')
    expect(line(Ca3Lieu.FranceContinentale(UNIT), 5.5)).toBe('09')
    expect(line(Ca3Lieu.FranceContinentale(UNIT), 10)).toBe('9B')
    expect(line(Ca3Lieu.FranceContinentale(UNIT), 2.1)).toBe('T6')
    expect(line(Ca3Lieu.Dom(UNIT), 8.5)).toBe('10')
    expect(line(Ca3Lieu.Dom(UNIT), 2.1)).toBe('11')
    expect(line(Ca3Lieu.Corse(UNIT), 13)).toBe('TC')
    expect(line(Ca3Lieu.Corse(UNIT), 0.9)).toBe('T5')
    expect(line(Ca3Lieu.FranceContinentale(UNIT), 7)).toBeNull()
  })

  it('sends regularisations to 15, 21 or the frame of 22A', () => {
    const reg = (y: number, r: Ca3Regularisation) => {
      const o = Ca3B.ligneDeRegularisation({ ...m(y), regularisationIn: r })
      const l = optional(o.ligne)
      return { line: l === null ? null : lineName(l), frame22A: o.cadre22a, collectedVat: o.dontTvaCollectee }
    }
    expect(reg(2026, Ca3Regularisation.ReversementDeTaxeDeduite(UNIT))).toMatchObject({ line: '15', frame22A: false })
    expect(reg(2026, Ca3Regularisation.TaxeCollecteeARecuperer(UNIT))).toMatchObject({ line: '21', collectedVat: true })
    expect(reg(2025, Ca3Regularisation.ComplementDeDeduction(UNIT))).toMatchObject({ line: '21', collectedVat: false })
    expect(reg(2026, Ca3Regularisation.CoefficientDeTaxationForfaitaire(UNIT))).toMatchObject({ line: null, frame22A: true })
  })
})

describe('CA12 box codes and lines (3517-S-SD)', () => {
  it('gives the codes of cadres I, II, III and VI', () => {
    const c26 = ca12Codes(2026)
    expect(c26).toMatchObject({ '01': 37, '5A': 207, '09': 950, AD: 602, '20': 702, '25': 59, '28': 8900, '35': 20, X5: 8103, '56': 9992 })
    const c25 = ca12Codes(2025)
    expect(c25['01']).toBe(37)
    // Millésime 2025: the cadre III codes are not printed; the page of cadre IV prints the codes of the net result lines 28, 29, 30 and 35.
    expect(c25).toMatchObject({ '28': 8900, '29': 705, '30': 18, '35': 20 })
  })

  it('finds the line of a rate and of a regularisation', () => {
    const rate = (r: number) => optional(Ca12I.ligneDuTaux({ ...m(2026), lieuIn: Ca12Lieu.FranceMetropolitaine(UNIT), corseIn: false, tauxIn: decimal(r) }).ligne)
    expect(rate(20)).not.toBeNull()
    expect(rate(7)).toBeNull()
    const reg = (y: number, r: Ca12Regularisation) => Ca12II.ligneDeLaRegularisation({ ...m(y), regularisationIn: r }).ligne.tag
    expect(reg(2026, Ca12Regularisation.ReversementDeTaxeDeduite(UNIT))).toBe('Ligne18DuCadreI')
    expect(reg(2025, Ca12Regularisation.TaxeCollecteeARecuperer(UNIT))).toBe('Ligne25DuCadreII')
    expect(reg(2026, Ca12Regularisation.CoefficientDeTaxationForfaitaire(UNIT))).toBe('CadreDeLaLigne25A')
  })
})

describe('tourist vehicle taxes and 2571 credits', () => {
  it.each([2025, 2026])('gives lines 117/118 and 70B/70C with codes 4323 and 4313, millésime %i', (y) => {
    const a = (t: A3310Taxe) => {
      const r = A3310.ligneDeTaxeSurLesVehicules({ ...m(y), taxeIn: t })
      return { line: lineName(r.ligne), code: int(r.code) }
    }
    const c = (t: Ca12Taxe) => {
      const r = Ca12IV.ligneDeTaxeSurLesVehicules({ ...m(y), taxeIn: t })
      return { line: lineName(r.ligne), code: int(r.code) }
    }
    expect(a(A3310Taxe.EmissionsDeDioxydeDeCarbone(UNIT))).toEqual({ line: '117', code: 4323 })
    expect(a(A3310Taxe.EmissionsDePolluantsAtmospheriques(UNIT))).toEqual({ line: '118', code: 4313 })
    expect(c(Ca12Taxe.EmissionsDeDioxydeDeCarbone(UNIT))).toEqual({ line: '70B', code: 4323 })
    expect(c(Ca12Taxe.EmissionsDePolluantsAtmospheriques(UNIT))).toEqual({ line: '70C', code: 4313 })
  })

  it('gives the 2571 line of a credit', () => {
    const credit = (y: number, i: Imputation) => {
      const r = Acompte2571.ligneDImputation({ ...m(y), imputationIn: i })
      return { line: lineName(r.ligne), code: int(r.code) }
    }
    expect(credit(2026, Imputation.CreditDImpotRecherche(UNIT))).toEqual({ line: 'A10', code: 23 })
    expect(credit(2025, Imputation.ExcedentDuPrecedentExercice(UNIT))).toEqual({ line: 'A16', code: 25 })
    expect(() => credit(2024, Imputation.CreditDImpotCompetitiviteEmploi(UNIT))).toThrow(CatalaError)
  })
})

describe('where the CA3 and the CA12 put the refund, the excise and the assimilated taxes (OuSeDeclarent)', () => {
  it.each([2025, 2026])('CA3 %i: refund on line 26, form 3519, at most line 25, carried on 27 then 22, in euros', (y) => {
    const w = Ca3B.ouSeDeclarent(m(y))
    expect({
      line: lineName(w.ligneDuRemboursement), form: w.formulaireDeLaDemande.tag, creditLine: lineName(w.ligneDuCredit),
      carriedLine: lineName(w.ligneDuCreditReporte), nextReturnLine: lineName(w.ligneDuReportSuivant), unit: w.unite.tag,
    }).toEqual({ line: '26', form: 'Formulaire3519', creditLine: '25', carriedLine: '27', nextReturnLine: '22', unit: 'Euro' })
    expect([w.totalDuCreditDAccise, w.ligneDuCreditDAcciseImpute, w.totalDuReliquatDAccise, w.totalDeLAcciseDue, w.ligneDeLAcciseDue].map(lineName))
      .toEqual(['X4', 'X5', 'Y4', 'Z4', 'Z5'])
    expect(lineName(w.ligneDesTaxesAssimilees)).toBe('29')
    expect(w.annexeDesTaxesAssimilees.tag).toBe('Annexe3310A')
  })

  it.each([2025, 2026])('CA12 %i: refund on line 50 in cadre VII, at most line 49 (report of 35), carried on 51 then 24', (y) => {
    const w = Ca12VI.ouSeDeclarent(m(y))
    expect({
      line: lineName(w.ligneDuRemboursement), cadre: w.cadreDeLaDemande.tag, creditLine: lineName(w.ligneDuSoldeExcedentaire),
      statementLine: lineName(w.ligneDuDecompte), carriedLine: lineName(w.ligneDuCreditReporte), nextReturnLine: lineName(w.ligneDuReportSuivant), unit: w.unite.tag,
    }).toEqual({ line: '50', cadre: 'CadreVII', creditLine: '49', statementLine: '35', carriedLine: '51', nextReturnLine: '24', unit: 'Euro' })
    expect([w.totalDuCreditDAccise, w.ligneDuCreditDAcciseImpute, w.totalDuReliquatDAccise, w.totalDeLAcciseDue, w.ligneDeLAcciseDue].map(lineName))
      .toEqual(['X4', 'X5', 'Y4', 'Z4', 'Z5'])
    expect(lineName(w.ligneDesTaxesAssimilees)).toBe('55')
    expect(lineName(w.ligneDeLaBaseDesAcomptes)).toBe('57')
  })

  it('holds 2025 and 2026 only', () => {
    expect(() => Ca3B.ouSeDeclarent(m(2024))).toThrow(CatalaError)
    expect(() => Ca12VI.ouSeDeclarent(m(2027))).toThrow(CatalaError)
  })
})

describe('the request a CA3 makes (CGI ann. II art. 242-0 C, notice of line 26)', () => {
  it.each([2025, 2026])('annual in December or the fourth quarter, periodic otherwise (%i)', (y) => {
    expect(Ca3B.demandeDeRemboursement({ ...m(y), finDAnneeIn: true }).demande.tag).toBe('Annuelle')
    expect(Ca3B.demandeDeRemboursement({ ...m(y), finDAnneeIn: false }).demande.tag).toBe('RegimeNormal')
  })
})

describe('admissibility of a CA12 refund request (cadre VII and CGI ann. II art. 242-0 C)', () => {
  /** The CA12 chained (CadresDeLaDeclaration), then the admissibility of cadre VII on `asOf`. */
  const ca12 = (asOf: string, line29Cents: number, line34Cents: number, refundCents: number) => {
    const d = Ca12VI.cadresDeLaDeclaration({
      ...m(2026), taxesLignes5aA13In: [], remboursementsProvisionnelsIn: money(0), tvaAReverserIn: money(0), sommesAAjouterIn: money(0),
      deductionsSurFacturesIn: money(line29Cents), deductionsForfaitairesIn: money(0), tvaSurImmobilisationsIn: money(0), creditAnterieurIn: money(0),
      complementsDeDeductionsIn: money(0), sommesAImputerIn: money(0), acomptesPayesIn: money(line34Cents), acomptesRestantAPayerIn: money(0),
      remboursementDemandeIn: money(refundCents), cessionDecesOuEntreeDansUnGroupeIn: false, ligne11In: money(0), ligne12In: money(0),
      creditAImputerSurAcomptesIn: money(0), creditAcciseConstateIn: money(0), acciseDueIn: money(0), taxesAssimileesIn: money(0),
    })
    const r = Ca12VII.recevabiliteDeLaDemande({
      ...m(2026), dateAppreciationIn: date(asOf), ligne29In: d.cadreIii.ligne29, ligne34In: d.cadreIii.ligne34,
      remboursementDemandeIn: money(refundCents), cessionDecesOuEntreeDansUnGroupeIn: false,
    })
    return { ...r, boxB: cents(d.cadreVii.caseB) / 100, minimum: cents(r.montantMinimal) / 100 }
  }

  it('needs 150 euros beyond the overpayment, within box c', () => {
    expect(ca12('2026-12-13', 100_000, 0, 15_000)).toMatchObject({ applicable: true, recevable: true, sousLeMinimum: false, auDelaDuMaximum: false, minimum: 150 })
    expect(ca12('2026-12-13', 100_000, 0, 14_900)).toMatchObject({ recevable: false, sousLeMinimum: true })
    expect(ca12('2026-12-13', 14_900, 6_000, 6_000)).toMatchObject({ boxB: 60, recevable: true })
    expect(ca12('2026-12-13', 14_900, 6_000, 6_100)).toMatchObject({ recevable: false, auDelaDuMaximum: true })
    expect(ca12('2026-12-13', 3_000_000_000, 0, 2_500_000_000).recevable).toBe(true)
  })

  it('applies art. 242-0 C from 7 June 2013', () => {
    expect(ca12('2013-06-07', 100_000, 0, 50_000)).toMatchObject({ applicable: true, recevable: true })
    expect(ca12('2013-06-06', 100_000, 0, 50_000)).toMatchObject({ applicable: false, auDelaDuMaximum: false })
  })
})

describe('the importations of a CA12 filer (notice of the 3517-S-SD)', () => {
  it.each([2025, 2026])('sends imports to the CA3, millésime %i', (y) => {
    const r = Ca12Imports.declarationDesImportations(m(y))
    expect(r.ligneDeLaCa12).toBe(false)
    expect(r.formulaire.tag).toBe('DeclarationDuRegimeReelNormal')
  })
  it('holds no other millésime', () => {
    expect(() => Ca12Imports.declarationDesImportations(m(2024))).toThrow(CatalaError)
  })
})
