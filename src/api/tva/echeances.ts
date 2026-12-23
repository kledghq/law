/**
 * VAT due dates: the échéance déclarative of a period (CIBS art. A161-28;
 * before 2025, CGI ann. II art. 242 sexies and 242 septies A for the
 * simplified regime), the returns and acomptes of the simplified regime and
 * its end (CGI art. 287, 3 to 3 ter; loi n° 2025-127, art. 38, VI),
 * the periods of the start and the end of the simplified regime (CIBS art.
 * D162-2), and, for an exercice that does not end in December, the annual
 * return and the acomptes it determines (CGI ann. II art. 242 septies A).
 * Dates are the ones of the text: a day falling on a weekend or a public
 * holiday is not moved here.
 */

import * as R from '@kledg/catala-runtime'
import { art, cents, day, iso, money, type Dated, type LawSource } from '../commun/common.js'
import * as Due from '../../generated/Cibs_a161_28.js'
import * as Bounds from '../../generated/Cibs_d162_2.js'
import * as Shifted from '../../generated/Cgian2_242_septies_a.js'
import * as Calendar from '../../generated/Cgian2_242_sexies.js'
import * as Cgi287 from '../../generated/Cgi_287.js'
import * as Loi38 from '../../generated/Loi_2025_127_38.js'

const optionalDay = (o: R.Option<R.CDate>): string | null => (o.tag === 'Present' ? iso(o.value) : null)

const DUE_SOURCES: Record<Exclude<Due.Texte['tag'], 'AucunTexte'>, LawSource> = {
  Cibsa16128_2025_01_01: art('CIBS, art. A161-28 (version du 1er janvier 2025)', 'LEGIARTI000049803718'),
  Cibsa16128_2025_03_22: art('CIBS, art. A161-28', 'LEGIARTI000051359502'),
}
const CALENDAR_SOURCES: Record<Exclude<Calendar.Texte['tag'], 'AucunTexte'>, LawSource> = {
  Cgian2242sexies1979_07_01: art('CGI, annexe II, art. 242 sexies (version 1979-1999)', 'LEGIARTI000006294475'),
  Cgian2242sexies1999_03_31: art('CGI, annexe II, art. 242 sexies (version du 31 mars 1999)', 'LEGIARTI000006294476'),
  Cgian2242sexies2000_03_31: art('CGI, annexe II, art. 242 sexies (version 2000-2009)', 'LEGIARTI000006294477'),
  Cgian2242sexies2009_03_23: art('CGI, annexe II, art. 242 sexies (version 2009-2014)', 'LEGIARTI000020425478'),
  Cgian2242sexies2015_01_01: art('CGI, annexe II, art. 242 sexies (version 2015-2024)', 'LEGIARTI000030066029'),
  Cgian2242sexies2025_01_01: art('CGI, annexe II, art. 242 sexies', 'LEGIARTI000049826459'),
}
const WORKING_DAYS_SOURCE = art('C. trav., art. L3133-1', 'LEGIARTI000033020901')
const BOUNDS_SOURCE = art('CIBS, art. D162-2', 'LEGIARTI000049803740')
const SHIFTED_SOURCES: Record<Exclude<Shifted.Texte['tag'], 'AucunTexte'>, LawSource> = {
  Cgian2242septiesa2011_12_31: art('CGI, annexe II, art. 242 septies A (version 2011-2014)', 'LEGIARTI000025082820'),
  Cgian2242septiesa2015_01_01: art('CGI, annexe II, art. 242 septies A (version 2015-2024)', 'LEGIARTI000030066024'),
  Cgian2242septiesa2025_01_01: art('CGI, annexe II, art. 242 septies A', 'LEGIARTI000049826453'),
}

// Échéance déclarative (CIBS art. A161-28)

/** Régime déclaratif: mensuel ou trimestriel (CA3), agricole, simplifié (CA12), annuel. */
export type FilingRegime = 'monthly_or_quarterly' | 'agricultural' | 'simplified' | 'annual'
/** Période déclarative: calendar year, quarter or month, or any other (an exercice, a start or end period). */
export type FilingPeriodKind = 'calendar_year' | 'calendar_quarter' | 'calendar_month' | 'other'

