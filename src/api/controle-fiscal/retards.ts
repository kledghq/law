/**
 * What a company risks when it filed or paid late, and how it puts things
 * right: the intérêt de retard and its reductions (CGI 1727; LPF L62), the
 * surcharges for late filing, inaccuracy and late payment (CGI 1728, 1729,
 * 1731, and 1731 B for the CFE), the taxation d'office and its formal notice (LPF L66, L67, L68), the
 * reassessment limits (LPF L169, L169 A, L174, L176, L180, L186; CIBS L180-1
 * for the vehicle taxes), remission and
 * transaction (LPF L247, L251), the réclamation deadline (LPF R*196-1, and
 * R*196-2 for the local direct taxes), the
 * droit à l'erreur (CRPA L123-1), the director held liable (LPF L267), the
 * thresholds of tax fraud as information (CGI 1741), and, for social
 * contributions, the late surcharge (CSS R243-16, R243-18), its remission
 * (CSS R243-20) and the DSN late penalty (CSS R243-12).
 *
 * The taxe foncière keeps rollTaxLatePayment (CGI 1730); other
 * fines stay where they are: lateDocumentFine (CGI 1729 B),
 * missingStatementFine, fecFine, communicationRefusalFine, vatFormalityFine,
 * accountsFilingSanction. The approval deadline of the accounts is
 * accountsApprovalDeadline (societes/decisions.ts).
 *
 * Money is in integer cents, days are yyyy-mm-dd. Facts that need judgement
 * (good faith, hidden activity, hardship) are inputs; the rules never guess
 * them.
 */

import * as R from '@kledg/catala-runtime'
import { art, cents, day, iso, money, type Dated, type LawSource } from '../commun/common.js'
import { percentOf } from '../commun/decimals.js'
import * as C1727 from '../../generated/Cgi_1727.js'
import * as C1728 from '../../generated/Cgi_1728.js'
import * as C1729 from '../../generated/Cgi_1729.js'
import * as C1731 from '../../generated/Cgi_1731.js'
import * as C1731B from '../../generated/Cgi_1731_b.js'
import * as C1741 from '../../generated/Cgi_1741.js'
import * as L62 from '../../generated/Lpf_l62.js'
import * as L66 from '../../generated/Lpf_l66.js'
import * as L67 from '../../generated/Lpf_l67.js'
import * as L68 from '../../generated/Lpf_l68.js'
import * as L169 from '../../generated/Lpf_l169.js'
import * as L169A from '../../generated/Lpf_l169_a.js'
import * as L174 from '../../generated/Lpf_l174.js'
import * as L176 from '../../generated/Lpf_l176.js'
import * as L180 from '../../generated/Lpf_l180.js'
import * as L186 from '../../generated/Lpf_l186.js'
import * as L247 from '../../generated/Lpf_l247.js'
import * as L251 from '../../generated/Lpf_l251.js'
import * as L267 from '../../generated/Lpf_l267.js'
import * as R1961 from '../../generated/Lpf_r_196_1.js'
import * as R1962 from '../../generated/Lpf_r_196_2.js'
import * as L1231 from '../../generated/Relations_entre_le_public_et_l_administration_l123_1.js'
import * as L1801 from '../../generated/Cibs_l180_1.js'
import * as R24312 from '../../generated/Securite_sociale_r243_12.js'
import * as R24316 from '../../generated/Securite_sociale_r243_16.js'
import * as R24318 from '../../generated/Securite_sociale_r243_18.js'
import * as R24320 from '../../generated/Securite_sociale_r243_20.js'
import { monthlyCeilingOn } from '../paie/securite-sociale.js'

type Versions<T extends { tag: string }> = Record<Exclude<T['tag'], 'AucunTexte'>, LawSource[]>

function nonNegative(c: number, name: string): R.Money {
  if (c < 0) throw new RangeError(`${name} must be zero or more, got ${c}`)
  return money(c, name)
}

function whole(n: number, name: string): R.Integer {
  if (!Number.isSafeInteger(n) || n < 0) throw new RangeError(`${name} must be a whole number, zero or more, got ${n}`)
  return BigInt(n)
}

/** A rate as basis points (0.20 % is 20). */
function bp(d: R.Decimal): number {
  return Math.round(percentOf(d) * 100)
}

/** `d` plus `n` calendar days, yyyy-mm-dd. */
function plusDays(d: string, n: number): string {
  const x = day(d)
  const t = new Date(Date.UTC(x.year, x.month - 1, x.day + n))
  return `${t.getUTCFullYear().toString().padStart(4, '0')}-${String(t.getUTCMonth() + 1).padStart(2, '0')}-${String(t.getUTCDate()).padStart(2, '0')}`
}

function nonEmpty<T>(...lists: (T[] | undefined)[]): T[] {
  return lists.flatMap((l) => l ?? [])
}

// Intérêt de retard (CGI 1727) and regularisation in audit (LPF L62)

const C1727_SOURCES: Versions<C1727.Texte> = {
  Cgi1727_2018_01_01: [art('CGI, art. 1727 (version 2018)', 'LEGIARTI000036428673')],
  Cgi1727_2018_08_12: [art('CGI, art. 1727 (version 2018-2021)', 'LEGIARTI000037312401')],
  Cgi1727_2022_01_01: [art('CGI, art. 1727 (version 2022-2025)', 'LEGIARTI000044992184')],
  Cgi1727_2025_02_16: [art('CGI, art. 1727', 'LEGIARTI000051213330')],
  Cgi1727_2027_01_01: [art('CGI, art. 1727 (version from 2027)', 'LEGIARTI000053188950')],
}

const L62_SOURCES: Versions<L62.Texte> = {
  Lpfl62_2017_01_01: [art('LPF, art. L62 (version 2017-2018)', 'LEGIARTI000033815137')],
  Lpfl62_2018_08_12: [art('LPF, art. L62', 'LEGIARTI000037312536')],
}

export type AuditFrame = 'accounts-audit' | 'personal-tax-review' | 'remote-accounts-review' | 'rectification-proposal' | 'administration-request'

const FRAME: Record<AuditFrame, L62.Cadre> = {
  'accounts-audit': L62.Cadre.VerificationDeComptabilite(null),
  'personal-tax-review': L62.Cadre.ExamenDeSituationFiscalePersonnelle(null),
  'remote-accounts-review': L62.Cadre.ExamenDeComptabilite(null),
  'rectification-proposal': L62.Cadre.PropositionDeRectification(null),
  'administration-request': L62.Cadre.DemandeDeLAdministration(null),
}

export interface AuditRegularisation {
  /**
   * Where the error is regularised: during a vérification de comptabilité or
   * an examen de situation fiscale personnelle (before any proposition de
   * rectification), within 30 days of an examen de comptabilité's proposition,
   * of a proposition de rectification, or of a request of LPF L10, L16 or L23 A
   * (the last three from 12 August 2018).
   */
  frame: AuditFrame
  /** Day the proposition or the request was received (the 30 days run from it). */
  receivedOn?: string
  /** No proposition de rectification yet (vérification, ESFP). */
  beforeAnyProposal?: boolean
  /** The returns were filed in time. */
  returnsFiledOnTime: boolean
  /** Day the regularisation is asked for; default asOf. */
  requestedOn?: string
  /** Day the complementary return was filed (within 30 days of the request). */
  complementaryReturnOn: string
  /** The duties and the reduced interest were paid in full. */
  paidInFull: boolean
  /** A payment plan was accepted instead (from 12 August 2018). */
  paymentPlanAccepted?: boolean
}

export interface LateInterest {
  /** 20 for 0.20 % a month. */
  monthlyRateBp: number
  /** Months counted (CGI 1727, IV, 1): from the month after the due month to the month it stops in. */
  months: number
  /** First day of the count: the first day of the month after the due date. */
  countFrom: string
  /** Day the count stops at: paidOn, the corrective return or the proposition, default asOf. */
  countTo: string
  /** Not due: express mention on the return (II, 1), or a shortfall of a twentieth of the base or less (II, 4). */
  exempt: boolean
  interestBeforeReductionCents: number
  /** 50 for a spontaneous corrective return (1727 V), 30 for a regularisation in audit (LPF L62). */
  reductionPercent: number
  interestCents: number
  /** The conditions of LPF L62 hold (only with correction 'audit-regularisation'). */
  auditRegularisationApplies: boolean | null
}

/**
 * Intérêt de retard of CGI 1727 on `baseCents` of duties paid late, or
 * missing from a return: 0.20 % a month, the month count of IV 1 (from the
 * first day of the month after the due date to the last day of the month
 * the count stops in: payment, corrective return or proposition de
 * rectification, IV 3 and 4). Reductions: 50 % for a spontaneous corrective
 * return filed with the payment of the duties, unless deliberate (1727 V,
 * from 12 August 2018); 30 % for a regularisation during an audit (LPF L62),
 * the remaining 70 % being the interest due. Not applicable when the count
 * would start before 1 January 2018 (the 0.40 % era is not held).
 */
