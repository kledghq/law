/**
 * Impôt sur les sociétés: the contributions of large companies (contribution
 * exceptionnelle, balance of the contribution sociale), the research and
 * innovation credit and its claim, the taxation on cessation, the statement
 * and register of deferred gains and the fine for missing statements.
 */

import * as R from '@kledg/catala-runtime'
import { art, cents, day, iso, money, type Dated, type LawSource } from './common.js'
import { percentOf } from './decimals.js'
import * as Cege from '../generated/Loi_2025_127_48.js'
import * as Csb from '../generated/Cgi_1668_d.js'
import * as Cir from '../generated/Cgi_244_quater_b.js'
import * as CirUse from '../generated/Cgi_199_ter_b.js'
import * as Cess from '../generated/Cgi_201.js'
import * as Is221 from '../generated/Cgi_221.js'
import * as Deferred from '../generated/Cgi_54_septies.js'
import * as Fine from '../generated/Cgi_1763.js'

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
