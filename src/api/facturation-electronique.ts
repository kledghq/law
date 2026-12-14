/**
 * The e-invoicing reform: the size category of the company (décret
 * n° 2008-1354, art. 3, for loi n° 2008-776, art. 51) and its reference
 * fiscal year (loi n° 2022-1157, art. 26, III, A), the days its rules apply
 * to a company (loi n° 2022-1157, art. 26, III; décret n° 2022-1299, art.
 * 3), the data of the transactions with non-taxable persons and their
 * categories (CGI ann. II art. 242 nonies M), how often the transaction and
 * payment data are transmitted (242 nonies O and P) and when (CGI ann. IV
 * art. 41 septies M and P), the formats, data and statuses of an e-invoice
 * (ann. IV art. 41 septies C, D and G: the arrêtés of 7 October 2022 and 27
 * July 2026, codified there).
 */

import * as R from '@kledg/catala-runtime'
import { art, day, iso, money, type Dated, type LawSource } from './common.js'
import * as D3 from '../generated/Decret_2022_1299_3.js'
import * as M from '../generated/Cgian2_242_nonies_m.js'
import * as O from '../generated/Cgian2_242_nonies_o.js'
import * as P from '../generated/Cgian2_242_nonies_p.js'
import * as A from '../generated/Cgian2_242_nonies_a.js'
import * as D2008 from '../generated/Decret_2008_1354_3.js'
import * as L26 from '../generated/Loi_2022_1157_26.js'
import * as C4 from '../generated/Cgian4_41_septies_c.js'
import * as D4 from '../generated/Cgian4_41_septies_d.js'
import * as G4 from '../generated/Cgian4_41_septies_g.js'
import * as M4 from '../generated/Cgian4_41_septies_m.js'
import * as P4 from '../generated/Cgian4_41_septies_p.js'

const unit: R.Unit = null