export function lateInterest(input: {
  asOf: string
  dueDate: string
  paidOn?: string | null
  baseCents: number
  correction?: 'none' | 'spontaneous-return' | 'audit-regularisation'
  /** II 1: the element was flagged by an express mention on the return. */
  expressMention?: boolean
  /** IR or IS, for II 4. */
  incomeOrCorporateTax?: boolean
  /** Manquement délibéré: no II 4 exemption, no 1727 V or L62 reduction. */
  deliberate?: boolean
  /** II 4: shortfall of the declared figures and the tax base, in cents. */
  shortfallCents?: number
  taxBaseCents?: number
  /** 1727 V: the duties were paid with the corrective return (or a plan accepted). Default true. */
  dutiesPaid?: boolean
  /** 1727 V: filed before the reassessment limit ran out. Default true. */
  beforeLimitationEnds?: boolean
  audit?: AuditRegularisation
}): Dated<LateInterest> {
  const asOf = day(input.asOf)
  const { texte } = C1727.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const correction = input.correction ?? 'none'
  const stop = input.paidOn ?? input.asOf
  const r = C1727.interetDeRetard({
    dateAppreciationIn: asOf,
    dateExigibiliteIn: day(input.dueDate),
    dateArretIn: day(stop),
    montantIn: nonNegative(input.baseCents, 'baseCents'),
    indicationExpresseIn: input.expressMention ?? false,
    impotSurLeRevenuOuLesSocietesIn: input.incomeOrCorporateTax ?? true,
    manquementDelibereIn: input.deliberate ?? false,
    insuffisanceIn: nonNegative(input.shortfallCents ?? 0, 'shortfallCents'),
    baseImpositionIn: nonNegative(input.taxBaseCents ?? 0, 'taxBaseCents'),
    declarationRectificativeSpontaneeIn: correction === 'spontaneous-return',
    avantExpirationDuDroitDeRepriseIn: input.beforeLimitationEnds ?? true,
    droitsPayesOuPlanAccepteIn: input.dutiesPaid ?? true,
  })
  if (r.horsVersions) return { applicable: false, asOf: input.asOf }
  let reductionPercent = percentOf(r.reduction)
  let interest = r.interet
  let auditApplies: boolean | null = null
  const sources = [...C1727_SOURCES[texte.tag]]
  if (correction === 'audit-regularisation') {
    if (!input.audit) throw new RangeError('audit is required with correction audit-regularisation')
    const a = input.audit
    const requested = day(a.requestedOn ?? input.asOf)
    const l62 = L62.texteApplicable({ dateAppreciationIn: requested }).texte
    if (l62.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
    const g = L62.regularisation({
      dateAppreciationIn: requested,
      cadreIn: FRAME[a.frame],
      dateReceptionIn: day(a.receivedOn ?? a.requestedOn ?? input.asOf),
      avantToutePropositionIn: a.beforeAnyProposal ?? false,
      declarationsSouscritesDansLesDelaisIn: a.returnsFiledOnTime,
      manquementDelibereIn: input.deliberate ?? false,
      dateDeclarationComplementaireIn: day(a.complementaryReturnOn),
      paiementIntegralIn: a.paidInFull,
      planDeReglementAccepteIn: a.paymentPlanAccepted ?? false,
      interetDeRetardIn: r.interetAvantReduction,
    })
    auditApplies = g.applicable
    interest = g.interetDu
    reductionPercent = g.applicable ? 30 : 0
    sources.push(...L62_SOURCES[l62.tag])
  }
  return {
    applicable: true, asOf: input.asOf, version: texte.tag, sources,
    monthlyRateBp: bp(r.tauxMensuel), months: Number(r.nombreDeMois), countFrom: iso(r.debutDuDecompte), countTo: stop,
    exempt: r.exonere, interestBeforeReductionCents: cents(r.interetAvantReduction), reductionPercent, interestCents: cents(interest),
    auditRegularisationApplies: auditApplies,
  }
}

// Late filing (CGI 1728)

const C1728_SOURCES: Versions<C1728.Texte> = {
  Cgi1728_2018_01_01: [art('CGI, art. 1728 (version 2018-2022)', 'LEGIARTI000036428656')],
  Cgi1728_2022_09_01: [art('CGI, art. 1728 (version 2022-2025)', 'LEGIARTI000045916890')],
  Cgi1728_2026_01_01: [art('CGI, art. 1728 (version January-February 2026)', 'LEGIARTI000053577191')],
  Cgi1728_2026_02_21: [art('CGI, art. 1728', 'LEGIARTI000053546784')],
}

export type LateFilingStage = 'on-time' | 'late' | 'late-after-notice' | 'hidden-activity'

const STAGE: Record<C1728.Stade['tag'], LateFilingStage> = {
  DansLeDelai: 'on-time',
  DepotTardif: 'late',
  ApresMiseEnDemeure: 'late-after-notice',
  ActiviteOcculte: 'hidden-activity',
}

/**
 * Surcharge of CGI 1728 on the duties of a return filed late (or still not
 * filed on asOf): 10 %; 40 % when it was not filed within 30 days of the
 * receipt of a mise en demeure (the stage starts the day after the 30th day);
 * 80 % for a hidden activity (activité occulte, the caller says). The 30
 * days are counted from the receipt, its day excluded: `noticeDeadline` is
 * the 30th day, the last one to file at 10 %.
 */
export function lateFilingSurcharge(input: {
  asOf: string
  dueDate: string
  filedOn?: string | null
  formalNoticeReceivedOn?: string | null
  dutiesCents: number
  hiddenActivity?: boolean
}): Dated<{ stage: LateFilingStage; ratePercent: number; surchargeCents: number; noticeDeadline: string | null }> {
  const asOf = day(input.asOf)
  const { texte } = C1728.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const notice = input.formalNoticeReceivedOn ?? null
  const r = C1728.majoration({
    dateAppreciationIn: asOf,
    dateLimiteIn: day(input.dueDate),
    deposeeIn: input.filedOn != null,
    dateDepotIn: day(input.filedOn ?? input.asOf),
    miseEnDemeureRecueIn: notice != null,
    dateReceptionMiseEnDemeureIn: day(notice ?? input.dueDate),
    activiteOcculteIn: input.hiddenActivity ?? false,
    droitsIn: nonNegative(input.dutiesCents, 'dutiesCents'),
  })
  return {
    applicable: true, asOf: input.asOf, version: texte.tag, sources: C1728_SOURCES[texte.tag],
    stage: STAGE[r.stade.tag], ratePercent: percentOf(r.taux), surchargeCents: cents(r.majoration),
    noticeDeadline: notice != null ? iso(r.dateLimiteMiseEnDemeure) : null,
  }
}

// Inaccuracy (CGI 1729)

const C1729_SOURCES: Versions<C1729.Texte> = {
  Cgi1729_2009_01_01: [art('CGI, art. 1729', 'LEGIARTI000020051904')],
}

export type TaxConduct = 'good-faith' | 'deliberate' | 'abuse-of-law' | 'fraud'

const CONDUCT: Record<TaxConduct, C1729.Comportement> = {
  'good-faith': C1729.Comportement.BonneFoi(null),
  deliberate: C1729.Comportement.ManquementDelibere(null),
  'abuse-of-law': C1729.Comportement.AbusDeDroit(null),
  fraud: C1729.Comportement.ManoeuvresFrauduleuses(null),
}

/**
 * Surcharge of CGI 1729 on the duties left out by an inaccuracy or omission
 * of a return: none in good faith (only the intérêt de retard), 40 % for a
 * deliberate failure, 80 % for an abuse of law (40 % when the taxpayer was
 * neither its instigator nor its main beneficiary) or fraudulent manoeuvres.
 */
export function inaccuracySurcharge(input: { asOf: string; conduct: TaxConduct; dutiesCents: number; instigatorOrMainBeneficiary?: boolean }): Dated<{ ratePercent: number; surchargeCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = C1729.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = C1729.majoration({
    dateAppreciationIn: asOf,
    comportementIn: CONDUCT[input.conduct],
    initiativeOuPrincipalBeneficiaireIn: input.instigatorOrMainBeneficiary ?? true,
    droitsIn: nonNegative(input.dutiesCents, 'dutiesCents'),
  })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: C1729_SOURCES[texte.tag], ratePercent: percentOf(r.taux), surchargeCents: cents(r.majoration) }
}

// Late payment (CGI 1731)

