/**
 * When VAT is due and deductible: CGI art. 269 (exigibilité), 271, I, 2
 * (birth of the right to deduct) and 272, 1 (VAT of cancelled or unpaid
 * sales); from 1 January 2027, CIBS art. L214-2 to L214-14, L216-7 and
 * L224-2.
 */

import { art, cents, day, iso, money, type Dated, type LawSource } from './common.js'
import * as Cgi269 from '../generated/Cgi_269.js'
import * as Cgi271 from '../generated/Cgi_271.js'
import * as Cgi272 from '../generated/Cgi_272.js'
import * as Goods from '../generated/Cibs_l214_2.js'
import * as IntraEu from '../generated/Cibs_l214_3.js'
import * as Services from '../generated/Cibs_l214_6.js'
import * as ForeignServices from '../generated/Cibs_l214_7.js'
import * as NotSupplied from '../generated/Cibs_l214_12.js'
import * as Irrecoverable from '../generated/Cibs_l214_14.js'
import * as OnPayment from '../generated/Cibs_l216_7.js'
import * as DeductionDue from '../generated/Cibs_l224_2.js'

/**
 * - goods: a supply of goods (CGI 269, 2, a; CIBS L214-2);
 * - services: a supply of services taxed at the supplier (269, 2, c; L214-6);
 * - reverse_charged_services: services whose VAT the customer owes (269, 2, b bis with 283, 2; L214-7);
 * - intra_eu_acquisition: an intra-Community acquisition of goods (269, 2, d; L214-3).
 */
export type VatOperation = 'goods' | 'services' | 'reverse_charged_services' | 'intra_eu_acquisition'

/**
 * - supply: the fait générateur, the delivery of the goods or the performance of the service;
 * - payment: each receipt of the price;
 * - invoice: the debit of the customer's account, in practice the invoice (option for debits; from 2027, the issue of the invoice);
 * - invoice_or_15th_of_next_month: see intraEuVatDueDate.
 */
export type VatDueMoment = 'supply' | 'payment' | 'invoice' | 'invoice_or_15th_of_next_month'

const SOURCES_269: Record<Exclude<Cgi269.Texte['tag'], 'AucunTexte'>, string> = {
  Cgi269_2013_01_01: 'LEGIARTI000026949891',
  Cgi269_2014_12_22: 'LEGIARTI000029946758',
  Cgi269_2021_07_01: 'LEGIARTI000041471093',
  Cgi269_2022_01_01: 'LEGIARTI000042914678',
  Cgi269_2023_01_01: 'LEGIARTI000044983827',
}

const SOURCES_271: Record<Exclude<Cgi271.Texte['tag'], 'AucunTexte'>, string> = {
  Cgi271_2013_01_01: 'LEGIARTI000026949958',
  Cgi271_2020_01_01: 'LEGIARTI000037993421',
  Cgi271_2021_01_01: 'LEGIARTI000038049454',
  Cgi271_2021_07_01: 'LEGIARTI000043011939',
  Cgi271_2022_01_01: 'LEGIARTI000044983808',
  Cgi271_2023_01_01: 'LEGIARTI000046869042',
  Cgi271_2023_12_31: 'LEGIARTI000048835114',
  Cgi271_2026_02_21: 'LEGIARTI000053545646',
}

const SOURCES_272: Record<Exclude<Cgi272.Texte['tag'], 'AucunTexte'>, string> = {
  Cgi272_2007_01_01: 'LEGIARTI000006309466',
  Cgi272_2016_01_01: 'LEGIARTI000031817248',
}

const PARAGRAPH_269: Record<VatOperation, string> = { goods: '2, a', services: '2, c', reverse_charged_services: '2, b bis', intra_eu_acquisition: '2, d' }

const L214_2 = art('CIBS, art. L214-2', 'LEGIARTI000054525657')
const L214_3 = art('CIBS, art. L214-3', 'LEGIARTI000054525655')
const L214_6 = art('CIBS, art. L214-6', 'LEGIARTI000054525647')
const L214_7 = art('CIBS, art. L214-7', 'LEGIARTI000054525645')
const L214_9 = art('CIBS, art. L214-9', 'LEGIARTI000054525639')
const L214_12 = art('CIBS, art. L214-12', 'LEGIARTI000054525629')
const L214_14 = art('CIBS, art. L214-14', 'LEGIARTI000054525625')
const L216_7 = art('CIBS, art. L216-7', 'LEGIARTI000054525477')
const L222_2 = art('CIBS, art. L222-2', 'LEGIARTI000054525181')
const L224_2 = art('CIBS, art. L224-2', 'LEGIARTI000054525059')

