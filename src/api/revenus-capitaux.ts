/**
 * Dividends and interest paid by a company to its associés who are natural
 * persons: the 12,8 % withholding (prélèvement forfaitaire non libératoire,
 * CGI 117 quater and 125 A) and its exemption request (CGI 242 quater), the
 * social levies withheld at source (CSS L136-7, L136-8; ordonnance n° 96-50
 * art. 16 and 19; CGI 235 ter), the monthly return n° 2777-SD and its due
 * date (CGI 1671 C, 1678 quater), the yearly IFU n° 2561 (CGI 242 ter; CGI
 * ann. III 49 D and 49 I), and the statement of general expenses n° 2067
 * (CGI 54 quater; CGI ann. IV 4 J).
 *
 * Money in integer cents; days as yyyy-mm-dd; `asOf` is the payment date
 * unless said otherwise.
 */

import * as R from '@kledg/catala-runtime'
import { art, cents, day, iso, money, type Dated, type LawSource } from './common.js'
import type { ForMillesime } from './formulaires.js'
import { csgRate } from './paie-dirigeants.js'
import { crdsContribution } from './paie-cotisations.js'
import { solidarityLevy } from './paie-dirigeants.js'
import * as Cgi117quater from '../generated/Cgi_117_quater.js'
import * as Cgi125A from '../generated/Cgi_125_a.js'
import * as Cgi242ter from '../generated/Cgi_242_ter.js'
import * as Cgi242quater from '../generated/Cgi_242_quater.js'
import * as Cgi1671C from '../generated/Cgi_1671_c.js'
import * as Cgi1678quater from '../generated/Cgi_1678_quater.js'
import * as L1367 from '../generated/Securite_sociale_l136_7.js'
import * as Ann3_49D from '../generated/Cgian3_49_d.js'
import * as Ann3_49I from '../generated/Cgian3_49_i.js'
import * as Ann4_4J from '../generated/Cgian4_4_j.js'
import * as Rcm2777 from '../generated/Rcm2777_2026_declaration.js'
import * as Ifu2561 from '../generated/Ifu2561_2026_feuillet.js'

const unit: R.Unit = null

/** Legifrance id of each version (Texte constructor), per article. */
const VERSIONS = {
  '117_quater': { label: 'CGI, art. 117 quater', ids: { Cgi117quater_2018_01_01: 'LEGIARTI000036428175' } },
  '125_a': {
    label: 'CGI, art. 125 A',
    ids: { Cgi125a_2018_01_01: 'LEGIARTI000036428060', Cgi125a_2018_12_01: 'LEGIARTI000037526745' },
  },
  '242_ter': {
    label: 'CGI, art. 242 ter',
    ids: {
      Cgi242ter_2018_01_01: 'LEGIARTI000036427356',
      Cgi242ter_2019_06_08: 'LEGIARTI000038687167',
      Cgi242ter_2023_06_03: 'LEGIARTI000047622843',
    },
  },
  '242_quater': {
    label: 'CGI, art. 242 quater',
    ids: { Cgi242quater_2018_01_01: 'LEGIARTI000036427348', Cgi242quater_2020_12_31: 'LEGIARTI000042909872' },
  },
  '1671_c': { label: 'CGI, art. 1671 C', ids: { Cgi1671c_2013_01_01: 'LEGIARTI000026946708' } },
  '1678_quater': { label: 'CGI, art. 1678 quater', ids: { Cgi1678quater_2018_01_01: 'LEGIARTI000036427286' } },
  l136_7: {
    label: 'CSS, art. L136-7',
    ids: {
      Securitesocialel1367_2018_01_01: 'LEGIARTI000036427038',
      Securitesocialel1367_2019_01_01: 'LEGIARTI000038055988',
      Securitesocialel1367_2019_10_01: 'LEGIARTI000038836925',
      Securitesocialel1367_2022_01_01: 'LEGIARTI000044990028',
      Securitesocialel1367_2023_03_11: 'LEGIARTI000047288474',
      Securitesocialel1367_2026_02_21: 'LEGIARTI000053584839',
    },
  },
  ann3_49_d: {
    label: 'CGI, ann. III, art. 49 D',
    ids: { Cgian349d_1985_07_15: 'LEGIARTI000006298441', Cgian349d_2018_06_23: 'LEGIARTI000037100804' },
  },
  ann3_49_i: { label: 'CGI, ann. III, art. 49 I', ids: { Cgian349i_2005_01_01: 'LEGIARTI000006298449' } },
  ann4_4_j: {
    label: 'CGI, ann. IV, art. 4 J',
    ids: {
      Cgian44j_2016_06_13: 'LEGIARTI000032694413',
      Cgian44j_2021_06_12: 'LEGIARTI000043644632',
      Cgian44j_2025_02_02: 'LEGIARTI000051113363',
    },
  },
} as const