const C1731_SOURCES: Versions<C1731.Texte> = {
  Cgi1731_2011_01_01: [art('CGI, art. 1731 (version 2011-2018)', 'LEGIARTI000023380883')],
  Cgi1731_2019_01_01: [art('CGI, art. 1731', 'LEGIARTI000033812315')],
  Cgi1731_2030_01_01: [art('CGI, art. 1731 (version from 2030)', 'LEGIARTI000046875399')],
}

/**
 * A tax as the calendar names it. Paid to the comptable of the tax
 * administration without a roll (CGI 1731, 1): IS and its contributions,
 * VAT, CVAE, the taxes on company vehicles ('tvs', 'vehicle-taxes'), the
 * taxe sur les salaires ('payroll-tax') and the other self-assessed taxes
 * ('other'); 'withholding' is the prélèvement à la source of CGI 1671
 * (1731, 4, from 2019). 'cfe' takes the 5 % of 1731, 1 as CGI 1731 B says
 * (roll sums, instalments).
 */
export type RecoveredTax = 'is' | 'vat' | 'cvae' | 'cfe' | 'tvs' | 'payroll-tax' | 'vehicle-taxes' | 'withholding' | 'other'

/** The sums of CFE in question, as CGI 1731 B names them (besides `rollCollectionDate` for the sums of a roll). */
export type CfeLateInstalment =
  /** 2°: an instalment (acompte) not paid, due since this day. */
  | { dueSince: string }
  /**
   * 3°: the instalment the company dispensed itself from paying, when the
   * payments made prove short by more than a tenth after the roll; none
   * when the difference comes from a law in force after the declaration of
   * CGI 1679 quinquies was filed.
   */
  | { waived: true; paymentsShortByMoreThanTenth: boolean; lawAfterReductionNotice?: boolean }

const C1731B_SOURCES: Versions<C1731B.Texte> = {
  Cgi1731b2011_01_01: [art('CGI, art. 1731 B', 'LEGIARTI000023376534')],
}

/**
 * Surcharge of 5 % of CGI 1731 on the sums paid after their due date (not
 * when a late return comes with the payment of all its duties, 1731, 2: that
 * case is CGI 1728); with `underpaidInstalments`, the 5 % on the instalments
 * the company reduced when they prove short by more than a tenth (1731, 3,
 * until 31 December 2029).
 *
 * For 'cfe', CGI 1731 B (since 2011): the 5 % of 1731, 1 on the sums of a
 * roll not paid within 45 days of `rollCollectionDate` (not before
 * 15 September for the tax of the current year; not on sums already
 * surcharged as an instalment), on an `instalment` not paid by the 15th of
 * the month after it became due, and on the instalment waived when the
 * payments prove short by more than a tenth. `dueDate` is not read for the
 * CFE: the article fixes the last day, returned as `lastDayWithoutSurcharge`;
 * without `rollCollectionDate` or `instalment` there is no rule to apply.
 * The surcharge is reckoned on `paidOn`, or `asOf` when the sums are unpaid.
 */
export function latePaymentSurcharge(input: {
  asOf: string
  tax: RecoveredTax
  dueDate: string
  paidOn?: string | null
  unpaidCents: number
  /** The late return was filed with the payment of all its duties (1731, 2). */
  lateReturnWithFullPayment?: boolean
  /** 1731, 3: instalments reduced by the company, short by more than a tenth. */
  underpaidInstalments?: boolean
  /** CFE, sums of a roll (1731 B, 1°): day the roll was put into collection. */
  rollCollectionDate?: string
  /** CFE, roll: the tax of the year the roll was put into collection; default true. */
  currentYearTax?: boolean
  /** CFE, roll: the sums were already surcharged as an unpaid instalment (1731 B, 2°); default false. */
  alreadySurchargedAsInstalment?: boolean
  /** CFE: the sums are an instalment (1731 B, 2° and 3°). */
  instalment?: CfeLateInstalment
}): Dated<{ ratePercent: number; surchargeCents: number; lastDayWithoutSurcharge: string | null }> {
  const asOf = day(input.asOf)
  if (input.tax === 'cfe') return cfeLatePaymentSurcharge(input)
  const { texte } = C1731.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const versement = input.underpaidInstalments
    ? C1731.Versement.AcomptesMinores(null)
    : input.tax === 'withholding'
      ? C1731.Versement.VersementDeLArticle1671(null)
      : C1731.Versement.ImpositionAutreQueLArticle1730(null)
  const r = C1731.majoration({
    dateAppreciationIn: asOf,
    versementIn: versement,
    dateLimiteIn: day(input.dueDate),
    datePaiementIn: day(input.paidOn ?? input.asOf),
    montantIn: nonNegative(input.unpaidCents, 'unpaidCents'),
    depotTardifAvecPaiementIntegralIn: input.lateReturnWithFullPayment ?? false,
    inexactsDePlusDuDixiemeIn: input.underpaidInstalments ?? false,
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: C1731_SOURCES[texte.tag],
    ratePercent: percentOf(r.taux),
    surchargeCents: cents(r.majoration),
    lastDayWithoutSurcharge: input.underpaidInstalments ? null : input.dueDate,
  }
}

function cfeLatePaymentSurcharge(input: Parameters<typeof latePaymentSurcharge>[0]): Dated<{ ratePercent: number; surchargeCents: number; lastDayWithoutSurcharge: string | null }> {
  const on = day(input.paidOn ?? input.asOf)
  const { texte } = C1731B.texteApplicable({ dateAppreciationIn: on })
  const inst = input.instalment
  if (texte.tag === 'AucunTexte' || (inst === undefined && input.rollCollectionDate === undefined)) return { applicable: false, asOf: input.asOf }
  const r = C1731B.majorationCfe({
    dateAppreciationIn: on,
    casIn: inst === undefined
      ? C1731B.CasCfe.SommesDuRole(null)
      : 'waived' in inst
        ? C1731B.CasCfe.AcompteDispense(null)
        : C1731B.CasCfe.AcompteNonVerse(null),
    dateDeDepartIn: day(inst === undefined ? (input.rollCollectionDate as string) : 'waived' in inst ? (input.paidOn ?? input.asOf) : inst.dueSince),
    impotDeLAnneeEnCoursIn: input.currentYearTax ?? true,
    montantIn: nonNegative(input.unpaidCents, 'unpaidCents'),
    dejaMajoreesAu2In: input.alreadySurchargedAsInstalment ?? false,
    inexactsDePlusDuDixiemeIn: inst !== undefined && 'waived' in inst ? inst.paymentsShortByMoreThanTenth : false,
    differenceDueAUneLoiPosterieureIn: inst !== undefined && 'waived' in inst ? (inst.lawAfterReductionNotice ?? false) : false,
  })
  const { texte: t1731 } = C1731.texteApplicable({ dateAppreciationIn: on })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [...C1731B_SOURCES[texte.tag], ...(t1731.tag === 'AucunTexte' ? [] : C1731_SOURCES[t1731.tag])],
    ratePercent: percentOf(r.taux),
    surchargeCents: cents(r.majoration),
    lastDayWithoutSurcharge: inst !== undefined && 'waived' in inst ? null : iso(r.dernierJourSansMajoration),
  }
}

// Taxation d'office (LPF L66, L67, L68)

const L66_SOURCES: Versions<L66.Texte> = {
  Lpfl66_2018_01_01: [art('LPF, art. L66 (version 2018-2022)', 'LEGIARTI000036428531')],
  Lpfl66_2022_09_01: [art('LPF, art. L66 (version 2022-2025)', 'LEGIARTI000045917191')],
  Lpfl66_2025_02_16: [art('LPF, art. L66 (version 2025-2026)', 'LEGIARTI000051215867')],
  Lpfl66_2026_02_21: [art('LPF, art. L66', 'LEGIARTI000053546582')],
  Lpfl66_2027_01_01: [art('LPF, art. L66 (version from 2027)', 'LEGIARTI000053189653')],
}

const L67_SOURCES: Versions<L67.Texte> = {
  Lpfl67_2006_01_01: [art('LPF, art. L67', 'LEGIARTI000006315724')],
}

const L68_SOURCES: Versions<L68.Texte> = {
  Lpfl68_2015_06_06: [art('LPF, art. L68 (version 2015-2022)', 'LEGIARTI000030680449')],
  Lpfl68_2022_09_01: [art('LPF, art. L68 (version 2022-2026)', 'LEGIARTI000045917185')],
  Lpfl68_2026_02_21: [art('LPF, art. L68', 'LEGIARTI000053546587')],
}

