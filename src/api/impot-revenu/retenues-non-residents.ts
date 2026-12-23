/**
 * Withholding taxes a company owes when it pays a person or a company with
 * no permanent establishment in France: fees, royalties and services used
 * in France (CGI art. 182 B), artistic performances (CGI art. 182 A bis),
 * their payment and return n° 2494-SD and the 8 € monthly threshold (CGI
 * art. 1671 A); and the withholding on dividends and other distributed
 * income paid to a non-resident (CGI art. 119 bis, 2, at the rate of CGI
 * art. 187), returned on the 2777-SD (form2777DueDate, revenus-capitaux.ts);
 * the withholding on salaries, pensions and annuities paid to a person not
 * tax-resident in France (CGI art. 182 A) and the minimum tax it is set off
 * against (CGI art. 197 A); the withholding on the gains of stock options,
 * free shares and BSPCE of a non-resident (CGI art. 182 A ter), and the
 * individual statements of those gains due by 1 March to every beneficiary
 * (CGI ann. III art. 38 septdecies and 41 V bis).
 *
 * A tax treaty may reduce or set aside these withholdings: the caller
 * applies it (the treaty rate is not in Catala). The payer owes the
 * withholding (CGI art. 1671 A: « opérées par le débiteur des sommes
 * versées »), whether or not it was taken from the payment.
 *
 * Money in integer cents; days as yyyy-mm-dd; `asOf` is the payment date.
 */

import * as R from '@kledg/catala-runtime'
import { art, cents, day, iso, money, type Dated, type LawSource } from '../commun/common.js'
import * as Cgi182B from '../../generated/Cgi_182_b.js'
import * as Cgi182ABis from '../../generated/Cgi_182_a_bis.js'
import * as Cgi1671A from '../../generated/Cgi_1671_a.js'
import * as Cgi119Bis from '../../generated/Cgi_119_bis.js'
import * as Cgi187 from '../../generated/Cgi_187.js'
import * as Cgi182A from '../../generated/Cgi_182_a.js'
import * as Cgi182ATer from '../../generated/Cgi_182_a_ter.js'
import * as Cgi197A from '../../generated/Cgi_197_a.js'
import * as Ann38Septdecies from '../../generated/Cgian3_38_septdecies.js'
import * as Ann41VBis from '../../generated/Cgian3_41_v_bis.js'
import * as Ras2494 from '../../generated/Ras2494_2026_declaration.js'
import type { ForMillesime } from '../formulaires/formulaires.js'

const unit: R.Unit = null

type Held<T extends { tag: string }> = Exclude<T['tag'], 'AucunTexte'>

const CGI_182_B_IDS: Record<Held<Cgi182B.Texte>, string> = { Cgi182b2022_05_07: 'LEGIARTI000045765660' }
const CGI_182_A_BIS_IDS: Record<Held<Cgi182ABis.Texte>, string> = { Cgi182abis2020_12_31: 'LEGIARTI000042907688' }
const CGI_1671_A_IDS: Record<Held<Cgi1671A.Texte>, string> = {
  Cgi1671a2016_01_01: 'LEGIARTI000030752181',
  Cgi1671a2020_12_31: 'LEGIARTI000042907704',
  Cgi1671a2022_01_01: 'LEGIARTI000044981619',
  Cgi1671a2026_02_21: 'LEGIARTI000053546848',
}
const CGI_119_BIS_IDS: Record<Held<Cgi119Bis.Texte>, string> = {
  Cgi119bis2018_01_01: 'LEGIARTI000036428142',
  Cgi119bis2018_12_01: 'LEGIARTI000037526673',
  Cgi119bis2025_02_16: 'LEGIARTI000051218411',
}
const CGI_187_IDS: Record<Held<Cgi187.Texte>, string> = {
  Cgi187_2018_01_01: 'LEGIARTI000036427428',
  Cgi187_2018_12_01: 'LEGIARTI000036447724',
  Cgi187_2020_01_01: 'LEGIARTI000041467742',
  Cgi187_2022_01_01: 'LEGIARTI000044978714',
  Cgi187_2022_05_07: 'LEGIARTI000045764749',
  Cgi187_2025_02_16: 'LEGIARTI000051218440',
}

const percent = (d: R.Decimal): number => Math.round((Number(d.num) / Number(d.den)) * 1_000_000) / 10_000

// --- Payment, return and threshold (CGI art. 1671 A) -------------------------

export interface NonResidentWithholdingPaymentInput {
  /** Day of the payment to the beneficiary. */
  asOf: string
  /**
   * Withholding due on all the payments of the month to the same
   * beneficiary, this one included, cents. Default 0.
   */
  monthWithholdingCents?: number
  /**
   * The withholding is that of CGI art. 182 B (fees, royalties, services):
   * until 2020-12-30 the 8 € threshold did not cover it. Default false.
   */
  feeWithholding?: boolean
}

export interface NonResidentWithholdingPayment {
  /**
   * Last day to pay the withholding and file the return: the 15th of the
   * month after the calendar quarter of the payment.
   */
  dueDate: string
  /** False when the month's withholding for the beneficiary does not exceed 8 €: it is neither withheld nor paid, and no return is due. */
  withheld: boolean
  /** From 2026-02-21, paid by transfer to the Treasury account at the Banque de France. */
  byTransfer: boolean
  /** The return the administration set for these withholdings. */
  form: '2494-SD'
}

/**
 * When and how the withholdings of CGI art. 182 A bis and 182 B are paid and
 * returned (CGI art. 1671 A): by the 15th of the month after the calendar
 * quarter of the payment, with the return n° 2494-SD; none when the month's
 * withholding for one beneficiary does not exceed 8 € (until 2020-12-30,
 * for the withholdings of 182 A, 182 A bis and 182 A ter only). Rule held
 * from 2018-01-01.
 */