const VERSIONS = {
  d2008: { label: 'Décret n° 2008-1354 du 18 décembre 2008, art. 3', ids: { '2008_12_21': 'LEGIARTI000019970722' } },
  l26: { label: 'Loi n° 2022-1157 du 16 août 2022, art. 26, III', ids: { '2023_12_31': 'LEGIARTI000048827361', '2026_02_21': 'LEGIARTI000053546715' } },
  c4: { label: 'CGI, annexe IV, art. 41 septies C', ids: { '2022_10_10': 'LEGIARTI000046386245', '2026_07_29': 'LEGIARTI000054606107' } },
  d4: { label: 'CGI, annexe IV, art. 41 septies D', ids: { '2022_10_10': 'LEGIARTI000046386247', '2026_07_29': 'LEGIARTI000054606114' } },
  g4: { label: 'CGI, annexe IV, art. 41 septies G', ids: { '2022_10_10': 'LEGIARTI000046386253', '2026_07_29': 'LEGIARTI000054606169' } },
  m4: { label: 'CGI, annexe IV, art. 41 septies M', ids: { '2022_10_10': 'LEGIARTI000046386263', '2026_07_29': 'LEGIARTI000054606222' } },
  p4: { label: 'CGI, annexe IV, art. 41 septies P', ids: { '2022_10_10': 'LEGIARTI000046386269', '2026_07_29': 'LEGIARTI000054606241' } },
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

// --- Category (décret n° 2008-1354, art. 3) and reference year (loi n° 2022-1157, art. 26) ---

/** Categories of loi n° 2008-776, art. 51, referred to by loi n° 2022-1157, art. 26, III, A. */
export type EInvoicingCategory = 'micro' | 'pme' | 'eti' | 'ge'

const CATEGORY_OF: Record<D2008.Categorie['tag'], EInvoicingCategory> = {
  Microentreprise: 'micro',
  PetiteEtMoyenneEntreprise: 'pme',
  EntrepriseDeTailleIntermediaire: 'eti',
  GrandeEntreprise: 'ge',
}

function catalaCategory(c: EInvoicingCategory): D2008.Categorie {
  const C = D2008.Categorie
  return { micro: C.Microentreprise, pme: C.PetiteEtMoyenneEntreprise, eti: C.EntrepriseDeTailleIntermediaire, ge: C.GrandeEntreprise }[c](unit)
}

/**
 * The size category of a company (décret n° 2008-1354, art. 3): micro
 * (fewer than 10 persons, and a turnover or a balance sheet total of 2 M€ at
 * most), PME (fewer than 250, and 50 M€ of turnover or 43 M€ of balance
 * sheet at most), ETI (not a PME, fewer than 5 000, and 1 500 M€ of turnover
 * or 2 000 M€ of balance sheet at most), GE otherwise. Limits: "moins de"
 * strict, "n'excédant pas" inclusive. The figures are those of the last
 * fiscal year closed (art. 2: headcount in annual work units, turnover
 * before VAT, balance sheet total) of the enterprise of art. 1, which may
 * group several companies: the caller gives them, aggregated if need be.
 * For the reform, the year is given by eInvoicingReferenceFiscalYear.
 * Replaces Kledg's eInvoicingCategory (lib/e-invoicing/law-missing.ts).
 */
export function eInvoicingCategory(input: { asOf: string; employees: number; revenueCents: number; totalAssetsCents: number }): Dated<{ category: EInvoicingCategory }> {
  const asOf = day(input.asOf)
  if (!Number.isFinite(input.employees) || input.employees < 0) throw new RangeError(`employees must be a non-negative number, got ${input.employees}`)
  const r = D2008.categorieDEntreprise({
    dateAppreciationIn: asOf,
    effectifIn: R.Decimal.of(String(input.employees)),
    chiffreDAffairesIn: money(input.revenueCents, 'revenueCents'),
    totalDeBilanIn: money(input.totalAssetsCents, 'totalAssetsCents'),
  })
  if (!r.applicable) return { applicable: false, asOf: input.asOf }
  const tag = D2008.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  return { applicable: true, asOf: input.asOf, version: tag, sources: sources(source('d2008', tag), art('Loi n° 2008-776 du 4 août 2008, art. 51', 'LEGIARTI000019285059')), category: CATEGORY_OF[r.categorie.tag] }
}

/**
 * The fiscal year the category is assessed on for the reform (loi
 * n° 2022-1157, art. 26, III, A, third paragraph, from 2023-12-31): at 1
 * January 2025, the last fiscal year closed before that day, else the first
 * one closed from that day; per legal person. `closingDates` are the
 * closing days of the company's fiscal years; `referenceClosing` is null
 * while none is closed yet. Replaces Kledg's referenceFiscalYearRule.
 */
export function eInvoicingReferenceFiscalYear(input: { asOf: string; closingDates: string[] }): Dated<{ assessedOn: string; referenceClosing: string | null; firstClosedFromThatDay: boolean }> {
  const asOf = day(input.asOf)
  const r = L26.exerciceDeReference({ dateAppreciationIn: asOf, datesDeClotureIn: input.closingDates.map(day) })
  if (!r.applicable) return { applicable: false, asOf: input.asOf }
  const tag = L26.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  const ref = r.clotureDeLExerciceDeReference
  return {
    applicable: true,
    asOf: input.asOf,
    version: tag,
    sources: sources(source('l26', tag)),
    assessedOn: iso(r.dateDAppreciationDeLaCategorie),
    referenceClosing: ref.tag === 'Present' ? iso(ref.value) : null,
    firstClosedFromThatDay: r.premierExerciceClosApres,
  }
}

// --- Calendar (loi n° 2022-1157, art. 26, III; décret n° 2022-1299, art. 3) ---

export interface EInvoicingCalendar {
  /** The company receives e-invoices from this day, whatever its category (loi n° 2022-1157, art. 26, III, A). */
  receptionFrom: string
  /** The company issues e-invoices for the operations of CGI art. 289 bis, with the mentions of ann. II art. 242 nonies A, from this day (I). */
  issuanceFrom: string
  /** It transmits the data of CGI art. 290 and 290 A from this day (II). */
  eReportingFrom: string
  /** On `asOf`, an invoice issued (or an operation made) falls under the reform. */
  receptionApplies: boolean
  issuanceApplies: boolean
  eReportingApplies: boolean
}

/**
 * The days the reform applies to a company (décret n° 2022-1299, art. 3, in
 * its version of décret n° 2024-266; loi n° 2022-1157, art. 26, III, from
 * 2023-12-31): 1 September 2026, or 1 September 2027 for a micro company or
 * a PME that is not a member of an assujetti unique (CGI art. 256 C).
 * Reception: 1 September 2026 for every company; reading of the law: the
 * postponement covers only "les factures émises par" micro companies and
 * PME, so an invoice issued from that day by any other company reaches its
 * customer as an e-invoice. Replaces Kledg's eInvoicingCalendar
 * (lib/e-invoicing/law-missing.ts), its `receptionFrom` included.
 */
export function eInvoicingCalendar(input: { asOf: string; category: EInvoicingCategory; singleTaxableMember?: boolean }): Dated<EInvoicingCalendar> {
  const asOf = day(input.asOf)
  const C = D3.CategorieDEntreprise
  const category = { micro: C.Microentreprise, pme: C.PetiteEtMoyenneEntreprise, eti: C.EntrepriseDeTailleIntermediaire, ge: C.GrandeEntreprise }[input.category](unit)
  const r = D3.datesDApplication({ dateAppreciationIn: asOf, categorieIn: category, membreDUnAssujettiUniqueIn: input.singleTaxableMember ?? false })
  const l = L26.calendrierDeLaReforme({ dateAppreciationIn: asOf, categorieIn: catalaCategory(input.category), membreDUnAssujettiUniqueIn: input.singleTaxableMember ?? false })
  const tag = D3.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  if (!r.applicable || !l.applicable) return { applicable: false, asOf: input.asOf }
  const tagL = L26.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  return {
    applicable: true,
    asOf: input.asOf,
    version: tag,
    sources: sources(source('d3', tag), source('l26', tagL), art('CGI, art. 289 bis', 'LEGIARTI000053546660')),
    receptionFrom: iso(l.facturesRecuesACompterDu),
    issuanceFrom: iso(r.facturesACompterDu),
    eReportingFrom: iso(r.donneesACompterDu),
    receptionApplies: l.receptionElectroniqueApplicable,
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
 * `issueDate` once the reform applies to the issuer (art. 3, I). The code
 * of the 8° bis category (LB, PS, LBPS) is eInvoiceOperationCategory (CGI
 * ann. IV art. 41 septies D); the business terms of EN 16931 are not in a
 * text. Replaces Kledg's reformMentions and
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
 * in the order of the text. The codes of the categories in the flows
 * (TLB1, TPS1, TNT1, TMA1) are in no text: CGI ann. IV art. 41 septies J
 * sends to the DGFiP's external specifications. Replaces Kledg's
 * transactionCategories (lib/e-invoicing/law-missing.ts), except its codes.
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
 * 2026-07-29; per approved platform. The due days of each period are
 * eReportingDueDates (CGI ann. IV art. 41 septies M and P). Replaces the
 * periodicity of Kledg's eReportingSchedule (lib/e-invoicing/law-missing.ts).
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

// --- E-invoice formats, data and statuses (CGI ann. IV 41 septies C, D, G) ---

export type EInvoiceFormat = 'cii' | 'ubl' | 'mixed-cii16b-pdfa3' | 'cii-en16931' | 'cii-extended-ctc-fr' | 'ubl-en16931' | 'ubl-extended-ctc-fr' | 'mixed-cii-pdfa3'

const FORMATS: Record<C4.FormatDeFacture['tag'], { id: EInvoiceFormat; label: string }> = {
  Cii: { id: 'cii', label: '« Cross Industry Invoice » CII (UN/CEFACT)' },
  Ubl: { id: 'ubl', label: '« Universal Business Language » (UBL)' },
  MixteCii16bEtPdfA3: { id: 'mixed-cii16b-pdfa3', label: 'Format mixte : XML CII16b et PDF/A3' },
  CiiProfilEn16931: { id: 'cii-en16931', label: 'Profil EN16931 en CII (norme XP Z12-012)' },
  CiiProfilExtendedCtcFr: { id: 'cii-extended-ctc-fr', label: 'Profil EXTENDED-CTC-FR en CII (norme XP Z12-012)' },
  UblProfilEn16931: { id: 'ubl-en16931', label: 'Profil EN16931 en UBL (norme XP Z12-012)' },
  UblProfilExtendedCtcFr: { id: 'ubl-extended-ctc-fr', label: 'Profil EXTENDED-CTC-FR en UBL (norme XP Z12-012)' },
  MixteCiiEtPdfA3: { id: 'mixed-cii-pdfa3', label: 'Format mixte : XML CII au profil EN16931 ou EXTENDED-CTC-FR, et PDF/A3' },
}

/**
 * The formats every platform transmits and receives e-invoices in (CGI ann.
 * IV art. 41 septies C, I, 1° and 2°, the arrêté of the formats): CII, UBL
 * and the mixed format until 2026-07-28; from 2026-07-29 the EN16931 and
 * EXTENDED-CTC-FR profiles in CII and in UBL, and the mixed format (XML CII
 * and PDF/A3). `otherFormatConversionAllowed`: the 2022 version let the
 * platform convert an invoice filed in another format until 2028-01-01.
 * Replaces Kledg's eInvoiceFormats (lib/e-invoicing/law-missing.ts); its
 * `specificationId` (urn:cen.eu:en16931:2017) is from the standard, not the
 * text.
 */
export function eInvoiceFormats(input: { asOf: string }): Dated<{ formats: Array<{ id: EInvoiceFormat; label: string }>; otherFormatConversionAllowed: boolean }> {
  const asOf = day(input.asOf)
  const r = C4.formatsDeFacture({ dateAppreciationIn: asOf })
  if (!r.applicable) return { applicable: false, asOf: input.asOf }
  const tag = C4.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  return { applicable: true, asOf: input.asOf, version: tag, sources: sources(source('c4', tag)), formats: r.formats.map((f) => FORMATS[f.tag]), otherFormatConversionAllowed: r.conversionDUnAutreFormatAdmise }
}

/** "Mention catégorie de l'opération" of an e-invoice (41 septies D): LB goods, PS services, LBPS both. */
export type EInvoiceOperationCode = 'LB' | 'PS' | 'LBPS'

const OPERATION_CODES: Record<D4.CategorieDeLOperation['tag'], EInvoiceOperationCode> = { LivraisonDeBiens: 'LB', PrestationDeServices: 'PS', Double: 'LBPS' }

/**
 * The code of the operation category an e-invoice issued on `issueDate`
 * carries (CGI ann. IV art. 41 septies D, I: "livraison de biens (LB)/
 * prestation de services (PS)/ double (LBPS)"), and whether the data of I
 * and the structured data of II (price reductions and increases,
 * designation, quantity, unit price, delivery address...) are due: from
 * 2026-09-01 and 2027-09-01 in the version of 2026-07-29 (2024-07-01 and
 * 2026-01-01 in the version of 2022). An invoice without goods counts as
 * services. These days do not say when a company starts issuing e-invoices
 * (eInvoicingCalendar). Kledg's BT-23 codes B1 / S1 / M1 and B4 / S4 / M4
 * (billingFrameworkCode) are the DGFiP's external specifications, not this
 * text.
 */
export function eInvoiceOperationCategory(input: { issueDate: string; goods: boolean; services: boolean }): Dated<{ code: EInvoiceOperationCode; baseDataFrom: string | null; additionalDataFrom: string | null; baseDataRequired: boolean; additionalDataRequired: boolean }> {
  const asOf = day(input.issueDate)
  const r = D4.donneesDeLaFacture({ dateAppreciationIn: asOf, livraisonsDeBiensIn: input.goods, prestationsDeServicesIn: input.services })
  if (!r.applicable) return { applicable: false, asOf: input.issueDate }
  const tag = D4.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  const opt = (o: R.Option<R.CDate>): string | null => (o.tag === 'Present' ? iso(o.value) : null)
  return {
    applicable: true,
    asOf: input.issueDate,
    version: tag,
    sources: sources(source('d4', tag)),
    code: OPERATION_CODES[r.categorie.tag],
    baseDataFrom: opt(r.donneesDuIACompterDu),
    additionalDataFrom: opt(r.donneesDuIiACompterDu),
    baseDataRequired: r.donneesDuIExigees,
    additionalDataRequired: r.donneesDuIiExigees,
  }
}

export type EInvoiceStatus = 'deposee' | 'rejetee' | 'refusee' | 'encaissee'

const STATUSES: Record<G4.Statut['tag'], { status: EInvoiceStatus; label: string }> = {
  Depot: { status: 'deposee', label: 'Dépôt' },
  Rejet: { status: 'rejetee', label: 'Rejet' },
  Refus: { status: 'refusee', label: 'Refus' },
  Encaissee: { status: 'encaissee', label: 'Encaissée' },
}

const SET_BY: Record<G4.Auteur['tag'], 'platform' | 'buyer' | 'seller'> = { Plateforme: 'platform', Destinataire: 'buyer', Emetteur: 'seller' }

/**
 * The processing statuses of an e-invoice the platforms make available and
 * transmit to the administration (CGI ann. IV art. 41 septies G, for ann.
 * II art. 242 nonies E, 6°): dépôt and rejet (set by the platform), refus
 * (by the recipient), and encaissée (by the issuer) for the operations of
 * CGI art. 290 A (`cashBasisServices`: services whose VAT is due on
 * receipt). The other statuses of Kledg's lifecycleStatuses and the codes
 * 200 to 213 are the DGFiP's external specifications, not this text.
 */
export function eInvoiceStatuses(input: { asOf: string; cashBasisServices: boolean }): Dated<{ statuses: Array<{ status: EInvoiceStatus; label: string; setBy: 'platform' | 'buyer' | 'seller' }> }> {
  const asOf = day(input.asOf)
  const r = G4.statutsDeTraitement({ dateAppreciationIn: asOf, operationDeLArticle290AIn: input.cashBasisServices })
  if (!r.applicable) return { applicable: false, asOf: input.asOf }
  const tag = G4.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  return {
    applicable: true,
    asOf: input.asOf,
    version: tag,
    sources: sources(source('g4', tag), art('CGI, art. 290 A', 'LEGIARTI000053546674')),
    statuses: r.statuts.map((x) => ({ ...STATUSES[x.tag], setBy: SET_BY[G4.auteurDuStatut({ dateAppreciationIn: asOf, statutIn: x }).auteur.tag] })),
  }
}

// --- Due days of the transmissions (CGI ann. IV 41 septies M and P) ---------

export interface EReportingDueDates {
  /** The transmission period the operation (or the payment) falls in. */
  periodStart: string
  periodEnd: string
  /** First and last days the data may reach the administration. */
  earliest: string
  latest: string
}

/**
 * When the data of an operation made (or a payment received) on `date` is
 * transmitted (CGI ann. IV art. 41 septies M for the transaction data, 41
 * septies P for the payment data; versions of 2022-10-10 and 2026-07-29,
 * same calendar): réel normal mensuel, transactions per ten days (1-10,
 * 11-20, 21-end) within the ten days after the period, payments per month
 * within ten days; réel normal trimestriel, per month within ten days;
 * simplified regime, per month between the 25th and the 30th of the next
 * month; franchise and flat-rate refund, per calendar bimester between the
 * 25th and the 30th of the next month. Readings: an operation of the 21st
 * belongs to the third period (the text says "après le 21"); the 30th of
 * February is its last day. Whether the company transmits at all on that
 * day: eInvoicingCalendar. Replaces the `dueDaysAfterPeriod` of Kledg's
 * eReportingSchedule.
 */
export function eReportingDueDates(input: { date: string; regime: EReportingRegime; data: 'transactions' | 'payments' }): Dated<EReportingDueDates> {
  const asOf = day(input.date)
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
  const transactions = input.data === 'transactions'
  const r = transactions
    ? M4.echeanceDeTransmission({ dateAppreciationIn: asOf, regimeIn: regimeO[input.regime] })
    : P4.echeanceDeTransmission({ dateAppreciationIn: asOf, regimeIn: regimeP[input.regime] })
  if (!r.applicable) return { applicable: false, asOf: input.date }
  const tag = (transactions ? M4.texteApplicable({ dateAppreciationIn: asOf }) : P4.texteApplicable({ dateAppreciationIn: asOf })).texte.tag
  return {
    applicable: true,
    asOf: input.date,
    version: tag,
    sources: sources(source(transactions ? 'm4' : 'p4', tag)),
    periodStart: iso(r.debutDeLaPeriode),
    periodEnd: iso(r.finDeLaPeriode),
    earliest: iso(r.auPlusTot),
    latest: iso(r.auPlusTard),
  }
}

// --- Data of an e-invoice (CGI ann. IV 41 septies D, I and II) --------------

const INVOICE_DATA: Record<D4.Donnee['tag'], { id: string; label: string }> = {
  SirenAssujetti: { id: 'sellerSiren', label: "Numéro d'identification mentionné au premier alinéa de l'article R. 123-221 du code de commerce (SIREN)-assujetti" },
  TvaAssujettiOuAssujettiUnique: { id: 'sellerVatNumber', label: "Numéro individuel d'identification prévu à l'article 286 ter du code général des impôts (n° TVA intracommunautaire)-assujetti ou assujetti unique" },
  TvaMembreDeLAssujettiUnique: { id: 'sellerMemberVatNumber', label: "Numéro individuel d'identification prévu à l'article 286 ter du code général des impôts (n° TVA intracommunautaire)-attribué au membre de l'assujetti unique" },
  TvaRepresentantFiscal: { id: 'taxRepresentativeVatNumber', label: "Numéro individuel d'identification prévu à l'article 286 ter du code général des impôts (n° TVA intracommunautaire)-représentant fiscal de l'assujetti" },
  PaysAssujetti: { id: 'sellerCountry', label: 'Pays-assujetti' },
  SirenClient: { id: 'buyerSiren', label: "Numéro d'identification mentionné au premier alinéa de l'article R. 123-221 du code de commerce (SIREN)-client" },
  TvaClient: { id: 'buyerVatNumber', label: "Numéro individuel d'identification prévu à l'article 286 ter du code général des impôts (n° TVA intracommunautaire)-client" },
  PaysClient: { id: 'buyerCountry', label: 'Pays-client' },
  CategorieDeLOperation: { id: 'operationCategory', label: "Mention catégorie de l'opération : livraison de biens (LB)/ prestation de services (PS)/ double (LBPS)" },
  DateDEmission: { id: 'issueDate', label: "Date d'émission de la facture" },
  NumeroUnique: { id: 'invoiceNumber', label: 'Numéro unique de la facture' },
  NumeroDeLaFactureRectifiee: { id: 'correctedInvoiceNumber', label: "Numéro de la facture rectifiée en cas d'émission d'une facture rectificative" },
  OptionPourLesDebits: { id: 'debitsOption', label: "Option pour le paiement de la taxe d'après les débits" },
  TotalHorsTaxeParTaux: { id: 'netTotalByRate', label: "Total hors taxe par taux d'imposition de la taxe" },
  MontantDeTaxeParTaux: { id: 'taxByRate', label: "Montant de la taxe correspondante par taux d'imposition" },
  TauxApplicable: { id: 'vatRate', label: 'Taux de TVA applicable (à différencier si multiples)' },
  SommeTotaleHorsTaxe: { id: 'netTotal', label: 'Somme totale à payer HT' },
  MontantDeLaTaxeAPayer: { id: 'taxTotal', label: 'Montant de la taxe à payer' },
  ReferenceDeLExoneration: { id: 'exemptionReference', label: "En cas d'exonération, la référence à la disposition légale" },
  Devise: { id: 'currency', label: 'Code/ désignation devise de la facture' },
  MentionAutofacturation: { id: 'selfBilling', label: 'Mention " autofacturation "' },
  RegimeParticulier: { id: 'specialScheme', label: 'Référence à un régime particulier visé au 15° et 16° du I de l\'article 242 nonies A' },
  MentionAutoliquidation: { id: 'reverseCharge', label: 'Mention " autoliquidation "' },
  MentionMembreDUnAssujettiUnique: { id: 'singleTaxableMember', label: 'Mention " Membre d\'un assujetti unique "' },
  DateDeLivraisonOuDeFinDExecution: { id: 'deliveryDate', label: 'Date de la livraison du bien ou de la fin d\'exécution de la prestation' },
  DateDeLAcompte: { id: 'depositDate', label: "Date de l'acompte versé si elle est différente de la date d'émission de la facture" },
  MinorationDePrix: { id: 'priceReductions', label: 'Minoration de prix (rabais, remises, ristournes)' },
  MajorationDePrix: { id: 'priceIncreases', label: 'Majoration de prix (frais et charges)' },
  DenominationPrecise: { id: 'itemName', label: 'Dénomination précise du bien livré ou du service rendu' },
  Quantite: { id: 'quantity', label: 'Quantité de biens livrés ou de services rendus' },
  PrixHorsTaxeUnitaire: { id: 'unitNetPrice', label: 'Prix hors taxe de chaque bien livré ou service rendu' },
  AdresseDeLivraison: { id: 'deliveryAddress', label: 'Adresse de livraison des biens, si différente de l\'adresse du client' },
  DateDEmissionDeLaFactureRectifiee: { id: 'correctedInvoiceDate', label: "Date d'émission de la facture rectifiée en cas d'émission de facture rectificative" },
  MentionDEscompte: { id: 'discountMention', label: "Mention d'escompte" },
  EcoParticipation: { id: 'ecoContribution', label: 'Eco-participation (art. L. 541-10 du code de l\'environnement)' },
}

/**
 * The data an e-invoice carries (CGI ann. IV art. 41 septies D, the
 * arrêté of the formats as codified): `base`, those of I, in the order of
 * the text (labels word for word, 2026 version); `additional`, the
 * structured data of II (price reductions, from 2026-07-29 also price
 * increases, designation, quantity, unit price, delivery address...).
 * Which of them are due on an issue day: eInvoiceOperationCategory. The
 * business terms (BT-...) of EN 16931 carrying each one are not in the
 * text: CGI ann. IV 41 septies C and H send to the standard and the
 * DGFiP's external specifications.
 */
export function eInvoiceData(input: { asOf: string }): Dated<{ base: Array<{ id: string; label: string }>; additional: Array<{ id: string; label: string }> }> {
  const asOf = day(input.asOf)
  const r = D4.listeDesDonnees({ dateAppreciationIn: asOf })
  if (!r.applicable) return { applicable: false, asOf: input.asOf }
  const tag = D4.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  return { applicable: true, asOf: input.asOf, version: tag, sources: sources(source('d4', tag)), base: r.donneesDuI.map((d) => INVOICE_DATA[d.tag]), additional: r.donneesDuIi.map((d) => INVOICE_DATA[d.tag]) }
}