const OPERATION: Record<VatOperation, () => Cgi269.Operation> = {
  goods: () => Cgi269.Operation.LivraisonDeBiens(null),
  services: () => Cgi269.Operation.PrestationDeServices(null),
  reverse_charged_services: () => Cgi269.Operation.PrestationDueParLePreneur(null),
  intra_eu_acquisition: () => Cgi269.Operation.AcquisitionIntracommunautaire(null),
}

const MOMENT: Record<Cgi269.Moment['tag'], VatDueMoment> = { FaitGenerateur: 'supply', Encaissement: 'payment', Debit: 'invoice', QuinzeDuMoisSuivant: 'invoice_or_15th_of_next_month' }

function operation(o: VatOperation): Cgi269.Operation {
  const make = OPERATION[o]
  if (!make) throw new RangeError(`Unknown operation: ${String(o)}`)
  return make()
}

interface Rule {
  version: string
  sources: LawSource[]
  dueOn: VatDueMoment
  advancePaymentsDue: boolean
}

/** The rule of the CIBS for an operation, null before 1 January 2027. */
function cibsRule(asOf: string, op: VatOperation, debitsOption: boolean): Rule | null {
  const dateAppreciationIn = day(asOf)
  if (op === 'goods') {
    const { texte } = Goods.texteApplicable({ dateAppreciationIn })
    if (texte.tag === 'AucunTexte') return null
    const r = Goods.exigibiliteLivraison({ dateAppreciationIn })
    return { version: texte.tag, sources: [L214_2], dueOn: 'supply', advancePaymentsDue: r.exigibleALaPerceptionAnticipee }
  }
  if (op === 'services') {
    const { texte } = Services.texteApplicable({ dateAppreciationIn })
    if (texte.tag === 'AucunTexte') return null
    const r = Services.exigibilitePrestation({ dateAppreciationIn, optionDebitsIn: debitsOption })
    return { version: texte.tag, sources: debitsOption ? [L214_6, L214_9] : [L214_6], dueOn: r.exigibleALEmissionDeLaFacture ? 'invoice' : 'payment', advancePaymentsDue: r.exigibleALaPerception }
  }
  if (op === 'reverse_charged_services') {
    const { texte } = ForeignServices.texteApplicable({ dateAppreciationIn })
    if (texte.tag === 'AucunTexte') return null
    const r = ForeignServices.exigibiliteServiceEtranger({ dateAppreciationIn })
    return { version: texte.tag, sources: [L214_7], dueOn: 'supply', advancePaymentsDue: r.exigibleALaPerceptionAnticipee }
  }
  const { texte } = IntraEu.texteApplicable({ dateAppreciationIn })
  if (texte.tag === 'AucunTexte') return null
  return { version: texte.tag, sources: [L214_3], dueOn: 'invoice_or_15th_of_next_month', advancePaymentsDue: false }
}

/**
 * When the VAT of an operation becomes due at the person liable for it, and
 * whether a payment received before that moment makes its share of the VAT
 * due at once. Goods: on delivery, and on advance payments received from
 * 1 January 2023. Services: on each receipt of the price or, with the
 * option for debits, on the invoice (a payment received before it still
 * counts). `asOf` is the day of the event checked (the payment, the
 * delivery or the invoice).
 */
export function vatDueRule(input: { asOf: string; operation: VatOperation; debitsOption?: boolean }): Dated<{ dueOn: VatDueMoment; advancePaymentsDue: boolean }> {
  const op = operation(input.operation)
  const debits = input.debitsOption ?? false
  const cibs = cibsRule(input.asOf, input.operation, debits)
  if (cibs) return { applicable: true, asOf: input.asOf, ...cibs }
  const dateAppreciationIn = day(input.asOf)
  const { texte } = Cgi269.texteApplicable({ dateAppreciationIn })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Cgi269.exigibilite({ dateAppreciationIn, operationIn: op, optionDebitsIn: debits })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [art(`CGI, art. 269, ${PARAGRAPH_269[input.operation]}`, SOURCES_269[texte.tag])],
    dueOn: MOMENT[r.moment.tag],
    advancePaymentsDue: r.acompteExigible,
  }
}

/**
 * When the VAT of a purchase becomes deductible: when it becomes due at the
 * person liable for it (CGI 271, I, 2; CIBS L222-2), so the rule of
 * vatDueRule with the supplier's option for debits. From 2027 the buyer
 * must also hold the invoice (see vatDeductionDue).
 */