export interface VatReturnDueDateInput {
  asOf: string
  regime: FilingRegime
  period: FilingPeriodKind
  /** Last day of the period, yyyy-mm-dd. */
  periodEnd: string
  /** Closing of the exercice running at the end of the period: needed for the simplified regime and the annual return of the agricultural one. */
  exerciceEnd?: string
  /** The day from the 15th to the 24th (`vatFilingDay`): needed for the monthly or quarterly regime and the monthly agricultural return. */
  filingDay?: number
}

/**
 * Rank of the working day of May on which the annual return of the
 * simplified regime (CA12) for an exercice closed on 31 December is due:
 * « le deuxième jour ouvré suivant le 1er mai » (CIBS art. A161-28), 2.
 */
export function simplifiedReturnMayWorkingDayRank(input: { asOf: string }): Dated<{ rank: number }> {
  const asOf = day(input.asOf)
  const { texte } = Due.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Due.echeanceDeclarative({
    dateAppreciationIn: asOf,
    regimeIn: Due.Regime.Simplifie(null),
    periodeIn: Due.Periode.AnneeCivile(null),
    finPeriodeIn: asOf,
    clotureExerciceIn: asOf,
    jourA161_29In: 15n,
  })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [DUE_SOURCES[texte.tag]], rank: Number(r.rangJourOuvreDeMai) }
}

/**
 * The échéance déclarative of a period: the filing day of the month after
 * it for a CA3 (of April for a calendar year), the second working day of
 * May or three months after the closing for the simplified regime, the 5th
 * or the 25th of a later month for the agricultural and annual regimes.
 * `dueDate` is null when the text sets no date: simplified regime, exercice
 * not closed on 31 December, period not ending at the closing (CIBS art.
 * D162-2, 2° and 3°).
 */
export function vatReturnDueDate(input: VatReturnDueDateInput): Dated<{ dueDate: string | null }> {
  const asOf = day(input.asOf)
  const { texte } = Due.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return simplifiedReturnDueBefore2025(input)
  const periodEnd = day(input.periodEnd)
  const needsDay = input.regime === 'monthly_or_quarterly' || (input.regime === 'agricultural' && input.period === 'calendar_month')
  if (needsDay && !(Number.isInteger(input.filingDay) && input.filingDay! >= 15 && input.filingDay! <= 24)) throw new TypeError('filingDay (15 to 24) is required for this regime and period')
  const needsExercice = input.regime === 'simplified' || (input.regime === 'agricultural' && (input.period === 'calendar_year' || input.period === 'other'))
  if (needsExercice && input.exerciceEnd === undefined) throw new TypeError('exerciceEnd is required for this regime and period')
  const G = Due.Regime
  const P = Due.Periode
  const regime = { monthly_or_quarterly: G.MensuelOuTrimestriel, agricultural: G.Agricole, simplified: G.Simplifie, annual: G.Annuel }[input.regime]
  const period = { calendar_year: P.AnneeCivile, calendar_quarter: P.TrimestreCivil, calendar_month: P.MoisCivil, other: P.AutrePeriode }[input.period]
  const r = Due.echeanceDeclarative({
    dateAppreciationIn: asOf,
    regimeIn: regime(null),
    periodeIn: period(null),
    finPeriodeIn: periodEnd,
    clotureExerciceIn: needsExercice ? day(input.exerciceEnd!) : periodEnd,
    jourA161_29In: BigInt(needsDay ? input.filingDay! : 15),
  })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [DUE_SOURCES[texte.tag]], dueDate: optionalDay(r.echeance) }
}

/**
 * Before CIBS art. A161-28 (2025), only the annual return of the simplified
 * regime: the second working day after 1 May for an exercice closed on 31
 * December (CGI ann. II art. 242 sexies), three months after another
 * closing at the end of a month (242 septies A, 1). Other regimes and
 * periods: no rule held.
 */
