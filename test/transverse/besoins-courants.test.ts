import { describe, expect, it } from 'vitest'
import * as Cgi_1477 from '../../src/modules/Cgi_1477.js'
import * as Cgi_1586_octies from '../../src/modules/Cgi_1586_octies.js'
import * as Cgi_1679_septies from '../../src/modules/Cgi_1679_septies.js'
import * as Cgi_209 from '../../src/modules/Cgi_209.js'
import * as Cgi_219 from '../../src/modules/Cgi_219.js'
import * as Cgi_220_e from '../../src/modules/Cgi_220_e.js'
import * as Cgi_293_b from '../../src/modules/Cgi_293_b.js'
import * as Cgian3_359 from '../../src/modules/Cgian3_359.js'
import * as Cibs_a161_28 from '../../src/modules/Cibs_a161_28.js'
import * as Cibs_l233_3 from '../../src/modules/Cibs_l233_3.js'
import * as Lpf_a47_a_1 from '../../src/modules/Lpf_a47_a_1.js'
import * as Pcg_1031_2 from '../../src/modules/Pcg_1031_2.js'
import * as Pcg_1214_40 from '../../src/modules/Pcg_1214_40.js'
import * as Pcg_1214_41 from '../../src/modules/Pcg_1214_41.js'
import { absent, cents, date, int, integer, isoDate, money, optional, present, textInForce, type Option } from '../../src/valeurs.js'

const on = (day: string) => ({ dateAppreciationIn: date(day) })
const eur = (n: number) => n * 100
const side = (o: Option<{ tag: string }>) => optional(o)?.tag ?? null

describe('regularisation of the first acompte (CGI ann. III art. 359, 1, third paragraph, LEGIARTI000006299811)', () => {
  const regularisation = (asOf: string, regular: number, firstPaid: number, rank: number) => {
    const r = Cgian3_359.regularisationPremierAcompte({ ...on(asOf), acompteRegulierIn: money(regular), premierAcompteVerseIn: money(firstPaid), rangIn: integer(rank) })
    return { regularisation: cents(r.regularisation), rank: cents(r.partDuRang), due: cents(r.acompteDu), excessLeft: cents(r.excedentRestant) }
  }

  it('adds the shortfall of the first acompte to the second', () => {
    expect(textInForce(Cgian3_359, '2026-06-15')?.text?.source).toBe('LEGIARTI000006299811')
    expect(regularisation('2026-06-15', eur(5188), eur(4000), 2)).toEqual({ regularisation: eur(1188), rank: eur(1188), due: eur(6376), excessLeft: 0 })
  })

  it('takes an excess off the next acomptes, each within its amount', () => {
    expect(regularisation('2026-06-15', eur(2000), eur(9000), 2)).toEqual({ regularisation: -eur(7000), rank: -eur(2000), due: 0, excessLeft: eur(5000) })
    expect(regularisation('2026-06-15', eur(2000), eur(9000), 3)).toMatchObject({ rank: -eur(2000), excessLeft: eur(3000) })
    expect(regularisation('2026-06-15', eur(2000), eur(9000), 4)).toMatchObject({ rank: -eur(2000), excessLeft: eur(1000) })
  })

  it('handles amounts above 2^31 cents and has no rule before 2007', () => {
    expect(regularisation('2026-06-15', eur(30_000_000), eur(21_474_837), 2).due).toBe(eur(38_525_163))
    expect(textInForce(Cgian3_359, '2006-12-15')).toBeNull()
  })
})

describe('deficits carried forward (CGI art. 209, I and II)', () => {
  it('rolls the deficits to the closing', () => {
    const roll = (asOf: string, opening: number, transferred: number, imputed: number, result: number, carriedBack: number) =>
      Cgi_209.suiviDesDeficits({ ...on(asOf), deficitsALOuvertureIn: money(opening), deficitsTransferesIn: money(transferred), deficitsImputesIn: money(imputed), resultatFiscalIn: money(result), deficitReporteEnArriereIn: money(carriedBack) })
    const r = roll('2025-12-31', eur(50_000), eur(10_000), 0, -eur(30_000), eur(12_000))
    expect([cents(r.deficitsAnterieursRestants), cents(r.deficitDeLExercice), cents(r.deficitsALaCloture)]).toEqual([eur(60_000), eur(18_000), eur(78_000)])
    expect(cents(roll('2026-12-31', eur(30_000_000), 0, eur(1_000_000), eur(1_500_000), 0).deficitsALaCloture)).toBe(eur(29_000_000))
    expect(textInForce(Cgi_209, '2012-12-31')).toBeNull()
  })
})