/**
 * The return not filed. 'payroll-tax' is the taxe sur les salaires (L66,
 * 5°). The vehicle taxes (CIBS taxes sur l'affectation des véhicules) follow
 * the procedures of the taxes sur le chiffre d'affaires, from 2027 of the
 * taxes sur les biens et services (CIBS L180-1, from 2022-01-01): L66, 3°.
 * The returns of CVAE, CFE and the withholding are not among those L66
 * names as read here: officialAssessment answers `applicable: false` for
 * them.
 */
export type OfficialAssessmentReturn = 'is' | 'income-tax' | 'vat' | 'registration' | 'payroll-tax' | 'development-tax' | 'cvae' | 'cfe' | 'withholding' | 'vehicle-taxes'

const L1801_SOURCES: Versions<L1801.Texte> = {
  Cibsl1801_2022_01_01: [art('CIBS, art. L180-1 (version 2022-2026)', 'LEGIARTI000044604039')],
  Cibsl1801_2027_01_01: [art('CIBS, art. L180-1', 'LEGIARTI000053150405')],
}

/** CIBS L180-1: the procedures of the taxes on turnover (taxes on goods and services from 2027) apply to a tax of the CIBS; null before 2022. */
function cibsProcedures(asOf: R.CDate): LawSource[] | null {
  const { texte } = L1801.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return null
  return L1801_SOURCES[texte.tag]
}

const RETURN_KIND: Partial<Record<OfficialAssessmentReturn, L66.Declaration>> = {
  is: L66.Declaration.ImpotSurLesSocietes(null),
  'income-tax': L66.Declaration.ImpotSurLeRevenu(null),
  vat: L66.Declaration.TaxesSurLeChiffreDAffaires(null),
  registration: L66.Declaration.DroitsDEnregistrement(null),
  'payroll-tax': L66.Declaration.TaxesSurLesSalaires(null),
  'development-tax': L66.Declaration.TaxeDAmenagement(null),
}

export interface OfficialAssessment {
  /** The return was not filed by its due date: LPF L66 lets the administration assess the tax d'office. */
  notFiledInTime: boolean
  /** The taxation d'office needs a mise en demeure first (L67 for registration duties, L68 for IS, IR, taxes on salaries); none for VAT. */
  formalNoticeRequired: boolean
  /** Article that makes the notice a condition: 'L67', 'L68', or null (VAT). */
  formalNoticeArticle: 'L67' | 'L68' | null
  /** The taxation d'office is open on asOf (or on the filing day). */
  taxationOfficeOpen: boolean
  /** Last day to regularise after the notice (its receipt plus 30 days; 90 days for a succession): null before any notice or when none is required. */
  regularisationDeadline: string | null
}

/**
 * Whether the administration can assess the tax d'office for a return not
 * filed in time (LPF L66) and what the company can still do: for IS, IR and
 * the taxes on salaries (L68) and for registration duties (L67), the
 * taxation d'office is open only when the return was not filed within 30
 * days of the receipt of a mise en demeure (unless the notice is not
 * required: `noticeNotRequired`, such as a hidden activity or a second
 * failure in the L68 cases); VAT returns need no notice (L66, 3°).
 */