export function vatDeductionRule(input: { asOf: string; operation: VatOperation; supplierDebitsOption?: boolean }): Dated<{ deductibleOn: VatDueMoment; advancePaymentsDeductible: boolean }> {
  const op = operation(input.operation)
  const debits = input.supplierDebitsOption ?? false
  const cibs = cibsRule(input.asOf, input.operation, debits)
  if (cibs) return { applicable: true, asOf: input.asOf, version: cibs.version, sources: [L222_2, ...cibs.sources], deductibleOn: cibs.dueOn, advancePaymentsDeductible: cibs.advancePaymentsDue }
  const dateAppreciationIn = day(input.asOf)
  const { texte } = Cgi271.texteApplicable({ dateAppreciationIn })
  const text269 = Cgi269.texteApplicable({ dateAppreciationIn }).texte
  if (texte.tag === 'AucunTexte' || text269.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Cgi271.naissanceDroitDeduction({ dateAppreciationIn, operationIn: op, optionDebitsRedevableIn: debits })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [art('CGI, art. 271, I, 2', SOURCES_271[texte.tag]), art(`CGI, art. 269, ${PARAGRAPH_269[input.operation]}`, SOURCES_269[text269.tag])],
    deductibleOn: MOMENT[r.moment.tag],
    advancePaymentsDeductible: r.acompteOuvreDroit,
  }
}

/**
 * From 1 January 2027 (CIBS L224-2): the right to deduct is due once the
 * VAT of the purchase has become due and the buyer holds the invoice (or
 * the document of L224-3), or the administration accepted other proofs.
 * No rule before: CGI 271, II then makes the invoice a condition of the
 * deduction, not of its date.
 */
export function vatDeductionDue(input: { asOf: string; vatDue: boolean; documentHeld: boolean; proofsAccepted?: boolean }): Dated<{ due: boolean }> {
  const dateAppreciationIn = day(input.asOf)
  const { texte } = DeductionDue.texteApplicable({ dateAppreciationIn })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = DeductionDue.exigibiliteDroitDeduction({ dateAppreciationIn, faitGenerateurIntervenuIn: input.vatDue, documentDetenuIn: input.documentHeld, preuvesAccepteesIn: input.proofsAccepted ?? false })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [L224_2], due: r.exigible }
}

export interface PartPaymentInput {
  /** Day of the payment. */
  asOf: string
  /** VAT of the whole operation, cents. */
  vatCents: number
  /** Price of the whole operation including tax, cents. */
  totalInclTaxCents: number
  /** The payment, cents. */
  paymentCents: number
}

/**
 * VAT made due by a payment of part of the price: the VAT of the operation
 * in proportion of the payment in the price including tax, rounded to the
 * nearest cent (CGI 269, 2, a and c: "à concurrence du montant encaissé";
 * CIBS L216-7). The law gives no formula: the caller gives the last payment
 * what is left, so the parts sum to the VAT.
 */
export function vatDueOnPayment(input: PartPaymentInput): Dated<{ dueCents: number }> {
  const dateAppreciationIn = day(input.asOf)
  const taxeIn = money(input.vatCents, 'vatCents')
  const prixIn = money(input.totalInclTaxCents, 'totalInclTaxCents')
  const paid = money(input.paymentCents, 'paymentCents')
  const cibs = OnPayment.texteApplicable({ dateAppreciationIn }).texte
  if (cibs.tag !== 'AucunTexte') {
    const r = OnPayment.taxeGrevantContrepartie({ dateAppreciationIn, taxeIn, prixIn, perceptionIn: paid })
    return { applicable: true, asOf: input.asOf, version: cibs.tag, sources: [L216_7], dueCents: cents(r.taxeConstatee) }
  }
  const { texte } = Cgi269.texteApplicable({ dateAppreciationIn })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Cgi269.taxeExigibleEncaissement({ dateAppreciationIn, taxeIn, prixIn, encaissementIn: paid })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CGI, art. 269, 2', SOURCES_269[texte.tag])], dueCents: cents(r.taxeExigible) }
}

export interface IntraEuDueDateInput {
  /** Day of the fait générateur: the delivery or the acquisition. */
  supplyDate: string
  /** Day the invoice was issued; absent or null: no invoice yet. */
  invoiceDate?: string | null
  /** The invoice is a deposit invoice (it does not cover the whole price). */
  depositInvoice?: boolean
  /** From 2027: an intra-European transfer of the company's own goods. */
  transfer?: boolean
}

/**
 * Day the VAT of an intra-Community acquisition (or the exempt supply)
 * becomes due: the 15th of the month after the supply, or the day of the
 * invoice when it is earlier and is not a deposit invoice (CGI 269, 2, d;
 * CIBS L214-3, where a transfer is always due on the 15th). The version is
 * the one in force on the day of the supply.
 */
