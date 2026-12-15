/**
 * Withholding taxes a company owes when it pays a person or a company with
 * no permanent establishment in France: fees, royalties and services used
 * in France (CGI art. 182 B), artistic performances (CGI art. 182 A bis),
 * their payment and return n° 2494-SD and the 8 € monthly threshold (CGI
 * art. 1671 A); and the withholding on dividends and other distributed
 * income paid to a non-resident (CGI art. 119 bis, 2, at the rate of CGI
 * art. 187), returned on the 2777-SD (form2777DueDate, revenus-capitaux.ts).
 *
 * A tax treaty may reduce or set aside these withholdings: the caller
 * applies it (the treaty rate is not in Catala). The payer owes the
 * withholding (CGI art. 1671 A: « opérées par le débiteur des sommes
 * versées »), whether or not it was taken from the payment.
 *
 * Money in integer cents; days as yyyy-mm-dd; `asOf` is the payment date.
 */

import * as R from '@kledg/catala-runtime'
import { art, cents, day, iso, money, type Dated, type LawSource } from './common.js'
import * as Cgi182B from '../generated/Cgi_182_b.js'
import * as Cgi182ABis from '../generated/Cgi_182_a_bis.js'
import * as Cgi1671A from '../generated/Cgi_1671_a.js'
import * as Cgi119Bis from '../generated/Cgi_119_bis.js'
import * as Cgi187 from '../generated/Cgi_187.js'

const unit: R.Unit = null

type Held<T extends { tag: string }> = Exclude<T['tag'], 'AucunTexte'>

const CGI_182_B_IDS: Record<Held<Cgi182B.Texte>, string> = { Cgi182b2022_05_07: 'LEGIARTI000045765660' }
const CGI_182_A_BIS_IDS: Record<Held<Cgi182ABis.Texte>, string> = { Cgi182abis2020_12_31: 'LEGIARTI000042907688' }
const CGI_1671_A_IDS: Record<Held<Cgi1671A.Texte>, string> = {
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
 * withholding for one beneficiary does not exceed 8 €. Rule held from
 * 2022-01-01.
 */
export function nonResidentWithholdingPayment(input: NonResidentWithholdingPaymentInput): Dated<NonResidentWithholdingPayment> {
  const asOf = day(input.asOf)
  const tag = Cgi1671A.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  if (tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Cgi1671A.versement({ dateAppreciationIn: asOf, retenuesDuMoisIn: money(input.monthWithholdingCents ?? 0, 'monthWithholdingCents') })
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
  /** Withheld and paid: false out of scope, and when the month's withholding for the beneficiary does not exceed 8 € (1671 A, from 2022-01-01). */
  withheld: boolean
  /** Last day to pay it and file the 2494-SD, null when nothing is withheld or before 2022-01-01 (1671 A not held). */
  dueDate: string | null
  /** From 2026-02-21, paid by transfer to the Treasury account. */
  byTransfer: boolean
}

function withPayment(
  asOf: string,
  inScope: boolean,
  withholding: R.Money,
  otherCents: number | undefined,
): { payment: Dated<NonResidentWithholdingPayment>; withheld: boolean } {
  const month = cents(withholding) + (otherCents ?? 0)
  const payment = nonResidentWithholdingPayment({ asOf, monthWithholdingCents: month })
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
  const { payment, withheld } = withPayment(input.asOf, r.dansLeChamp, r.retenue, input.otherMonthWithholdingCents)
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
 * Rule held from 2020-12-31 (1671 A from 2022-01-01: no due date before).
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