function simplifiedReturnDueBefore2025(input: VatReturnDueDateInput): Dated<{ dueDate: string | null }> {
  if (input.regime !== 'simplified') return { applicable: false, asOf: input.asOf }
  if (input.exerciceEnd === undefined) throw new TypeError('exerciceEnd is required for this regime and period')
  const asOf = day(input.asOf)
  const closing = day(input.exerciceEnd)
  if (closing.month === 12 && closing.day === 31) {
    if (input.period !== 'calendar_year' || input.periodEnd !== input.exerciceEnd) return { applicable: false, asOf: input.asOf }
    const { texte } = Calendar.texteApplicable({ dateAppreciationIn: closing })
    if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
    // For the years declared under a wording before 2009, the wording in force on 1 April of the year of filing.
    const r = Calendar.declarationAnnuelle({ dateAppreciationIn: closing })
    const filing = r.texteDuDepot
    if (filing.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
    const working = ['Cgian2242sexies1979_07_01', 'Cgian2242sexies1999_03_31', 'Cgian2242sexies2000_03_31'].includes(filing.tag) ? [] : [WORKING_DAYS_SOURCE]
    return { applicable: true, asOf: input.asOf, version: filing.tag, sources: [CALENDAR_SOURCES[filing.tag], ...working], dueDate: optionalDay(r.dateLimite) }
  }
  if (input.periodEnd !== input.exerciceEnd) return { applicable: false, asOf: input.asOf }
  const { texte } = Shifted.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Shifted.declarationExercice({ dateAppreciationIn: asOf, clotureExerciceIn: closing })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [SHIFTED_SOURCES[texte.tag]], dueDate: optionalDay(r.dateLimite) }
}

// Returns and acomptes of the simplified regime (CGI art. 287, 3 to 3 ter), and its end (loi n° 2025-127, art. 38, VI)

const CGI287_SOURCES: Record<Exclude<Cgi287.Texte['tag'], 'AucunTexte'>, LawSource> = {
  Cgi287_2011_01_01: art('CGI, art. 287 (version 2011-2014)', 'LEGIARTI000023374020'),
  Cgi287_2015_01_01: art('CGI, art. 287 (version 2015-2016)', 'LEGIARTI000030061485'),
  Cgi287_2017_01_01: art('CGI, art. 287 (version 2017-2019)', 'LEGIARTI000033816998'),
  Cgi287_2020_01_01: art('CGI, art. 287 (version 2020)', 'LEGIARTI000041534878'),
  Cgi287_2021_01_01: art('CGI, art. 287 (version du 1er janvier 2021)', 'LEGIARTI000038049500'),
  Cgi287_2021_07_01: art('CGI, art. 287 (version du 1er juillet 2021)', 'LEGIARTI000043012134'),
  Cgi287_2022_01_01: art('CGI, art. 287 (version 2022-2024)', 'LEGIARTI000044983781'),
  Cgi287_2026: art('CGI, art. 287 (version 2025-2026)', 'LEGIARTI000048826856'),
  Cgi287_2027: art('CGI, art. 287', 'LEGIARTI000051190827'),
}
const LOI_38_SOURCE = art('Loi n° 2025-127 du 14 février 2025, art. 38, VI', 'LEGIARTI000051173121')

/** The version of CGI 287 that governs the simplified regime on `asOf`, with the end of the regime of art. 38, VI. */
function simplifiedRegimeVersion(asOf: R.CDate, transitionalExerciceEnd: R.Option<R.CDate>) {
  const r = Cgi287.texteApplicableRegimeSimplifie({ dateAppreciationIn: asOf, finExerciceTransitoireIn: transitionalExerciceEnd })
  return r.texte
}

function sourcesOf(tag: Exclude<Cgi287.Texte['tag'], 'AucunTexte'>, asOf: R.CDate): LawSource[] {
  const loi = Loi38.texteApplicable({ dateAppreciationIn: asOf }).texte
  return loi.tag === 'AucunTexte' ? [CGI287_SOURCES[tag]] : [CGI287_SOURCES[tag], LOI_38_SOURCE]
}

/**
 * Whether a VAT return is due (CGI art. 287, 1 and 6, c, versions from
 * 2025): every redevable identified under art. 286 ter and 286 ter A files
 * one; the sales and services covered by the franchise en base (art. 293 B
 * and 293 B bis) are not shown in it, so a company all of whose operations
 * are under the franchise has nothing to file. `identifiedTaxpayer`: the
 * company is a VAT redevable identified (it collects VAT, or owes it on
 * acquisitions or reverse charge); an exempt company with no taxable
 * operation is not one. Not applicable before 2025 (the 1 and 6 of earlier
 * versions are not written).
 */
