/** Commercial law: payment terms between professionals. */

import { art, day, type Dated, type LawSource } from './common.js'
import * as Payment from '../generated/Ccom_l441_10.js'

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
