/**
 * The e-invoicing reform: the days its rules apply to a company (décret
 * n° 2022-1299, art. 3), the data of the transactions with non-taxable
 * persons and their categories (CGI ann. II art. 242 nonies M), and how
 * often the transaction and payment data are transmitted (242 nonies O and
 * P). The size category of the company (loi n° 2022-1157, art. 26, décret
 * n° 2008-1354) and the arrêtés of the formats and due days are not held:
 * the category is an input, the due days are not given.
 */

import * as R from '@kledg/catala-runtime'
import { art, day, iso, type Dated, type LawSource } from './common.js'
import * as D3 from '../generated/Decret_2022_1299_3.js'
import * as M from '../generated/Cgian2_242_nonies_m.js'
import * as O from '../generated/Cgian2_242_nonies_o.js'
import * as P from '../generated/Cgian2_242_nonies_p.js'
import * as A from '../generated/Cgian2_242_nonies_a.js'

const unit: R.Unit = null

const VERSIONS = {
  d3: { label: 'Décret n° 2022-1299 du 7 octobre 2022, art. 3', ids: { '2024_03_28': 'LEGIARTI000049330329' } },
  m: { label: 'CGI, annexe II, art. 242 nonies M', ids: { '2026_07_29': 'LEGIARTI000054552557' } },
  o: { label: 'CGI, annexe II, art. 242 nonies O', ids: { '2026_07_29': 'LEGIARTI000054552567' } },
  p: { label: 'CGI, annexe II, art. 242 nonies P', ids: { '2026_07_29': 'LEGIARTI000054552572' } },
  a: {
    label: 'CGI, annexe II, art. 242 nonies A, I',
    ids: { '2013_04_26': 'LEGIARTI000027356476', '2022_10_10': 'LEGIARTI000050189336', '2023_01_01': 'LEGIARTI000046086694', '2025_01_01': 'LEGIARTI000050811276' },
  },
} as const

type Article = keyof typeof VERSIONS

function source(article: Article, tag: string): LawSource | null {
  if (tag === 'AucunTexte') return null
  const v = VERSIONS[article]
  const id = (v.ids as Record<string, string>)[tag.slice(-10)]
  if (id === undefined) throw new Error(`No LEGIARTI id for ${article} ${tag}`)
  return art(v.label, id)
}

const sources = (...s: (LawSource | null)[]): LawSource[] => s.filter((x): x is LawSource => x !== null)

// --- Calendar (décret n° 2022-1299, art. 3) ----------------------------------

/** Categories of loi n° 2022-1157, art. 26, III, A (loi n° 2008-776, art. 51): given by the caller, their thresholds are not held. */
export type EInvoicingCategory = 'micro' | 'pme' | 'eti' | 'ge'

export interface EInvoicingCalendar {
  /** The company issues e-invoices for the operations of CGI art. 289 bis, with the mentions of ann. II art. 242 nonies A, from this day (I). */
  issuanceFrom: string
  /** It transmits the data of CGI art. 290 and 290 A from this day (II). */
  eReportingFrom: string
  /** On `asOf`, an invoice issued (or an operation made) falls under the reform. */
  issuanceApplies: boolean
  eReportingApplies: boolean
}

/**
 * The days the reform applies to a company (décret n° 2022-1299, art. 3, in
 * its version of décret n° 2024-266): 1 September 2026, or 1 September 2027
 * for a micro company or a PME that is not a member of an assujetti unique
 * (CGI art. 256 C). The duty to receive e-invoices is not in this article
 * (loi n° 2022-1157, art. 26, not held). Replaces the issuance and
 * e-reporting days of Kledg's eInvoicingCalendar
 * (lib/e-invoicing/law-missing.ts); its `receptionFrom` has no text here.
 */
