/**
 * Impôt sur les sociétés: the contributions of large companies (contribution
 * exceptionnelle, balance of the contribution sociale), the research and
 * innovation credit and its claim, the taxation on cessation, the statement
 * and register of deferred gains and the fine for missing statements; the
 * transfer pricing return 2257-SD and documentation and its fine, the CFC
 * rule of CGI art. 209 B and the declaration of overseas investments.
 */

import * as R from '@kledg/catala-runtime'
import { art, cents, day, iso, money, type Dated, type LawSource } from '../commun/common.js'
import { percentOf } from '../commun/decimals.js'
import * as Cege from '../../generated/Loi_2025_127_48.js'
import * as Csb from '../../generated/Cgi_1668_d.js'
import * as Cir from '../../generated/Cgi_244_quater_b.js'
import * as Family from '../../generated/Cgi_244_quater_f.js'
import * as CirUse from '../../generated/Cgi_199_ter_b.js'
import * as Cess from '../../generated/Cgi_201.js'
import * as Is221 from '../../generated/Cgi_221.js'
import * as Deferred from '../../generated/Cgi_54_septies.js'
import * as Fine from '../../generated/Cgi_1763.js'
import * as Tp2257 from '../../generated/Cgi_223_quinquies_b.js'
import * as TpDoc from '../../generated/Lpf_l13_aa.js'
import * as TpDocNcst from '../../generated/Lpf_l13_ab.js'
import * as TpFine from '../../generated/Cgi_1735_ter.js'
import * as Cfc from '../../generated/Cgi_209_b.js'
import * as CfcReturn from '../../generated/Cgian2_102_z.js'
import * as Overseas from '../../generated/Cgi_242_sexies.js'

type Version<T extends { tag: string }> = Exclude<T['tag'], 'AucunTexte'>

const ROUNDING = art('CGI, art. 1657, 1', 'LEGIARTI000051219510')
const BALANCE_DATE = art('CGI, art. 1668, 2', 'LEGIARTI000033836779')

/** A whole number, 0 allowed. */
function whole(n: number, name: string): R.Integer {
  if (!Number.isSafeInteger(n) || n < 0) throw new RangeError(`${name} must be a whole number, 0 or more, got ${n}`)
  return BigInt(n)
}

/** A number as a Catala decimal, to the thousandth. */
function decimal(n: number, name: string): R.Decimal {
  if (!Number.isFinite(n) || n < 0) throw new RangeError(`${name} must be a number, 0 or more, got ${n}`)
  return new R.Decimal(BigInt(Math.round(n * 1000)), 1000n)
}

// ---------------------------------------------------------------- Contribution exceptionnelle (loi n° 2025-127, art. 48)

const CEGE_SOURCES: Record<Version<Cege.Texte>, LawSource[]> = {
  Loi202512748_2025_02_16: [art('Loi n° 2025-127 du 14 février 2025, art. 48 (version 2025)', 'LEGIARTI000051173173'), ROUNDING, BALANCE_DATE],
  Loi202512748_2026_02_21: [art('Loi n° 2025-127 du 14 février 2025, art. 48', 'LEGIARTI000053542882'), ROUNDING, BALANCE_DATE],
}

export interface ExceptionalContributionInput {
  /** Closing day of the exercice. */
  asOf: string
  /** Exercices closed on or after 31 December 2025 before this one: 0 for the first, 1 for the second. */
  earlierClosings: number
  /** Chiffre d'affaires réalisé en France of the exercice and of the previous one, brought to twelve months (exceptionalContributionTurnover); the sum of the group for a parent company. */
  turnoverCents: number
  previousTurnoverCents: number
  /** IS at the rates of CGI art. 219 of the exercice and of the previous one, before reductions, credits and claims. */
  taxCents: number
  previousTaxCents: number
}

export interface ExceptionalContribution {
  /** The contribution is due for this exercice: the first closed on or after 31 December 2025, or the second from the version of 2026. */
  concerned: boolean
  secondExercice: boolean
  /** Turnover reaches the threshold: 1 Md€ for the exercice or the previous one; 1,5 Md€ for the second exercice, on its own. */
  liable: boolean
  /** Rate in percent, smoothed and rounded to two decimals (9.27). */
  ratePercent: number
  /** Average IS of the two exercices, rounded to the euro. */
  baseCents: number
  /** Contribution, rounded to the euro; 0 when not liable. */
  contributionCents: number
}

/**
 * Contribution exceptionnelle sur les bénéfices des grandes entreprises (loi
 * n° 2025-127 du 14 février 2025, art. 48, I to IV, as extended by loi n°
 * 2026-103, art. 12): whether it is due, the rate (20,6 % or 41,2 %, smoothed
 * between 1 and 1,1, 1,5 and 1,6, 3 and 3,1 Md€) and the amount on the
 * average IS of the two exercices. Not deductible, no credit set off (V, VI).
 * No rule before 16 February 2025.
 */
export function exceptionalContribution(input: ExceptionalContributionInput): Dated<ExceptionalContribution> {
  const asOf = day(input.asOf)
  const r = Cege.contributionExceptionnelle({
    dateAppreciationIn: asOf,
    exercicesClosAuparavantIn: whole(input.earlierClosings, 'earlierClosings'),
    chiffreAffairesIn: money(input.turnoverCents, 'turnoverCents'),
    chiffreAffairesPrecedentIn: money(input.previousTurnoverCents, 'previousTurnoverCents'),
    impotIn: money(input.taxCents, 'taxCents'),
    impotPrecedentIn: money(input.previousTaxCents, 'previousTaxCents'),
  })
  const { texte } = Cege.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte' || !r.applicable) return { applicable: false, asOf: input.asOf }
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: CEGE_SOURCES[texte.tag],
    concerned: r.exerciceConcerne,
    secondExercice: r.secondExercice,
    liable: r.redevable,
    ratePercent: percentOf(r.taux),
    baseCents: cents(r.assiette),
    contributionCents: cents(r.contribution),
  }
}

export interface ExceptionalContributionPaymentInput {
  /** Closing day of the exercice. */
  asOf: string
  /** Contribution estimated for the exercice, base of the advance payment. */
  estimatedCents: number
  /** Contribution due (exceptionalContribution). */
  dueCents: number
  /** Advance payment made. */
  paidCents: number
  /** The estimate comes from the compte de résultat prévisionnel revised within four months of the second half-year (code de commerce, art. L. 232-2). */
  fromForecastAccounts?: boolean
}

export interface ExceptionalContributionPayment {
  /** 98 % of the estimate, paid with the last IS instalment (corporateTaxInstalmentDates). */
  advancePaymentCents: number
  /** Balance day: that of the IS balance (CGI art. 1668, 2). */
  balanceDue: string
  balanceCents: number
  /** Advance payment above the contribution due, refunded within thirty days of the balance day. */
  refundCents: number
  refundBy: string
  /** 98 % of the contribution due less 98 % of the estimate. */
  shortfallCents: number
  /** Interest (CGI art. 1727) and surcharge (art. 1731) apply to the shortfall: above 20 % of the contribution and 1,2 M€, and not from forecast accounts. */
  lateInterestAndSurcharge: boolean
}