export function officialAssessment(input: {
  asOf: string
  returnKind: OfficialAssessmentReturn
  dueDate: string
  filedOn?: string | null
  formalNoticeReceivedOn?: string | null
  /** L67 or L68: the mise en demeure is not required (the caller says). */
  noticeNotRequired?: boolean
}): Dated<OfficialAssessment> {
  const asOf = day(input.asOf)
  const { texte } = L66.texteApplicable({ dateAppreciationIn: asOf })
  const cibs = input.returnKind === 'vehicle-taxes' ? cibsProcedures(asOf) : null
  const nature = cibs ? L66.Declaration.TaxesSurLeChiffreDAffaires(null) : RETURN_KIND[input.returnKind]
  if (texte.tag === 'AucunTexte' || !nature) return { applicable: false, asOf: input.asOf }
  const filed = input.filedOn ?? null
  const inTime = filed != null && filed <= input.dueDate
  const t = L66.taxationDOffice({ dateAppreciationIn: asOf, natureIn: nature, deposeeDansLeDelaiLegalIn: inTime })
  const sources = [...L66_SOURCES[texte.tag], ...(cibs ?? [])]
  const notice = input.formalNoticeReceivedOn ?? null
  const base = { applicable: true as const, asOf: input.asOf, version: texte.tag, sources, notFiledInTime: t.taxeDOffice }
  if (!t.taxeDOffice) return { ...base, formalNoticeRequired: false, formalNoticeArticle: null, taxationOfficeOpen: false, regularisationDeadline: null }
  const common = {
    dateAppreciationIn: asOf,
    dispenseIn: input.noticeNotRequired ?? false,
    miseEnDemeureNotifieeIn: notice != null,
    dateNotificationIn: day(notice ?? input.dueDate),
    regulariseeIn: filed != null,
    dateRegularisationIn: day(filed ?? input.asOf),
  }
  switch (t.sousReserveDe.tag) {
    case 'ArticleL67': {
      const v = L67.texteApplicable({ dateAppreciationIn: asOf }).texte
      if (v.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
      const m = L67.miseEnDemeure({ ...common, declarationDeSuccessionIn: false })
      sources.push(...L67_SOURCES[v.tag])
      return { ...base, formalNoticeRequired: m.miseEnDemeureRequise, formalNoticeArticle: 'L67', taxationOfficeOpen: m.taxationDOfficeOuverte, regularisationDeadline: notice != null && m.miseEnDemeureRequise ? iso(m.dateLimite) : null }
    }
    case 'ArticleL68': {
      const v = L68.texteApplicable({ dateAppreciationIn: asOf }).texte
      if (v.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
      const m = L68.miseEnDemeure(common)
      sources.push(...L68_SOURCES[v.tag])
      return { ...base, formalNoticeRequired: m.miseEnDemeureRequise, formalNoticeArticle: 'L68', taxationOfficeOpen: m.taxationDOfficeOuverte, regularisationDeadline: notice != null && m.miseEnDemeureRequise ? iso(m.dateLimite) : null }
    }
    case 'AucuneRegularisation':
      return { ...base, formalNoticeRequired: false, formalNoticeArticle: null, taxationOfficeOpen: true, regularisationDeadline: null }
  }
}

// Reassessment limits (LPF L169, L169 A, L174, L176, L180, L186)

const L169_SOURCES: Versions<L169.Texte> = {
  Lpfl169_2018_01_01: [art('LPF, art. L169 (version 2018)', 'LEGIARTI000036432407')],
  Lpfl169_2018_10_25: [art('LPF, art. L169 (version 2018-2021)', 'LEGIARTI000037526113')],
  Lpfl169_2022_01_01: [art('LPF, art. L169 (version 2022)', 'LEGIARTI000044981256')],
  Lpfl169_2023_01_01: [art('LPF, art. L169 (version 2023-2024)', 'LEGIARTI000038595833')],
  Lpfl169_2024_03_14: [art('LPF, art. L169 (version 2024-2025)', 'LEGIARTI000048831289')],
  Lpfl169_2025_02_16: [art('LPF, art. L169 (version February-June 2025)', 'LEGIARTI000051215895')],
  Lpfl169_2025_06_19: [art('LPF, art. L169 (version 2025-2026)', 'LEGIARTI000051759330')],
  Lpfl169_2026_07_01: [art('LPF, art. L169', 'LEGIARTI000054358875')],
}

const L169A_SOURCES: Versions<L169A.Texte> = {
  Lpfl169a2018_01_01: [art('LPF, art. L169 A (version 2018-2025)', 'LEGIARTI000036432384')],
  Lpfl169a2025_02_16: [art('LPF, art. L169 A', 'LEGIARTI000051215935')],
}

/** BOI-CF-PGR-10-20, § 290: the withholdings of CGI 182 A and 182 B take the limit of LPF L169, first paragraph, « à défaut d'autres précisions ». */
const NON_RESIDENT_WITHHOLDING_DOCTRINE: LawSource = { label: 'BOI-CF-PGR-10-20, § 290 (doctrine)', url: 'https://bofip.impots.gouv.fr/bofip/1396-PGP.html/identifiant=BOI-CF-PGR-10-20-20160203' }

const L174_SOURCES: Versions<L174.Texte> = {
  Lpfl174_2010_01_01: [art('LPF, art. L174 (version 2010-2022)', 'LEGIARTI000021641196')],
  Lpfl174_2023_01_01: [art('LPF, art. L174 (version 2023-2026)', 'LEGIARTI000038595830')],
  Lpfl174_2026_06_27: [art('LPF, art. L174 (version June-December 2026)', 'LEGIARTI000054334492')],
  Lpfl174_2027_01_01: [art('LPF, art. L174', 'LEGIARTI000055235113')],
  Lpfl174_2030_01_01: [art('LPF, art. L174 (version from 2030)', 'LEGIARTI000046901234')],
}

const L176_SOURCES: Versions<L176.Texte> = {
  Lpfl176_2017_01_01: [art('LPF, art. L176 (version 2017-2019)', 'LEGIARTI000033816327')],
  Lpfl176_2019_12_01: [art('LPF, art. L176 (version 2019-2022)', 'LEGIARTI000041467483')],
  Lpfl176_2023_01_01: [art('LPF, art. L176', 'LEGIARTI000038595822')],
  Lpfl176_2027_01_01: [art('LPF, art. L176 (version from 2027)', 'LEGIARTI000054566886')],
}

const L180_SOURCES: Versions<L180.Texte> = {
  Lpfl180_2018_01_01: [art('LPF, art. L180', 'LEGIARTI000036428464')],
}

const L186_SOURCES: Versions<L186.Texte> = {
  Lpfl186_2009_01_01: [art('LPF, art. L186', 'LEGIARTI000020058462')],
}

/**
 * The tax reassessed: the RecoveredTax of the calendar, with 'income-tax'
 * and 'registration'. 'payroll-tax' is the taxe sur les salaires (L169 A,
 * 6°); 'withholding' a withholding of the company as payer (see
 * `withholding`); 'vehicle-taxes' the taxes of the CIBS on vehicles (CIBS
 * L180-1, then L176). 'tvs' (the taxe sur les véhicules de sociétés of CGI
 * 1010, before 2022) has no rule here (`applicable: false`); 'other' takes
 * the general limit of L186.
 */
export type ReassessedTax = RecoveredTax | 'income-tax' | 'registration'

/**
 * The withholding reassessed: the prélèvements of CGI 117 quater and 125 A
 * (form 2777, L169 A, 2°), the retenue à la source of CGI 119 bis (form
 * 2777 for a non-resident, L169 A, last paragraph), and the retenues of
 * CGI 182 A, 182 A bis and 182 B (form 2494), which no text names: the
 * doctrine gives them the limit of L169, first paragraph (BOI-CF-PGR-10-20,
 * § 290).
 */
export type ReassessedWithholding = 'levy-117-quater-125-a' | 'withholding-119-bis' | 'non-resident-182'

export interface ReassessmentLimit {
  /** Last day the administration can reassess (31 December of the year the article names). */
  lastDay: string
  /** The article that gave it. */
  article: 'L169' | 'L169 A' | 'L174' | 'L176' | 'L180' | 'L186'
}

/**
 * Last day of the droit de reprise for a tax: IS and IR, the end of the
 * third year after the year the tax is due for (L169; tenth with a hidden
 * activity); CFE and CVAE likewise (L174; tenth with a hidden activity or a
 * flagrance report); VAT, the end of the third year after the year it became
 * exigible, and for an exercice that is not the calendar year, 31 December
 * of the third year after the year it closes in (L176); registration duties,
 * the end of the third year after the registration when the deed revealed
 * them (L180), otherwise the general limit (L186: sixth year after the
 * fait générateur); the taxe sur les salaires and the prélèvements of CGI
 * 117 quater and 125 A, the end of the third year after the year the tax is
 * due for, a hidden activity not extending it (L169 A, which applies L169,
 * first paragraph); the retenue of CGI 119 bis, likewise, tenth year with a
 * hidden activity (L169 A, last paragraph); the retenues of CGI 182 A, 182 A
 * bis and 182 B, third year (doctrine); the vehicle taxes of the CIBS, as
 * VAT (CIBS L180-1 from 2022, L176); other taxes, L186.
 *
 * `periodEnd`: for IS, the closing of the exercice (the tax is due for the
 * year of the closing); for CFE and CVAE, any day of the tax year; for VAT,
 * the day it became exigible (with `fiscalYearEnd`, the closing of the
 * exercice it belongs to, for an exercice that is not the calendar year);
 * for registration duties, the registration day; for the taxe sur les
 * salaires, any day of the year of the salaries; for a withholding, the day
 * the sums were due to the Trésor (BOI-CF-PGR-10-20, § 270: the year of
 * their exigibility); for the vehicle taxes, the day they became exigible;
 * for 'other', the fait générateur.
 */
export function reassessmentLimit(input: {
  asOf: string
  tax: ReassessedTax
  periodEnd: string
  /** Hidden activity (L169, L174, L176) or flagrance fiscale report (L174, L176). */
  hiddenActivity?: boolean
  /** VAT: closing of the exercice, when it is not the calendar year. */
  fiscalYearEnd?: string
  /** Registration: the deed revealed the duties without further search (L180). Default true. */
  dutiesRevealed?: boolean
  /** 'withholding': which one. Default 'levy-117-quater-125-a' (the same limit as the others without a hidden activity). */
  withholding?: ReassessedWithholding
}): Dated<ReassessmentLimit> {
  const asOf = day(input.asOf)
  const none = { applicable: false as const, asOf: input.asOf }
  const end = day(input.periodEnd)
  const general = (): Dated<ReassessmentLimit> => {
    const { texte } = L186.texteApplicable({ dateAppreciationIn: asOf })
    if (texte.tag === 'AucunTexte') return none
    const r = L186.droitDeReprise({ dateAppreciationIn: asOf, dateFaitGenerateurIn: end })
    return { applicable: true, asOf: input.asOf, version: texte.tag, sources: L186_SOURCES[texte.tag], lastDay: iso(r.dernierJour), article: 'L186' }
  }
  switch (input.tax) {
    case 'is':
    case 'income-tax': {
      const { texte } = L169.texteApplicable({ dateAppreciationIn: asOf })
      if (texte.tag === 'AucunTexte') return none
      const r = L169.droitDeReprise({ dateAppreciationIn: asOf, anneeImpositionIn: BigInt(end.year), activiteOcculteIn: input.hiddenActivity ?? false })
      return { applicable: true, asOf: input.asOf, version: texte.tag, sources: L169_SOURCES[texte.tag], lastDay: iso(r.dernierJour), article: 'L169' }
    }
    case 'cfe':
    case 'cvae': {
      const { texte } = L174.texteApplicable({ dateAppreciationIn: asOf })
      if (texte.tag === 'AucunTexte') return none
      const r = L174.droitDeReprise({
        dateAppreciationIn: asOf,
        impositionIn: input.tax === 'cfe' ? L174.Imposition.CotisationFonciereDesEntreprises(null) : L174.Imposition.CotisationSurLaValeurAjouteeDesEntreprises(null),
        anneeImpositionIn: BigInt(end.year),
        activiteOcculteOuFlagranceIn: input.hiddenActivity ?? false,
      })
      if (!r.concerne) return none
      return { applicable: true, asOf: input.asOf, version: texte.tag, sources: L174_SOURCES[texte.tag], lastDay: iso(r.dernierJour), article: 'L174' }
    }
    case 'vat': {
      const { texte } = L176.texteApplicable({ dateAppreciationIn: asOf })
      if (texte.tag === 'AucunTexte') return none
      const fy = input.fiscalYearEnd ?? null
      const r = L176.droitDeReprise({
        dateAppreciationIn: asOf,
        dateExigibiliteIn: end,
        exerciceNonCivilIn: fy != null && !fy.endsWith('-12-31'),
        clotureDeLExerciceIn: day(fy ?? input.periodEnd),
        activiteOcculteOuFlagranceIn: input.hiddenActivity ?? false,
      })
      return { applicable: true, asOf: input.asOf, version: texte.tag, sources: L176_SOURCES[texte.tag], lastDay: iso(r.dernierJour), article: 'L176' }
    }
    case 'registration': {
      const { texte } = L180.texteApplicable({ dateAppreciationIn: asOf })
      if (texte.tag === 'AucunTexte') return none
      const r = L180.droitDeReprise({ dateAppreciationIn: asOf, dateEnregistrementIn: end, exigibiliteSuffisammentReveleeIn: input.dutiesRevealed ?? true })
      if (!r.delaiOpposable) {
        const g = general()
        return g.applicable ? { ...g, sources: [...L180_SOURCES[texte.tag], ...g.sources] } : g
      }
      return { applicable: true, asOf: input.asOf, version: texte.tag, sources: L180_SOURCES[texte.tag], lastDay: iso(r.dernierJour), article: 'L180' }
    }
    case 'payroll-tax':
    case 'withholding': {
      const kind = input.tax === 'payroll-tax' ? 'payroll-tax' : (input.withholding ?? 'levy-117-quater-125-a')
      if (kind === 'non-resident-182') {
        const { texte } = L169.texteApplicable({ dateAppreciationIn: asOf })
        if (texte.tag === 'AucunTexte') return none
        const r = L169.droitDeReprise({ dateAppreciationIn: asOf, anneeImpositionIn: BigInt(end.year), activiteOcculteIn: false })
        return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [...L169_SOURCES[texte.tag], NON_RESIDENT_WITHHOLDING_DOCTRINE], lastDay: iso(r.dernierJour), article: 'L169' }
      }
      const { texte } = L169A.texteApplicable({ dateAppreciationIn: asOf })
      if (texte.tag === 'AucunTexte') return none
      const imposition =
        kind === 'payroll-tax' ? L169A.Imposition.TaxeSurLesSalaires(null)
        : kind === 'withholding-119-bis' ? L169A.Imposition.RetenueALaSource119Bis(null)
        : L169A.Imposition.Prelevements117QuaterEt125A(null)
      const r = L169A.droitDeReprise({ dateAppreciationIn: asOf, impositionIn: imposition, anneeImpositionIn: BigInt(end.year), activiteOcculteIn: input.hiddenActivity ?? false })
      if (!r.concerne) return none
      const l169 = L169.texteApplicable({ dateAppreciationIn: asOf }).texte
      const sources = [...L169A_SOURCES[texte.tag], ...(l169.tag === 'AucunTexte' ? [] : L169_SOURCES[l169.tag])]
      return { applicable: true, asOf: input.asOf, version: texte.tag, sources, lastDay: iso(r.dernierJour), article: 'L169 A' }
    }
    case 'vehicle-taxes': {
      const cibs = cibsProcedures(asOf)
      if (!cibs) return none
      const v = reassessmentLimit({ ...input, tax: 'vat', withholding: undefined })
      return v.applicable ? { ...v, sources: [...cibs, ...v.sources] } : v
    }
    case 'other':
      return general()
    default:
      return none
  }
}

// Remission and transaction (LPF L247, L251)

const L247_SOURCES: Versions<L247.Texte> = {
  Lpfl247_2014_05_30: [art('LPF, art. L247 (version 2014-2018)', 'LEGIARTI000029012242')],
  Lpfl247_2018_10_25: [art('LPF, art. L247 (version October-December 2018)', 'LEGIARTI000037526861')],
  Lpfl247_2018_12_31: [art('LPF, art. L247 (version 2019-2021)', 'LEGIARTI000037988586')],
  Lpfl247_2022_01_01: [art('LPF, art. L247 (version 2022-2024)', 'LEGIARTI000044874424')],
  Lpfl247_2024_06_02: [art('LPF, art. L247', 'LEGIARTI000049633806')],
  Lpfl247_2027_01_01: [art('LPF, art. L247 (version from 2027)', 'LEGIARTI000053189729')],
}

const L251_SOURCES: Versions<L251.Texte> = {
  Lpfl251_1982_01_01: [art('LPF, art. L251', 'LEGIARTI000006315536')],
}

export type RemissionItem = 'interest' | 'surcharge' | 'fine' | 'duty' | 'collection-costs'

/**
 * What the administration can grant on an item of the tax debt (LPF L247):
 * a gracious remission of a direct tax (IS, CFE) only for hardship (gêne ou
 * indigence), never of VAT, registration duties and the like
 * (`indirectTax`); of fines, surcharges and the intérêt de retard once they
 * and the tax are final (définitives); of collection costs and moratory
 * interest; a transaction lowering fines, surcharges and interest while they
 * are not final, except with dilatory manoeuvres (and, until 24 October
 * 2018, when the administration considers criminal proceedings). A
 * transaction once final closes any litigation on the penalties and the
 * duties (L251). The administration decides; the rule says what it may do.
 */
export function penaltyRemission(input: {
  asOf: string
  item: RemissionItem
  /** The penalties and the tax they add to are final (no claim or appeal left). Default true. */
  final?: boolean
  /** 'duty': VAT, registration duties, contributions indirectes (no remission). */
  indirectTax?: boolean
  /** 'duty' of a direct tax: impossibility to pay because of hardship. */
  hardship?: boolean
  dilatoryManoeuvres?: boolean
  criminalProceedingsConsidered?: boolean
}): Dated<{ graciousRemissionPossible: boolean; transactionPossible: boolean; transactionClosesLitigation: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = L247.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const element =
    input.item === 'interest' ? L247.Element.InteretDeRetard(null)
    : input.item === 'surcharge' || input.item === 'fine' ? L247.Element.AmendeOuMajoration(null)
    : input.item === 'collection-costs' ? L247.Element.FraisDePoursuites(null)
    : input.indirectTax ? L247.Element.ImpotSansRemise(null)
    : L247.Element.ImpotDirect(null)
  const r = L247.remise({
    dateAppreciationIn: asOf,
    elementIn: element,
    definitivesIn: input.final ?? true,
    geneOuIndigenceIn: input.hardship ?? false,
    manoeuvresDilatoiresIn: input.dilatoryManoeuvres ?? false,
    actionPubliqueEnvisageeIn: input.criminalProceedingsConsidered ?? false,
  })
  const sources = [...L247_SOURCES[texte.tag]]
  const t = L251.texteApplicable({ dateAppreciationIn: asOf }).texte
  let closes = false
  if (t.tag !== 'AucunTexte' && r.transactionPossible) {
    closes = L251.transaction({ dateAppreciationIn: asOf, definitiveIn: true, refuseeEtPorteeAuTribunalIn: false }).contentieuxFerme
    sources.push(...L251_SOURCES[t.tag])
  }
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources, graciousRemissionPossible: r.remiseGracieusePossible, transactionPossible: r.transactionPossible, transactionClosesLitigation: closes }
}