type Article = keyof typeof VERSIONS

/** The source of the version `tag` of an article; null for AucunTexte. */
function source(article: Article, tag: string): LawSource | null {
  if (tag === 'AucunTexte') return null
  const bare = tag.replaceAll('_', '')
  const v = VERSIONS[article]
  const id = Object.entries(v.ids).find(([ctor]) => ctor.replaceAll('_', '') === bare)?.[1]
  if (id === undefined) throw new Error(`No LEGIARTI id for ${article} ${tag}`)
  return art(v.label, id)
}

const sources = (...s: (LawSource | null)[]): LawSource[] => s.filter((x): x is LawSource => x !== null)
const fraction = (d: R.Decimal): number => Number(d.num) / Number(d.den)
const whole = (n: number, name: string): R.Integer => {
  if (!Number.isSafeInteger(n) || n < 0) throw new RangeError(`${name} must be a whole number, zero or more, got ${n}`)
  return BigInt(n)
}

// --- Exemption request (CGI 242 quater) -------------------------------------

export interface WithholdingExemptionDeadline {
  /** 30 November of the year before the payment. */
  deadline: string
  /** Year of the income whose revenu fiscal de référence the attestation gives (two years before the payment). */
  referenceIncomeYear: number
  /** The request made on `requestedOn` is in time (false without a request). */
  inTime: boolean
}

/**
 * Deadline of the request for exemption from the 12,8 % withholding on
 * dividends and interest paid on `asOf` (CGI 242 quater): 30 November of the
 * previous year, with an attestation of the revenu fiscal de référence of the
 * year two years before the payment. From 2018-01-01.
 */
export function withholdingExemptionDeadline(input: { asOf: string; requestedOn?: string | null }): Dated<WithholdingExemptionDeadline> {
  const asOf = day(input.asOf)
  const r = Cgi242quater.demandeDeDispense({ dateAppreciationIn: asOf, dateDemandeIn: day(input.requestedOn ?? input.asOf) })
  const src = source('242_quater', Cgi242quater.texteApplicable({ dateAppreciationIn: asOf }).texte.tag)
  if (!r.applicable || src === null) return { applicable: false, asOf: input.asOf }
  return {
    applicable: true,
    asOf: input.asOf,
    version: Cgi242quater.texteApplicable({ dateAppreciationIn: asOf }).texte.tag,
    sources: [src],
    deadline: iso(r.dateLimite),
    referenceIncomeYear: Number(r.anneeRevenuFiscalDeReference),
    inTime: input.requestedOn != null && r.dansLeDelai,
  }
}

// --- Withholding on dividends (CGI 117 quater, 1671 C) ---------------------

export interface DividendWithholdingInput {
  /** Payment date. */
  asOf: string
  /** Tax domicile in France (CGI 4 B). */
  residentInFrance: boolean
  /** The company (or the paying agent) is established in France; default true. */
  payerInFrance?: boolean
  /** I, 2, a: the dividend is part of the profit of a business of the beneficiary. */
  inBusinessProfits?: boolean
  /** I, 2, b: shares held in a PEA. */
  inPea?: boolean
  /** I, 2, c: exempt under CGI 163 quinquies B to C bis. */
  exemptUnder163Quinquies?: boolean
  /** Revenu fiscal de référence of the household, two years before the payment, cents. */
  referenceIncomeCents: number
  /** Married or PACS partners taxed together (threshold 75 000 € instead of 50 000 €). */
  jointTaxation: boolean
  /** Day the beneficiary gave the payer the exemption attestation; none: no request. */
  exemptionRequestedOn?: string | null
  /** Gross dividend, cents. */
  grossCents: number
}

export interface DividendWithholding {
  /** Revenu fiscal de référence under which the exemption may be asked: 50 000 € or 75 000 €, cents. */
  exemptionThresholdCents: number
  exemptionAllowed: boolean
  /** Deadline of the request (CGI 242 quater): 30 November of the previous year. */
  exemptionRequestDeadline: string
  /** Exemption asked in time and allowed. */
  exempted: boolean
  /** The beneficiary bears the 12,8 % withholding. */
  subject: boolean
  /** The payer declares and pays it (II): on the 2777-SD. */
  withheldByPayer: boolean
  rate: number
  withholdingCents: number
  /** Last day to declare and pay it (CGI 1671 C): the 15th of the next month. */
  dueDate: string
}

