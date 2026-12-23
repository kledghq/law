/**
 * When VAT is due and deductible: CGI art. 269 (exigibilité), 271, I, 2
 * (birth of the right to deduct) and 272, 1 (VAT of cancelled or unpaid
 * sales); from 1 January 2027, CIBS art. L214-2 to L214-14, L216-7 and
 * L224-2. Simplified invoices of 150 € HT at most: CGI ann. II art. 242
 * nonies A, II, and the restaurant tolerance of BOI-TVA-DECLA-30-20-20-20.
 */

import * as R from '@kledg/catala-runtime'
import { art, cents, count, day, iso, money, type Dated, type LawSource } from '../commun/common.js'
import * as Cgi269 from '../../generated/Cgi_269.js'
import * as Cgi271 from '../../generated/Cgi_271.js'
import * as Cgi272 from '../../generated/Cgi_272.js'
import * as Goods from '../../generated/Cibs_l214_2.js'
import * as IntraEu from '../../generated/Cibs_l214_3.js'
import * as Services from '../../generated/Cibs_l214_6.js'
import * as ForeignServices from '../../generated/Cibs_l214_7.js'
import * as NotSupplied from '../../generated/Cibs_l214_12.js'
import * as Irrecoverable from '../../generated/Cibs_l214_14.js'
import * as OnPayment from '../../generated/Cibs_l216_7.js'
import * as DeductionDue from '../../generated/Cibs_l224_2.js'
import * as Mentions from '../../generated/Cgian2_242_nonies_a.js'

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

// Invoices of 150 € HT at most (CGI ann. II art. 242 nonies A, II; BOI-TVA-DECLA-30-20-20-20, § 130 to 150)

const MENTIONS_SOURCES: Record<Exclude<Mentions.Texte['tag'], 'AucunTexte'>, LawSource> = {
  Cgian2242noniesa2013_04_26: art('CGI, annexe II, art. 242 nonies A, II (version 2013-2022)', 'LEGIARTI000027356476'),
  Cgian2242noniesa2022_10_10: art('CGI, annexe II, art. 242 nonies A, II (version 2022)', 'LEGIARTI000050189336'),
  Cgian2242noniesa2023_01_01: art('CGI, annexe II, art. 242 nonies A, II (version 2023-2024)', 'LEGIARTI000046086694'),
  Cgian2242noniesa2025_01_01: art('CGI, annexe II, art. 242 nonies A, II', 'LEGIARTI000050811276'),
}
const RESTAURANT_SOURCE: LawSource = { label: 'BOI-TVA-DECLA-30-20-20-20, § 130 à 150 (doctrine)', url: 'https://bofip.impots.gouv.fr/bofip/142-PGP.html/identifiant=BOI-TVA-DECLA-30-20-20-20-20220119' }

export interface SimplifiedInvoiceInput {
  /** Day the invoice is issued. */
  asOf: string
  /** Total of the invoice, cents HT. */
  amountExclVatCents: number
  /** Invoice of CGI art. 289, I, 5 (billets de transport and the like); default false. */
  article289I5?: boolean
  /** Issued by a company under the franchise en base (CGI art. 293 B, 293 B ter): from 2025; default false. */
  issuerUnderFranchise?: boolean
  /**
   * The operation is one the II excludes: distance sale of goods (258 A, 258 B),
   * exempt intra-Community supply (262 ter, I; 298 sexies, II) or operation
   * of 289-0, II, 1°. Default false.
   */
  excludedOperation?: boolean
}

/**
 * Whether an invoice may leave out the VAT identification number of the
 * customer (I, 2°) and the reference of the exemption (I, 12°): 150 € HT at
 * most, invoices of 289, I, 5, and from 2025 those of a company under the
 * franchise en base, except the operations the II excludes.
 */
export function simplifiedInvoiceMentions(input: SimplifiedInvoiceInput): Dated<{ ceilingCents: number; customerVatIdAndExemptionOptional: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = Mentions.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const excluded = input.excludedOperation ?? false
  const r = Mentions.mentionsAllegees({
    dateAppreciationIn: asOf,
    montantHorsTaxeIn: money(input.amountExclVatCents, 'amountExclVatCents'),
    facture289I5In: input.article289I5 ?? false,
    emetteurEnFranchiseIn: input.issuerUnderFranchise ?? false,
    livraison258A258BIn: excluded,
    livraisonExoneree262Ter298SexiesIn: false,
    operation289_0Ii1In: false,
  })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [MENTIONS_SOURCES[texte.tag]], ceilingCents: cents(r.seuil), customerVatIdAndExemptionOptional: r.mentions2Et12Facultatives }
}

/**
 * Restaurant bills (BOI-TVA-DECLA-30-20-20-20, § 130 to 150, publication of
 * 19 January 2022): the customer may write his own identification on a
 * bill of 150 € HT at most, and the VAT is deductible, as far as this
 * mention goes, only once he has. Doctrine: binds the administration, not
 * the judge. Not applicable before 19 January 2022.
 */