export function eInvoicingCalendar(input: { asOf: string; category: EInvoicingCategory; singleTaxableMember?: boolean }): Dated<EInvoicingCalendar> {
  const asOf = day(input.asOf)
  const C = D3.CategorieDEntreprise
  const category = { micro: C.Microentreprise, pme: C.PetiteEtMoyenneEntreprise, eti: C.EntrepriseDeTailleIntermediaire, ge: C.GrandeEntreprise }[input.category](unit)
  const r = D3.datesDApplication({ dateAppreciationIn: asOf, categorieIn: category, membreDUnAssujettiUniqueIn: input.singleTaxableMember ?? false })
  const tag = D3.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  if (!r.applicable) return { applicable: false, asOf: input.asOf }
  return {
    applicable: true,
    asOf: input.asOf,
    version: tag,
    sources: sources(source('d3', tag), art('CGI, art. 289 bis', 'LEGIARTI000053546660')),
    issuanceFrom: iso(r.facturesACompterDu),
    eReportingFrom: iso(r.donneesACompterDu),
    issuanceApplies: r.facturesElectroniquesApplicables,
    eReportingApplies: r.transmissionDesDonneesApplicable,
  }
}

// --- Mentions of the reform (242 nonies A, I) -------------------------------

export type ReformMentionId = 'customerSiren' | 'deliveryAddress' | 'operationCategory' | 'debitsOption'

const REFORM_MENTIONS: Record<A.MentionAjoutee['tag'], { id: ReformMentionId; paragraph: string; label: string }> = {
  NumeroDIdentificationDuClient: {
    id: 'customerSiren',
    paragraph: '1°',
    label: "Le numéro d'identification mentionné au premier alinéa de l'article R. 123-221 du code de commerce de l'assujetti et de son client",
  },
  AdresseDeLivraison: { id: 'deliveryAddress', paragraph: '7° bis', label: "L'adresse de livraison des biens si elle est différente de l'adresse du client" },
  NatureDesOperationsMentionnee: {
    id: 'operationCategory',
    paragraph: '8° bis',
    label: "L'information selon laquelle les opérations donnant lieu à facture sont constituées exclusivement de livraisons de biens ou exclusivement de prestations de services ou sont constituées de ces deux catégories d'opérations",
  },
  OptionPourLesDebits: { id: 'debitsOption', paragraph: '11° bis', label: "Option pour le paiement de la taxe d'après les débits" },
}

export interface ReformMentions {
  /** The invoice falls under the reform on its issue day (décret n° 2022-1299, art. 3, I): the mentions are due. */
  required: boolean
  /** First day of the reform for the issuer. */
  issuanceFrom: string
  /** 8° bis: goods only, services only, or both. */
  operationCategory: 'goods' | 'services' | 'both'
  /** The mentions due, in the order of the I; the wording of 11° bis is the article's, word for word. */
  mentions: Array<{ id: ReformMentionId; paragraph: string; label: string }>
}

/**
 * The mentions décret n° 2022-1299 (art. 1) added to CGI ann. II art. 242
 * nonies A, I (1°, 7° bis, 8° bis, 11° bis), due on an invoice issued on
 * `issueDate` once the reform applies to the issuer (art. 3, I). Where the
 * mentions go in the e-invoice (business terms, BT-23 codes) is set by the
 * arrêté of the formats, not held. Replaces Kledg's reformMentions and
 * DEBITS_OPTION_MENTION (lib/e-invoicing/law-missing.ts), except their
 * business terms.
 */
export function reformMentions(input: {
  issueDate: string
  category: EInvoicingCategory
  singleTaxableMember?: boolean
  goods: boolean
  services: boolean
  deliveryAddressDiffers?: boolean
  debitsOption?: boolean
}): Dated<ReformMentions> {
  const asOf = day(input.issueDate)
  const calendar = eInvoicingCalendar({ asOf: input.issueDate, category: input.category, singleTaxableMember: input.singleTaxableMember })
  const r = A.mentionsAjoutees({
    dateAppreciationIn: asOf,
    livraisonsDeBiensIn: input.goods,
    prestationsDeServicesIn: input.services,
    adresseDeLivraisonDifferenteIn: input.deliveryAddressDiffers ?? false,
    optionPourLesDebitsIn: input.debitsOption ?? false,
  })
  if (!calendar.applicable || !r.applicable) return { applicable: false, asOf: input.issueDate }
  const tag = A.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  const nature = r.nature.tag
  return {
    applicable: true,
    asOf: input.issueDate,
    version: tag,
    sources: [...sources(source('a', tag)), ...calendar.sources],
    required: calendar.issuanceApplies,
    issuanceFrom: calendar.issuanceFrom,
    operationCategory: nature === 'LesDeuxCategories' ? 'both' : nature === 'ExclusivementDesLivraisonsDeBiens' ? 'goods' : 'services',
    mentions: r.mentions.map((m) => REFORM_MENTIONS[m.tag]),
  }
}

