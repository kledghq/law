/** Commercial law: payment terms between professionals, the form of the SIREN and SIRET numbers. */

import { art, cents, day, iso, type Dated, type LawSource } from './common.js'
import * as Payment from '../generated/Ccom_l441_10.js'
import * as Invoicing from '../generated/Ccom_l441_9.js'
import * as Indemnity from '../generated/Ccom_d441_5.js'
import * as Export from '../generated/Ccom_l441_12.js'
import * as Sirene from '../generated/Ccom_r123_221.js'

// Payment terms between professionals (Code de commerce art. L441-10, I)

export interface PaymentDueDateInput {
  /** Issue day of the invoice, the day the law is read on. */
  asOf: string
  /** Periodic invoice (CGI 289, I, 3 until 2026; CIBS L216-34 from 2027): 45 days; default false. */
  periodic?: boolean
}

export interface PaymentDueDate {
  /** The latest due date of the general rule (yyyy-mm-dd). */
  maxDueDate: string
  /** 60 days after the invoice. */
  sixtyDays: string
  /** 45 days, then the end of that month (one reading of "45 jours fin de mois" the DGCCRF admits). */
  fortyFiveDaysThenEndOfMonth: string
  /** End of the month of the invoice, then 45 days (the other reading). */
  endOfMonthThenFortyFiveDays: string
}

const PAYMENT_SOURCES: Record<Exclude<Payment.Texte['tag'], 'AucunTexte'>, LawSource[]> = {
  Ccom2019: [art('Code de commerce, art. L441-10, I (version 2019-2026)', 'LEGIARTI000038414392')],
  Ccom2027: [art('Code de commerce, art. L441-10, I', 'LEGIARTI000054567689')],
}

/**
 * Latest due date an invoice issued on `asOf` may carry under the general
 * rule of L441-10 (60 days, or 45 days end of month under either reading).
 * Longer terms are legal in the cases of L441-11 and L441-12: a warning,
 * never a refusal.
 */
export function maxPaymentDueDate(input: PaymentDueDateInput): Dated<PaymentDueDate> {
  const asOf = day(input.asOf)
  const { texte } = Payment.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Payment.delaiMaximalPaiement({ dateAppreciationIn: asOf, facturePeriodiqueIn: input.periodic ?? false })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: PAYMENT_SOURCES[texte.tag],
    maxDueDate: r.echeanceMaximale.toString(),
    sixtyDays: r.soixanteJours.toString(),
    fortyFiveDaysThenEndOfMonth: r.quaranteCinqJoursPuisFinDeMois.toString(),
    endOfMonthThenFortyFiveDays: r.finDeMoisPuisQuaranteCinqJours.toString(),
  }
}

// Default term and agreed terms (Code de commerce art. L441-10, I)

export interface PaymentTermInput {
  /** Issue day of the invoice, the day the law is read on. */
  asOf: string
  /** Day the goods were received or the service performed: the 30 days of the default term run from it. */
  receivedOrPerformedOn: string
  /** Due date agreed in the conditions of sale or between the parties; omit when nothing is agreed. */
  agreedDueDate?: string
  /** Periodic invoice: the agreed term is capped at 45 days; default false. */
  periodic?: boolean
  /** "45 jours fin de mois" expressly stipulated by contract; default false: 60 days. */
  endOfMonthExpresslyAgreed?: boolean
}

export interface PaymentTerm {
  /** Default due date: 30 days after receipt or performance (I, al. 1). */
  defaultDueDate: string
  /** Latest day an agreed term may reach: 60 days, 45 days end of month expressly stipulated, or 45 days for a periodic invoice. */
  agreedTermCap: string
  /** The due date that applies: the agreed one, else the default one. */
  dueDate: string
  /** The agreed due date is within its cap; true when nothing is agreed. */
  withinCap: boolean
}

/**
 * Payment term of an invoice under L441-10, I: when nothing is agreed, 30
 * days after the goods are received or the service performed (not after the
 * invoice); an agreed term applies within its caps. "45 jours fin de mois"
 * takes the latest of the readings, as maxPaymentDueDate does.
 */
