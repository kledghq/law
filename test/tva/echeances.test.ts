import { describe, expect, it } from 'vitest'
import * as Cgi_287 from '../../src/modules/Cgi_287.js'
import * as Cgian2_242_septies_a from '../../src/modules/Cgian2_242_septies_a.js'
import * as Cgian2_242_sexies from '../../src/modules/Cgian2_242_sexies.js'
import * as Cibs_a161_28 from '../../src/modules/Cibs_a161_28.js'
import * as Cibs_d162_2 from '../../src/modules/Cibs_d162_2.js'
import * as Loi_2025_127_38 from '../../src/modules/Loi_2025_127_38.js'
import { CatalaError, absent, cents, date, int, integer, isoDate, money, optional, percentOf, present, textInForce, type CDate, type Option } from '../../src/valeurs.js'

const on = (day: string) => ({ dateAppreciationIn: date(day) })
const day = (o: Option<CDate>) => {
  const d = optional(o)
  return d === null ? null : isoDate(d)
}

type Regime = keyof typeof Cibs_a161_28.Regime
type Periode = keyof typeof Cibs_a161_28.Periode
/** The échéance déclarative of CIBS A161-28; the closing defaults to the end of the period, the filing day of A161-29 to the 15th. */
const echeance = (asOf: string, regime: Regime, periode: Periode, finPeriode: string, cloture = finPeriode, jour = 15) =>
  day(Cibs_a161_28.echeanceDeclarative({
    ...on(asOf),
    regimeIn: Cibs_a161_28.Regime[regime](null),
    periodeIn: Cibs_a161_28.Periode[periode](null),
    finPeriodeIn: date(finPeriode),
    clotureExerciceIn: date(cloture),
    jourA161_29In: integer(jour),
  }).echeance)