export function restaurantBillTolerance(input: { asOf: string; amountExclVatCents: number; customerIdentifiedThemselves: boolean }): Dated<{ ceilingCents: number; toleranceApplies: boolean; identificationSufficientToDeduct: boolean }> {
  const r = Mentions.toleranceRestauration({
    dateAppreciationIn: day(input.asOf),
    montantHorsTaxeIn: money(input.amountExclVatCents, 'amountExclVatCents'),
    identificationInscriteParLeClientIn: input.customerIdentifiedThemselves,
  })
  if (!r.applicable) return { applicable: false, asOf: input.asOf }
  return { applicable: true, asOf: input.asOf, version: 'BOI-TVA-DECLA-30-20-20-20-20220119', sources: [RESTAURANT_SOURCE], ceilingCents: cents(r.seuil), toleranceApplies: r.toleranceAdmise, identificationSufficientToDeduct: r.identificationSuffisantePourDeduire }
}

// Invoice mentions: numbering, operation date, totals per rate, exemption (CGI ann. II art. 242 nonies A, I, 6°, 7°, 10° to 12°)

const MENTIONS_I_SOURCES: Record<Exclude<Mentions.Texte['tag'], 'AucunTexte'>, LawSource> = {
  Cgian2242noniesa2013_04_26: art('CGI, annexe II, art. 242 nonies A, I (version 2013-2022)', 'LEGIARTI000027356476'),
  Cgian2242noniesa2022_10_10: art('CGI, annexe II, art. 242 nonies A, I (version 2022)', 'LEGIARTI000050189336'),
  Cgian2242noniesa2023_01_01: art('CGI, annexe II, art. 242 nonies A, I (version 2023-2024)', 'LEGIARTI000046086694'),
  Cgian2242noniesa2025_01_01: art('CGI, annexe II, art. 242 nonies A, I', 'LEGIARTI000050811276'),
}

/**
 * Whether the numbers of one invoice series, in issue order, form a unique
 * chronological and continuous sequence (I, 7°): each number follows the
 * previous one by one, and no issue date is earlier than the previous one.
 * The series (and whether distinct series are justified) is the caller's.
 */
export function invoiceNumbering(input: { asOf: string; numbers: number[]; issueDates: string[] }): Dated<{ continuous: boolean; chronological: boolean }> {
  if (input.numbers.length !== input.issueDates.length) throw new RangeError('numbers and issueDates must have the same length')
  const r = Mentions.numerotationDesFactures({
    dateAppreciationIn: day(input.asOf),
    numerosIn: input.numbers.map((n, i) => count(n, `numbers[${i}]`)),
    datesEmissionIn: input.issueDates.map(day),
  })
  if (!r.applicable) return { applicable: false, asOf: input.asOf }
  const { texte } = Mentions.texteApplicable({ dateAppreciationIn: day(input.asOf) })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [MENTIONS_I_SOURCES[texte.tag]], continuous: r.sequenceContinue, chronological: r.chronologique }
}

/**
 * The mention "Autoliquidation" an invoice carries when the acquirer or the
 * customer is liable for the VAT (CGI ann. II art. 242 nonies A, I, 13°, the
 * same in the four wordings held); who is liable is vatLiablePerson (CGI art.
 * 283). `mention` is the wording of the text, null when not due.
 */
export function reverseChargeMention(input: { asOf: string; customerLiable: boolean }): Dated<{ required: boolean; mention: string | null }> {
  const asOf = day(input.asOf)
  const { texte } = Mentions.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Mentions.mentionAutoliquidation({ dateAppreciationIn: asOf, acquereurRedevableIn: input.customerLiable })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [MENTIONS_I_SOURCES[texte.tag]], required: r.mentionAutoliquidation, mention: r.mentionAutoliquidation ? 'Autoliquidation' : null }
}

export type ZeroRatedOperation = 'intra-eu-supply' | 'export' | 'service-outside-france'

const EXEMPTION_PROVISIONS = {
  Cgi262TerI: { provision: 'CGI, art. 262 ter, I', source: art('CGI, art. 262 ter', 'LEGIARTI000051764907') },
  Cgi262I: { provision: 'CGI, art. 262, I', source: art('CGI, art. 262', 'LEGIARTI000033469152') },
  CibsL213_12_1: { provision: 'CIBS, art. L. 213-12, 1°', source: art('CIBS, art. L213-12', 'LEGIARTI000054526455') },
  CibsL213_12_2: { provision: 'CIBS, art. L. 213-12, 2°', source: art('CIBS, art. L213-12', 'LEGIARTI000054526455') },
} as const