/**
 * The 12,8 % withholding on a dividend paid to a natural person (CGI 117
 * quater), its exemption (242 quater) and the date by which the payer
 * declares it on the 2777-SD and pays it (1671 C). From 2018-01-01.
 */
export function dividendWithholding(input: DividendWithholdingInput): Dated<DividendWithholding> {
  const asOf = day(input.asOf)
  const tag = Cgi117quater.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  const deadline = withholdingExemptionDeadline({ asOf: input.asOf, requestedOn: input.exemptionRequestedOn ?? null })
  const due = Cgi1671C.versement({ dateAppreciationIn: asOf })
  if (tag === 'AucunTexte' || !deadline.applicable || !due.applicable) return { applicable: false, asOf: input.asOf }
  const r = Cgi117quater.prelevementRevenusDistribues({
    dateAppreciationIn: asOf,
    domicilieEnFranceIn: input.residentInFrance,
    payeurEtabliEnFranceIn: input.payerInFrance ?? true,
    comprisDansUnBeneficeProfessionnelIn: input.inBusinessProfits ?? false,
    titresDUnPeaIn: input.inPea ?? false,
    exonere163QuinquiesIn: input.exemptUnder163Quinquies ?? false,
    revenuFiscalDeReferenceIn: money(input.referenceIncomeCents, 'referenceIncomeCents'),
    impositionCommuneIn: input.jointTaxation,
    dispenseDemandeeIn: deadline.inTime,
    montantBrutIn: money(input.grossCents, 'grossCents'),
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: tag,
    sources: sources(source('117_quater', tag), ...deadline.sources, source('1671_c', Cgi1671C.texteApplicable({ dateAppreciationIn: asOf }).texte.tag)),
    exemptionThresholdCents: cents(r.seuilDispense),
    exemptionAllowed: r.dispensePossible,
    exemptionRequestDeadline: deadline.deadline,
    exempted: r.dispense,
    subject: r.assujetti,
    withheldByPayer: r.opereParLePayeur,
    rate: fraction(r.taux),
    withholdingCents: cents(r.prelevement),
    dueDate: iso(due.dateLimite),
  }
}

// --- Withholding on interest (CGI 125 A, 1678 quater) ----------------------

export interface InterestWithholdingInput {
  /** Payment date. */
  asOf: string
  residentInFrance: boolean
  payerInFrance?: boolean
  /** Interest exempt from income tax under CGI 157 (IV). */
  exemptUnder157?: boolean
  /** Interest of an associé's current or blocked account (excluded from the October instalment). Default true. */
  associateCurrentAccount?: boolean
  referenceIncomeCents: number
  /** Threshold 50 000 € instead of 25 000 €. */
  jointTaxation: boolean
  exemptionRequestedOn?: string | null
  grossCents: number
}

export interface InterestWithholding {
  /** 25 000 € or 50 000 €, cents. */
  exemptionThresholdCents: number
  exemptionAllowed: boolean
  exemptionRequestDeadline: string
  exempted: boolean
  subject: boolean
  rate: number
  withholdingCents: number
  /** CGI 1678 quater, I: the 15th of the next month. */
  dueDate: string
  /** December withholdings enter the 90 % instalment due by 15 October of the next year (1678 quater, II). */
  octoberInstalment: boolean
}

/**
 * The 12,8 % withholding on interest paid to a natural person, an associé's
 * current account included (CGI 125 A, I and III bis), its exemption (242
 * quater) and its due date (1678 quater). From 2018-01-01.
 */
export function interestWithholding(input: InterestWithholdingInput): Dated<InterestWithholding> {
  const asOf = day(input.asOf)
  const tag = Cgi125A.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  const deadline = withholdingExemptionDeadline({ asOf: input.asOf, requestedOn: input.exemptionRequestedOn ?? null })
  const due = Cgi1678quater.versement({ dateAppreciationIn: asOf, compteCourantDAssocieIn: input.associateCurrentAccount ?? true })
  if (tag === 'AucunTexte' || !deadline.applicable || !due.applicable) return { applicable: false, asOf: input.asOf }
  const r = Cgi125A.prelevementInterets({
    dateAppreciationIn: asOf,
    domicilieEnFranceIn: input.residentInFrance,
    payeurEtabliEnFranceIn: input.payerInFrance ?? true,
    exonereArticle157In: input.exemptUnder157 ?? false,
    revenuFiscalDeReferenceIn: money(input.referenceIncomeCents, 'referenceIncomeCents'),
    impositionCommuneIn: input.jointTaxation,
    dispenseDemandeeIn: deadline.inTime,
    montantBrutIn: money(input.grossCents, 'grossCents'),
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: tag,
    sources: sources(source('125_a', tag), ...deadline.sources, source('1678_quater', Cgi1678quater.texteApplicable({ dateAppreciationIn: asOf }).texte.tag)),
    exemptionThresholdCents: cents(r.seuilDispense),
    exemptionAllowed: r.dispensePossible,
    exemptionRequestDeadline: deadline.deadline,
    exempted: r.dispense,
    subject: r.assujetti,
    rate: fraction(r.taux),
    withholdingCents: cents(r.prelevement),
    dueDate: iso(due.dateLimite),
    octoberInstalment: due.dansLAcompteDOctobre,
  }
}

// --- Social levies at source (CSS L136-7) -----------------------------------

export interface InvestmentIncomeSocialLeviesInput {
  /** Payment date. */
  asOf: string
  income: 'dividends' | 'interest'
  residentInFrance: boolean
  payerInFrance?: boolean
  inPea?: boolean
  /** Part already subject to the CSG on activity income (CSS L136-3, L136-4). Not the case of a SASU's president. */
  alreadySubjectAsActivityIncome?: boolean
  /** I ter: covered for health by another EU/EEA/Swiss social security under regulation 883/2004 ("de Ruyter"). */
  foreignSocialSecurity?: boolean
  /** I ter, second paragraph: the beneficiary has given the payer the proof of it. */
  justifiedToPayer?: boolean
  grossCents: number
}

export interface InvestmentIncomeSocialLevies {
  /** In the field of the CSG on investment income withheld at source (I, 1° or first paragraph). */
  subject: boolean
  /** The payer withholds the CSG and the CRDS (not for a justified "de Ruyter" beneficiary). */
  csgWithheld: boolean
  /** Collected like the 117 quater withholding (dividends) or the 125 A one (interest). */
  collectedAs: '117 quater' | '125 A' | null
  /** Enters the 90 % instalment of 15 October (IV, 1): not dividends. */
  octoberInstalment: boolean
  csgRate: number
  csgCents: number
  crdsRate: number
  crdsCents: number
  solidarityRate: number
  solidarityCents: number
  /** Sum of the three rates withheld (17,2 % until 2025, 18,6 % from 2026 for dividends and interest). */
  totalRate: number
  totalCents: number
  /** Same due date as the withholding (CSS L136-7, V; CGI 1671 C or 1678 quater). */
  dueDate: string
}

/**
 * Social levies withheld by the payer on dividends or interest paid to a
 * natural person domiciled in France (CSS L136-7): CSG (L136-8), CRDS
 * (ordonnance n° 96-50, art. 16 and 19) and prélèvement de solidarité (CGI
 * 235 ter), each rounded to the cent. A "de Ruyter" beneficiary who has
 * justified it bears only the prélèvement de solidarité. From 2019-01-01
 * (the prélèvement de solidarité at 7,5 %); before, no rule.
 */
export function investmentIncomeSocialLevies(input: InvestmentIncomeSocialLeviesInput): Dated<InvestmentIncomeSocialLevies> {
  const asOf = day(input.asOf)
  const tag = L1367.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  const dividends = input.income === 'dividends'
  const r = L1367.contributionALaSource({
    dateAppreciationIn: asOf,
    natureIn: dividends ? L1367.NatureDuRevenu.RevenusDistribues(unit) : L1367.NatureDuRevenu.ProduitsDePlacementARevenuFixe(unit),
    domicilieEnFranceIn: input.residentInFrance,
    payeurEtabliEnFranceIn: input.payerInFrance ?? true,
    planDEpargneEnActionsIn: input.inPea ?? false,
    dejaSoumisCommeRevenusDActiviteIn: input.alreadySubjectAsActivityIncome ?? false,
    regimeDeSecuriteSocialeEtrangerIn: input.foreignSocialSecurity ?? false,
    justifieAupresDuPayeurIn: input.justifiedToPayer ?? false,
  })
  const base = r.assujetti ? input.grossCents : 0
  const csgBaseCents = r.preleveeParLePayeur ? base : 0
  const csg = csgRate({ asOf: input.asOf, kind: 'investment' })
  const crds = crdsContribution({ asOf: input.asOf, baseCents: csgBaseCents })
  const solidarity = solidarityLevy({ asOf: input.asOf, income: 'investment', baseCents: base })
  const due = dividends ? Cgi1671C.versement({ dateAppreciationIn: asOf }) : Cgi1678quater.versement({ dateAppreciationIn: asOf, compteCourantDAssocieIn: true })
  if (tag === 'AucunTexte' || !csg.applicable || !crds.applicable || !solidarity.applicable || !due.applicable) return { applicable: false, asOf: input.asOf }
  // The CSG rates are whole tenths of a percent: nearest cent, half up.
  const perMille = BigInt(Math.round(csg.rate * 1000))
  const csgCents = Number((BigInt(csgBaseCents) * perMille * 2n + 1000n) / 2000n)
  const crdsRate = crds.rateBp / 10_000
  const totalRate = Math.round((csg.rate + crdsRate + solidarity.rate) * 10_000) / 10_000
  return {
    applicable: true,
    asOf: input.asOf,
    version: tag,
    sources: sources(source('l136_7', tag), ...csg.sources, ...crds.sources, ...solidarity.sources),
    subject: r.assujetti,
    csgWithheld: r.preleveeParLePayeur,
    collectedAs: r.assujetti ? (r.recouvreeComme117Quater ? '117 quater' : '125 A') : null,
    octoberInstalment: r.dansLAcompteDOctobre,
    csgRate: csg.rate,
    csgCents,
    crdsRate,
    crdsCents: crds.contributionCents,
    solidarityRate: solidarity.rate,
    solidarityCents: solidarity.levyCents,
    totalRate,
    totalCents: csgCents + crds.contributionCents + solidarity.levyCents,
    dueDate: iso(due.dateLimite),
  }
}

// --- 2777-SD ----------------------------------------------------------------

export interface Form2777Payment {
  income: 'dividends' | 'interest'
  /** Payment date (yyyy-mm-dd): CSG line QG (9,2 %) before 2026, QI (10,6 %) from 2026. */
  paidOn: string
  /** Gross amount subject to the 12,8 % withholding, cents (0 when exempted or not subject). */
  withholdingBaseCents: number
  /** Gross amount subject to the CSG, CRDS and prélèvement de solidarité at source, cents (0 when not withheld). */
  socialLeviesBaseCents: number
}

export interface Form2777Lines {
  /** Every amount in cents of whole euros (the form is in euros). */
  lineABBaseCents: number
  lineABCents: number
  lineEABaseCents: number
  lineEACents: number
  lineILCents: number
  lineOPCents: number
  lineQGBaseCents: number
  lineQGCents: number
  lineQIBaseCents: number
  lineQICents: number
  linePQCents: number
  lineQHBaseCents: number
  lineQHCents: number
  linePGCents: number
  lineAACBaseCents: number
  lineAACCents: number
  lineAAIBaseCents: number
  lineAAICents: number
  linePUCents: number
  /** Total to pay (cadre « Paiement », A, monthly return). */
  lineQRCents: number
}

const PDF = 'https://www.impots.gouv.fr/sites/default/files/formulaires/'
const FORM_SOURCES: Record<string, Record<number, LawSource[]>> = {
  f2777: {
    2026: [
      { label: 'Formulaire 2777-SD (cerfa n° 10024*35), 01-2026', url: `${PDF}2777-sd/2026/2777-sd_5335.pdf` },
      { label: 'Notice 2777-NOT-SD (n° 50302#26), 01-2024', url: `${PDF}2777-sd/2025/2777-sd_5087.pdf` },
    ],
  },
  f2561: {
    2026: [
      { label: 'Formulaire 2561 (cerfa n° 11428*28), 2026', url: `${PDF}2561/2026/2561_5575.pdf` },
      { label: 'Notice 2561-NOT (n° 50673#28)', url: `${PDF}2561/2026/2561_5578.pdf` },
    ],
  },
}

/**
 * The lines of the monthly return n° 2777-SD (millésime 2026) for the
 * dividends and interest paid in a month to natural persons domiciled in
 * France: withholdings (AB, EA, IL, OP), CSG (QG or QI, PQ), prélèvement de
 * solidarité (QH, PG), CRDS (AAC, AAI, PU) and the total to pay (QR), each
 * base and amount rounded to the nearest euro. Interest goes to the CRDS
 * line AAI (« autres produits »). Due by the 15th of the next month
 * (`form2777DueDate`).
 */
export function form2777Lines(input: { millesime: number; payments: Form2777Payment[] }): ForMillesime<Form2777Lines> {
  const src = FORM_SOURCES.f2777[input.millesime]
  if (!src) return { available: false, millesime: input.millesime }
  const r = Rcm2777.declarationMensuelle({
    paiementsIn: input.payments.map((p, i) => ({
      nature: p.income === 'dividends' ? Rcm2777.NatureDuPaiement.RevenusDistribues(unit) : Rcm2777.NatureDuPaiement.Interets(unit),
      datePaiement: day(p.paidOn),
      basePrelevement: money(p.withholdingBaseCents, `payments[${i}].withholdingBaseCents`),
      baseContributions: money(p.socialLeviesBaseCents, `payments[${i}].socialLeviesBaseCents`),
    })),
  })
  return {
    available: true,
    millesime: input.millesime,
    sources: src,
    lineABBaseCents: cents(r.baseAb),
    lineABCents: cents(r.ab),
    lineEABaseCents: cents(r.baseEa),
    lineEACents: cents(r.ea),
    lineILCents: cents(r.il),
    lineOPCents: cents(r.op),
    lineQGBaseCents: cents(r.baseQg),
    lineQGCents: cents(r.qg),
    lineQIBaseCents: cents(r.baseQi),
    lineQICents: cents(r.qi),
    linePQCents: cents(r.pq),
    lineQHBaseCents: cents(r.baseQh),
    lineQHCents: cents(r.qh),
    linePGCents: cents(r.pg),
    lineAACBaseCents: cents(r.baseAac),
    lineAACCents: cents(r.aac),
    lineAAIBaseCents: cents(r.baseAai),
    lineAAICents: cents(r.aai),
    linePUCents: cents(r.pu),
    lineQRCents: cents(r.qr),
  }
}

/**
 * Due date of the 2777-SD for income paid on `asOf`: the 15th of the next
 * month (CGI 1671 C for dividends, 1678 quater, I for interest; CSS L136-7, V
 * for the social levies). From 2013 (dividends) or 2018 (interest).
 */
export function form2777DueDate(input: { asOf: string; income: 'dividends' | 'interest' }): Dated<{ dueDate: string }> {
  const asOf = day(input.asOf)
  if (input.income === 'dividends') {
    const tag = Cgi1671C.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
    const r = Cgi1671C.versement({ dateAppreciationIn: asOf })
    if (!r.applicable) return { applicable: false, asOf: input.asOf }
    return { applicable: true, asOf: input.asOf, version: tag, sources: sources(source('1671_c', tag)), dueDate: iso(r.dateLimite) }
  }
  const tag = Cgi1678quater.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  const r = Cgi1678quater.versement({ dateAppreciationIn: asOf, compteCourantDAssocieIn: true })
  if (!r.applicable) return { applicable: false, asOf: input.asOf }
  return { applicable: true, asOf: input.asOf, version: tag, sources: sources(source('1678_quater', tag)), dueDate: iso(r.dateLimite) }
}

// --- IFU (CGI 242 ter; ann. III 49 D, 49 I; form 2561) ----------------------

export interface IfuObligationInput {
  /** A day of the year of the payments. */
  asOf: string
  /** The company paid dividends or interest (CGI 108 to 125) to the beneficiary during the year. */
  paidInvestmentIncome: boolean
  /** All of it is interest exempt under CGI 157 (242 ter, 1, 1°). */
  onlyExemptUnder157?: boolean
  /** All of it is distributions within a tax group (223 A), 242 ter, 1, 4°. */
  onlyIntraGroupDistributions?: boolean
}

export interface IfuObligation {
  /** An IFU (2561) must be filed for this beneficiary. */
  required: boolean
  /** Filed online only. */
  electronicFiling: boolean
  /** A copy goes to the beneficiary (242 ter; ann. III 49 I: the 2561 ter). */
  beneficiaryCopy: boolean
  /** Dividends split by eligibility to the 40 % abatement. */
  splitBy40PercentAbatement: boolean
  /** Last day: 15 February of the next year (« avant le 16 février », ann. III 49 D). */
  deadline: string
}

/**
 * Whether a company that paid dividends or interest during the year files
 * the IFU (n° 2561) for a beneficiary, and by when (CGI 242 ter; CGI ann.
 * III 49 D and 49 I). From 2018-01-01.
 */
export function ifuObligation(input: IfuObligationInput): Dated<IfuObligation> {
  const asOf = day(input.asOf)
  const tag = Cgi242ter.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  const r = Cgi242ter.declarationIFU({
    dateAppreciationIn: asOf,
    revenusDeCapitauxMobiliersPayesIn: input.paidInvestmentIncome,
    uniquementProduitsExoneres157In: input.onlyExemptUnder157 ?? false,
    uniquementDistributionsIntraGroupeIn: input.onlyIntraGroupDistributions ?? false,
  })
  const year = Number(input.asOf.slice(0, 4))
  const filingDay = day(`${String(year + 1).padStart(4, '0')}-01-01`)
  const d = Ann3_49D.depot({ dateAppreciationIn: filingDay, anneeDesPaiementsIn: BigInt(year) })
  const copy = Ann3_49I.remiseAuClient({ dateAppreciationIn: filingDay })
  if (!r.applicable || !d.applicable || !copy.applicable) return { applicable: false, asOf: input.asOf }
  return {
    applicable: true,
    asOf: input.asOf,
    version: tag,
    sources: sources(
      source('242_ter', tag),
      source('ann3_49_d', Ann3_49D.texteApplicable({ dateAppreciationIn: filingDay }).texte.tag),
      source('ann3_49_i', Ann3_49I.texteApplicable({ dateAppreciationIn: filingDay }).texte.tag),
    ),
    required: r.declarationRequise,
    electronicFiling: r.procedeInformatiqueObligatoire,
    beneficiaryCopy: r.copieAuBeneficiaire && copy.etatRemisAuClient,
    splitBy40PercentAbatement: r.individualiserAbattement40,
    deadline: iso(d.dateLimite),
  }
}

export interface IfuPayment {
  /** Dividends eligible to the 40 % abatement (CGI 158, 3, 2°; see dividendAbatementEligibility), not eligible, or interest. */
  income: 'eligible_dividends' | 'ineligible_dividends' | 'interest'
  grossCents: number
  /** The 12,8 % withholding actually withheld, cents (0 if exempted). */
  withholdingCents: number
  /** How the social levies were withheld: all of them, only the prélèvement de solidarité ("de Ruyter"), or none. */
  socialLevies: 'withheld' | 'solidarity_only' | 'none'
}

export interface IfuBoxes {
  /** Zone AY, box 2DC of the 2042: dividends eligible to the 40 % abatement, cents of whole euros. */
  zoneAYCents: number
  /** Zone AZ, box 2TS: dividends not eligible. */
  zoneAZCents: number
  /** Zone AR, box 2TR: interest. */
  zoneARCents: number
  /** Zone AD, box 2CK: the 12,8 % withholding (tax credit). */
  zoneADCents: number
  /** Zone DQ, box 2BH: income that bore the social levies at source. */
  zoneDQCents: number
  /** Zone BX, box 2DG: income that bore only the prélèvement de solidarité. */
  zoneBXCents: number
}

/**
 * The zones of the IFU feuillet n° 2561 (millésime 2026) for one beneficiary
 * domiciled in France, from the year's payments, rounded to the nearest
 * euro; with the boxes of the 2042 they feed (2DC, 2TS, 2TR, 2CK, 2BH, 2DG).
 */
export function ifuBoxes(input: { millesime: number; payments: IfuPayment[] }): ForMillesime<IfuBoxes> {
  const src = FORM_SOURCES.f2561[input.millesime]
  if (!src) return { available: false, millesime: input.millesime }
  const nature = {
    eligible_dividends: Ifu2561.NatureDuRevenu.RevenusDistribuesEligibles,
    ineligible_dividends: Ifu2561.NatureDuRevenu.RevenusDistribuesNonEligibles,
    interest: Ifu2561.NatureDuRevenu.ProduitsDePlacementARevenuFixe,
  }
  const levies = {
    withheld: Ifu2561.PrelevementsSociaux.Appliques,
    solidarity_only: Ifu2561.PrelevementsSociaux.SeulPrelevementDeSolidarite,
    none: Ifu2561.PrelevementsSociaux.NonAppliques,
  }
  const r = Ifu2561.zonesDuBeneficiaire({
    paiementsIn: input.payments.map((p, i) => ({
      nature: nature[p.income](unit),
      montantBrut: money(p.grossCents, `payments[${i}].grossCents`),
      prelevement: money(p.withholdingCents, `payments[${i}].withholdingCents`),
      prelevementsSociaux: levies[p.socialLevies](unit),
    })),
  })
  return {
    available: true,
    millesime: input.millesime,
    sources: src,
    zoneAYCents: cents(r.ay),
    zoneAZCents: cents(r.az),
    zoneARCents: cents(r.ar),
    zoneADCents: cents(r.ad),
    zoneDQCents: cents(r.dq),
    zoneBXCents: cents(r.bx),
  }
}

// --- 2067 (CGI 54 quater; ann. IV 4 J) --------------------------------------

export interface GeneralExpensesStatementInput {
  /** Closing date of the exercice. */
  asOf: string
  /** At corporate tax, or industrial or commercial at the income tax on the real profit. Default true. */
  concerned?: boolean
  /** Staff headcount (above 200: the 10 best-paid persons, else 5). */
  employees: number
  /** Direct and indirect pay of each director and employee for the exercice, cents. */
  payCents: number[]
  travelCents?: number
  /** Vehicles and other goods available to them outside the premises, and buildings not used for the business. */
  vehiclesAndPremisesCents?: number
  /** Gifts, without advertising objects under the unit value of 4°. */
  giftsCents?: number
  receptionCents?: number
}

export interface GeneralExpensesStatement {
  /** The 2067 must be filed with the return. */
  required: boolean
  /** 5 or 10. */
  persons: number
  bestPaidTotalCents: number
  /** Thresholds of the version in force, cents. */
  bestPaidTotalThresholdCents: number
  individualPayThresholdCents: number
  travelThresholdCents: number
  vehiclesAndPremisesThresholdCents: number
  giftsThresholdCents: number
  advertisingObjectUnitValueCents: number
  receptionThresholdCents: number
  /** Categories that exceed their threshold. */
  exceeded: {
    bestPaidTotal: boolean
    individualPay: boolean
    travel: boolean
    vehiclesAndPremises: boolean
    gifts: boolean
    reception: boolean
  }
}

/**
 * Whether the company files the relevé détaillé des frais généraux (2067)
 * with its return (CGI ann. IV 4 J; CGI 54 quater): one category above its
 * threshold, strictly. For a SASU, the president's pay above 50 000 € is
 * enough. Versions from 2016-06-13; the total of the 5 or 10 best-paid is
 * 150 000 € or 300 000 € until 2025-02-01, 270 000 € or 540 000 € from
 * 2025-02-02.
 */
export function generalExpensesStatement(input: GeneralExpensesStatementInput): Dated<GeneralExpensesStatement> {
  const asOf = day(input.asOf)
  const tag = Ann4_4J.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  const r = Ann4_4J.releveDesFraisGeneraux({
    dateAppreciationIn: asOf,
    entrepriseConcerneeIn: input.concerned ?? true,
    effectifIn: whole(input.employees, 'employees'),
    remunerationsIn: input.payCents.map((c, i) => ({ rang: BigInt(i), montant: money(c, `payCents[${i}]`) })),
    fraisDeVoyageIn: money(input.travelCents ?? 0, 'travelCents'),
    vehiculesEtImmeublesIn: money(input.vehiclesAndPremisesCents ?? 0, 'vehiclesAndPremisesCents'),
    cadeauxIn: money(input.giftsCents ?? 0, 'giftsCents'),
    fraisDeReceptionIn: money(input.receptionCents ?? 0, 'receptionCents'),
  })
  const src = source('ann4_4_j', tag)
  if (!r.applicable || src === null) return { applicable: false, asOf: input.asOf }
  return {
    applicable: true,
    asOf: input.asOf,
    version: tag,
    sources: [src, art('CGI, art. 54 quater', 'LEGIARTI000021657803')],
    required: r.releveRequis,
    persons: Number(r.nombreDePersonnes),
    bestPaidTotalCents: cents(r.totalMieuxRemunerees),
    bestPaidTotalThresholdCents: cents(r.seuilEnsemble),
    individualPayThresholdCents: cents(r.seuilIndividuel),
    travelThresholdCents: cents(r.seuilVoyage),
    vehiclesAndPremisesThresholdCents: cents(r.seuilVehiculesEtImmeubles),
    giftsThresholdCents: cents(r.seuilCadeaux),
    advertisingObjectUnitValueCents: cents(r.valeurUnitaireObjetsPublicitaires),
    receptionThresholdCents: cents(r.seuilReception),
    exceeded: {
      bestPaidTotal: r.depassementEnsemble,
      individualPay: r.depassementIndividuel,
      travel: r.depassementVoyage,
      vehiclesAndPremises: r.depassementVehiculesEtImmeubles,
      gifts: r.depassementCadeaux,
      reception: r.depassementReception,
    },
  }
}