// --- Transaction data (242 nonies M) -----------------------------------------

/** The categories of transaction of 242 nonies M, I, 4°, a to d. */
export type EReportingTransactionCategory = 'goods' | 'services' | 'notLocatedInFrance' | 'margin'

const CATEGORIES: Record<M.CategorieDeTransaction['tag'], { id: EReportingTransactionCategory; label: string }> = {
  LivraisonsDeBiensSoumises: { id: 'goods', label: 'Livraisons de biens soumises à la taxe sur la valeur ajoutée' },
  PrestationsDeServicesSoumises: { id: 'services', label: 'Prestations de services soumises à la taxe sur la valeur ajoutée' },
  OperationsNonSitueesEnFrance: {
    id: 'notLocatedInFrance',
    label: "Livraisons de biens et prestations de services réalisées par des assujettis établis en France et qui ne sont pas situées en France en application du 1° du I de l'article 258 A et de l'article 259 B du code général des impôts",
  },
  RegimesDeLaMarge: { id: 'margin', label: "Opérations donnant lieu à l'application des régimes prévus au e du 1 de l'article 266 et aux articles 268 et 297 A du même code" },
}

export type EReportingTransactionField = 'identification' | 'period' | 'debitsOption' | 'category' | 'baseAndTaxByRate' | 'taxDueInFrance' | 'currency' | 'date'

const FIELDS: Record<M.Donnee['tag'], EReportingTransactionField> = {
  NumeroDIdentification: 'identification',
  Periode: 'period',
  OptionPourLesDebits: 'debitsOption',
  CategorieDeTransaction: 'category',
  BaseEtTaxeParTaux: 'baseAndTaxByRate',
  TaxeDueEnFranceEnEuros: 'taxDueInFrance',
  Devise: 'currency',
  DateDesTransactions: 'date',
}

/**
 * The categories of the transactions with non-taxable persons and the data
 * transmitted for them (CGI ann. II art. 242 nonies M, I, from 2026-07-29),
 * in the order of the text. The codes of the categories in the flows are
 * set by the arrêté of the formats (III), not held. Replaces Kledg's
 * transactionCategories (lib/e-invoicing/law-missing.ts), except its codes
 * TLB1, TPS1, TNT1 and TMA1.
 */
export function eReportingTransactionData(input: { asOf: string; debitsOption?: boolean }): Dated<{ categories: Array<{ id: EReportingTransactionCategory; label: string }>; fields: EReportingTransactionField[] }> {
  const asOf = day(input.asOf)
  const c = M.categoriesDeTransaction({ dateAppreciationIn: asOf })
  const d = M.donneesAttendues({ dateAppreciationIn: asOf, optionPourLesDebitsIn: input.debitsOption ?? false })
  const tag = M.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  if (!c.applicable) return { applicable: false, asOf: input.asOf }
  return {
    applicable: true,
    asOf: input.asOf,
    version: tag,
    sources: sources(source('m', tag)),
    categories: c.categories.map((x) => CATEGORIES[x.tag]),
    fields: d.donnees.map((x) => FIELDS[x.tag]),
  }
}

// --- Periodicity (242 nonies O and P) ----------------------------------------

/** VAT regimes of 242 nonies O and P. */
export type EReportingRegime = 'normal-monthly' | 'normal-quarterly' | 'simplified' | 'franchise' | 'flat-rate-refund'

/** Per ten days (three a month), per month, per two calendar months. */
export type ReportingFrequency = 'decade' | 'month' | 'bimester'

export interface EReportingSchedule {
  transactions: ReportingFrequency
  payments: ReportingFrequency
  transactionsPerYear: number
  paymentsPerYear: number
  /** Nothing to transmit for a period without transaction (242 nonies O). */
  noTransactionNoTransmission: true
}