describe('VAT return due date (CIBS A161-28)', () => {
  it('dates a CA3 on the filing day of the month after the period', () => {
    expect(echeance('2026-11-30', 'MensuelOuTrimestriel', 'MoisCivil', '2026-11-30', undefined, 19)).toBe('2026-12-19')
    expect(echeance('2026-12-31', 'MensuelOuTrimestriel', 'MoisCivil', '2026-12-31', undefined, 24)).toBe('2027-01-24')
    expect(echeance('2027-03-31', 'MensuelOuTrimestriel', 'TrimestreCivil', '2027-03-31', undefined, 21)).toBe('2027-04-21')
  })
  it('refuses a filing day outside the 15th to the 24th', () => {
    expect(() => echeance('2026-12-31', 'MensuelOuTrimestriel', 'MoisCivil', '2026-12-31', undefined, 25)).toThrow(CatalaError)
    expect(() => echeance('2026-12-31', 'MensuelOuTrimestriel', 'MoisCivil', '2026-12-31', undefined, 14)).toThrow(CatalaError)
  })
  it('dates a calendar year of the monthly or quarterly regime in April', () => {
    expect(echeance('2026-12-31', 'MensuelOuTrimestriel', 'AnneeCivile', '2026-12-31', undefined, 15)).toBe('2027-04-15')
  })
  it('gives the second working day of May to the simplified return of a calendar year', () => {
    const ca12 = (year: number) => echeance(`${year}-12-31`, 'Simplifie', 'AnneeCivile', `${year}-12-31`)
    expect(ca12(2025)).toBe('2026-05-05')
    expect(ca12(2026)).toBe('2027-05-04')
    expect(ca12(2027)).toBe('2028-05-03')
  })
  it('gives three months after the closing to a shifted exercice, and no date to a period of D162-2 that ends on 31 December', () => {
    const due = (end: string, cloture = end) => echeance(end, 'Simplifie', 'AutrePeriode', end, cloture)
    expect(due('2026-09-30')).toBe('2026-12-31')
    expect(due('2027-02-28')).toBe('2027-05-31')
    expect(due('2025-11-30')).toBe('2026-02-28')
    expect(due('2026-06-15')).toBe('2026-09-15')
    expect(due('2025-12-31', '2026-06-30')).toBeNull()
  })
  it('follows the agricultural and annual rows, and the two versions of the annual one', () => {
    expect(echeance('2025-12-31', 'Agricole', 'TrimestreCivil', '2025-12-31')).toBe('2026-02-05')
    expect(echeance('2026-01-31', 'Agricole', 'MoisCivil', '2026-01-31', undefined, 16)).toBe('2026-02-16')
    expect(echeance('2026-06-30', 'Agricole', 'AutrePeriode', '2026-06-30')).toBe('2026-11-05')
    expect(echeance('2025-03-21', 'Annuel', 'MoisCivil', '2025-02-28')).toBe('2025-03-25')
    expect(textInForce(Cibs_a161_28, '2025-03-21')).toEqual({ version: 'Cibsa16128_2025_01_01', text: expect.objectContaining({ source: 'LEGIARTI000049803718' }) })
    expect(echeance('2025-03-22', 'Annuel', 'MoisCivil', '2025-02-28')).toBe('2025-06-25')
    expect(textInForce(Cibs_a161_28, '2025-03-22')).toEqual({ version: 'Cibsa16128_2025_03_22', text: expect.objectContaining({ source: 'LEGIARTI000051359502' }) })
  })
  it('has no rule before 2025', () => {
    expect(textInForce(Cibs_a161_28, '2024-11-30')).toBeNull()
  })
  it('before 2025, dates the simplified return from CGI ann. II 242 sexies and 242 septies A', () => {
    // Exercice closed on 31 December: 242 sexies, by the wording that governs the filing.
    const ca12 = (year: number) => {
      const r = Cgian2_242_sexies.declarationAnnuelle(on(`${year}-12-31`))
      return { dueDate: day(r.dateLimite), version: r.texteDuDepot.tag }
    }
    expect(ca12(2024)).toEqual({ dueDate: '2025-05-05', version: 'Cgian2242sexies2015_01_01' })
    expect(Cgian2_242_sexies.versions.Cgian2242sexies2015_01_01.source).toBe('LEGIARTI000030066029')
    expect(ca12(2020).dueDate).toBe('2021-05-04')
    expect(ca12(2014)).toEqual({ dueDate: '2015-05-05', version: 'Cgian2242sexies2009_03_23' })
    expect(ca12(2008)).toEqual({ dueDate: '2009-05-05', version: 'Cgian2242sexies2009_03_23' })
    // Another closing: 242 septies A, 1.
    expect(day(Cgian2_242_septies_a.declarationExercice({ ...on('2023-11-30'), clotureExerciceIn: date('2023-11-30') }).dateLimite)).toBe('2024-02-29')
    expect(textInForce(Cgian2_242_septies_a, '2023-11-30')?.version).toBe('Cgian2242septiesa2015_01_01')
    // A period that does not end at a closing had no due date before A161-28.
    expect(textInForce(Cibs_a161_28, '2024-06-30')).toBeNull()
  })
})