/** Advance payment, balance and refund of the contribution exceptionnelle (loi n° 2025-127, art. 48, VIII). */
export function exceptionalContributionPayment(input: ExceptionalContributionPaymentInput): Dated<ExceptionalContributionPayment> {
  const asOf = day(input.asOf)
  const { texte } = Cege.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Cege.versementAnticipe({
    dateAppreciationIn: asOf,
    contributionEstimeeIn: money(input.estimatedCents, 'estimatedCents'),
    contributionDueIn: money(input.dueCents, 'dueCents'),
    versementPayeIn: money(input.paidCents, 'paidCents'),
    estimationParComptePrevisionnelIn: input.fromForecastAccounts ?? false,
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: CEGE_SOURCES[texte.tag],
    advancePaymentCents: cents(r.versementAnticipe),
    balanceDue: iso(r.dateLimiteSolde),
    balanceCents: cents(r.solde),
    refundCents: cents(r.excedentRestitue),
    refundBy: iso(r.dateLimiteRestitution),
    shortfallCents: cents(r.insuffisance),
    lateInterestAndSurcharge: r.interetEtMajoration,
  }
}

// ---------------------------------------------------------------- Contribution sociale: balance (CGI art. 1668 D, I)

const CSB_SOURCES: Record<Version<Csb.Texte>, LawSource[]> = {
  Cgi1668d2010_05_01: [art('CGI, art. 1668 D, I', 'LEGIARTI000022178453'), BALANCE_DATE],
}

/**
 * Balance of the contribution sociale sur l'IS (CGI art. 235 ter ZC), paid
 * with the IS balance (CGI art. 1668 D, I, second paragraph; art. 1668, 2:
 * the 15th of the fourth month after the closing): the contribution less the
 * advance payments made. The excess of advance payments is returned without
 * a date (the text gives none). No rule before 1 May 2010.
 */
export function socialContributionBalance(input: { asOf: string; contributionCents: number; instalmentsPaidCents: number }): Dated<{ dueDate: string; balanceCents: number; excessCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = Csb.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Csb.soldeDeLaContribution({
    dateAppreciationIn: asOf,
    contributionIn: money(input.contributionCents, 'contributionCents'),
    versementsAnticipesPayesIn: money(input.instalmentsPaidCents, 'instalmentsPaidCents'),
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: CSB_SOURCES[texte.tag],
    dueDate: iso(r.dateLimite),
    balanceCents: cents(r.solde),
    excessCents: cents(r.excedent),
  }
}

// ---------------------------------------------------------------- Crédit d'impôt recherche et innovation (CGI art. 244 quater B)

const CIR_SOURCES: Record<Version<Cir.Texte>, LawSource[]> = {
  Cgi244quaterb2023_01_01: [art('CGI, art. 244 quater B (version 2023-2025)', 'LEGIARTI000046868633')],
  Cgi244quaterb2025_02_16: [art('CGI, art. 244 quater B (version 2025)', 'LEGIARTI000051215816')],
  Cgi244quaterb2026_01_01: [art('CGI, art. 244 quater B', 'LEGIARTI000053544409')],
}

/** Size in the sense of annex I of regulation (EU) No 651/2014: micro and small companies are `small`. */
export type ResearchCompanySize = 'small' | 'medium' | 'other'

const SIZES: Record<ResearchCompanySize, Cir.TailleEntreprise> = {
  small: Cir.TailleEntreprise.PetiteEntreprise(null),
  medium: Cir.TailleEntreprise.MoyenneEntreprise(null),
  other: Cir.TailleEntreprise.AutreEntreprise(null),
}

export interface ResearchTaxCreditInput {
  /** Closing day of the exercice in which the expenses are incurred. */
  asOf: string
  size: ResearchCompanySize
  /** a, a bis: depreciation of the assets assigned to research. */
  depreciationCents?: number
  /** b: staff costs of the researchers and research technicians, young doctors excepted. */
  staffCents?: number
  /** b: staff costs of PhD holders in the first 24 months of their first permanent hiring (research headcount not down). */
  youngDoctorsCents?: number
  /** b bis: extra pay and fair price of employee inventors. */
  inventorsCents?: number
  /** d bis: operations entrusted to approved bodies or experts, without and with a dependence link (CGI art. 39, 12). */
  entrustedCents?: number
  entrustedLinkedCents?: number
  /** e, e bis, f (version of 2023 only): patents and plant variety certificates. */
  patentsCents?: number
  /** j (version of 2023 only): technology watch. */
  technologyWatchCents?: number
  /** g: pay of employees at standardisation meetings, and days of attendance of the head or corporate officers. */
  standardisationPayCents?: number
  standardisationDays?: number
  /** h, i: new collections of the textile, clothing and leather industry. */
  collectionsCents?: number
  /** k, 1° to 6°: innovation expenses of micro, small and medium companies. */
  innovationCents?: number
  /** III: public grants received for the research and for the innovation, and refundable grants paid back in the year. */
  researchGrantsCents?: number
  innovationGrantsCents?: number
  grantsRepaidCents?: number
  /** III, a and b: consulting fees for obtaining the credit, in proportion to the credit, and the others. */
  proportionalFeesCents?: number
  otherFeesCents?: number
  /** Part of the research base incurred in an overseas département, and of the innovation base overseas and in Corsica. */
  researchOverseasCents?: number
  innovationOverseasCents?: number
  innovationCorsicaCents?: number
}

export interface ResearchTaxCredit {
  /** c: operating costs, a flat 75 % of depreciation and 40 % (43 % before 2025) of staff costs. */
  operatingCents: number
  /** g: half of the standardisation pay, its 30 % flat costs and 450 € a day. */
  standardisationCents: number
  /** a to j, entrusted operations excepted. */
  otherResearchCents: number
  /** d bis, d ter: entrusted operations within three times the other expenses, 2 M€ for linked bodies, 10 M€ in all. */
  entrustedRetainedCents: number
  researchExpensesCents: number
  /** k, within 400 000 € a year; 0 for a large company or after the end date of the version. */
  innovationRetainedCents: number
  /** III: consulting fees taken off the bases. */
  feesDeductedCents: number
  researchBaseCents: number
  innovationBaseCents: number
  /** 30 % up to 100 M€ (50 % overseas), 5 % above. */
  researchCreditCents: number
  /** 20 % (30 % before 2025), 60 % overseas, 35 % or 40 % in Corsica. */
  innovationCreditCents: number
  creditCents: number
  /** III bis: statement of the research works (above 100 M€ of expenses), or of the PhD holders (10 to 100 M€). */
  detailedStatement: boolean
  doctorsStatement: boolean
}

/**
 * Crédit d'impôt recherche and crédit d'impôt innovation (CGI art. 244
 * quater B, I to III bis): the research base (a to j of II), the innovation
 * base of micro, small and medium companies (k, within 400 000 €), less
 * grants and consulting fees, and the credit. The caller gives each
 * category as II retains it. Set off and refund: researchCreditImputation,
 * researchCreditClaimUse, researchCreditClaimRefund. No rule before 1
 * January 2023.
 */
export function researchTaxCredit(input: ResearchTaxCreditInput): Dated<ResearchTaxCredit> {
  const asOf = day(input.asOf)
  const { texte } = Cir.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const m = (v: number | undefined, name: string) => money(v ?? 0, name)
  const r = Cir.creditImpotRecherche({
    dateAppreciationIn: asOf,
    tailleIn: SIZES[input.size],
    amortissementsIn: m(input.depreciationCents, 'depreciationCents'),
    depensesDePersonnelIn: m(input.staffCents, 'staffCents'),
    depensesJeunesDocteursIn: m(input.youngDoctorsCents, 'youngDoctorsCents'),
    remunerationsInventeursIn: m(input.inventorsCents, 'inventorsCents'),
    operationsConfieesNonLieesIn: m(input.entrustedCents, 'entrustedCents'),
    operationsConfieesLieesIn: m(input.entrustedLinkedCents, 'entrustedLinkedCents'),
    fraisDeBrevetsIn: m(input.patentsCents, 'patentsCents'),
    veilleTechnologiqueIn: m(input.technologyWatchCents, 'technologyWatchCents'),
    salairesNormalisationIn: m(input.standardisationPayCents, 'standardisationPayCents'),
    joursNormalisationIn: whole(input.standardisationDays ?? 0, 'standardisationDays'),
    depensesCollectionsIn: m(input.collectionsCents, 'collectionsCents'),
    depensesInnovationIn: m(input.innovationCents, 'innovationCents'),
    subventionsRechercheIn: m(input.researchGrantsCents, 'researchGrantsCents'),
    subventionsInnovationIn: m(input.innovationGrantsCents, 'innovationGrantsCents'),
    subventionsRembourseesIn: m(input.grantsRepaidCents, 'grantsRepaidCents'),
    honorairesProportionnelsIn: m(input.proportionalFeesCents, 'proportionalFeesCents'),
    honorairesAutresIn: m(input.otherFeesCents, 'otherFeesCents'),
    rechercheOutreMerIn: m(input.researchOverseasCents, 'researchOverseasCents'),
    innovationOutreMerIn: m(input.innovationOverseasCents, 'innovationOverseasCents'),
    innovationCorseIn: m(input.innovationCorsicaCents, 'innovationCorsicaCents'),
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: CIR_SOURCES[texte.tag],
    operatingCents: cents(r.depensesDeFonctionnement),
    standardisationCents: cents(r.depensesNormalisation),
    otherResearchCents: cents(r.autresDepensesDeRecherche),
    entrustedRetainedCents: cents(r.operationsConfieesRetenues),
    researchExpensesCents: cents(r.depensesDeRecherche),
    innovationRetainedCents: cents(r.depensesInnovationRetenues),
    feesDeductedCents: cents(r.deductionHonoraires),
    researchBaseCents: cents(r.baseRecherche),
    innovationBaseCents: cents(r.baseInnovation),
    researchCreditCents: cents(r.creditRecherche),
    innovationCreditCents: cents(r.creditInnovation),
    creditCents: cents(r.credit),
    detailedStatement: r.etatDetaille,
    doctorsStatement: r.etatDocteurs,
  }
}

// ---------------------------------------------------------------- Crédit d'impôt famille (CGI art. 244 quater F)

const FAMILY_SOURCES: Record<Version<Family.Texte>, LawSource[]> = {
  Cgi244quaterf2009_01_01: [art('CGI, art. 244 quater F (version 2009-2023)', 'LEGIARTI000020058684')],
  Cgi244quaterf2023_12_20: [art('CGI, art. 244 quater F', 'LEGIARTI000048590114')],
}

export interface FamilyTaxCreditInput {
  /** Closing day of the exercice (calendar year of the expenses). */
  asOf: string
  /** I, 1: creation and running of establishments caring for the employees' children under three (50 %). */
  childcareCents?: number
  /** I, 2: financial aid of the company for services to persons (C. trav. art. L7233-4 and L7233-5) (25 %). */
  personalServicesAidCents?: number
  /** I, 3, a to d: training, pay during family leave, exceptional childcare costs (10 %). */
  trainingAndLeaveCents?: number
  /** II: public grants received for the expenses of each base, deducted from it (not below zero). */
  childcareGrantsCents?: number
  personalServicesGrantsCents?: number
  trainingAndLeaveGrantsCents?: number
  /** Shares of partnerships (sociétés de personnes) in the credit, counted in the 500 000 € ceiling. */
  partnershipSharesCents?: number
}

export interface FamilyTaxCredit {
  childcareRatePercent: number
  personalServicesRatePercent: number
  trainingAndLeaveRatePercent: number
  ceilingCents: number
  creditBeforeCeilingCents: number
  creditCents: number
}

/**
 * Crédit d'impôt famille: 50 % of the childcare establishment expenses, 25 %
 * of the aid for services to persons, 10 % of the training and family leave
 * expenses, each net of the grants received for it, within 500 000 € per
 * company (shares of partnerships included) (CGI art. 244 quater F). The
 * credit is in cents; the rounding, eligibility and use are the caller's.
 */
export function familyTaxCredit(input: FamilyTaxCreditInput): Dated<FamilyTaxCredit> {
  const asOf = day(input.asOf)
  const { texte } = Family.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const m = (v: number | undefined, name: string) => money(v ?? 0, name)
  const r = Family.creditImpotFamille({
    dateAppreciationIn: asOf,
    depensesEtablissementsIn: m(input.childcareCents, 'childcareCents'),
    depensesAideFinanciereIn: m(input.personalServicesAidCents, 'personalServicesAidCents'),
    depensesFormationEtCongesIn: m(input.trainingAndLeaveCents, 'trainingAndLeaveCents'),
    subventionsEtablissementsIn: m(input.childcareGrantsCents, 'childcareGrantsCents'),
    subventionsAideFinanciereIn: m(input.personalServicesGrantsCents, 'personalServicesGrantsCents'),
    subventionsFormationEtCongesIn: m(input.trainingAndLeaveGrantsCents, 'trainingAndLeaveGrantsCents'),
    quotePartSocietesDePersonnesIn: m(input.partnershipSharesCents, 'partnershipSharesCents'),
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: FAMILY_SOURCES[texte.tag],
    childcareRatePercent: percentOf(r.tauxEtablissements),
    personalServicesRatePercent: percentOf(r.tauxAideFinanciere),
    trainingAndLeaveRatePercent: percentOf(r.tauxFormationEtConges),
    ceilingCents: cents(r.plafond),
    creditBeforeCeilingCents: cents(r.creditAvantPlafond),
    creditCents: cents(r.credit),
  }
}

// ---------------------------------------------------------------- Research credit: set off, claim, refund (CGI art. 199 ter B, through art. 220 B)

const CIR_USE_SOURCES: Record<Version<CirUse.Texte>, LawSource[]> = {
  Cgi199terb2019_01_01: [art('CGI, art. 199 ter B', 'LEGIARTI000037988080'), art('CGI, art. 220 B', 'LEGIARTI000006303545')],
}

function cirUseVersion(asOf: R.CDate) {
  return CirUse.texteApplicable({ dateAppreciationIn: asOf }).texte
}

/** Research credit set off against the tax of the exercice of the expenses; the excess becomes a claim on the State (CGI art. 199 ter B, I, first paragraph). */
export function researchCreditImputation(input: { asOf: string; creditCents: number; taxDueCents: number }): Dated<{ imputedCents: number; taxLeftCents: number; claimCents: number }> {
  const asOf = day(input.asOf)
  const texte = cirUseVersion(asOf)
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = CirUse.imputationDuCredit({
    dateAppreciationIn: asOf,
    creditIn: money(input.creditCents, 'creditCents'),
    impotDuIn: money(input.taxDueCents, 'taxDueCents'),
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: CIR_USE_SOURCES[texte.tag],
    imputedCents: cents(r.creditImpute),
    taxLeftCents: cents(r.impotRestant),
    claimCents: cents(r.creance),
  }
}

/** Part of the research credit claim that pays the tax of an exercice closed in the three calendar years after the year of the claim (CGI art. 199 ter B, I). `asOf`: closing day of the exercice of the claim. */
export function researchCreditClaimUse(input: { asOf: string; availableCents: number; exerciceClosing: string; taxDueCents: number }): Dated<{ firstClosing: string; lastClosing: string; usable: boolean; usedCents: number; remainingCents: number }> {
  const asOf = day(input.asOf)
  const texte = cirUseVersion(asOf)
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = CirUse.utilisationDeLaCreance({
    dateAppreciationIn: asOf,
    creanceDisponibleIn: money(input.availableCents, 'availableCents'),
    dateClotureExerciceIn: day(input.exerciceClosing),
    impotDuIn: money(input.taxDueCents, 'taxDueCents'),
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: CIR_USE_SOURCES[texte.tag],
    firstClosing: iso(r.premiereCloture),
    lastClosing: iso(r.derniereCloture),
    usable: r.utilisable,
    usedCents: cents(r.creanceUtilisee),
    remainingCents: cents(r.creanceRestante),
  }
}

/** Ground for an immediate refund of the research credit claim (CGI art. 199 ter B, II). */
export type ImmediateRefund =
  | { kind: 'new-company'; createdOn: string }
  | { kind: 'procedure'; openedOn: string }
  | { kind: 'young-innovative-company' }
  | { kind: 'sme' }

function refundGround(g: ImmediateRefund | undefined): CirUse.MotifDeRemboursementImmediat {
  const M = CirUse.MotifDeRemboursementImmediat
  if (!g) return M.AucunMotif(null)
  switch (g.kind) {
    case 'new-company': return M.EntrepriseNouvelle(day(g.createdOn))
    case 'procedure': return M.ProcedureCollective(day(g.openedOn))
    case 'young-innovative-company': return M.JeuneEntrepriseInnovante(null)
    case 'sme': return M.PetiteOuMoyenneEntreprise(null)
  }
}

/**
 * Refund of the unused research credit claim (CGI art. 199 ter B, I and II):
 * after the three years following the year of the claim, or at once for the
 * companies of II (new companies for the year of creation and the four
 * following, collective procedures from the opening decision, young
 * innovative companies, micro, small and medium companies). The caller
 * vouches for the conditions of the ground.
 */
export function researchCreditClaimRefund(input: { asOf: string; unusedCents: number; requestOn: string; immediate?: ImmediateRefund }): Dated<{ term: string; refundableAtTerm: boolean; refundableNow: boolean; refundableCents: number }> {
  const asOf = day(input.asOf)
  const texte = cirUseVersion(asOf)
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = CirUse.remboursementDeLaCreance({
    dateAppreciationIn: asOf,
    creanceNonUtiliseeIn: money(input.unusedCents, 'unusedCents'),
    dateDemandeIn: day(input.requestOn),
    motifIn: refundGround(input.immediate),
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: CIR_USE_SOURCES[texte.tag],
    term: iso(r.dateTerme),
    refundableAtTerm: r.remboursableAuTerme,
    refundableNow: r.remboursableImmediatement,
    refundableCents: cents(r.montantRemboursable),
  }
}

// ---------------------------------------------------------------- Cessation (CGI art. 201 and 221)

const CESS_SOURCES: Record<Version<Cess.Texte>, LawSource[]> = {
  Cgi201_2019_05_24: [art('CGI, art. 201', 'LEGIARTI000038584307')],
}

/** The event that starts the deadlines of CGI art. 201, 1, with its day. */
export type CessationEvent =
  | { kind: 'business-sale'; publishedOn: string }
  | { kind: 'other-sale'; takenOverOn: string }
  | { kind: 'closure'; closedOn: string }
  | { kind: 'death'; diedOn: string }

function cessationEvent(e: CessationEvent): { asOf: string; event: Cess.Evenement } {
  const E = Cess.Evenement
  switch (e.kind) {
    case 'business-sale': return { asOf: e.publishedOn, event: E.VenteDeFondsDeCommerce(day(e.publishedOn)) }
    case 'other-sale': return { asOf: e.takenOverOn, event: E.CessionDAutreEntreprise(day(e.takenOverOn)) }
    case 'closure': return { asOf: e.closedOn, event: E.CessationDEntreprise(day(e.closedOn)) }
    case 'death': return { asOf: e.diedOn, event: E.DecesDeLExploitant(day(e.diedOn)) }
  }
}

/**
 * Deadlines on a sale, cessation or death (CGI art. 201, 1, 3, 3 bis and 4):
 * notice to the administration within 45 days, return of the profit within
 * 60 days of the publication of the sale of a fonds de commerce, of the
 * taking over, or of the final closure; information of the heirs within six
 * months of a death. No rule before 24 May 2019.
 */
export function cessationDeadlines(input: { event: CessationEvent }): Dated<{ startsOn: string; noticeBy: string; returnBy: string; heirsBy: string }> {
  const { asOf, event } = cessationEvent(input.event)
  const r = Cess.delaisDeCessation({ dateAppreciationIn: day(asOf), evenementIn: event })
  const texte = Cess.texteApplicable({ dateAppreciationIn: day(asOf) }).texte
  if (texte.tag === 'AucunTexte' || !r.applicable) return { applicable: false, asOf }
  return {
    applicable: true,
    asOf,
    version: texte.tag,
    sources: CESS_SOURCES[texte.tag],
    startsOn: iso(r.pointDeDepart),
    noticeBy: iso(r.dateLimiteAvis),
    returnBy: iso(r.dateLimiteDeclaration),
    heirsBy: iso(r.dateLimiteAyantsDroit),
  }
}

const IS221_SOURCES: Record<Version<Is221.Texte>, LawSource[]> = {
  Cgi221_2020_01_01: [art('CGI, art. 221 (version 2020-2025)', 'LEGIARTI000041468005'), CESS_SOURCES.Cgi201_2019_05_24[0]],
  Cgi221_2025_06_19: [art('CGI, art. 221', 'LEGIARTI000051765018'), CESS_SOURCES.Cgi201_2019_05_24[0]],
}

/** The events of CGI art. 221, 2 to 5. */
export type CessationTaxEvent =
  | 'dissolution'
  | 'transformation-new-legal-person'
  | 'contribution-to-company'
  | 'merger'
  | 'transfer-outside-eu'
  | 'leaves-normal-rate'
  | 'transfer-within-eu'
  | 'object-of-article-1655-ter'
  | 'transformation-into-gie'
  | 'transformation-into-sicav'
  | 'transfer-decided-under-l225-97'
  | 'change-of-object-or-activity'

const TAX_EVENTS: Record<CessationTaxEvent, Is221.Evenement> = {
  dissolution: Is221.Evenement.Dissolution(null),
  'transformation-new-legal-person': Is221.Evenement.TransformationEnPersonneMoraleNouvelle(null),
  'contribution-to-company': Is221.Evenement.ApportEnSociete(null),
  merger: Is221.Evenement.Fusion(null),
  'transfer-outside-eu': Is221.Evenement.TransfertHorsUnion(null),
  'leaves-normal-rate': Is221.Evenement.SortieDuTauxNormal(null),
  'transfer-within-eu': Is221.Evenement.TransfertDansLUnion(null),
  'object-of-article-1655-ter': Is221.Evenement.ObjetDeLArticle1655Ter(null),
  'transformation-into-gie': Is221.Evenement.TransformationEnGroupementDInteretEconomique(null),
  'transformation-into-sicav': Is221.Evenement.TransformationEnSicav(null),
  'transfer-decided-under-l225-97': Is221.Evenement.TransfertDecideSelonL225_97(null),
  'change-of-object-or-activity': Is221.Evenement.ChangementDObjetOuDActivite(null),
}

export interface CessationTaxation {
  /** IS established as on a cessation (CGI art. 201, 1 and 3). */
  cessation: boolean
  /** Return of the profit within 60 days of the event. */
  returnBy: string
  /** Transfer within the EU or EEA: the IS on the gains is paid within two months, at once or by fifths. */
  paidWithinTwoMonths: boolean
  payBy: string
  firstPaymentCents: number
  /** Each of the next yearly fractions, paid by the anniversaries of the first payment; the last one takes the rounding. */
  yearlyFractionCents: number
  lastFractionCents: number
  /** Yearly fractions after the first payment: 4 when paid by fifths, else 0. */
  fractions: number
}

/**
 * Taxation on cessation (CGI art. 221, 2 to 5): whether an event (dissolution,
 * transformation creating a new legal person, contribution, merger, transfer
 * outside the EU or EEA...) makes the IS established as on a cessation, with
 * the return due within sixty days (art. 201); for a transfer within the EU
 * or EEA, the payment of the IS on the gains within two months, or by fifths
 * on request. `asOf`: the day the event became final. No rule before 1
 * January 2020.
 */
export function cessationTaxation(input: { asOf: string; event: CessationTaxEvent; gainsTaxCents?: number; payByFifths?: boolean }): Dated<CessationTaxation> {
  const asOf = day(input.asOf)
  const { texte } = Is221.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Is221.impositionImmediate({
    dateAppreciationIn: asOf,
    evenementIn: TAX_EVENTS[input.event],
    impotSurLesPlusValuesIn: money(input.gainsTaxCents ?? 0, 'gainsTaxCents'),
    paiementFractionneIn: input.payByFifths ?? false,
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: IS221_SOURCES[texte.tag],
    cessation: r.cessation,
    returnBy: iso(r.dateLimiteDeclaration),
    paidWithinTwoMonths: r.paiementDansLesDeuxMois,
    payBy: iso(r.dateLimitePaiement),
    firstPaymentCents: cents(r.premierPaiement),
    yearlyFractionCents: cents(r.fractionAnnuelle),
    lastFractionCents: cents(r.derniereFraction),
    fractions: Number(r.nombreDeFractions),
  }
}

export interface ActivityFigures {
  turnoverCents: number
  /** Average headcount. */
  headcount: number
  /** Gross amount of the fixed assets. */
  grossFixedAssetsCents: number
}

/**
 * Change of real activity (CGI art. 221, 5, b): an added activity raising, or
 * an activity given up or transferred lowering, by more than 50 % the
 * turnover, or both the average headcount and the gross fixed assets, of the
 * exercice of the event or the next against the exercice before it. The
 * agrément of c is not computed.
 */
export function activityChange(input: { asOf: string; operation: 'added' | 'given-up'; before: ActivityFigures; after: ActivityFigures }): Dated<{ turnoverTest: boolean; headcountAndAssetsTest: boolean; change: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = Is221.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Is221.changementDActiviteReelle({
    dateAppreciationIn: asOf,
    operationIn: input.operation === 'added' ? Is221.Operation.AdjonctionDActivite(null) : Is221.Operation.AbandonOuTransfertDActivite(null),
    chiffreAffairesAvantIn: money(input.before.turnoverCents, 'before.turnoverCents'),
    effectifAvantIn: decimal(input.before.headcount, 'before.headcount'),
    actifImmobiliseBrutAvantIn: money(input.before.grossFixedAssetsCents, 'before.grossFixedAssetsCents'),
    chiffreAffairesApresIn: money(input.after.turnoverCents, 'after.turnoverCents'),
    effectifApresIn: decimal(input.after.headcount, 'after.headcount'),
    actifImmobiliseBrutApresIn: money(input.after.grossFixedAssetsCents, 'after.grossFixedAssetsCents'),
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: IS221_SOURCES[texte.tag],
    turnoverTest: r.critereChiffreAffaires,
    headcountAndAssetsTest: r.critereEffectifEtActif,
    change: r.changement,
  }
}

// ---------------------------------------------------------------- Deferred gains (CGI art. 54 septies) and fine (art. 1763, I)

const DEFERRED_SOURCES: Record<Version<Deferred.Texte>, LawSource[]> = {
  Cgi54septies2022_01_01: [art('CGI, art. 54 septies', 'LEGIARTI000044989165')],
}

/**
 * Statement of the gains in deferral (CGI art. 54 septies, I), filed with the
 * return of each exercice while the company is under one of the regimes it
 * lists (CGI art. 38, 5 bis, 5 ter, 7 to 7 ter; 38 septies; 208 C, II bis;
 * 151 octies, 151 octies A, 151 octies B, 210 A, 210 B, 210 D, 238 quater
 * K), and the register of the deferred gains on non-depreciable assets (II),
 * kept until the end of the third year after the last asset left. `asOf`:
 * closing day of the exercice. No rule before 1 January 2022.
 */
export function deferredGainsStatements(input: { asOf: string; deferralRegime: boolean; deferredGainsOnNonDepreciableAssets: boolean; lastAssetLeftOn?: string }): Dated<{ statementRequired: boolean; registerRequired: boolean; keepRegisterUntil: string | null }> {
  const asOf = day(input.asOf)
  const { texte } = Deferred.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const s = Deferred.etatDeSuivi({ dateAppreciationIn: asOf, placeeSousUnRegimeDuIIn: input.deferralRegime })
  const g = Deferred.registre({
    dateAppreciationIn: asOf,
    plusValuesReporteesIn: input.deferredGainsOnNonDepreciableAssets,
    biensIn: input.lastAssetLeftOn ? Deferred.BiensPortesAuRegistre.DernierBienSorti(day(input.lastAssetLeftOn)) : Deferred.BiensPortesAuRegistre.BiensALActif(null),
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: DEFERRED_SOURCES[texte.tag],
    statementRequired: s.etatAJoindre,
    registerRequired: g.registreATenir,
    keepRegisterUntil: g.finDeConservationConnue ? iso(g.finDeConservation) : null,
  }
}

const FINE_SOURCES: Record<Version<Fine.Texte>, LawSource[]> = {
  Cgi1763_2022_01_01: [art('CGI, art. 1763 (version 2022-2025)', 'LEGIARTI000044988292')],
  Cgi1763_2025_02_16: [art('CGI, art. 1763 (version 2025-2026)', 'LEGIARTI000051213468')],
  Cgi1763_2026_02_21: [art('CGI, art. 1763', 'LEGIARTI000053543089')],
}

/** The documents of CGI art. 1763, I, by their letter. */
export type StatementFineDocument =
  | 'provisions-table'
  | 'expenses-statement'
  | 'statement-223-q'
  | 'register-54-septies'
  | 'deferral-statement'
  | 'statement-219-a-ter'
  | 'statement-219-a-septies'
  | 'statement-221'
  | 'statement-151-septies-a'
  | 'statement-238-bis-jb'
  | 'statements-151-octies-d'
  | 'statements-210-e-bis'

const DOCUMENTS: Record<StatementFineDocument, Fine.Document> = {
  'provisions-table': Fine.Document.TableauDesProvisions(null),
  'expenses-statement': Fine.Document.ReleveDesDepenses(null),
  'statement-223-q': Fine.Document.Etat223Q(null),
  'register-54-septies': Fine.Document.Registre54Septies(null),
  'deferral-statement': Fine.Document.EtatDeSuivi(null),
  'statement-219-a-ter': Fine.Document.Etat219ATer(null),
  'statement-219-a-septies': Fine.Document.Etat219ASepties(null),
  'statement-221': Fine.Document.Etat221(null),
  'statement-151-septies-a': Fine.Document.Etat151SeptiesA(null),
  'statement-238-bis-jb': Fine.Document.Etat238BisJB(null),
  'statements-151-octies-d': Fine.Document.Etats151OctiesD(null),
  'statements-210-e-bis': Fine.Document.Etats210EBis(null),
}

/**
 * Fine for a document of CGI art. 1763, I not filed, inexact or incomplete
 * (the statement and register of art. 54 septies among them): 5 % of the
 * sums omitted, 1 % for the documents of a, b and c when the sums are really
 * deductible; none for a first offence in the year and the three before,
 * repaired by 31 December of the year after the one the document was due.
 * `asOf`: the day the document was due. No rule before 1 January 2022.
 */
export function missingStatementFine(input: { asOf: string; document: StatementFineDocument; omittedCents: number; reallyDeductible?: boolean; firstOffence?: boolean; repairedOn?: string }): Dated<{ covered: boolean; ratePercent: number; repairedInTime: boolean; fineCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = Fine.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Fine.amendeDocument({
    dateAppreciationIn: asOf,
    documentIn: DOCUMENTS[input.document],
    sommesOmisesIn: money(input.omittedCents, 'omittedCents'),
    sommesReellementDeductiblesIn: input.reallyDeductible ?? false,
    premiereInfractionIn: input.firstOffence ?? false,
    reparationIn: input.repairedOn ? Fine.Reparation.RepareeLe(day(input.repairedOn)) : Fine.Reparation.NonReparee(null),
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: FINE_SOURCES[texte.tag],
    covered: r.documentVise,
    ratePercent: percentOf(r.taux),
    repairedInTime: r.repareeATemps,
    fineCents: cents(r.amende),
  }
}

// ---------------------------------------------------------------- Transfer pricing: 2257-SD (CGI art. 223 quinquies B), documentation (LPF L13 AA, L13 AB), fine (CGI art. 1735 ter)

const TP_RETURN_IDS: Record<Version<Tp2257.Texte>, string> = { Cgi223quinquiesb2016_12_11: 'LEGIARTI000033613616' }
const TP_DOC_IDS: Record<Version<TpDoc.Texte>, string> = {
  Lpfl13aa2018_01_01: 'LEGIARTI000036432380',
  Lpfl13aa2024_01_01: 'LEGIARTI000048838902',
}
const TP_DOC_NCST_IDS: Record<Version<TpDocNcst.Texte>, string> = { Lpfl13ab2010_05_01: 'LEGIARTI000022177772' }
const TP_FINE_IDS: Record<Version<TpFine.Texte>, string> = {
  Cgi1735ter2015_01_01: 'LEGIARTI000030023945',
  Cgi1735ter2023_12_31: 'LEGIARTI000048838857',
}

/** Size and links of a French company, for the transfer pricing obligations. */
export interface TransferPricingFacts {
  /** Turnover excluding VAT of the exercice, cents. */
  turnoverCents: number
  /** Gross assets, cents. */
  grossAssetsCents: number
  /** Holds at the closing more than half of the capital or voting rights of an entity over the threshold. Default false. */
  holdsLargeEntity?: boolean
  /** More than half of its capital or voting rights is held at the closing by an entity over the threshold. Default false. */
  heldByLargeEntity?: boolean
  /** Member of a tax group (CGI art. 223 A or 223 A bis). Default false. */
  taxGroupMember?: boolean
  /** The tax group includes a legal person that meets one of the conditions. Default false. */
  groupHasLargeEntity?: boolean
}

export interface TransferPricingReturn {
  /** The 2257-SD is due. */
  due: boolean
  /** Turnover or gross assets of 50 M€ or more. */
  sizeTest: boolean
  /** Six months after the due day of the result return (CGI art. 223, 1). */
  dueDate: string
  /** Filed by the parent company of the tax group (II). */
  filedByParent: boolean
  /** Transactions summarised by nature above this aggregate amount (I bis, 2°, b), cents. */
  transactionThresholdCents: number
  form: '2257-SD'
}

/**
 * The return on the transfer pricing policy n° 2257-SD (CGI art. 223
 * quinquies B): due by a company with turnover or gross assets of 50 M€ or
 * more, or linked by more than half of the capital to such an entity, or in
 * a tax group with one; filed within six months of the result return. Rule
 * held from 2018-01-01. `asOf` is the closing day.
 */
export function transferPricingReturn(input: { asOf: string } & TransferPricingFacts): Dated<TransferPricingReturn> {
  const asOf = day(input.asOf)
  const { texte } = Tp2257.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Tp2257.declaration({
    dateAppreciationIn: asOf,
    chiffreAffairesHtIn: money(input.turnoverCents, 'turnoverCents'),
    actifBrutIn: money(input.grossAssetsCents, 'grossAssetsCents'),
    detientUneEntiteViseeIn: input.holdsLargeEntity ?? false,
    detenueParUneEntiteViseeIn: input.heldByLargeEntity ?? false,
    membreDUnGroupeFiscalIn: input.taxGroupMember ?? false,
    groupeAvecUneEntiteViseeIn: input.groupHasLargeEntity ?? false,
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [art('CGI, art. 223 quinquies B', TP_RETURN_IDS[texte.tag])],
    due: r.declarationDue,
    sizeTest: r.conditionDeTaille,
    dueDate: iso(r.dateLimite),
    filedByParent: r.souscriteParLaSocieteMere,
    transactionThresholdCents: cents(r.seuilDesOperations),
    form: '2257-SD',
  }
}

export interface TransferPricingDocumentationInput extends TransferPricingFacts {
  /** First day of the exercice. */
  asOf: string
  /** Transactions of any kind with linked entities established outside France. */
  foreignRelatedTransactions: boolean
  /** Transactions with linked entities in a non-cooperative State or territory (CGI art. 238-0 A). Default false. */
  nonCooperativeStateTransactions?: boolean
  /** Day the formal notice to produce the documentation is received, if any. */
  formalNoticeOn?: string
}

export interface TransferPricingDocumentation {
  /** A master file and a local file are due, available at the start of a tax audit. */
  due: boolean
  /** Turnover or gross assets threshold: 400 M€, 150 M€ for exercices opened from 2024-01-01, cents. */
  thresholdCents: number
  /** The extra documentation of LPF L13 AB is due (non-cooperative State). */
  nonCooperativeStateFileDue: boolean
  /** Last day to answer the formal notice (thirty days), null without a notice. */
  formalNoticeDeadline: string | null
}

/**
 * The transfer pricing documentation (master file and local file) of LPF
 * art. L13 AA, with the extra documentation of L13 AB for transactions with
 * linked entities in a non-cooperative State, and the thirty days to produce
 * it after a formal notice. Rule held from 2018-01-01. `asOf` is the first
 * day of the exercice.
 */
export function transferPricingDocumentation(input: TransferPricingDocumentationInput): Dated<TransferPricingDocumentation> {
  const asOf = day(input.asOf)
  const { texte } = TpDoc.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = TpDoc.documentation({
    dateAppreciationIn: asOf,
    chiffreAffairesHtIn: money(input.turnoverCents, 'turnoverCents'),
    actifBrutIn: money(input.grossAssetsCents, 'grossAssetsCents'),
    detientUneEntiteViseeIn: input.holdsLargeEntity ?? false,
    detenueParUneEntiteViseeIn: input.heldByLargeEntity ?? false,
    membreDUnGroupeFiscalIn: input.taxGroupMember ?? false,
    groupeAvecUneEntiteViseeIn: input.groupHasLargeEntity ?? false,
    transactionsAvecDesEntreprisesAssocieesIn: input.foreignRelatedTransactions,
    dateMiseEnDemeureIn: day(input.formalNoticeOn ?? input.asOf),
  })
  const ncst = TpDocNcst.texteApplicable({ dateAppreciationIn: asOf }).texte
  const c = TpDocNcst.documentationComplementaire({
    dateAppreciationIn: asOf,
    documentationL13AaDueIn: r.documentationDue,
    transactionsAvecUnEtatNonCooperatifIn: input.nonCooperativeStateTransactions ?? false,
  })
  const sources: LawSource[] = [art('LPF, art. L13 AA', TP_DOC_IDS[texte.tag])]
  if (ncst.tag !== 'AucunTexte') sources.push(art('LPF, art. L13 AB', TP_DOC_NCST_IDS[ncst.tag]))
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources,
    due: r.documentationDue,
    thresholdCents: cents(r.seuil),
    nonCooperativeStateFileDue: c.documentationComplementaireDue,
    formalNoticeDeadline: input.formalNoticeOn === undefined ? null : iso(r.dateLimiteMiseEnDemeure),
  }
}

/**
 * The fine of CGI art. 1735 ter, per exercice audited, when the transfer
 * pricing documentation is not produced, or only in part, after the formal
 * notice: up to the higher of 0.5 % of the transactions concerned and 5 % of
 * the reassessments under art. 57 on them, and not below 10 000 €, 50 000 €
 * from 2023-12-31. The administration sets it between the two by the
 * seriousness. Rule held from 2018-01-01. `asOf` is the day the failure is
 * found.
 */
export function transferPricingDocumentationFine(input: { asOf: string; transactionsCents: number; reassessmentsCents?: number }): Dated<{ minimumCents: number; maximumCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = TpFine.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = TpFine.amende({
    dateAppreciationIn: asOf,
    transactionsConcerneesIn: money(input.transactionsCents, 'transactionsCents'),
    rectificationsIn: money(input.reassessmentsCents ?? 0, 'reassessmentsCents'),
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [art('CGI, art. 1735 ter', TP_FINE_IDS[texte.tag])],
    minimumCents: cents(r.amendeMinimale),
    maximumCents: cents(r.amendeMaximale),
  }
}

// ---------------------------------------------------------------- Controlled foreign companies (CGI art. 209 B; CGI ann. II art. 102 Z)

const CFC_IDS: Record<Version<Cfc.Texte>, string> = { Cgi209b2015_01_01: 'LEGIARTI000029355796' }
const CFC_RETURN_IDS: Record<Version<CfcReturn.Texte>, string> = {
  Cgian2102z2006_10_27: 'LEGIARTI000006295307',
  Cgian2102z2019_06_08: 'LEGIARTI000038668471',
}

export interface ControlledForeignCompanyInput {
  /** Closing day of the exercice of the foreign enterprise or entity. */
  asOf: string
  /** `branch`: an enterprise run abroad; `entity`: a legal person, trust or similar entity established abroad. */
  form: 'branch' | 'entity'
  /** Direct or indirect holding of shares, financial or voting rights, in percent (209 B, I, 2, holdings of a to d included). Entity only. */
  holdingPercent?: number
  /** More than 50 % of the entity is held by French enterprises acting in concert or linked (art. 57): threshold 5 %. Default false. */
  heldByLinkedFrenchCompanies?: boolean
  /** Share of the shares or financial rights held, in percent, for the taxable share (a to d left out). Default holdingPercent. */
  sharePercent?: number
  /** Not taxable abroad. Default false. */
  notTaxed?: boolean
  /** Profit tax paid abroad, cents. */
  localTaxCents: number
  /** Tax that would have been due in France, cents. */
  frenchTaxCents: number
  /** Established in an EU State. Default false. */
  inEu?: boolean
  /** An artificial arrangement to avoid French tax. Default false. */
  artificial?: boolean
  /** The company shows the operations mainly have another object and effect than locating profits there. Default false. */
  mainPurposeProof?: boolean
  /** Effective industrial or commercial activity, mainly in the State of establishment. Default false. */
  effectiveActivity?: boolean
  /** Profit of the exercice, determined by the rules of the CGI, cents (negative for a loss). */
  profitCents: number
  /** The local tax is comparable to the corporate tax. Default true. */
  localTaxComparable?: boolean
  /** Withholdings on dividends, interest or royalties of another State meeting 209 B, I, 5, at the treaty rate, cents. Default 0. */
  thirdStateWithholdingsCents?: number
}

export interface ControlledForeignCompany {
  /** More than 50 % (5 %) held, or a branch. */
  controlled: boolean
  /** Privileged tax regime (CGI art. 238 A): local tax at least 40 % lower (more than half until 2019). */
  privilegedRegime: boolean
  /** Set aside by 209 B, II (EU, not artificial) or III (purpose, effective activity). */
  safeHarbour: 'eu' | 'purpose' | null
  /** The profits are taxed in France. */
  taxable: boolean
  /** Positive profit in the share held, cents. */
  taxableIncomeCents: number
  /** Deemed received the first day of the month after the foreign closing. */
  deemedReceivedOn: string
  /** Local tax set off, in the share held, cents. */
  localTaxCreditCents: number
  /** Third State withholdings set off, cents. */
  withholdingCreditCents: number
  /** Return with the result return (102 Z): `full` (I, a to f), `reduced` (II: a and b, worth express mention of art. 1727), none. */
  statement: 'full' | 'reduced' | null
}

/**
 * The CFC rule of CGI art. 209 B: profits of an enterprise run abroad, or of
 * an entity more than 50 % held (5 % when French linked companies hold more
 * than 50 %), under a privileged tax regime (art. 238 A), taxed in France in
 * the share held, unless established in the EU without artificial
 * arrangement (II) or the company shows another main purpose, deemed for an
 * effective industrial or commercial activity (III); local tax and treaty
 * withholdings set off; with the statement of CGI ann. II art. 102 Z. Rule
 * held from 2018-01-01.
 */
export function controlledForeignCompany(input: ControlledForeignCompanyInput): Dated<ControlledForeignCompany> {
  const asOf = day(input.asOf)
  const { texte } = Cfc.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const pct = (n: number | undefined, name: string): R.Decimal => {
    const v = n ?? 0
    if (!Number.isFinite(v) || v < 0 || v > 100) throw new RangeError(`${name} must be a percentage between 0 and 100, got ${v}`)
    return new R.Decimal(BigInt(Math.round(v * 10_000)), 1_000_000n)
  }
  const r = Cfc.beneficesEtrangers({
    dateAppreciationIn: asOf,
    formeIn: (input.form === 'branch' ? Cfc.Forme.EntrepriseExploitee : Cfc.Forme.EntiteJuridique)(null),
    tauxDeDetentionIn: pct(input.holdingPercent, 'holdingPercent'),
    detenueParDesEntreprisesFrancaisesLieesIn: input.heldByLinkedFrenchCompanies ?? false,
    proportionDetenueIn: pct(input.sharePercent ?? input.holdingPercent, 'sharePercent'),
    nonImposableIn: input.notTaxed ?? false,
    impotLocalIn: money(input.localTaxCents, 'localTaxCents'),
    impotEnFranceIn: money(input.frenchTaxCents, 'frenchTaxCents'),
    etablieDansLUnionEuropeenneIn: input.inEu ?? false,
    montageArtificielIn: input.artificial ?? false,
    preuveObjetPrincipalIn: input.mainPurposeProof ?? false,
    activiteIndustrielleOuCommercialeEffectiveIn: input.effectiveActivity ?? false,
    beneficeIn: money(input.profitCents, 'profitCents'),
    impotLocalComparableIn: input.localTaxComparable ?? true,
    retenuesDeSourceTierceIn: money(input.thirdStateWithholdingsCents ?? 0, 'thirdStateWithholdingsCents'),
  })
  const inI = r.controle && r.regimePrivilegie
  const safeHarbour = !inI ? null : r.excluParLeIi ? 'eu' : r.excluParLeIii ? 'purpose' : null
  const statementText = CfcReturn.texteApplicable({ dateAppreciationIn: asOf }).texte
  const s = CfcReturn.declarationJointe({
    dateAppreciationIn: asOf,
    releveDuIIn: r.imposable,
    estimeReleverDuIiOuDuIiiIn: safeHarbour !== null,
  })
  const sources: LawSource[] = [art('CGI, art. 209 B', CFC_IDS[texte.tag])]
  if (statementText.tag !== 'AucunTexte') sources.push(art('CGI, ann. II, art. 102 Z', CFC_RETURN_IDS[statementText.tag]))
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources,
    controlled: r.controle,
    privilegedRegime: r.regimePrivilegie,
    safeHarbour,
    taxable: r.imposable,
    taxableIncomeCents: cents(r.revenuImposable),
    deemedReceivedOn: iso(r.dateAcquisition),
    localTaxCreditCents: cents(r.impotLocalImputable),
    withholdingCreditCents: cents(r.retenuesImputables),
    statement: s.declarationComplete ? 'full' : s.declarationReduite ? 'reduced' : null,
  }
}

// ---------------------------------------------------------------- Overseas productive investments (CGI art. 242 sexies)

const OVERSEAS_IDS: Record<Version<Overseas.Texte>, string> = {
  Cgi242sexies2014_07_01: 'LEGIARTI000028418204',
  Cgi242sexies2018_12_31: 'LEGIARTI000037992251',
  Cgi242sexies2022_01_01: 'LEGIARTI000042912640',
}

/** The overseas investment scheme the investment benefits from (by CGI article). */
export type OverseasInvestmentScheme = '199 undecies A' | '199 undecies B' | '199 undecies C' | '217 undecies' | '217 duodecies' | '244 quater W' | '244 quater X' | '244 quater Y' | 'other'

export interface OverseasInvestmentDeclaration {
  /** The declaration of the investment (nature, place, financing, operating conditions) is due. */
  due: boolean
  /** It gives the identity of the lessee. */
  lesseeIdentity: boolean
  /** Same day as the result return of the exercice of the investment (completion, for a building). */
  dueDate: string
  /** The form the administration set (CGI ann. III art. 46 quaterdecies Y fixes its model). */
  form: '2083-SD'
}

/**
 * The declaration of an overseas productive investment benefiting from one
 * of the schemes of CGI art. 242 sexies (217 duodecies from 2018-12-31, 244
 * quater Y from 2022-01-01), due with the result return of the exercice in
 * which it is made or, for a building, completed; the lessee's identity for
 * an investment made to be leased. Missing or late: the fine of CGI art.
 * 1729 B (lateDocumentFine, controle-fiscal/controle-fiscal.ts). Rule held from 2018-01-01.
 * `asOf` is the closing day of that exercice.
 */
export function overseasInvestmentDeclaration(input: { asOf: string; scheme: OverseasInvestmentScheme; leased?: boolean }): Dated<OverseasInvestmentDeclaration> {
  const asOf = day(input.asOf)
  const { texte } = Overseas.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const schemes = {
    '199 undecies A': Overseas.Regime.Article199UndeciesA,
    '199 undecies B': Overseas.Regime.Article199UndeciesB,
    '199 undecies C': Overseas.Regime.Article199UndeciesC,
    '217 undecies': Overseas.Regime.Article217Undecies,
    '217 duodecies': Overseas.Regime.Article217Duodecies,
    '244 quater W': Overseas.Regime.Article244QuaterW,
    '244 quater X': Overseas.Regime.Article244QuaterX,
    '244 quater Y': Overseas.Regime.Article244QuaterY,
    other: Overseas.Regime.AutreRegime,
  }
  const r = Overseas.declaration({ dateAppreciationIn: asOf, regimeIn: schemes[input.scheme](null), donneEnLocationIn: input.leased ?? false })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [art('CGI, art. 242 sexies', OVERSEAS_IDS[texte.tag])],
    due: r.declarationDue,
    lesseeIdentity: r.identiteDuLocataire,
    dueDate: iso(r.dateLimite),
    form: '2083-SD',
  }
}