// Réclamation deadline (LPF R*196-1)

const R1961_SOURCES: Versions<R1961.Texte> = {
  Lpfr1961_2013_07_21: [art('LPF, art. R*196-1 (version 2013-2026)', 'LEGIARTI000027734505')],
  Lpfr1961_2026_07_30: [art('LPF, art. R*196-1', 'LEGIARTI000054553358')],
}

/**
 * Starting point of a réclamation (R*196-1): 'assessment', the mise en
 * recouvrement of the roll or the notification of the avis de mise en
 * recouvrement (a); 'payment', the payment of a tax paid without roll or
 * avis (b); 'event', the event that founds the claim (c); until 29 July
 * 2026 also 'new-notice' (a new avis correcting a dispatch error),
 * 'withholding' (retenues à la source) and 'wrong-assessment' (taxes
 * charged wrongly or twice).
 */
export type ClaimStart = 'assessment' | 'payment' | 'event' | 'new-notice' | 'withholding' | 'wrong-assessment'

const CLAIM_START: Record<ClaimStart, R1961.Point> = {
  assessment: R1961.Point.MiseEnRecouvrement(null),
  payment: R1961.Point.Versement(null),
  event: R1961.Point.Evenement(null),
  'new-notice': R1961.Point.NouvelAvis(null),
  withholding: R1961.Point.RetenueALaSource(null),
  'wrong-assessment': R1961.Point.CotisationATort(null),
}

const R1962_SOURCES: Versions<R1962.Texte> = {
  Lpfr1962_2013_07_21: [art('LPF, art. R*196-2 (version 2013-2023)', 'LEGIARTI000027734501')],
  Lpfr1962_2023_03_10: [art('LPF, art. R*196-2 (version 2023-2026)', 'LEGIARTI000047280419')],
  Lpfr1962_2026_07_30: [art('LPF, art. R*196-2', 'LEGIARTI000054553347')],
}

const LOCAL_CLAIM_START: Record<ClaimStart, R1962.Point | null> = {
  assessment: R1962.Point.MiseEnRecouvrement(null),
  event: R1962.Point.Evenement(null),
  'new-notice': R1962.Point.NouvelAvis(null),
  'wrong-assessment': R1962.Point.CotisationATort(null),
  payment: R1962.Point.Versement(null),
  withholding: null,
}

/**
 * Last day to file a réclamation. Other than the local direct taxes
 * (R*196-1): 31 December of the second year after the starting point (a,
 * b, c); of the year after it for the cases of the second paragraph (until
 * 29 July 2026). Local direct taxes and their annexed taxes, the CFE among
 * them (`localDirectTax`, R*196-2): 31 December of the year after the roll
 * or avis de mise en recouvrement ('assessment', since 10 March 2023 also a
 * titre de perception), the event, the new notice correcting a dispatch
 * error and the year the company learnt of a tax charged wrongly or twice
 * (these two until 29 July 2026), or the payment of a tax paid without roll.
 * `lastDay` is null when the article gives no deadline for the case.
 */