describe('IS with the reduced rate up to a ceiling (CGI art. 219, I)', () => {
  const tax = (asOf: string, profit: number, reduced: boolean, ceiling: number) =>
    Cgi_219.impotAuPlafond({ ...on(asOf), beneficeImposableIn: money(profit), tauxReduitApplicableIn: reduced, plafondTauxReduitIn: money(ceiling) })
  it('applies the reduced rate up to the ceiling given', () => {
    const r = tax('2026-12-31', 5_000_049, true, eur(30_000))
    expect([r.beneficeArrondi, r.baseTauxReduit, r.baseTauxNormal, r.impotTauxReduit, r.impotTauxNormal, r.impot].map(cents)).toEqual([eur(50_000), eur(30_000), eur(20_000), eur(4500), eur(5000), eur(9500)])
    expect(cents(tax('2023-01-01', eur(50_000), false, eur(42_500)).impot)).toBe(eur(12_500))
    expect(cents(tax('2026-12-31', eur(21_474_837), true, eur(42_500)).impot)).toBe(eur(5_364_459))
  })
})

describe('imputation of the mecenat reduction (CGI art. 220 E, LEGIARTI000006303551)', () => {
  const imputation = (asOf: string, tax: number, reduction: number, excesses: [number, number][]) =>
    Cgi_220_e.imputation({ ...on(asOf), impotIn: money(tax), reductionDeLExerciceIn: money(reduction), excedentsAnterieursIn: excesses.map(([elapsed, amount]) => ({ exercicesEcoules: integer(elapsed), montant: money(amount) })) })

  it('imputes the reduction of the exercice, then the oldest excesses', () => {
    expect(textInForce(Cgi_220_e, '2026-12-31')?.text?.source).toBe('LEGIARTI000006303551')
    const r = imputation('2026-12-31', eur(10_000), eur(4000), [[2, eur(5000)], [5, eur(3000)], [6, eur(1000)]])
    expect([r.reductionImputee, r.totalImpute, r.impotRestant, r.reporte, r.perdu].map(cents)).toEqual([eur(4000), eur(10_000), 0, eur(2000), eur(1000)])
    expect(int(r.exercicesDUtilisation)).toBe(5)
  })

  it('carries the excess of the exercice', () => {
    const r = imputation('2003-08-31', eur(1000), eur(2500), [[5, eur(500)]])
    expect([r.excedentDeLExercice, r.reporte, r.perdu].map(cents)).toEqual([eur(1500), eur(1500), eur(500)])
    expect(cents(imputation('2026-12-31', eur(30_000_000), eur(25_000_000), [[1, eur(10_000_000)]]).reporte)).toBe(eur(5_000_000))
    expect(textInForce(Cgi_220_e, '2003-08-30')).toBeNull()
  })
})

describe('next entry number (LPF art. A47 A-1, VII and VIII)', () => {
  it('follows the highest number', () => {
    const next = (numbers: number[], opening: number[] = [], openingBalance = false) =>
      Lpf_a47_a_1.prochainNumero({ ...on('2026-12-31'), numerosIn: numbers.map((n) => integer(n)), numerosDeRepriseIn: opening.map((n) => integer(n)), repriseDesSoldesIn: openingBalance })
    expect(int(next([]).numero)).toBe(1)
    expect(int(next([1, 3, 2]).numero)).toBe(4)
    expect(next([1, 2], [1], true).repriseParmiLesPremiers).toBe(false)
    expect(next([1], [1], true).repriseParmiLesPremiers).toBe(true)
  })
})

describe('monthly summary entry (PCG art. 1031-2)', () => {
  it('allows a summary of one calendar month with the documents kept', () => {
    const summary = (dates: string[], kept: boolean) => Pcg_1031_2.recapitulation({ datesDesOperationsIn: dates.map((d) => date(d)), documentsConservesIn: kept })
    const r = summary(['2026-03-02', '2026-03-31'], true)
    expect(r.recapitulationPermise).toBe(true)
    expect(isoDate(optional(r.moisRecapitule)!)).toBe('2026-03-01')
    const across = summary(['2026-03-31', '2026-04-01'], true)
    expect(across.recapitulationPermise).toBe(false)
    expect(optional(across.moisRecapitule)).toBeNull()
    expect(summary(['2026-03-02'], false).recapitulationPermise).toBe(false)
  })
})