describe('simplified regime: acomptes, returns, end (CGI 287, 3 to 3 ter; loi n° 2025-127, art. 38, VI)', () => {
  const fin = (end?: string) => (end === undefined ? absent : present(date(end)))
  const version = (asOf: string, end?: string) => Cgi_287.texteApplicableRegimeSimplifie({ ...on(asOf), finExerciceTransitoireIn: fin(end) }).texte.tag
  const acomptes = (asOf: string, vatCents: number, end?: string) => {
    const r = Cgi_287.acomptesRegimeSimplifie({ ...on(asOf), finExerciceTransitoireIn: fin(end), taxeDueExercicePrecedentIn: money(vatCents) })
    const seuil = optional(r.seuilDispense)
    return {
      instalmentsProvided: r.acomptesPrevus,
      exempt: r.dispense,
      exemptionThresholdCents: seuil === null ? null : cents(seuil),
      instalments: r.acomptes.map((a) => ({ month: int(a.moisAcompte), percent: percentOf(a.partTaxe), amountCents: cents(a.montantAcompte) })),
    }
  }
  it('gives 55 % in July and 40 % in December from 2015, four acomptes before', () => {
    expect(version('2015-01-01')).toBe('Cgi287_2015_01_01')
    expect(acomptes('2015-01-01', 1_000_000)).toEqual({ instalmentsProvided: true, exempt: false, exemptionThresholdCents: 100_000, instalments: [{ month: 7, percent: 55, amountCents: 550_000 }, { month: 12, percent: 40, amountCents: 400_000 }] })
    expect(acomptes('2014-12-31', 1_000_000).instalments).toEqual([
      { month: 4, percent: 25, amountCents: 250_000 },
      { month: 7, percent: 25, amountCents: 250_000 },
      { month: 10, percent: 25, amountCents: 250_000 },
      { month: 12, percent: 20, amountCents: 200_000 },
    ])
    expect(version('2010-12-31')).toBe('Cgi287_2010_01_01')
    expect(acomptes('2010-12-31', 1_000_000).instalments.map((i) => i.percent)).toEqual([25, 25, 25, 20])
    // No exemption under 1 000 € in the 2002 wording; from 2003 on.
    expect(acomptes('2002-12-01', 80_000)).toMatchObject({ exempt: false, exemptionThresholdCents: null })
    expect(acomptes('2003-01-01', 80_000)).toMatchObject({ exempt: true, exemptionThresholdCents: 100_000, instalments: [] })
    expect(version('2002-03-30')).toBe('AucunTexte')
  })
  it('exempts a tax under 1 000 €, and handles amounts above 2^31 cents', () => {
    expect(acomptes('2026-07-01', 99_999)).toMatchObject({ exempt: true, instalments: [] })
    expect(acomptes('2026-07-01', 100_000).exempt).toBe(false)
    expect(acomptes('2024-07-15', 3_000_000_001).instalments.map((a) => a.amountCents)).toEqual([1_650_000_001, 1_200_000_000])
  })
  it('provides no acomptes from 2027, except until the end of a transitional exercice', () => {
    expect(version('2027-01-01')).toBe('Cgi287_2027')
    expect(acomptes('2027-01-01', 1_000_000)).toEqual({ instalmentsProvided: false, exempt: false, exemptionThresholdCents: null, instalments: [] })
    expect(Cgi_287.versions.Cgi287_2027.source).toBe('LEGIARTI000051190827')
    expect(textInForce(Loi_2025_127_38, '2027-01-01')?.text?.source).toBe('LEGIARTI000051173121')
    expect(version('2027-07-15', '2027-09-30')).toBe('Cgi287_2026')
    expect(acomptes('2027-07-15', 1_000_000, '2027-09-30').instalmentsProvided).toBe(true)
    expect(acomptes('2027-10-01', 1_000_000, '2027-09-30').instalmentsProvided).toBe(false)
  })
  it('files annually, monthly above 15 000 € of VAT from 2015, quarterly or monthly under 3 ter from 2022', () => {
    const filing = (asOf: string, previousYearVatCents: number, more: { sousSeuils?: boolean; acquisitions?: boolean; annualVatCents?: number; end?: string } = {}) => {
      const r = Cgi_287.declarationRegimeSimplifie({
        ...on(asOf),
        finExerciceTransitoireIn: fin(more.end),
        chiffreAffairesSousSeuilsIn: more.sousSeuils ?? true,
        taxeExigibleAnneePrecedenteIn: money(previousYearVatCents),
        acquisitionsOuImportationsIn: more.acquisitions ?? false,
        taxeExigibleAnnuelleIn: money(more.annualVatCents ?? 0),
      })
      const m = optional(r.seuilDepotMensuel)
      const q = optional(r.seuilDepotTrimestriel)
      return { filing: r.depot.tag, monthlyThresholdCents: m === null ? null : cents(m), quarterlyThresholdCents: q === null ? null : cents(q) }
    }
    expect(filing('2014-06-01', 2_000_000)).toEqual({ filing: 'DepotAnnuel', monthlyThresholdCents: null, quarterlyThresholdCents: null })
    expect(filing('2015-01-01', 1_500_000)).toMatchObject({ filing: 'DepotAnnuel', monthlyThresholdCents: 1_500_000 })
    expect(filing('2026-01-01', 1_500_001).filing).toBe('DepotMensuel')
    expect(filing('2026-01-01', 2_000_000, { sousSeuils: false }).filing).toBe('DepotAnnuel')
    expect(filing('2022-01-01', 300_000, { acquisitions: true, annualVatCents: 399_999 })).toMatchObject({ filing: 'DepotTrimestriel', quarterlyThresholdCents: 400_000 })
    expect(filing('2026-12-01', 300_000, { acquisitions: true, annualVatCents: 400_000 }).filing).toBe('DepotMensuel')
    expect(filing('2021-12-31', 300_000, { acquisitions: true, annualVatCents: 400_000 })).toMatchObject({ filing: 'DepotAnnuel', quarterlyThresholdCents: null })
    expect(filing('2027-01-01', 2_000_000_000).filing).toBe('RegimeSupprime')
    expect(filing('2027-06-01', 2_000_000_000, { end: '2027-06-30' }).filing).toBe('DepotMensuel')
    expect(version('2027-06-01', '2027-06-30')).toBe('Cgi287_2026')
  })
  it('ends the regime on 31 December 2026, or at the closing of a shifted exercice', () => {
    const end = (asOf: string, shifted?: string) => {
      const r = Loi_2025_127_38.entreeEnVigueur({ ...on(asOf), exerciceDecaleAuRegimeSimplifieIn: shifted !== undefined, finExerciceComprenant31Decembre2026In: date(shifted ?? '2026-12-31') })
      return { firstDayAfter: isoDate(r.premierJour), lastDay: isoDate(r.dernierJourRegimeSimplifie) }
    }
    expect(textInForce(Loi_2025_127_38, '2026-12-13')?.version).toBe('Loi202512738_2025_02_16')
    expect(end('2026-12-13')).toEqual({ firstDayAfter: '2027-01-01', lastDay: '2026-12-31' })
    expect(end('2026-12-13', '2027-06-30')).toEqual({ firstDayAfter: '2027-07-01', lastDay: '2027-06-30' })
    expect(textInForce(Loi_2025_127_38, '2025-02-15')).toBeNull()
  })
})