export function nonResidentWithholdingPayment(input: NonResidentWithholdingPaymentInput): Dated<NonResidentWithholdingPayment> {
  const asOf = day(input.asOf)
  const tag = Cgi1671A.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  if (tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Cgi1671A.versement({
    dateAppreciationIn: asOf,
    retenuesDuMoisIn: money(input.monthWithholdingCents ?? 0, 'monthWithholdingCents'),
    retenueDeLArticle182BIn: input.feeWithholding ?? false,
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: tag,
    sources: [art('CGI, art. 1671 A', CGI_1671_A_IDS[tag])],
    dueDate: iso(r.dateLimite),
    withheld: r.operee,
    byTransfer: r.parVirement,
    form: '2494-SD',
  }
}

// --- Fees, royalties and services (CGI art. 182 B) and artists (182 A bis) ----

/**
 * The sum paid, as CGI art. 182 B, I sorts it:
 * - `nonCommercialProfession` (a): pay for an activity carried out in France
 *   in one of the professions of art. 92 (liberal professions, BNC);
 * - `royalties` (b): income of art. 92 of inventors, copyright, plant
 *   breeders, and all income from industrial or commercial property and
 *   similar rights (software licences, trademarks, know-how);
 * - `services` (c): pay for services of any kind supplied or used in France;
 * - `sports` (d): sports performances supplied or used in France, salaries
 *   included (15 %);
 * - `other`: any other sum (a purchase of goods, for instance): no
 *   withholding.
 */
export type NonResidentFeeKind = 'nonCommercialProfession' | 'royalties' | 'services' | 'sports' | 'other'

/**
 * Where the beneficiary is domiciled or established, as CGI art. 238-0 A
 * classes it: `cooperative`; `nonCooperative2bis2`, a non-cooperative State
 * or territory only under 2° of its 2 bis (no 10 % allowance, no 75 %);
 * `nonCooperative`, any other non-cooperative State or territory.
 */
export type NonResidentTerritory = 'cooperative' | 'nonCooperative2bis2' | 'nonCooperative'

interface NonResidentPaymentFacts {
  /** Day of the payment (the day that fixes the rate). */
  asOf: string
  /** Gross amount paid, cents (the base before any allowance). */
  grossCents: number
  /** The payer carries on an activity in France. Default true (a French company). */
  payerActiveInFrance?: boolean
  /** The beneficiary has no permanent professional installation in France. Default true. */
  noPermanentEstablishmentInFrance?: boolean
  /** The sum is a salary: never the 75 % rate. Default false. */
  salary?: boolean
  /** The payer proves the payment is a real operation not aimed at locating it in a non-cooperative State (no 75 %). Default false. */
  payerProof?: boolean
  /**
   * Withholding already due on the other payments of the same month to the
   * same beneficiary, cents, for the 8 € threshold of CGI art. 1671 A.
   * Default 0.
   */
  otherMonthWithholdingCents?: number
}

export interface NonResidentFeeWithholdingInput extends NonResidentPaymentFacts {
  kind: NonResidentFeeKind
  /**
   * The beneficiary is a legal person or body whose profits are not taxed
   * in the hands of an associé, with its seat or the establishment that
   * books the sum in an EU or EEA State that has an administrative
   * assistance agreement with France (182 B, I bis: 10 % allowance when the
   * territory is cooperative). Default false.
   */
  euEeaCompany?: boolean
  /** Default `cooperative`. */
  territory?: NonResidentTerritory
}

export interface NonResidentArtistWithholdingInput extends NonResidentPaymentFacts {
  /** The sum pays artistic performances supplied or used in France. Default true. */
  artisticPerformanceInFrance?: boolean
  /** The beneficiary is in a non-cooperative State or territory other than those of 2° of 238-0 A, 2 bis (75 %). Default false. */
  nonCooperativeState?: boolean
}

export interface NonResidentWithholding {
  /** The sum is within the withholding (182 B, I; 182 A bis, I). */
  inScope: boolean
  /** Base: the gross amount, less the 10 % allowance where it applies, cents (0 out of scope). */
  basisCents: number
  ratePercent: number
  /** basisCents × rate, to the cent. */
  withholdingCents: number
  /** At 75 %: final (« libératoire ») and not refundable. */
  final: boolean
  /** Withheld and paid: false out of scope, and when the month's withholding for the beneficiary does not exceed 8 € (1671 A; until 2020-12-30 not for the 182 B withholding). */
  withheld: boolean
  /** Last day to pay it and file the 2494-SD, null when nothing is withheld. */
  dueDate: string | null
  /** From 2026-02-21, paid by transfer to the Treasury account. */
  byTransfer: boolean
}

function withPayment(
  asOf: string,
  inScope: boolean,
  withholding: R.Money,
  otherCents: number | undefined,
  feeWithholding = false,
): { payment: Dated<NonResidentWithholdingPayment>; withheld: boolean } {
  const month = cents(withholding) + (otherCents ?? 0)
  const payment = nonResidentWithholdingPayment({ asOf, monthWithholdingCents: month, feeWithholding })
  return { payment, withheld: inScope && (!payment.applicable || payment.withheld) }
}

/**
 * The withholding of CGI art. 182 B on fees, royalties and services paid to
 * a person or company with no permanent establishment in France: the normal
 * corporate tax rate of CGI art. 219, I, second paragraph (25 %), 15 % for
 * sports performances, 75 % in a non-cooperative State or territory unless
 * the payer proves otherwise; the base less 10 % for an EU or EEA company;
 * with its due date and the 8 € threshold of CGI art. 1671 A. Rule held from
 * 2022-05-07; the 219 rate is written from 2023-01-01, so a payment at that
 * rate before has `applicable: false`.
 */
export function nonResidentFeeWithholding(input: NonResidentFeeWithholdingInput): Dated<NonResidentWithholding> {
  const asOf = day(input.asOf)
  const kinds = {
    nonCommercialProfession: Cgi182B.Nature.ActiviteNonCommerciale,
    royalties: Cgi182B.Nature.ProduitsDeLaPropriete,
    services: Cgi182B.Nature.Prestations,
    sports: Cgi182B.Nature.PrestationsSportives,
    other: Cgi182B.Nature.AutreSomme,
  }
  const territories = {
    cooperative: Cgi182B.Territoire.Cooperatif,
    nonCooperative2bis2: Cgi182B.Territoire.NonCooperatifDu2DuDeuxBis,
    nonCooperative: Cgi182B.Territoire.NonCooperatif,
  }
  const euEeaCompany = input.euEeaCompany ?? false
  const r = Cgi182B.retenue({
    dateAppreciationIn: asOf,
    natureIn: kinds[input.kind](unit),
    debiteurExercantEnFranceIn: input.payerActiveInFrance ?? true,
    sansInstallationPermanenteEnFranceIn: input.noPermanentEstablishmentInFrance ?? true,
    montantBrutIn: money(input.grossCents, 'grossCents'),
    salaireIn: input.salary ?? false,
    personneMoraleNonTransparenteIn: euEeaCompany,
    siegeDansLUnionAvecConventionIn: euEeaCompany,
    territoireIn: territories[input.territory ?? 'cooperative'](unit),
    preuveDuDebiteurIn: input.payerProof ?? false,
  })
  const tag = Cgi182B.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  if (tag === 'AucunTexte' || !r.applicable) return { applicable: false, asOf: input.asOf }
  const { payment, withheld } = withPayment(input.asOf, r.dansLeChamp, r.retenue, input.otherMonthWithholdingCents, true)
  const sources: LawSource[] = [art('CGI, art. 182 B', CGI_182_B_IDS[tag])]
  if (payment.applicable) sources.push(...payment.sources)
  return {
    applicable: true,
    asOf: input.asOf,
    version: tag,
    sources,
    inScope: r.dansLeChamp,
    basisCents: cents(r.base),
    ratePercent: percent(r.taux),
    withholdingCents: cents(r.retenue),
    final: r.liberatoire,
    withheld,
    dueDate: withheld && payment.applicable ? payment.dueDate : null,
    byTransfer: payment.applicable && payment.byTransfer,
  }
}

/**
 * The withholding of CGI art. 182 A bis on sums paid, salaries included,
 * for artistic performances supplied or used in France to a person or
 * company with no permanent establishment in France: 15 % of the gross
 * amount less a 10 % allowance, 75 % (final) for sums other than salaries
 * in a non-cooperative State or territory unless the payer proves
 * otherwise; with its due date and the 8 € threshold of CGI art. 1671 A.
 * Rule held from 2020-12-31.
 */
export function nonResidentArtistWithholding(input: NonResidentArtistWithholdingInput): Dated<NonResidentWithholding> {
  const asOf = day(input.asOf)
  const r = Cgi182ABis.retenue({
    dateAppreciationIn: asOf,
    prestationArtistiqueEnFranceIn: input.artisticPerformanceInFrance ?? true,
    debiteurExercantEnFranceIn: input.payerActiveInFrance ?? true,
    sansInstallationPermanenteEnFranceIn: input.noPermanentEstablishmentInFrance ?? true,
    montantBrutIn: money(input.grossCents, 'grossCents'),
    salaireIn: input.salary ?? false,
    etatNonCooperatifIn: input.nonCooperativeState ?? false,
    preuveDuDebiteurIn: input.payerProof ?? false,
  })
  const tag = Cgi182ABis.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  if (tag === 'AucunTexte' || !r.applicable) return { applicable: false, asOf: input.asOf }
  const { payment, withheld } = withPayment(input.asOf, r.dansLeChamp, r.retenue, input.otherMonthWithholdingCents)
  const sources: LawSource[] = [art('CGI, art. 182 A bis', CGI_182_A_BIS_IDS[tag])]
  if (payment.applicable) sources.push(...payment.sources)
  return {
    applicable: true,
    asOf: input.asOf,
    version: tag,
    sources,
    inScope: r.dansLeChamp,
    basisCents: cents(r.base),
    ratePercent: percent(r.taux),
    withholdingCents: cents(r.retenue),
    final: r.liberatoire,
    withheld,
    dueDate: withheld && payment.applicable ? payment.dueDate : null,
    byTransfer: payment.applicable && payment.byTransfer,
  }
}

// --- Dividends paid to a non-resident (CGI art. 119 bis, 2 and 187) ----------

export interface NonResidentDividendWithholdingInput {
  /** Day of the payment. */
  asOf: string
  /** Gross amount distributed, cents. */
  grossCents: number
  /** The sums are income of CGI art. 108 to 117 bis (dividends, other distributions). Default true. */
  distributedIncome?: boolean
  beneficiary: 'legal_person' | 'natural_person'
  /** The beneficiary has no tax domicile or seat in France. */
  beneficiaryAbroad: boolean
  /** From 2025-02-16 the beneficial owner counts: it has no tax domicile or seat in France. Default `beneficiaryAbroad`. */
  beneficialOwnerAbroad?: boolean
  /** A foreign collective investment fund meeting the conditions of 119 bis, 2 (out of scope). Default false. */
  foreignInvestmentFund?: boolean
  /** Paid outside France in a non-cooperative State or territory (in scope even for a resident; 75 %). Default false. */
  nonCooperativeState?: boolean
  /** The payer proves the payment is not aimed at locating it there (no 75 %). Default false. */
  payerProof?: boolean
  /** Sums of the first paragraph of CGI art. 111, a (advances to associés): out of scope. Default false. */
  article111aSums?: boolean
  /** A distribution of a société de capital-risque meeting conditions a, b and c of 119 bis, 2: out of scope. Default false. */
  ventureCapitalExemptDistribution?: boolean
  /** The income, for the rate of CGI art. 187, 1 (default `other`: dividends of a company). */
  income?: 'negotiable_bond_interest' | 'securities_issued_since_1965' | 'non_profit_dividends' | 'other'
}

export interface NonResidentDividendWithholding {
  inScope: boolean
  ratePercent: number
  /** grossCents × rate, to the cent (0 out of scope). */
  withholdingCents: number
}

/**
 * Whether the withholding of CGI art. 119 bis, 2 applies to dividends and
 * other income of CGI art. 108 to 117 bis, and its amount at the rate of
 * CGI art. 187 (12,8 % for a natural person, the 219 normal rate for a legal
 * person, 75 % in a non-cooperative State). Rule held from 2018-01-01; for a
 * legal person `applicable` is false before 2018 and in 2020 to 2022 (rate of
 * 219 not written). Returned and paid on the 2777-SD (form2777DueDate).
 */
export function nonResidentDividendWithholding(input: NonResidentDividendWithholdingInput): Dated<NonResidentDividendWithholding> {
  const asOf = day(input.asOf)
  const products = {
    negotiable_bond_interest: Cgi187.Produit.InteretsDesObligationsNegociables,
    securities_issued_since_1965: Cgi187.Produit.RevenusDesValeursEmisesDepuis1965,
    non_profit_dividends: Cgi187.Produit.DividendesDOrganismesNonLucratifs,
    other: Cgi187.Produit.AutresRevenus,
  }
  const r = Cgi119Bis.retenueSurLesProduitsDistribues({
    dateAppreciationIn: asOf,
    produitsDesArticles108A117BisIn: input.distributedIncome ?? true,
    montantBrutIn: money(input.grossCents, 'grossCents'),
    beneficiaireHorsDeFranceIn: input.beneficiaryAbroad,
    beneficiaireEffectifHorsDeFranceIn: input.beneficialOwnerAbroad ?? input.beneficiaryAbroad,
    organismeDePlacementCollectifEtrangerIn: input.foreignInvestmentFund ?? false,
    payeDansUnEtatNonCooperatifIn: input.nonCooperativeState ?? false,
    sommesDuADeLArticle111In: input.article111aSums ?? false,
    distributionDeSocieteDeCapitalRisqueIn: input.ventureCapitalExemptDistribution ?? false,
    beneficiaireIn: input.beneficiary === 'legal_person' ? Cgi187.Beneficiaire.PersonneMorale(unit) : Cgi187.Beneficiaire.PersonnePhysique(unit),
    produitIn: products[input.income ?? 'other'](unit),
    preuveDuDebiteurIn: input.payerProof ?? false,
  })
  const tag = Cgi119Bis.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  if (tag === 'AucunTexte' || !r.applicable) return { applicable: false, asOf: input.asOf }
  const sources: LawSource[] = [art('CGI, art. 119 bis', CGI_119_BIS_IDS[tag])]
  const t187 = Cgi187.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  if (r.dansLeChamp && t187 !== 'AucunTexte') sources.push(art('CGI, art. 187', CGI_187_IDS[t187]))
  return {
    applicable: true,
    asOf: input.asOf,
    version: tag,
    sources,
    inScope: r.dansLeChamp,
    ratePercent: percent(r.taux),
    withholdingCents: cents(r.retenue),
  }
}
// --- Salaries, pensions and annuities (CGI art. 182 A, 197 A) ----------------

const CGI_182_A_IDS: Record<Held<Cgi182A.Texte>, string> = {
  Cgi182a2009_01_01: 'LEGIARTI000020051576',
  Cgi182a2020_12_31: 'LEGIARTI000043506309',
  Cgi182a2022_05_07: 'LEGIARTI000045764721',
  Cgi182a2023_06_03: 'LEGIARTI000047622537',
  Cgi182a2024_06_02: 'LEGIARTI000049641820',
  Cgi182a2025_06_19: 'LEGIARTI000051765171',
  Cgi182a2026_02_21: 'LEGIARTI000053543850',
  Cgi182a2026_07_01: 'LEGIARTI000054373628',
}
const CGI_197_A_IDS: Record<Held<Cgi197A.Texte>, string> = { Cgi197a2018_01_01: 'LEGIARTI000037985917' }

/** The period a payment of salary relates to (182 A, III). */
export type SalaryPeriod = 'year' | 'quarter' | 'month' | 'week' | 'day'

export interface NonResidentSalaryWithholdingInput {
  /** Day of the payment. */
  asOf: string
  /** Net amount of the sums paid (182 A, II: after the deductions for professional expenses and social contributions), cents. */
  netCents: number
  /** Period the payment relates to. Default 'month'. */
  period?: SalaryPeriod
  /** Number of such periods the payment relates to. Default 1. */
  periods?: number
  /** The beneficiary is not tax-resident in France (CGI art. 4 B). Default true. */
  nonResident?: boolean
  /** Salaries, pensions or annuities of French source. Default true. */
  frenchSource?: boolean
  /** Salaries within CGI art. 182 A bis (artists): withheld there instead. Default false. */
  artistSalary?: boolean
  /** Part of an employee share gain taxed under CGI art. 163 bis H, IV (out of scope from 2026-02-21). Default false. */
  gain163BisH?: boolean
  /** Sums sourced in an overseas département (8 % and 14.4 %). Default false. */
  overseas?: boolean
  /** Other withholdings of the month for the same beneficiary, cents, for the 8 € threshold of 1671 A. Default 0. */
  otherMonthWithholdingCents?: number
}

export interface NonResidentSalaryWithholding {
  inScope: boolean
  /** Limits of the tariff for the period of the payment, cents: 0 % up to the first, 12 % (8 %) up to the second, 20 % (14.4 %) above. */
  lowerLimitCents: number
  upperLimitCents: number
  withholdingCents: number
  /** Withheld and paid: false out of scope or when the month's withholding for the beneficiary does not exceed 8 €. */
  withheld: boolean
  /** Last day to pay it and file the 2494-SD (15th of the month after the quarter), null when nothing is withheld. */
  dueDate: string | null
  byTransfer: boolean
}

/**
 * The withholding of CGI art. 182 A on salaries, pensions and annuities of
 * French source paid to a person not tax-resident in France (a président or
 * an employee living abroad): the yearly tariff of 182 A, III (0 %, 12 %,
 * 20 %; 8 % and 14.4 % overseas), its limits those of the year of the
 * payment, divided by 4, 12, 52 or 312 for a quarter, a month, a week or a
 * day; with its due date and the 8 € threshold of CGI art. 1671 A. Rule
 * held from 2018-01-01 to 2026 (the limits of 2027 are not written yet:
 * `applicable: false`).
 */
export function nonResidentSalaryWithholding(input: NonResidentSalaryWithholdingInput): Dated<NonResidentSalaryWithholding> {
  const asOf = day(input.asOf)
  const periods = {
    year: Cgi182A.Periode.Annee,
    quarter: Cgi182A.Periode.Trimestre,
    month: Cgi182A.Periode.Mois,
    week: Cgi182A.Periode.Semaine,
    day: Cgi182A.Periode.Journee,
  }
  const n = input.periods ?? 1
  if (!Number.isSafeInteger(n) || n < 1) throw new RangeError(`periods must be a whole number, 1 or more, got ${n}`)
  const tag = Cgi182A.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  if (tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Cgi182A.retenue({
    dateAppreciationIn: asOf,
    baseIn: money(input.netCents, 'netCents'),
    periodeIn: periods[input.period ?? 'month'](unit),
    nombreDePeriodesIn: BigInt(n),
    sommesDeSourceFrancaiseIn: input.frenchSource ?? true,
    beneficiaireNonDomicilieIn: input.nonResident ?? true,
    salairesDeLArticle182ABisIn: input.artistSalary ?? false,
    gainDuIvDeLArticle163BisHIn: input.gain163BisH ?? false,
    outreMerIn: input.overseas ?? false,
  })
  if (!r.applicable) return { applicable: false, asOf: input.asOf }
  const { payment, withheld } = withPayment(input.asOf, r.dansLeChamp, r.retenue, input.otherMonthWithholdingCents)
  const sources: LawSource[] = [art('CGI, art. 182 A', CGI_182_A_IDS[tag])]
  if (payment.applicable) sources.push(...payment.sources)
  return {
    applicable: true,
    asOf: input.asOf,
    version: tag,
    sources,
    inScope: r.dansLeChamp,
    lowerLimitCents: cents(r.limiteBasse),
    upperLimitCents: cents(r.limiteHaute),
    withholdingCents: cents(r.retenue),
    withheld,
    dueDate: withheld && payment.applicable ? payment.dueDate : null,
    byTransfer: payment.applicable && payment.byTransfer,
  }
}

export interface NonResidentMinimumTaxInput {
  /** Day the tax is computed. */
  asOf: string
  /** Net taxable income of French source, cents. */
  netTaxableIncomeCents: number
  /** Tax at the scale of CGI art. 197, I, 1 and 2 (incomeTaxByScale), cents. */
  scaleTaxCents: number
  /** Withholdings of CGI art. 182 A of the year, cents. Default 0. */
  withholdingsCents?: number
  /** Income sourced in an overseas département (14.4 % and 20 %). Default false. */
  overseas?: boolean
  /** The taxpayer shows that the French tax rate on their worldwide income is lower: that rate, in percent. */
  worldwideRatePercent?: number
}

export interface NonResidentMinimumTax {
  /** 20 % of the income up to the upper limit of the second bracket of 197, 30 % above (or the worldwide rate shown), cents. */
  minimumTaxCents: number
  /** The higher of the scale tax and the minimum, cents. */
  taxCents: number
  /** Tax left after the 182 A withholdings, cents. */
  dueCents: number
  /** Withholdings above the tax, cents (the article does not say they are refunded). */
  excessWithholdingCents: number
}

/**
 * The minimum income tax of a person not tax-resident in France (CGI art.
 * 197 A, a) and the set-off of the 182 A withholdings (182 A, V). Rule held
 * from 2018-12-31 (the first version of CGI art. 197 held here).
 */
export function nonResidentMinimumTax(input: NonResidentMinimumTaxInput): Dated<NonResidentMinimumTax> {
  const asOf = day(input.asOf)
  const tag = Cgi197A.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  if (tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const rate = input.worldwideRatePercent
  if (rate !== undefined && (!Number.isFinite(rate) || rate < 0)) throw new RangeError(`worldwideRatePercent must be 0 or more, got ${rate}`)
  const r = Cgi197A.impotMinimum({
    dateAppreciationIn: asOf,
    revenuNetImposableIn: money(input.netTaxableIncomeCents, 'netTaxableIncomeCents'),
    outreMerIn: input.overseas ?? false,
    tauxMondialJustifieIn: rate !== undefined,
    tauxMondialIn: new R.Decimal(BigInt(Math.round((rate ?? 0) * 10_000)), 1_000_000n),
    impotBaremeIn: money(input.scaleTaxCents, 'scaleTaxCents'),
    retenuesIn: money(input.withholdingsCents ?? 0, 'withholdingsCents'),
  })
  if (!r.applicable) return { applicable: false, asOf: input.asOf }
  return {
    applicable: true,
    asOf: input.asOf,
    version: tag,
    sources: [art('CGI, art. 197 A', CGI_197_A_IDS[tag]), art('CGI, art. 182 A, V', CGI_182_A_IDS[Cgi182A.texteApplicable({ dateAppreciationIn: asOf }).texte.tag as Held<Cgi182A.Texte>])],
    minimumTaxCents: cents(r.impotMinimum),
    taxCents: cents(r.impot),
    dueCents: cents(r.resteDu),
    excessWithholdingCents: cents(r.excedentDeRetenue),
  }
}

// --- Stock options, free shares and BSPCE (CGI art. 182 A ter) ---------------

const CGI_182_A_TER_IDS: Record<Held<Cgi182ATer.Texte>, string> = {
  Cgi182ater2018_01_01: 'LEGIARTI000036427452',
  Cgi182ater2018_12_01: 'LEGIARTI000037526799',
  Cgi182ater2021_01_01: 'LEGIARTI000042340433',
  Cgi182ater2025_02_16: 'LEGIARTI000051217999',
}

/**
 * The gain, as CGI art. 182 A ter, I sorts it:
 * - `optionOrFreeShareGain`: the gain of art. 80 bis, I (options) or 80
 *   quaterdecies, I (free shares), at the sale of the shares;
 * - `exerciseDiscount`: the discount of art. 80 bis, II, at the exercise of
 *   the options;
 * - `preferentialAllotment`: shares allotted on preferential terms outside
 *   the code de commerce schemes, at subscription or acquisition;
 * - `bspce`: the gain of BSPCE (art. 163 bis G), at the sale of the shares;
 * - `other`: no withholding.
 */
export type EquityGainKind = 'optionOrFreeShareGain' | 'exerciseDiscount' | 'preferentialAllotment' | 'bspce' | 'other'

export interface NonResidentEquityWithholdingInput {
  /** Day of the event that makes the withholding due: the sale, the exercise, the subscription. */
  asOf: string
  kind: EquityGainKind
  /** Gain of the BSPCE, or net amount of the other gains (182 A ter, II), cents. */
  amountCents: number
  /** Earlier gains of the year at the 182 A tariff with the same payer, cents. Default 0. */
  earlierGainsOfYearCents?: number
  /** The beneficiary is not tax-resident in France. Default true. */
  nonResident?: boolean
  /** The gain is of French source. Default true. */
  frenchSource?: boolean
  /** BSPCE: the beneficiary has worked in the company for at least three years at the sale (12.8 %, else 30 %). Default true. */
  threeYearsInCompany?: boolean
  /** BSPCE: option for the salary regime (from 2025-02-16): the 182 A tariff. Default false. */
  salaryOption?: boolean
  /** Gains sourced in an overseas département. Default false. */
  overseas?: boolean
  territory?: NonResidentTerritory
  /** The payer proves the gains are real and not mainly located there (from 2018-12-01). Default false. */
  payerProof?: boolean
  /** Other withholdings of the month for the same beneficiary, cents, for the 8 € threshold of 1671 A. Default 0. */
  otherMonthWithholdingCents?: number
}

export interface NonResidentEquityWithholding {
  inScope: boolean
  /** At the 182 A tariff (ratePercent 0) rather than a flat rate. */
  atTariff: boolean
  ratePercent: number
  withholdingCents: number
  /** Final (« libératoire »). */
  final: boolean
  /** At 75 %: not refundable. */
  nonRefundable: boolean
  withheld: boolean
  /** Last day to pay it and file the return, null when nothing is withheld. */
  dueDate: string | null
  byTransfer: boolean
  /** The return the administration set for this withholding. */
  form: '2494-BIS-SD'
}

/**
 * The withholding of CGI art. 182 A ter on the gains of stock options,
 * free shares and BSPCE of a beneficiary not tax-resident in France: BSPCE
 * at 12.8 % (30 % under three years in the company), final; the other gains
 * at the yearly tariff of 182 A on the year's total with the payer, less the
 * withholding on earlier gains; 75 % in a non-cooperative State; with its
 * due date and the 8 € threshold of CGI art. 1671 A. Rule held from
 * 2018-01-01.
 */
export function nonResidentEquityWithholding(input: NonResidentEquityWithholdingInput): Dated<NonResidentEquityWithholding> {
  const asOf = day(input.asOf)
  const kinds = {
    optionOrFreeShareGain: Cgi182ATer.Avantage.AvantageALaCession,
    exerciseDiscount: Cgi182ATer.Avantage.DifferenceALaLevee,
    preferentialAllotment: Cgi182ATer.Avantage.AttributionPreferentielle,
    bspce: Cgi182ATer.Avantage.GainDeBspce,
    other: Cgi182ATer.Avantage.AutreSomme,
  }
  const territories = {
    cooperative: Cgi182ATer.Territoire.Cooperatif,
    nonCooperative2bis2: Cgi182ATer.Territoire.NonCooperatifDu2DuDeuxBis,
    nonCooperative: Cgi182ATer.Territoire.NonCooperatif,
  }
  const tag = Cgi182ATer.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  if (tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Cgi182ATer.retenue({
    dateAppreciationIn: asOf,
    avantageIn: kinds[input.kind](unit),
    deSourceFrancaiseIn: input.frenchSource ?? true,
    beneficiaireNonDomicilieIn: input.nonResident ?? true,
    montantIn: money(input.amountCents, 'amountCents'),
    gainsAnterieursDeLAnneeIn: money(input.earlierGainsOfYearCents ?? 0, 'earlierGainsOfYearCents'),
    activiteDepuisTroisAnsIn: input.threeYearsInCompany ?? true,
    optionTraitementsEtSalairesIn: input.salaryOption ?? false,
    outreMerIn: input.overseas ?? false,
    territoireIn: territories[input.territory ?? 'cooperative'](unit),
    preuveDuDebiteurIn: input.payerProof ?? false,
  })
  if (!r.applicable) return { applicable: false, asOf: input.asOf }
  const { payment, withheld } = withPayment(input.asOf, r.dansLeChamp, r.retenue, input.otherMonthWithholdingCents)
  const sources: LawSource[] = [art('CGI, art. 182 A ter', CGI_182_A_TER_IDS[tag])]
  if (payment.applicable) sources.push(...payment.sources)
  return {
    applicable: true,
    asOf: input.asOf,
    version: tag,
    sources,
    inScope: r.dansLeChamp,
    atTariff: r.auTarif,
    ratePercent: percent(r.taux),
    withholdingCents: cents(r.retenue),
    final: r.liberatoire,
    nonRefundable: r.nonRemboursable,
    withheld,
    dueDate: withheld && payment.applicable ? payment.dueDate : null,
    byTransfer: payment.applicable && payment.byTransfer,
    form: '2494-BIS-SD',
  }
}

// --- Individual statements of equity gains (CGI ann. III art. 38 septdecies, 41 V bis)

const ANN_38_SEPTDECIES_IDS: Record<Held<Ann38Septdecies.Texte>, string> = { Cgian338septdecies2015_08_06: 'LEGIARTI000030975344' }
const ANN_41_V_BIS_IDS: Record<Held<Ann41VBis.Texte>, string> = { Cgian341vbis2015_08_06: 'LEGIARTI000030975293' }

/** `stockOptions` (art. 80 bis), `freeShares` (art. 80 quaterdecies), `bspce` (art. 163 bis G). */
export type EquityStatementKind = 'stockOptions' | 'freeShares' | 'bspce'

export interface EquityGainStatementInput {
  /** Day of the exercise of the options or BSPCE, or of the final acquisition of the free shares. */
  asOf: string
  kind: EquityStatementKind
  /** Options and free shares: day they were granted (the statement covers grants from 2012-09-28). */
  grantDate?: string
  /** The information is sent in the déclaration sociale nominative (CGI art. 87): no duplicate to the tax office. Default true. */
  inDsn?: boolean
  /** The shares are on a securities account kept by another institution, which owes the 182 A ter withholding. Default false. */
  accountKeptElsewhere?: boolean
  /** Day the shares are sold, if known. */
  saleDate?: string
}

export interface EquityGainStatement {
  /** An individual statement is due to the beneficiary. */
  statementDue: boolean
  /** 1 March of the next year. */
  dueDate: string
  /** A duplicate goes to the tax office by the same day. */
  duplicateToTaxOffice: boolean
  /** A copy goes to the account keeper. */
  copyToAccountKeeper: boolean
  /** By 1 March or at the sale if earlier; null when no copy is due. */
  copyDueDate: string | null
}

/**
 * The individual statement the company gives each beneficiary of stock
 * options, free shares or BSPCE by 1 March of the year after the exercise or
 * the final acquisition (CGI ann. III art. 38 septdecies, I; 41 V bis, for
 * the BSPCE), its duplicate to the tax office when the DSN does not carry the
 * information, and its copy to the institution keeping the securities
 * account. Rule held from 2018-01-01.
 */
export function equityGainStatement(input: EquityGainStatementInput): Dated<EquityGainStatement> {
  const asOf = day(input.asOf)
  const transmitted = input.inDsn ?? true
  const elsewhere = input.accountKeptElsewhere ?? false
  const sale = day(input.saleDate ?? '9999-12-31')
  if (input.kind === 'bspce') {
    const tag = Ann41VBis.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
    if (tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
    const r = Ann41VBis.etatIndividuel({
      dateAppreciationIn: asOf,
      transmisDansLaDeclaration87In: transmitted,
      compteTenuParUnAutreEtablissementIn: elsewhere,
      dateCessionIn: sale,
    })
    return {
      applicable: true, asOf: input.asOf, version: tag,
      sources: [art('CGI, ann. III, art. 41 V bis', ANN_41_V_BIS_IDS[tag])],
      statementDue: r.etatADelivrer,
      dueDate: iso(r.dateLimite),
      duplicateToTaxOffice: r.duplicataAuServiceDesImpots,
      copyToAccountKeeper: r.copieAuTeneurDeCompte,
      copyDueDate: r.copieAuTeneurDeCompte ? iso(r.dateLimiteCopie) : null,
    }
  }
  const tag = Ann38Septdecies.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  if (tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  if (input.grantDate === undefined) throw new RangeError('grantDate is required for stock options and free shares')
  const r = Ann38Septdecies.etatIndividuel({
    dateAppreciationIn: asOf,
    objetIn: (input.kind === 'stockOptions' ? Ann38Septdecies.Objet.OptionsSurTitres : Ann38Septdecies.Objet.ActionsGratuites)(unit),
    dateAttributionIn: day(input.grantDate),
    transmisDansLaDeclaration87In: transmitted,
    compteTenuParUnAutreEtablissementIn: elsewhere,
    dateCessionIn: sale,
  })
  if (!r.applicable) return { applicable: false, asOf: input.asOf }
  return {
    applicable: true, asOf: input.asOf, version: tag,
    sources: [art('CGI, ann. III, art. 38 septdecies', ANN_38_SEPTDECIES_IDS[tag])],
    statementDue: r.etatADelivrer,
    dueDate: iso(r.dateLimite),
    duplicateToTaxOffice: r.duplicataAuServiceDesImpots,
    copyToAccountKeeper: r.copieAuTeneurDeCompte,
    copyDueDate: r.copieAuTeneurDeCompte ? iso(r.dateLimiteCopie) : null,
  }
}

// --- Return n° 2494-SD (CGI art. 182 A, 182 A bis, 182 B, 1671 A) -----------

const FORM_2494_SOURCES: Record<number, LawSource[]> = {
  2026: [{ label: 'Formulaire 2494-SD (cerfa n° 10325*31), 03-2026', url: 'https://www.impots.gouv.fr/sites/default/files/formulaires/2494-sd/2026/2494-sd_5450.pdf' }],
}

/** A line of page 3 of the 2494-SD: a salary, pension or annuity (182 A), its base split by the scale of note 4. */
export interface Form2494SalaryLine {
  /** Column 3: net amount to pay before withholding. */
  amountCents: number
  /** Column 4: base of the withholding. */
  basisCents: number
  /** Columns 6, 7 and 8: the parts of the base taxed at 0 %, 12 % and 20 %. */
  at0Cents: number
  at12Cents: number
  at20Cents: number
  /** Activity or payment in an overseas department: 8 % and 14,4 % (note 5). Default false. */
  overseas?: boolean
}

/** Where a withholding goes on page 4: column 6 (artistic or sports performances) or 7 (other income of CGI 182 B). */
export type Form2494Column = 'artisticOrSports' | 'other'

/** A line of page 4 of the 2494-SD: a payment withheld under CGI 182 A bis or 182 B. */
export interface Form2494Line {
  /** Column 3: gross amount paid. */
  grossCents: number
  /** Column 4: base of the withholding. */
  basisCents: number
  /** Column 5: rate applied, percent (a treaty rate if one applies). */
  ratePercent: number
  /** The withholding made, in column 6 or 7. */
  withholdingCents: number
  column: Form2494Column
}

/**
 * The page 4 line of a payment from the result of nonResidentFeeWithholding
 * (`kind` 'sports' goes to column 6, the others to column 7) or of
 * nonResidentArtistWithholding (`kind` 'artistic', column 6); null when no
 * withholding applies.
 */
export function form2494LineOf(input: { kind: NonResidentFeeKind | 'artistic'; grossCents: number; result: Dated<NonResidentWithholding> }): Form2494Line | null {
  const r = input.result
  if (!r.applicable || !r.inScope || r.withholdingCents === 0) return null
  return {
    grossCents: input.grossCents,
    basisCents: r.basisCents,
    ratePercent: r.ratePercent,
    withholdingCents: r.withholdingCents,
    column: input.kind === 'artistic' || input.kind === 'sports' ? 'artisticOrSports' : 'other',
  }
}

export interface Form2494Input {
  millesime: number
  /** Year and calendar quarter (1 to 4) of the payments. */
  year: number
  quarter: 1 | 2 | 3 | 4
  salaryLines?: Form2494SalaryLine[]
  lines?: Form2494Line[]
  /** Paid by cheque instead of a transfer (note 2, CGI 1738). Default false. */
  paidByCheque?: boolean
}

export interface Form2494Page3Line {
  column3Cents: number
  column4Cents: number
  column6Cents: number
  column7Cents: number
  column8Cents: number
  /** Column 7 × 12 % (8 % overseas), to the nearest euro. */
  column9Cents: number
  /** Column 8 × 20 % (14,4 % overseas), to the nearest euro. */
  column10Cents: number
  /** Column 9 + column 10. */
  column11Cents: number
}

export interface Form2494Page4Line {
  column3Cents: number
  column4Cents: number
  column5Percent: number
  column6Cents: number
  column7Cents: number
}

export interface Form2494 {
  page3: Form2494Page3Line[]
  page4: Form2494Page4Line[]
  /** The TOTAUX lines of pages 3 and 4 (no total of column 5: 0). */
  page3Totals: Form2494Page3Line
  page4Totals: Form2494Page4Line
  /** Page 1: total of column 11 of page 3, of columns 6 and 7 of page 4, and the total to pay. */
  salariesCents: number
  artisticOrSportsCents: number
  otherIncomeCents: number
  totalCents: number
  /** The 15th of the month after the quarter. */
  dueDate: string
  /** 0,2 % of the amount paid by cheque, 60 € at least (note 2); 0 by transfer. */
  chequeSurchargeCents: number
}

const rate = (p: number, name: string): R.Decimal => {
  if (!Number.isFinite(p) || p < 0 || p > 100) throw new RangeError(`${name} must be a percent between 0 and 100, got ${p}`)
  return new R.Decimal(BigInt(Math.round(p * 1_000_000)), 100_000_000n)
}

/**
 * The 2494-SD (millésime 2026), the quarterly return of the withholdings of
 * CGI 182 A, 182 A bis and 182 B: columns 9 to 11 and the totals of page 3,
 * columns 6 and 7 and the totals of page 4, the recapitulation of page 1, the
 * due date and the surcharge of a payment by cheque. Amounts in cents, each
 * rounded to the euro as the form takes them. The withholdings on gains of
 * CGI 182 A ter go on the 2494-BIS-SD, not here.
 */
export function form2494(input: Form2494Input): ForMillesime<Form2494> {
  const sources = FORM_2494_SOURCES[input.millesime]
  if (!sources) return { available: false, millesime: input.millesime }
  if (![1, 2, 3, 4].includes(input.quarter)) throw new RangeError(`quarter must be 1 to 4, got ${input.quarter}`)
  if (!Number.isSafeInteger(input.year) || input.year < 1) throw new RangeError(`year must be a year, got ${input.year}`)
  const r = Ras2494.declaration({
    anneeIn: BigInt(input.year),
    trimestreIn: BigInt(input.quarter),
    lignesPage3In: (input.salaryLines ?? []).map((l, i) => ({
      montant: money(l.amountCents, `salaryLines[${i}].amountCents`),
      base: money(l.basisCents, `salaryLines[${i}].basisCents`),
      fractionA0: money(l.at0Cents, `salaryLines[${i}].at0Cents`),
      fractionA12: money(l.at12Cents, `salaryLines[${i}].at12Cents`),
      fractionA20: money(l.at20Cents, `salaryLines[${i}].at20Cents`),
      outreMer: l.overseas ?? false,
    })),
    lignesPage4In: (input.lines ?? []).map((l, i) => ({
      montantBrut: money(l.grossCents, `lines[${i}].grossCents`),
      base: money(l.basisCents, `lines[${i}].basisCents`),
      taux: rate(l.ratePercent, `lines[${i}].ratePercent`),
      retenue: money(l.withholdingCents, `lines[${i}].withholdingCents`),
      colonne: l.column === 'artisticOrSports' ? Ras2494.ColonneDeLaRetenue.PrestationsArtistiquesOuSportives(unit) : Ras2494.ColonneDeLaRetenue.AutresRevenus(unit),
    })),
    payeParChequeIn: input.paidByCheque ?? false,
  })
  const p3 = (c: Ras2494.ColonnesDeLaPage3): Form2494Page3Line => ({
    column3Cents: cents(c.colonne3),
    column4Cents: cents(c.colonne4),
    column6Cents: cents(c.colonne6),
    column7Cents: cents(c.colonne7),
    column8Cents: cents(c.colonne8),
    column9Cents: cents(c.colonne9),
    column10Cents: cents(c.colonne10),
    column11Cents: cents(c.colonne11),
  })
  const p4 = (c: Ras2494.ColonnesDeLaPage4): Form2494Page4Line => ({
    column3Cents: cents(c.colonne3),
    column4Cents: cents(c.colonne4),
    column5Percent: percent(c.colonne5),
    column6Cents: cents(c.colonne6),
    column7Cents: cents(c.colonne7),
  })
  return {
    available: true,
    millesime: input.millesime,
    sources,
    page3: r.page3.map(p3),
    page4: r.page4.map(p4),
    page3Totals: p3(r.totauxPage3),
    page4Totals: p4(r.totauxPage4),
    salariesCents: cents(r.totalColonne11Page3),
    artisticOrSportsCents: cents(r.totalColonne6Page4),
    otherIncomeCents: cents(r.totalColonne7Page4),
    totalCents: cents(r.totalAPayer),
    dueDate: iso(r.dateLimite),
    chequeSurchargeCents: cents(r.majorationCheque),
  }
}