describe('invoice sides (PCG art. 1214-40 and 1214-41)', () => {
  it('gives the sides of purchase and sales invoices and credit notes', () => {
    const purchase = (nature: Pcg_1214_40.NatureDeLAchat, creditNote: boolean) => {
      const r = Pcg_1214_40.sensDesLignes({ natureIn: nature, avoirIn: creditNote })
      return { supplier: side(r.sensDuCompteFournisseur), counterpart: side(r.sensDeLaContrepartie), recoverableTaxes: side(r.sensDesTaxesRecuperables) }
    }
    const sales = (creditNote: boolean) => {
      const r = Pcg_1214_41.sensDesLignes({ avoirIn: creditNote })
      return { customer: r.sensDuCompteClient.tag, sales: r.sensDesVentes.tag, collectedTaxes: side(r.sensDesTaxesCollectees) }
    }
    expect(purchase(Pcg_1214_40.NatureDeLAchat.ImmobilisationCorporelle(null), false)).toEqual({ supplier: 'Credit', counterpart: 'Debit', recoverableTaxes: 'Debit' })
    expect(purchase(Pcg_1214_40.NatureDeLAchat.BiensOuServices(null), true)).toEqual({ supplier: 'Debit', counterpart: 'Credit', recoverableTaxes: null })
    expect(purchase(Pcg_1214_40.NatureDeLAchat.ImmobilisationIncorporelle(null), true).supplier).toBeNull()
    expect(sales(false)).toEqual({ customer: 'Debit', sales: 'Credit', collectedTaxes: 'Credit' })
    expect(sales(true)).toEqual({ customer: 'Credit', sales: 'Debit', collectedTaxes: null })
  })
})

describe('second working day of May', () => {
  it('gives the rank with the due days (CIBS A161-28, CGI 1586 octies, 1477, 1679 septies)', () => {
    const ca12 = Cibs_a161_28.echeanceDeclarative({
      ...on('2026-05-05'),
      regimeIn: Cibs_a161_28.Regime.Simplifie(null),
      periodeIn: Cibs_a161_28.Periode.AnneeCivile(null),
      finPeriodeIn: date('2026-05-05'),
      clotureExerciceIn: date('2026-05-05'),
      jourA161_29In: integer(15),
    })
    expect(int(ca12.rangJourOuvreDeMai)).toBe(2)
    expect(int(Cgi_1586_octies.declarationValeurAjoutee(on('2025-01-01')).rangJourOuvre)).toBe(2)
    expect(int(Cgi_1477.declarationsCfe(on('2026-01-01')).rangJourOuvre)).toBe(2)
    expect(int(Cgi_1679_septies.acomptesCvae({ ...on('2026-01-01'), cotisationAnneePrecedenteIn: money(0), cotisationDeReferenceIn: money(0) }).rangJourOuvre)).toBe(2)
  })
})

describe('franchise in the year the activity starts', () => {
  const turnover = (all: number, services = 0) => ({ toutesOperations: money(all), prestationsDeServices: money(services), operationsMetiers: money(0), autresOperations: money(0) })
  const input = (asOf: string, start: string, previous: number, current: number) => ({
    ...on(asOf),
    territoireIn: true,
    renonciationIn: false,
    chiffreAffairesAnneePrecedenteIn: turnover(previous),
    chiffreAffairesAnneeEnCoursIn: turnover(current),
    debutActiviteIn: start ? present(date(start)) : absent,
  })
  const cgi = (asOf: string, start: string, previous: number, current: number) =>
    Cgi_293_b.entrepriseFranchisee({ ...input(asOf, start, previous, current), chiffreAffairesPenultiemeAnneeIn: turnover(0), activiteOcculteIn: false, outreMerIn: false, activiteIn: Cgi_293_b.Activite.Generale(null) })
  const ceiling = (p: { anneeCivilePrecedente: bigint; anneeEnCours: bigint }) => ({ previousYear: cents(p.anneeCivilePrecedente), currentYear: cents(p.anneeEnCours) })

  it('adjusts the ceilings of the year of the start (CGI 293 D, III)', () => {
    const r = cgi('2026-12-31', '2026-07-01', 0, eur(50_000))
    expect(ceiling(r.plafondPrincipal)).toEqual({ previousYear: eur(85_000), currentYear: 4_713_425 })
    expect(cents(r.plafondSecondaire.anneeEnCours)).toBe(2_079_452)
    expect(r.franchisee).toBe(false)
  })

  it('adjusts the previous-year ceilings the year after', () => {
    const r = cgi('2026-03-31', '2025-07-01', eur(45_000), eur(10_000))
    expect(ceiling(r.plafondPrincipal)).toEqual({ previousYear: 4_284_932, currentYear: eur(93_500) })
    expect(r.depassementAnneePrecedente).toBe(true)
  })

  it('does the same under CIBS L233-13 from 2027', () => {
    expect(textInForce(Cibs_l233_3, '2027-12-31')?.version).toBe('Cibs')
    const r = Cibs_l233_3.entrepriseFranchisee({ ...input('2027-12-31', '2027-07-01', 0, eur(30_000)), activiteIn: Cibs_l233_3.Activite.Generale(null) })
    expect(cents(r.plafondPrincipal.anneeEnCours)).toBe(4_713_425)
    expect(r.franchisee).toBe(true)
  })
})