describe('periods of the start and end of the simplified regime (CIBS D162-2)', () => {
  const period = (r: { debutPeriode: CDate; finPeriode: CDate }) => ({ start: isoDate(r.debutPeriode), end: isoDate(r.finPeriode) })
  it('starts on 1 January and ends at the closing of the year', () => {
    expect(period(Cibs_d162_2.premierePeriode({ ...on('2025-01-01'), clotureExerciceIn: date('2025-06-30') }))).toEqual({ start: '2025-01-01', end: '2025-06-30' })
  })
  it('ends on 31 December of the year the exercice opened', () => {
    expect(period(Cibs_d162_2.dernierePeriode({ ...on('2025-12-31'), ouvertureExerciceIn: date('2025-07-01') }))).toEqual({ start: '2025-07-01', end: '2025-12-31' })
    expect(textInForce(Cibs_d162_2, '2025-12-31')?.text?.source).toBe('LEGIARTI000049803740')
  })
  it('makes a calendar year without a closing an additional period', () => {
    const additional = (closings: string[]) => Cibs_d162_2.periodeAdditionnelle({ ...on('2025-12-31'), anneeCivileIn: integer(2025), cloturesIn: closings.map(date) })
    const r = additional(['2024-09-30', '2026-03-31'])
    expect({ additional: r.additionnelle, ...period(r) }).toEqual({ additional: true, start: '2025-01-01', end: '2025-12-31' })
    expect(additional(['2025-09-30']).additionnelle).toBe(false)
  })
  it('has no rule before 2025', () => {
    expect(textInForce(Cibs_d162_2, '2024-12-31')).toBeNull()
  })
})