/**
 * How often a company transmits its transaction data (CGI ann. II art. 242
 * nonies O) and its payment data (242 nonies P, III), by VAT regime, from
 * 2026-07-29; per approved platform. The due days are set by arrêté, not
 * held: none is given. Replaces the periodicity of Kledg's
 * eReportingSchedule (lib/e-invoicing/law-missing.ts); its
 * `dueDaysAfterPeriod` has no text here.
 */
export function eReportingSchedule(input: { asOf: string; regime: EReportingRegime }): Dated<EReportingSchedule> {
  const asOf = day(input.asOf)
  const regimeO: Record<EReportingRegime, O.RegimeDImposition> = {
    'normal-monthly': O.RegimeDImposition.ReelNormalMensuel(unit),
    'normal-quarterly': O.RegimeDImposition.ReelNormalTrimestriel(unit),
    simplified: O.RegimeDImposition.RegimeSimplifie(unit),
    franchise: O.RegimeDImposition.FranchiseEnBase(unit),
    'flat-rate-refund': O.RegimeDImposition.RemboursementForfaitaire(unit),
  }
  const regimeP: Record<EReportingRegime, P.RegimeDImposition> = {
    'normal-monthly': P.RegimeDImposition.ReelNormalMensuel(unit),
    'normal-quarterly': P.RegimeDImposition.ReelNormalTrimestriel(unit),
    simplified: P.RegimeDImposition.RegimeSimplifie(unit),
    franchise: P.RegimeDImposition.FranchiseEnBase(unit),
    'flat-rate-refund': P.RegimeDImposition.RemboursementForfaitaire(unit),
  }
  const o = O.periodicite({ dateAppreciationIn: asOf, regimeIn: regimeO[input.regime], transactionsDansLaPeriodeIn: true })
  const p = P.periodicite({ dateAppreciationIn: asOf, regimeIn: regimeP[input.regime] })
  if (!o.applicable || !p.applicable) return { applicable: false, asOf: input.asOf }
  const tagO = O.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  const tagP = P.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  const freq = (tag: string): ReportingFrequency => (tag === 'TroisParMois' ? 'decade' : tag === 'UneParMois' ? 'month' : 'bimester')
  return {
    applicable: true,
    asOf: input.asOf,
    version: tagO,
    sources: sources(source('o', tagO), source('p', tagP)),
    transactions: freq(o.frequence.tag),
    payments: freq(p.frequence.tag),
    transactionsPerYear: Number(o.transmissionsParAn),
    paymentsPerYear: Number(p.transmissionsParAn),
    noTransactionNoTransmission: true,
  }
}

export type EReportingPaymentField = 'identification' | 'period' | 'invoiceDate' | 'collectionDate' | 'amountByRate' | 'invoiceNumber'

const PAYMENT_FIELDS: Record<P.DonneeDePaiement['tag'], EReportingPaymentField> = {
  NumeroDIdentification: 'identification',
  Periode: 'period',
  DateDeLaFacture: 'invoiceDate',
  DateDEncaissementEffectif: 'collectionDate',
  MontantEncaisseEnEurosParTaux: 'amountByRate',
  NumeroDeFacture: 'invoiceNumber',
}

/**
 * The payment data transmitted for an operation (CGI ann. II art. 242
 * nonies P, I, from 2026-07-29): the date of the invoice instead of the
 * period for an operation billed by e-invoice, the invoice number for an
 * operation billed at all.
 */
export function eReportingPaymentData(input: { asOf: string; eInvoice: boolean; invoiced?: boolean }): Dated<{ fields: EReportingPaymentField[] }> {
  const asOf = day(input.asOf)
  const r = P.donneesDePaiement({ dateAppreciationIn: asOf, factureElectroniqueIn: input.eInvoice, operationDonnantLieuAFactureIn: input.invoiced ?? input.eInvoice })
  const tag = P.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  if (!r.applicable) return { applicable: false, asOf: input.asOf }
  return { applicable: true, asOf: input.asOf, version: tag, sources: sources(source('p', tag)), fields: r.donnees.map((x) => PAYMENT_FIELDS[x.tag]) }
}