export function vatReturnDue(input: { asOf: string; identifiedTaxpayer: boolean; allOperationsUnderFranchise: boolean }): Dated<{ returnDue: boolean; franchiseOperationsShown: boolean }> {
  const asOf = day(input.asOf)
  const r = Cgi287.declarationDue({ dateAppreciationIn: asOf, redevableIdentifieIn: input.identifiedTaxpayer, operationsToutesEnFranchiseIn: input.allOperationsUnderFranchise })
  const { texte } = Cgi287.texteApplicable({ dateAppreciationIn: asOf })
  if (!r.applicable || texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [CGI287_SOURCES[texte.tag]], returnDue: r.declarationDue, franchiseOperationsShown: r.operationsEnFranchiseDeclarees }
}

const transitional = (end: string | undefined): R.Option<R.CDate> => (end === undefined ? R.absent : R.present(day(end)))

export interface SimplifiedRegimeEnd {
  /** First day the simplified regime no longer applies (CGI 287 in its 2027 version). */
  firstDayAfter: string
  /** Last day of the simplified regime. */
  lastDay: string
}

/**
 * End of the simplified regime of VAT (loi n° 2025-127, art. 38, VI): 31
 * December 2026; for a company whose exercice is not the calendar year and
 * that applies the simplified regime on 31 December 2026, the closing of
 * the exercice that includes that day (`shiftedExerciceEnd`).
 */
export function simplifiedVatRegimeEnd(input: { asOf: string; shiftedExerciceEnd?: string }): Dated<SimplifiedRegimeEnd> {
  const asOf = day(input.asOf)
  const { texte } = Loi38.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Loi38.entreeEnVigueur({
    dateAppreciationIn: asOf,
    exerciceDecaleAuRegimeSimplifieIn: input.shiftedExerciceEnd !== undefined,
    finExerciceComprenant31Decembre2026In: day(input.shiftedExerciceEnd ?? '2026-12-31'),
  })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [LOI_38_SOURCE], firstDayAfter: iso(r.premierJour), lastDay: iso(r.dernierJourRegimeSimplifie) }
}

export interface SimplifiedRegimeInstalment {
  /** 1 to 12. */
  month: number
  /** Share of the tax due for the previous exercice, in percent (55, 40; 25 or 20 before 2015). */
  percent: number
  amountCents: number
}

export interface SimplifiedRegimeInstalments {
  /** The text provides acomptes (false from the end of the simplified regime). */
  instalmentsProvided: boolean
  /** Below this tax of the previous exercice, no acomptes; null when none are provided. */
  exemptionThresholdCents: number | null
  exempt: boolean
  /** Empty when exempt or when none are provided. */
  instalments: SimplifiedRegimeInstalment[]
}

/**
 * Acomptes of the simplified regime (CGI art. 287, 3): 55 % in July and 40
 * % in December of the tax due for the previous exercice from 2015, a
 * quarter in April, July and October and a fifth in December before; none
 * when that tax is under 1 000 €. `asOf` is a day of the exercice
 * whose acomptes are wanted. `transitionalExerciceEnd`: closing of the
 * exercice including 31 December 2026, for a company of the simplified
 * regime whose exercice is not the calendar year (loi n° 2025-127, art.
 * 38, VI).
 */
export function simplifiedRegimeInstalments(input: {
  asOf: string
  /** Tax due for the previous exercice, cents, before deducting the VAT on fixed assets. */
  previousExerciceVatCents: number
  transitionalExerciceEnd?: string
}): Dated<SimplifiedRegimeInstalments> {
  const asOf = day(input.asOf)
  const end = transitional(input.transitionalExerciceEnd)
  const texte = simplifiedRegimeVersion(asOf, end)
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Cgi287.acomptesRegimeSimplifie({ dateAppreciationIn: asOf, finExerciceTransitoireIn: end, taxeDueExercicePrecedentIn: money(input.previousExerciceVatCents, 'previousExerciceVatCents') })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: sourcesOf(texte.tag, asOf),
    instalmentsProvided: r.acomptesPrevus,
    exemptionThresholdCents: r.seuilDispense.tag === 'Present' ? cents(r.seuilDispense.value) : null,
    exempt: r.dispense,
    instalments: r.acomptes.map((a) => ({ month: Number(a.moisAcompte), percent: Number((a.partTaxe.num * 100n) / a.partTaxe.den), amountCents: cents(a.montantAcompte) })),
  }
}