export function claimDeadline(input: { asOf: string; kind: ClaimStart; eventDate: string; localDirectTax?: boolean }): Dated<{ lastDay: string | null }> {
  const asOf = day(input.asOf)
  if (input.localDirectTax) {
    const { texte } = R1962.texteApplicable({ dateAppreciationIn: asOf })
    if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
    const point = LOCAL_CLAIM_START[input.kind]
    const r = point === null ? null : R1962.delai({ dateAppreciationIn: asOf, pointDeDepartIn: point, datePointDeDepartIn: day(input.eventDate) })
    return { applicable: true, asOf: input.asOf, version: texte.tag, sources: R1962_SOURCES[texte.tag], lastDay: r !== null && r.concerne ? iso(r.dernierJour) : null }
  }
  const { texte } = R1961.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = R1961.delai({ dateAppreciationIn: asOf, pointDeDepartIn: CLAIM_START[input.kind], datePointDeDepartIn: day(input.eventDate), impotDirectLocalIn: false })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: R1961_SOURCES[texte.tag], lastDay: r.concerne ? iso(r.dernierJour) : null }
}

// Droit à l'erreur (CRPA L123-1, with CGI 1727 V)

const L1231_SOURCES: Versions<L1231.Texte> = {
  Relationsentrelepublicetladministrationl1231_2018_08_12: [art("Code des relations entre le public et l'administration, art. L123-1", 'LEGIARTI000037309224')],
}

/**
 * Droit à l'erreur: no sanction for a first failure to apply a rule (or a
 * material error) regularised spontaneously or within the delay the
 * administration set, in good faith, unless the sanction is excluded (EU
 * law, health, safety, environment, contracts, regulators; CRPA L123-1).
 * Tax penalties have their own text: for the intérêt de retard the
 * reduction is CGI 1727 V (50 % on a spontaneous corrective return paid
 * with the duties, `interestReductionPercent`; lateInterest computes it) or
 * LPF L62 in an audit (30 %).
 */
export function rightToError(input: {
  asOf: string
  firstOffence: boolean
  goodFaith: boolean
  regularisedSpontaneously: boolean
  /** Sanction of the 1° to 4° of L123-1 (EU law, health, contracts, regulators). */
  excludedSanction?: boolean
  /** 1727 V: the duties were paid with the corrective return. Default true. */
  dutiesPaid?: boolean
}): Dated<{ surchargeWaived: boolean; interestReductionPercent: number }> {
  const asOf = day(input.asOf)
  const { texte } = L1231.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = L1231.sanction({
    dateAppreciationIn: asOf,
    premiereFoisOuErreurMaterielleIn: input.firstOffence,
    regulariseeIn: input.regularisedSpontaneously,
    mauvaiseFoiOuFraudeIn: !input.goodFaith,
    sanctionExclueDuDroitALErreurIn: input.excludedSanction ?? false,
  })
  const sources = [...L1231_SOURCES[texte.tag]]
  let reduction = 0
  const t = C1727.texteApplicable({ dateAppreciationIn: asOf }).texte
  if (t.tag !== 'AucunTexte') {
    const i = C1727.interetDeRetard({
      dateAppreciationIn: asOf, dateExigibiliteIn: asOf, dateArretIn: asOf, montantIn: 0n,
      indicationExpresseIn: false, impotSurLeRevenuOuLesSocietesIn: true, manquementDelibereIn: !input.goodFaith,
      insuffisanceIn: 0n, baseImpositionIn: 0n,
      declarationRectificativeSpontaneeIn: input.regularisedSpontaneously, avantExpirationDuDroitDeRepriseIn: true,
      droitsPayesOuPlanAccepteIn: input.dutiesPaid ?? true,
    })
    reduction = percentOf(i.reduction)
    sources.push(...C1727_SOURCES[t.tag])
  }
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources, surchargeWaived: r.sanctionEcartee, interestReductionPercent: reduction }
}

// Director held liable (LPF L267)

const L267_SOURCES: Versions<L267.Texte> = {
  Lpfl267_2010_05_01: [art('LPF, art. L267 (version 2010-2019)', 'LEGIARTI000022175305')],
  Lpfl267_2020_01_01: [art('LPF, art. L267', 'LEGIARTI000039278622')],
}

/**
 * LPF L267: a director (de droit or de fait) responsible for fraudulent
 * manoeuvres, or for a serious and repeated failure to meet the tax
 * obligations, that made the recovery of the company's taxes and penalties
 * impossible can be held jointly liable for them by the president of the
 * tribunal judiciaire (tribunal de grande instance until 2019), on the
 * comptable's summons, unless another text already makes them liable. The
 * conditions are the court's to judge; with the facts given, the rule says
 * whether they are met. Without them, it gives the conditions only.
 */
export function directorTaxLiability(input: {
  asOf: string
  fraudOrSeriousRepeatedBreach?: boolean
  recoveryMadeImpossible?: boolean
  alreadyLiableUnderAnotherText?: boolean
}): Dated<{ jointLiabilityPossible: boolean; court: 'tribunal-de-grande-instance' | 'tribunal-judiciaire'; conditions: string[] }> {
  const asOf = day(input.asOf)
  const { texte } = L267.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = L267.responsabilite({
    dateAppreciationIn: asOf,
    manoeuvresOuInobservationGraveEtRepeteeIn: input.fraudOrSeriousRepeatedBreach ?? false,
    recouvrementRenduImpossibleIn: input.recoveryMadeImpossible ?? false,
    dejaTenuParUneAutreDispositionIn: input.alreadyLiableUnderAnotherText ?? false,
  })
  return {
    applicable: true, asOf: input.asOf, version: texte.tag, sources: L267_SOURCES[texte.tag],
    jointLiabilityPossible: r.responsabiliteSolidairePossible,
    court: r.juridiction.tag === 'TribunalDeGrandeInstance' ? 'tribunal-de-grande-instance' : 'tribunal-judiciaire',
    conditions: ['fraudulent-manoeuvres-or-serious-repeated-breach', 'recovery-made-impossible', 'not-already-liable-under-another-text'],
  }
}

// Tax fraud (CGI 1741), information only

const C1741_SOURCES: Versions<C1741.Texte> = {
  Cgi1741_2018_01_01: [art('CGI, art. 1741 (version 2018)', 'LEGIARTI000036432362')],
  Cgi1741_2018_10_25: [art('CGI, art. 1741 (version 2018-2023)', 'LEGIARTI000037526294')],
  Cgi1741_2023_12_31: [art('CGI, art. 1741 (version 2024-2025)', 'LEGIARTI000048838817')],
  Cgi1741_2025_06_15: [art('CGI, art. 1741', 'LEGIARTI000051742509')],
  Cgi1741_2027_01_01: [art('CGI, art. 1741 (version 2027-2028)', 'LEGIARTI000054566825')],
  Cgi1741_2029_01_01: [art('CGI, art. 1741 (version from 2029)', 'LEGIARTI000052848545')],
}

/**
 * CGI 1741, as information only: when the omission is a dissimulation, the
 * offence of tax fraud needs it to exceed a tenth of the taxable sum or
 * 153 € (either one); the penalties the text sets are 5 years and
 * 500 000 €, 7 years and 3 000 000 € when aggravated (organised gang,
 * foreign accounts or entities, false identity, domiciliation abroad...),
 * and from 25 October 2018 the fine can reach twice the proceeds. The
 * fraudulent intent is for the judge; this is no legal advice.
 */
export function taxFraudOffence(input: { asOf: string; dutiesCents: number; dutiesShareBp: number; aggravated?: boolean }): Dated<{
  thresholdExceeded: boolean
  maxPrisonYears: number
  maxFineCents: number
  fineUpToTwiceProceeds: boolean
}> {
  const asOf = day(input.asOf)
  const { texte } = C1741.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  if (!Number.isSafeInteger(input.dutiesShareBp) || input.dutiesShareBp < 0) throw new RangeError(`dutiesShareBp must be a whole number of basis points, got ${input.dutiesShareBp}`)
  const r = C1741.peines({
    dateAppreciationIn: asOf,
    dissimulationIn: nonNegative(input.dutiesCents, 'dutiesCents'),
    partDeLaSommeImposableIn: R.Decimal.of(String(input.dutiesShareBp / 10_000)),
    circonstanceAggravanteIn: input.aggravated ?? false,
  })
  return {
    applicable: true, asOf: input.asOf, version: texte.tag, sources: C1741_SOURCES[texte.tag],
    thresholdExceeded: r.seuilDeDissimulationDepasse, maxPrisonYears: Number(r.emprisonnementAnnees), maxFineCents: cents(r.amendeMaximale), fineUpToTwiceProceeds: r.amendeDoublableAuProduit,
  }
}

// Late social contributions (CSS R243-16, R243-18)

const R24316_SOURCES: Versions<R24316.Texte> = {
  Securitesocialer24316_2016_11_24: [art('CSS, art. R243-16 (version 2016-2019)', 'LEGIARTI000033476822')],
  Securitesocialer24316_2020_01_01: [art('CSS, art. R243-16', 'LEGIARTI000039222580')],
}