const DIRECTIVE_ARTICLES = { Article138: 'Directive 2006/112/CE, art. 138', Article146: 'Directive 2006/112/CE, art. 146' } as const

/**
 * The exemption reference an invoice carries for a zero-rated operation
 * (CGI ann. II art. 242 nonies A, I, 12°, the same in the four wordings
 * held): for an exempt intra-EU supply or export, the provision of the CGI
 * (art. 262 ter, I; art. 262, I) until 2026-12-31, from 2027-01-01 the CIBS
 * exemption (art. L213-12, 1° and 2°, as « toute autre mention indiquant
 * que l'opération bénéficie d'une mesure d'exonération »), or the
 * corresponding article of the VAT directive (138, 146), which the 12°
 * also allows. A service located outside France is not exempt but outside
 * French VAT: no reference is due (reverseChargeMention gives the
 * "Autoliquidation" of 13° when the customer is liable).
 */
export function exemptionReference(input: { issueDate: string; operation: ZeroRatedOperation }): Dated<{ required: boolean; provision: string | null; directiveArticle: string | null }> {
  const asOf = day(input.issueDate)
  const { texte } = Mentions.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.issueDate }
  const operation = {
    'intra-eu-supply': Mentions.OperationAZero.LivraisonIntracommunautaireExoneree,
    export: Mentions.OperationAZero.ExportationExoneree,
    'service-outside-france': Mentions.OperationAZero.PrestationSitueeHorsDeFrance,
  }[input.operation]
  if (!operation) throw new RangeError(`operation must be intra-eu-supply, export or service-outside-france, got ${String(input.operation)}`)
  const r = Mentions.referenceDeLExoneration({ dateAppreciationIn: asOf, operationIn: operation(null) })
  const d = r.disposition.tag === 'AucuneDisposition' ? null : EXEMPTION_PROVISIONS[r.disposition.tag]
  const directive = r.articleDeLaDirective.tag === 'AucunArticle' ? null : DIRECTIVE_ARTICLES[r.articleDeLaDirective.tag]
  const sources = [MENTIONS_I_SOURCES[texte.tag], ...(d ? [d.source] : []), ...(directive ? [{ label: directive, url: 'https://eur-lex.europa.eu/eli/dir/2006/112/oj' }] : [])]
  return { applicable: true, asOf: input.issueDate, version: texte.tag, sources, required: r.referenceDue, provision: d ? d.provision : null, directiveArticle: directive }
}

export interface InvoiceLine {
  /** Amount of the line, cents HT, rebates deducted. */
  baseCents: number
  /** VAT rate, e.g. 0.2; ignored for an exempt line. */
  rate: number
  /** The line benefits from an exemption; default false. */
  exempt?: boolean
}

export interface InvoiceVatTotals {
  /** Per rate, in order of first appearance: total HT and VAT, computed once on the total of the rate. */
  perRate: { rate: number; totalExclVatCents: number; vatCents: number }[]
  /** VAT to pay (I, 11°). */
  vatCents: number
  /** The delivery, service or deposit date must be shown (I, 10°). */
  operationDateRequired: boolean
  /** The invoice must cite the exemption provision (I, 12°), unless the II allows leaving it out. */
  exemptionReferenceRequired: boolean
}

/**
 * Totals of an invoice (CGI ann. II art. 242 nonies A, I, 10° to 12°): per
 * rate, the total HT and the VAT computed once on it and rounded to the
 * nearest cent (half away from zero; the text sets no rounding and asks no
 * VAT per line); the VAT to pay; whether the operation date must be shown
 * (determined and different from the issue date); whether an exemption
 * must be referenced.
 */
export function invoiceVatTotals(input: { issueDate: string; lines: InvoiceLine[]; operationDate?: string }): Dated<InvoiceVatTotals> {
  const asOf = day(input.issueDate)
  const { texte } = Mentions.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.issueDate }
  const r = Mentions.mentionsDeLaFacture({
    dateAppreciationIn: asOf,
    lignesIn: input.lines.map((l, i) => ({ base: money(l.baseCents, `lines[${i}].baseCents`), taux: R.Decimal.of(String(l.rate)), exoneree: l.exempt ?? false })),
    dateOperationDetermineeIn: input.operationDate !== undefined,
    dateOperationIn: input.operationDate !== undefined ? day(input.operationDate) : asOf,
  })
  return {
    applicable: true,
    asOf: input.issueDate,
    version: texte.tag,
    sources: [MENTIONS_I_SOURCES[texte.tag]],
    perRate: r.totauxParTaux.map((t) => ({ rate: Number(t.taux.num) / Number(t.taux.den), totalExclVatCents: cents(t.totalHorsTaxe), vatCents: cents(t.taxe) })),
    vatCents: cents(r.taxeAPayer),
    operationDateRequired: r.dateOperationAMentionner,
    exemptionReferenceRequired: r.referenceExonerationDue,
  }
}