/** annual: one CA12 a year; monthly or quarterly: CA3 returns under 287, 3 bis or 3 ter; regime_ended: from the end of the simplified regime. */
export type SimplifiedRegimeFiling = 'annual' | 'monthly' | 'quarterly' | 'regime_ended'

export interface SimplifiedRegimeFilingInput {
  /** A day of the year considered. */
  asOf: string
  /** VAT due for the previous year, cents (287, 3 bis: monthly above 15 000 €, from 2015). */
  previousYearVatCents: number
  /** Turnover under the thresholds of the simplified regime (287, 3 bis and 3 ter); default true. */
  underTurnoverThresholds?: boolean
  /** The company makes intra-Community acquisitions, imports or exits from the suspensive regimes of 277 A, I, 2° (287, 3 ter, 2022-2026). Default false. */
  acquisitionsOrImports?: boolean
  /** VAT due over the year, cents (3 ter: quarterly under 4 000 €). Required when acquisitionsOrImports is true. */
  annualVatCents?: number
  /** See simplifiedRegimeInstalments. */
  transitionalExerciceEnd?: string
}

/**
 * The returns of a company under the simplified regime (CGI art. 287, 3 to
 * 3 ter): annual CA12; from 2015, monthly CA3 when the VAT of the previous
 * year exceeds 15 000 € (3 bis); from 2022, monthly or quarterly CA3 for a
 * company with intra-Community acquisitions, imports or exits from
 * suspensive regimes (3 ter, quarterly under 4 000
 * € of yearly VAT). `filing` is the 3 bis or 3 ter answer when one applies.
 */
export function simplifiedRegimeFiling(input: SimplifiedRegimeFilingInput): Dated<{ filing: SimplifiedRegimeFiling; monthlyThresholdCents: number | null; quarterlyThresholdCents: number | null }> {
  const asOf = day(input.asOf)
  const end = transitional(input.transitionalExerciceEnd)
  const texte = simplifiedRegimeVersion(asOf, end)
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  if (input.acquisitionsOrImports && input.annualVatCents === undefined) throw new TypeError('annualVatCents is required with acquisitionsOrImports')
  const r = Cgi287.declarationRegimeSimplifie({
    dateAppreciationIn: asOf,
    finExerciceTransitoireIn: end,
    chiffreAffairesSousSeuilsIn: input.underTurnoverThresholds ?? true,
    taxeExigibleAnneePrecedenteIn: money(input.previousYearVatCents, 'previousYearVatCents'),
    acquisitionsOuImportationsIn: input.acquisitionsOrImports ?? false,
    taxeExigibleAnnuelleIn: money(input.annualVatCents ?? 0, 'annualVatCents'),
  })
  const filing = ({ DepotAnnuel: 'annual', DepotMensuel: 'monthly', DepotTrimestriel: 'quarterly', RegimeSupprime: 'regime_ended' } as const)[r.depot.tag]
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: sourcesOf(texte.tag, asOf),
    filing,
    monthlyThresholdCents: r.seuilDepotMensuel.tag === 'Present' ? cents(r.seuilDepotMensuel.value) : null,
    quarterlyThresholdCents: r.seuilDepotTrimestriel.tag === 'Present' ? cents(r.seuilDepotTrimestriel.value) : null,
  }
}

// Start and end of the simplified regime (CIBS art. D162-2)

export interface FilingPeriod {
  /** First and last day, both included (yyyy-mm-dd). */
  start: string
  end: string
}

/** First period under the simplified regime of an exercice that is not the calendar year: from 1 January to the closing of that year (D162-2, 1°). */
export function simplifiedRegimeFirstPeriod(input: { asOf: string; exerciceEnd: string }): Dated<FilingPeriod> {
  const asOf = day(input.asOf)
  const { texte } = Bounds.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Bounds.premierePeriode({ dateAppreciationIn: asOf, clotureExerciceIn: day(input.exerciceEnd) })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [BOUNDS_SOURCE], start: iso(r.debutPeriode), end: iso(r.finPeriode) }
}