const R24318_SOURCES: Versions<R24318.Texte> = {
  Securitesocialer24318_2014_01_01: [art('CSS, art. R243-18 (version 2014-2018)', 'LEGIARTI000028273766')],
  Securitesocialer24318_2018_03_12: [art('CSS, art. R243-18 (version 2018-2019)', 'LEGIARTI000036703549')],
  Securitesocialer24318_2019_07_08: [art('CSS, art. R243-18 (version July-December 2019)', 'LEGIARTI000038787091')],
  Securitesocialer24318_2020_01_01: [art('CSS, art. R243-18 (version 2020-2023)', 'LEGIARTI000039222589')],
  Securitesocialer24318_2023_04_14: [art('CSS, art. R243-18', 'LEGIARTI000047437198')],
}

/**
 * Late surcharge on contributions collected by the URSSAF paid after their
 * due date: 5 %, plus 0.2 % a month or fraction of a month elapsed from the
 * due date (CSS R243-16 from 2020; R243-18 before, 0.4 % a month until 11
 * March 2018). A month counts once any part of it has elapsed, from the due
 * day to the same day of the next month. The schedule specific to audits
 * (R243-18 before 2020) is not computed. Not applicable before 2018.
 */
export function socialLateSurcharge(input: { asOf: string; dueDate: string; paidOn?: string | null; contributionsCents: number }): Dated<{
  initialRateBp: number
  monthlyRateBp: number
  months: number
  initialSurchargeCents: number
  complementarySurchargeCents: number
  surchargeCents: number
}> {
  const asOf = day(input.asOf)
  if (input.asOf < '2018-01-01') return { applicable: false, asOf: input.asOf }
  const args = {
    dateAppreciationIn: asOf,
    dateExigibiliteIn: day(input.dueDate),
    datePaiementIn: day(input.paidOn ?? input.asOf),
    cotisationsIn: nonNegative(input.contributionsCents, 'contributionsCents'),
  }
  const shape = (r: { tauxInitial: R.Decimal; tauxMensuel: R.Decimal; nombreDeMois: bigint; majorationInitiale: R.Money; majorationComplementaire: R.Money; majoration: R.Money }) => ({
    initialRateBp: bp(r.tauxInitial), monthlyRateBp: bp(r.tauxMensuel), months: Number(r.nombreDeMois),
    initialSurchargeCents: cents(r.majorationInitiale), complementarySurchargeCents: cents(r.majorationComplementaire), surchargeCents: cents(r.majoration),
  })
  const t16 = R24316.texteApplicable({ dateAppreciationIn: asOf }).texte
  if (t16.tag === 'Securitesocialer24316_2020_01_01') {
    return { applicable: true, asOf: input.asOf, version: t16.tag, sources: R24316_SOURCES[t16.tag], ...shape(R24316.majorationDeRetard(args)) }
  }
  const t18 = R24318.texteApplicable({ dateAppreciationIn: asOf }).texte
  if (t18.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  return { applicable: true, asOf: input.asOf, version: t18.tag, sources: nonEmpty(R24318_SOURCES[t18.tag], t16.tag === 'AucunTexte' ? undefined : R24316_SOURCES[t16.tag]), ...shape(R24318.majorationDeRetard(args)) }
}

// Remission of social surcharges (CSS R243-20)

const R24320_SOURCES: Versions<R24320.Texte> = {
  Securitesocialer24320_2016_11_24: [art('CSS, art. R243-20 (version 2016-2018)', 'LEGIARTI000033476773')],
  Securitesocialer24320_2018_03_12: [art('CSS, art. R243-20 (version 2018-2019)', 'LEGIARTI000036703536')],
  Securitesocialer24320_2019_07_08: [art('CSS, art. R243-20 (version July-December 2019)', 'LEGIARTI000038787071')],
  Securitesocialer24320_2020_01_01: [art('CSS, art. R243-20', 'LEGIARTI000039222642')],
}

export type SocialSurchargeItem = 'initial' | 'complementary' | 'declaration-penalty' | 'undeclared-work'

const SOCIAL_ITEM: Record<SocialSurchargeItem, R24320.Majoration> = {
  initial: R24320.Majoration.MajorationInitiale(null),
  complementary: R24320.Majoration.MajorationComplementaire(null),
  'declaration-penalty': R24320.Majoration.PenaliteDeclarative(null),
  'undeclared-work': R24320.Majoration.TravailDissimuleOuReiteration(null),
}

/**
 * Whether the URSSAF can remit a surcharge or penalty (CSS R243-20): the
 * request is admissible once the contributions are paid (or, from 2020, a
 * payment plan signed); the complementary surcharge only when the
 * contributions were paid within 30 days of their due date, or for force
 * majeure; never the surcharges of undeclared work or repeated failure.
 * `fullRemission`: the text allows a total remission (from 2020; before, a
 * reduction). The director or the commission de recours amiable decides.
 */
export function socialSurchargeRemission(input: {
  asOf: string
  item?: SocialSurchargeItem
  /** Days between the due date and the payment (or give dueDate and paidOn). */
  paidWithinDays?: number
  dueDate?: string
  paidOn?: string
  contributionsPaid?: boolean
  paymentPlan?: boolean
  forceMajeure?: boolean
  /**
   * Accepted, without effect: the automatic remission for a DSN filed on
   * time (CSS R243-19-1) was repealed on 1 January 2020 and is not held.
   */
  dsnFiledOnTime?: boolean
}): Dated<{ requestAdmissible: boolean; remissionPossible: boolean; fullRemission: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = R24320.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const due = input.dueDate ?? input.asOf
  const paid = input.paidOn ?? (input.paidWithinDays != null ? plusDays(due, Number(whole(input.paidWithinDays, 'paidWithinDays'))) : input.asOf)
  const r = R24320.remise({
    dateAppreciationIn: asOf,
    majorationIn: SOCIAL_ITEM[input.item ?? 'complementary'],
    cotisationsRegleesIn: input.contributionsPaid ?? true,
    planDApurementIn: input.paymentPlan ?? false,
    dateLimiteExigibiliteIn: day(due),
    datePaiementIn: day(paid),
    forceMajeureIn: input.forceMajeure ?? false,
  })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: R24320_SOURCES[texte.tag], requestAdmissible: r.demandeRecevable, remissionPossible: r.remisePossible, fullRemission: r.remiseTotalePossible }
}

// DSN late penalty (CSS R243-12)

const R24312_SOURCES: Versions<R24312.Texte> = {
  Securitesocialer24312_2018_01_01: [art('CSS, art. R243-12 (version 2018-2019)', 'LEGIARTI000034668572')],
  Securitesocialer24312_2020_01_01: [art('CSS, art. R243-12', 'LEGIARTI000039222430')],
}

/**
 * Penalty for a DSN filed late (CSS R243-12, from 2020): 1.5 % of the
 * monthly social security ceiling per employee (the headcount of the last
 * DSN) for each month or fraction of a month late; capped at 150 % of the
 * ceiling per company when the delay is five days or less, once a calendar
 * year (`capUsedThisYear`). The ceiling is the one in force on the due date
 * (monthlyCeilingOn) unless given. Before 2020 the penalty was CSS R133-14,
 * III, not held: not applicable.
 */
export function dsnLatePenalty(input: {
  asOf: string
  /** Headcount of the last DSN; default 1 (the penalty per employee). */
  employees?: number
  dueDate: string
  filedOn?: string | null
  capUsedThisYear?: boolean
  monthlyCeilingCents?: number
}): Dated<{ monthsLate: number; withinFiveDays: boolean; capped: boolean; monthlyCeilingCents: number; penaltyCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = R24312.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag !== 'Securitesocialer24312_2020_01_01') return { applicable: false, asOf: input.asOf }
  const ceiling = input.monthlyCeilingCents != null ? nonNegative(input.monthlyCeilingCents, 'monthlyCeilingCents') : monthlyCeilingOn(day(input.dueDate))
  if (ceiling == null) return { applicable: false, asOf: input.asOf }
  const r = R24312.penalite({
    dateAppreciationIn: asOf,
    dateEcheanceIn: day(input.dueDate),
    dateProductionIn: day(input.filedOn ?? input.asOf),
    salariesIn: whole(input.employees ?? 1, 'employees'),
    plafondMensuelIn: ceiling,
    plafonnementDejaUtiliseIn: input.capUsedThisYear ?? false,
  })
  return {
    applicable: true, asOf: input.asOf, version: texte.tag, sources: R24312_SOURCES[texte.tag],
    monthsLate: Number(r.nombreDeMois), withinFiveDays: r.cinqJoursAuPlus, capped: r.plafonnee, monthlyCeilingCents: cents(ceiling), penaltyCents: cents(r.penalite),
  }
}