describe('shifted exercice (CGI ann. II 242 septies A)', () => {
  const declaration = (asOf: string, closing: string) => {
    const r = Cgian2_242_septies_a.declarationExercice({ ...on(asOf), clotureExerciceIn: date(closing) })
    return { concerned: r.concernee, dueDate: day(r.dateLimite) }
  }
  it('files within three months of the closing, by A161-28 from 2025', () => {
    expect(declaration('2014-09-30', '2014-09-30')).toEqual({ concerned: true, dueDate: '2014-12-31' })
    expect(textInForce(Cgian2_242_septies_a, '2014-09-30')?.version).toBe('Cgian2242septiesa2011_12_31')
    expect(declaration('2023-11-30', '2023-11-30').dueDate).toBe('2024-02-29')
    expect(textInForce(Cgian2_242_septies_a, '2023-11-30')?.version).toBe('Cgian2242septiesa2015_01_01')
    expect(declaration('2026-03-31', '2026-03-31').dueDate).toBe('2026-06-30')
    expect(textInForce(Cgian2_242_septies_a, '2026-03-31')).toEqual({ version: 'Cgian2242septiesa2025_01_01', text: expect.objectContaining({ source: 'LEGIARTI000049826453' }) })
    expect(textInForce(Cibs_a161_28, '2026-03-31')?.text?.source).toBe('LEGIARTI000051359502')
    expect(echeance('2026-03-31', 'Simplifie', 'AutrePeriode', '2026-03-31')).toBe('2026-06-30')
  })
  it('does not concern a closing in December or within a month', () => {
    expect(declaration('2026-12-31', '2026-12-31')).toEqual({ concerned: false, dueDate: null })
    expect(declaration('2020-06-15', '2020-06-15')).toEqual({ concerned: false, dueDate: null })
  })
  const acomptes = (asOf: string, year: number, month: number) =>
    Cgian2_242_septies_a.acomptesDetermines({ ...on(asOf), moisLimiteIn: integer(month), anneeLimiteIn: integer(year) }).acomptes.map((a) => ({ year: int(a.anneeAcompte), month: int(a.moisAcompte) }))
  it('gives the acomptes of July and December from 2015', () => {
    const of = (m: number) => acomptes('2026-01-01', 2026, m)
    for (const m of [1, 2, 4, 5]) expect(of(m)).toEqual([{ year: 2026, month: 7 }, { year: 2026, month: 12 }])
    for (const m of [6, 7, 8, 9, 10]) expect(of(m)).toEqual([{ year: 2026, month: 12 }, { year: 2027, month: 7 }])
    for (const m of [11, 12]) expect(of(m)).toEqual([{ year: 2027, month: 7 }, { year: 2027, month: 12 }])
    expect(of(3)).toEqual([])
  })
  it('gave four quarterly acomptes until 2014', () => {
    expect(acomptes('2014-12-31', 2014, 9)).toEqual([{ year: 2014, month: 12 }, { year: 2015, month: 4 }, { year: 2015, month: 7 }, { year: 2015, month: 10 }])
    expect(textInForce(Cgian2_242_septies_a, '2014-12-31')?.text?.source).toBe('LEGIARTI000025082820')
    expect(acomptes('2015-01-01', 2015, 9)).toEqual([{ year: 2015, month: 12 }, { year: 2016, month: 7 }])
  })
  it('has no rule before 2011-12-31', () => {
    expect(textInForce(Cgian2_242_septies_a, '2011-12-30')).toBeNull()
  })
})