/** Last period under the simplified regime: from the opening of the exercice to 31 December of that year (D162-2, 2°). */
export function simplifiedRegimeLastPeriod(input: { asOf: string; exerciceStart: string }): Dated<FilingPeriod> {
  const asOf = day(input.asOf)
  const { texte } = Bounds.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Bounds.dernierePeriode({ dateAppreciationIn: asOf, ouvertureExerciceIn: day(input.exerciceStart) })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [BOUNDS_SOURCE], start: iso(r.debutPeriode), end: iso(r.finPeriode) }
}

/** Whether a calendar year without any closing is an additional period of the simplified regime (D162-2, 3°), from the closings of the company's exercices. */
export function simplifiedRegimeAdditionalPeriod(input: { asOf: string; year: number; closings: string[] }): Dated<FilingPeriod & { additional: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = Bounds.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  if (!Number.isInteger(input.year) || input.year < 1 || input.year > 9999) throw new RangeError(`year must be a calendar year, got ${input.year}`)
  const r = Bounds.periodeAdditionnelle({ dateAppreciationIn: asOf, anneeCivileIn: BigInt(input.year), cloturesIn: input.closings.map(day) })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [BOUNDS_SOURCE], additional: r.additionnelle, start: iso(r.debutPeriode), end: iso(r.finPeriode) }
}

// Exercice not closed in December (CGI ann. II art. 242 septies A)

/**
 * The last day to file the annual return of an exercice closed at the end
 * of a month other than December (242 septies A, 1): three months after
 * the closing; from 2025 the date of CIBS art. A161-28. `concerned` is
 * false, and `dueDate` null, for a closing in December or within a month.
 */
export function shiftedExerciceVatReturnDueDate(input: { asOf: string; exerciceEnd: string }): Dated<{ concerned: boolean; dueDate: string | null }> {
  const asOf = day(input.asOf)
  const { texte } = Shifted.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Shifted.declarationExercice({ dateAppreciationIn: asOf, clotureExerciceIn: day(input.exerciceEnd) })
  const sources = [SHIFTED_SOURCES[texte.tag]]
  if (texte.tag === 'Cgian2242septiesa2025_01_01') {
    const due = Due.texteApplicable({ dateAppreciationIn: asOf }).texte
    if (due.tag !== 'AucunTexte') sources.push(DUE_SOURCES[due.tag])
  }
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources, concerned: r.concernee, dueDate: optionalDay(r.dateLimite) }
}

export interface VatInstalmentMonth {
  year: number
  /** 1 to 12. */
  month: number
}

/**
 * The acomptes that the annual return of a shifted exercice determines,
 * from the month and year of its last filing day (table of 242 septies A,
 * 2): July and December from 2015, four quarterly acomptes before. Empty
 * for March, which the table does not hold (a closing in December).
 */
export function vatInstalmentsOfShiftedExercice(input: { asOf: string; deadlineYear: number; deadlineMonth: number }): Dated<{ instalments: VatInstalmentMonth[] }> {
  const asOf = day(input.asOf)
  const { texte } = Shifted.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  if (!Number.isInteger(input.deadlineMonth) || input.deadlineMonth < 1 || input.deadlineMonth > 12) throw new RangeError(`deadlineMonth must be 1 to 12, got ${input.deadlineMonth}`)
  if (!Number.isInteger(input.deadlineYear) || input.deadlineYear < 1 || input.deadlineYear > 9998) throw new RangeError(`deadlineYear must be a calendar year, got ${input.deadlineYear}`)
  const r = Shifted.acomptesDetermines({ dateAppreciationIn: asOf, moisLimiteIn: BigInt(input.deadlineMonth), anneeLimiteIn: BigInt(input.deadlineYear) })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [SHIFTED_SOURCES[texte.tag]], instalments: r.acomptes.map((a) => ({ year: Number(a.anneeAcompte), month: Number(a.moisAcompte) })) }
}