export function intraEuVatDueDate(input: IntraEuDueDateInput): Dated<{ dueDate: string; fifteenthOfNextMonth: string }> {
  const supply = day(input.supplyDate)
  const invoiced = input.invoiceDate != null
  const invoice = invoiced ? day(input.invoiceDate as string) : supply
  const deposit = input.depositInvoice ?? false
  const cibs = IntraEu.texteApplicable({ dateAppreciationIn: supply }).texte
  if (cibs.tag !== 'AucunTexte') {
    const r = IntraEu.exigibiliteIntraEuropeenne({ dateAppreciationIn: supply, dateFaitGenerateurIn: supply, toutFactureIn: invoiced && !deposit, dateFactureIn: invoice, transfertIn: input.transfer ?? false })
    return { applicable: true, asOf: input.supplyDate, version: cibs.tag, sources: [L214_3], dueDate: iso(r.dateExigibilite), fifteenthOfNextMonth: iso(r.quinzeDuMoisSuivant) }
  }
  const { texte } = Cgi269.texteApplicable({ dateAppreciationIn: supply })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.supplyDate }
  const r = Cgi269.exigibiliteIntracommunautaire({ dateAppreciationIn: supply, dateFaitGenerateurIn: supply, factureDelivreeIn: invoiced, dateFactureIn: invoice, factureAcompteIn: deposit })
  return { applicable: true, asOf: input.supplyDate, version: texte.tag, sources: [art('CGI, art. 269, 2, d', SOURCES_269[texte.tag])], dueDate: iso(r.dateExigibilite), fifteenthOfNextMonth: iso(r.quinzeDuMoisSuivant) }
}

/**
 * - unpaid: the customer has not paid, nothing else happened;
 * - cancelled: the sale is cancelled or terminated (from 2027: both parties agree that nothing is owed, or a court says so);
 * - irrecoverable: the receivable is definitively irrecoverable;
 * - court_ordered_liquidation: a court ordered the liquidation judiciaire of the customer.
 */
export type UnpaidSaleEvent = 'unpaid' | 'cancelled' | 'irrecoverable' | 'court_ordered_liquidation'

export interface VatRecoveryInput {
  /** Day of the event. */
  asOf: string
  event: UnpaidSaleEvent
  /** The first invoice was corrected (a credit note, or a duplicate marked as unpaid): a condition of CGI 272, 1. */
  invoiceCorrected: boolean
  /** VAT collected on the part cancelled or left unpaid, cents. */
  vatCents: number
}

const EVENT: Record<UnpaidSaleEvent, () => Cgi272.Evenement> = {
  unpaid: () => Cgi272.Evenement.SimpleImpaye(null),
  cancelled: () => Cgi272.Evenement.VenteResilieeOuAnnulee(null),
  irrecoverable: () => Cgi272.Evenement.CreanceDefinitivementIrrecouvrable(null),
  court_ordered_liquidation: () => Cgi272.Evenement.LiquidationJudiciairePrononcee(null),
}

/**
 * Whether the VAT collected on a sale can be taken back (CGI 272, 1): the
 * sale is cancelled, the receivable is definitively irrecoverable or the
 * customer's liquidation judiciaire is ordered, and the first invoice was
 * corrected. A late payment alone gives nothing back. From 1 January 2027:
 * CIBS L214-12 (cancelled) and L214-14 (irrecoverable), which do not name
 * the correction of the invoice; the liquidation judiciaire stays under
 * CGI 272, 1, second paragraph, kept in force until a decree takes it over.
 */
export function vatRecoveryOnUnpaidSale(input: VatRecoveryInput): Dated<{ recoverable: boolean; recoverableCents: number }> {
  const make = EVENT[input.event]
  if (!make) throw new RangeError(`Unknown event: ${String(input.event)}`)
  const dateAppreciationIn = day(input.asOf)
  const taxeIn = money(input.vatCents, 'vatCents')
  if (input.event === 'cancelled') {
    const { texte } = NotSupplied.texteApplicable({ dateAppreciationIn })
    if (texte.tag !== 'AucunTexte') {
      const r = NotSupplied.minorationAbsenceRealisation({ dateAppreciationIn, accordDesPartiesIn: true, constatDuJugeIn: false, taxeIn })
      return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [L214_12], recoverable: r.exigible, recoverableCents: cents(r.minoration) }
    }
  } else if (input.event !== 'court_ordered_liquidation') {
    const { texte } = Irrecoverable.texteApplicable({ dateAppreciationIn })
    if (texte.tag !== 'AucunTexte') {
      const r = Irrecoverable.minorationIrrecouvrabilite({ dateAppreciationIn, irrecouvrabiliteConstateeIn: input.event === 'irrecoverable', taxeIn })
      return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [L214_14], recoverable: r.exigible, recoverableCents: cents(r.minoration) }
    }
  }
  const { texte } = Cgi272.texteApplicable({ dateAppreciationIn })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Cgi272.recuperationTaxe({ dateAppreciationIn, evenementIn: make(), factureRectifieeIn: input.invoiceCorrected, taxeIn })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CGI, art. 272, 1', SOURCES_272[texte.tag])], recoverable: r.recuperable, recoverableCents: cents(r.taxeRecuperable) }
}