export function paymentTerm(input: PaymentTermInput): Dated<PaymentTerm> {
  const asOf = day(input.asOf)
  const { texte } = Payment.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Payment.delaiDeReglement({
    dateAppreciationIn: asOf,
    dateReceptionOuExecutionIn: day(input.receivedOrPerformedOn),
    delaiConvenuIn: input.agreedDueDate !== undefined,
    echeanceConvenueIn: day(input.agreedDueDate ?? input.asOf),
    facturePeriodiqueIn: input.periodic ?? false,
    finDeMoisStipuleeIn: input.endOfMonthExpresslyAgreed ?? false,
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: PAYMENT_SOURCES[texte.tag],
    defaultDueDate: r.echeanceSuppletive.toString(),
    agreedTermCap: r.plafondDuDelaiConvenu.toString(),
    dueDate: r.echeance.toString(),
    withinCap: r.dansLesPlafonds,
  }
}

// Payment mentions of invoices between professionals (C. com. L441-9, I; D441-5)

export interface LatePaymentMentions {
  /** The invoice must show the payment date, the early-payment discount terms, the late-payment penalty rate and the fixed recovery indemnity. */
  paymentMentionsRequired: boolean
  /** The purchase order number must be shown (one was issued by the buyer). */
  purchaseOrderNumberRequired: boolean
  /** Fixed indemnity for recovery costs (D441-5), cents. */
  recoveryIndemnityCents: number
  /** Maximum administrative fine for a breach of L441-9, I (II), cents. */
  maxFineCents: number
}

/**
 * Mentions an invoice for a professional purchase must carry (C. com.
 * L441-9, I): payment date, discount terms, late-payment penalty rate, the
 * amount of the fixed recovery indemnity (40 €, D441-5), and the purchase
 * order number when there is one; with the fine of L441-9, II.
 */
export function latePaymentMentions(input: { asOf: string; professionalPurchase: boolean; purchaseOrder?: boolean; legalPerson?: boolean; repeated?: boolean }): Dated<LatePaymentMentions> {
  const d = day(input.asOf)
  const r = Invoicing.mentionsDeReglement({ dateAppreciationIn: d, activiteProfessionnelleIn: input.professionalPurchase, bonDeCommandeEtabliIn: input.purchaseOrder ?? false, personneMoraleIn: input.legalPerson ?? true, reiterationIn: input.repeated ?? false })
  if (!r.applicable) return { applicable: false, asOf: input.asOf }
  const t = Invoicing.texteApplicable({ dateAppreciationIn: d }).texte.tag
  const i = Indemnity.indemniteForfaitaire({ dateAppreciationIn: d })
  const ti = Indemnity.texteApplicable({ dateAppreciationIn: d }).texte.tag
  const sources: LawSource[] = [
    art('C. com., art. L441-9', t === 'Ccoml4419_2027_01_01' ? 'LEGIARTI000054567625' : 'LEGIARTI000038414397'),
    art('C. com., art. D441-5', ti === 'Ccomd4415_2021_02_27' ? 'LEGIARTI000043197457' : 'LEGIARTI000026454267'),
  ]
  return {
    applicable: true, asOf: input.asOf, version: t, sources,
    paymentMentionsRequired: r.dateDeReglement && r.tauxDesPenalites && r.indemniteForfaitaire && r.conditionsDEscompte,
    purchaseOrderNumberRequired: r.numeroBonDeCommande,
    recoveryIndemnityCents: cents(i.montant),
    maxFineCents: cents(r.amendeMaximale),
  }
}

// Payment term of purchases in franchise for export (C. com. L441-12)

/**
 * Purchases made in VAT franchise (CGI 275; CIBS L214-16, 2° from 2027) of
 * goods delivered as such outside the EU: up to 90 days after the invoice,
 * expressly stipulated; not for purchases of large companies. Penalties are
 * due without express stipulation or if the goods are not exported.
 */
export function exportPurchasePaymentTerm(input: { asOf: string; franchiseExportPurchase: boolean; largeCompany: boolean; expresslyStipulated: boolean; exportedAsSuch: boolean }): Dated<{ derogation: boolean; maxDueDate: string; penaltiesDue: boolean }> {
  const d = day(input.asOf)
  const r = Export.delaiExport({ dateAppreciationIn: d, achatEnFranchisePourExportIn: input.franchiseExportPurchase, grandeEntrepriseIn: input.largeCompany, delaiStipuleExpressementIn: input.expresslyStipulated, biensExportesEnLEtatIn: input.exportedAsSuch })
  if (!r.applicable) return { applicable: false, asOf: input.asOf }
  const t = Export.texteApplicable({ dateAppreciationIn: d }).texte.tag
  const id = { Ccoml44112_2019_04_26: 'LEGIARTI000038411644', Ccoml44112_2021_11_01: 'LEGIARTI000043750784', Ccoml44112_2027_01_01: 'LEGIARTI000053151434', AucunTexte: '' }[t]
  return { applicable: true, asOf: input.asOf, version: t, sources: [art('C. com., art. L441-12', id)], derogation: r.derogation, maxDueDate: iso(r.echeanceMaximale), penaltiesDue: r.penalitesExigibles }
}

// SIREN and SIRET (Code de commerce art. R123-221)

const SIRENE_SOURCES: Record<Exclude<Sirene.Texte['tag'], 'AucunTexte'>, LawSource[]> = {
  Ccomr123221_2007_03_27: [art('Code de commerce, art. R123-221 (version 2007-2022)', 'LEGIARTI000006258753')],
  Ccomr123221_2023_01_01: [art('Code de commerce, art. R123-221', 'LEGIARTI000046073469')],
}

/**
 * Whether a SIREN (nine digits) and a SIRET (the SIREN followed by the
 * establishment number: two to five digits until 2022, five from 2023) have
 * the form of R123-221 on `asOf`. Pass the SIRET to check both; the Luhn key
 * the INSEE uses is not in the article and is not checked.
 */
export function sireneNumberForm(input: { asOf: string; siren: string; siret?: string }): Dated<{ sirenConforming: boolean; siretConforming: boolean | null }> {
  const asOf = day(input.asOf)
  const { texte } = Sirene.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const complement = input.siret === undefined ? '' : input.siret.startsWith(input.siren) ? input.siret.slice(input.siren.length) : null
  const r = Sirene.formeDuNumero({
    dateAppreciationIn: asOf,
    seulementDesChiffresIn: /^\d+$/.test(input.siren),
    nombreDeChiffresIn: BigInt(input.siren.length),
    complementSeulementDesChiffresIn: complement !== null && /^\d*$/.test(complement),
    chiffresDuComplementIn: BigInt(complement?.length ?? 0),
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: SIRENE_SOURCES[texte.tag],
    sirenConforming: r.sirenConforme,
    siretConforming: input.siret === undefined ? null : complement !== null && r.siretConforme,
  }
}
