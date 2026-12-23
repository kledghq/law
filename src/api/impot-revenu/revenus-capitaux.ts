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
import { art, cents, day, iso, money, type Dated, type LawSource } from '../commun/common.js'
import type { ForMillesime } from '../formulaires/formulaires.js'
import { csgRate } from '../paie/dirigeants.js'
import { crdsContribution } from '../paie/cotisations.js'
import { solidarityLevy } from '../paie/dirigeants.js'
import * as Cgi117quater from '../../generated/Cgi_117_quater.js'
import * as Cgi125A from '../../generated/Cgi_125_a.js'
import * as Cgi187 from '../../generated/Cgi_187.js'
import * as Cgi242ter from '../../generated/Cgi_242_ter.js'
import * as Cgi242quater from '../../generated/Cgi_242_quater.js'
import * as Cgi1671C from '../../generated/Cgi_1671_c.js'
import * as Cgi1678quater from '../../generated/Cgi_1678_quater.js'
import * as L1367 from '../../generated/Securite_sociale_l136_7.js'
import * as Ann3_49D from '../../generated/Cgian3_49_d.js'
import * as Ann3_49I from '../../generated/Cgian3_49_i.js'
import * as Ann4_4J from '../../generated/Cgian4_4_j.js'
import * as Rcm2777 from '../../generated/Rcm2777_2026_declaration.js'
import * as Ifu2561 from '../../generated/Ifu2561_2026_feuillet.js'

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
  '187': {
    label: 'CGI, art. 187',
    ids: {
      Cgi187_2018_01_01: 'LEGIARTI000036427428',
      Cgi187_2018_12_01: 'LEGIARTI000036447724',
      Cgi187_2020_01_01: 'LEGIARTI000041467742',
      Cgi187_2022_01_01: 'LEGIARTI000044978714',
      Cgi187_2022_05_07: 'LEGIARTI000045764749',
      Cgi187_2025_02_16: 'LEGIARTI000051218440',
    },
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

// --- Withholding on income paid abroad (CGI 119 bis, 187) -----------------

export interface NonResidentWithholdingRateInput {
  /** Day of the payment (yyyy-mm-dd). */
  asOf: string
  beneficiary: 'legal_person' | 'natural_person'
  /**
   * The income, for a legal person (CGI 187, 1, 1°; a natural person bears
   * 12,8 % on all of them): interest of negotiable bonds (17 %), income of
   * securities issued since 1965 (« revenus des valeurs émises depuis 1965 »,
   * 15 %), dividends of non-profit bodies (taxed at the rate of 219 bis, not
   * in Catala: not applicable), or other income (dividends of a company:
   * 219 normal rate for a legal person, 12,8 % for a natural person).
   */
  income?: 'negotiable_bond_interest' | 'securities_issued_since_1965' | 'non_profit_dividends' | 'other'
  /** Paid in a non-cooperative State or territory (187, 2: 75 %). */
  nonCooperativeState?: boolean
  /** The payer proves the purpose of the payment is not to locate it there (no 75 %). */
  payerProof?: boolean
}

/**
 * Rate of the withholding of CGI 119 bis, 2 on the income of CGI 108 to 117
 * bis paid to a beneficiary with no tax domicile or seat in France (CGI 187):
 * lines HA, HF, HK, HE of the 2777-SD. For a legal person, the normal rate of
 * CGI 219 (written in Catala from 2023: before, and before 2018, applicable
 * false); 12,8 % for a natural person; 75 % in a non-cooperative State.
 */
export function nonResidentWithholdingRate(input: NonResidentWithholdingRateInput): Dated<{ ratePercent: number }> {
  const asOf = day(input.asOf)
  const products = {
    negotiable_bond_interest: Cgi187.Produit.InteretsDesObligationsNegociables,
    securities_issued_since_1965: Cgi187.Produit.RevenusDesValeursEmisesDepuis1965,
    non_profit_dividends: Cgi187.Produit.DividendesDOrganismesNonLucratifs,
    other: Cgi187.Produit.AutresRevenus,
  }
  const r = Cgi187.tauxDeLaRetenue({
    dateAppreciationIn: asOf,
    beneficiaireIn: input.beneficiary === 'legal_person' ? Cgi187.Beneficiaire.PersonneMorale(unit) : Cgi187.Beneficiaire.PersonnePhysique(unit),
    produitIn: products[input.income ?? 'other'](unit),
    payeDansUnEtatNonCooperatifIn: input.nonCooperativeState ?? false,
    preuveDuDebiteurIn: input.payerProof ?? false,
  })
  const tag = Cgi187.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  const src = source('187', tag)
  if (!r.applicable || src === null) return { applicable: false, asOf: input.asOf }
  return { applicable: true, asOf: input.asOf, version: tag, sources: [src], ratePercent: Math.round(fraction(r.taux) * 1_000_000) / 10_000 }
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

/** The lines « base × taux » of the 2777-SD (cadres 1 to 4, 6, 7 and 10). */
export const FORM_2777_RATE_LINES = [
  'AB', 'CO', 'DC', 'DE', 'DF', 'DK', 'DG', 'DH', 'DI', 'DL', 'DP', 'DQ', 'DD', 'DO', 'EA', 'CL', 'GH', 'GI',
  'HA', 'HF', 'HK', 'HD', 'HE', 'PP', 'PW', 'PN', 'QE', 'QG', 'QI', 'PY', 'QA', 'QB', 'QC', 'QD', 'PR', 'PF',
  'QF', 'QH', 'AAA', 'AAB', 'AAC', 'AAD', 'AAE', 'AAF', 'AAG', 'AAH', 'AAI',
] as const
export type Form2777RateLine = (typeof FORM_2777_RATE_LINES)[number]
/** Cadre 5: withholding on the profits of foreign companies (CGI 115 quinquies, 119 bis, 187). */
export const FORM_2777_CADRE5_LINES = ['CQ', 'CZ', 'CC', 'CY'] as const
export type Form2777Cadre5Line = (typeof FORM_2777_CADRE5_LINES)[number]
/** The total lines and boxes of the 2777-SD that are not « base × taux » lines. */
export const FORM_2777_TOTALS = [
  'HG', 'HH', 'HI', 'HL', 'HJ', 'IL', 'JK', 'KY', 'KX', 'LM', 'MM', 'NP', 'NQ', 'OP', 'PQ', 'PS', 'PG', 'PU',
  'RY', 'ABA', 'ABB', 'ABC', 'ABD', 'SE', 'SI', 'TJ', 'TC', 'SF', 'TG', 'QR', 'QT', 'QS',
] as const
export type Form2777Total = (typeof FORM_2777_TOTALS)[number]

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
  /** Total to pay (cadre « Paiement »: A, B or C as `filing` says). */
  lineQRCents: number
  /** The day whose rates apply (`month`, else the last payment, else 2026-01-01). */
  month: string
  filing: Form2777Filing
  /** « Versement de l'acompte dû au 15 octobre » (ticked on the advance return). */
  advanceBoxTicked: boolean
  /** Every « base × taux » line: base and tax, cents of whole euros. */
  rateLines: Record<Form2777RateLine, { baseCents: number; amountCents: number }>
  /** Cadre 5: base (A + B) − (C + D) and withholding of each line. */
  cadre5: Record<Form2777Cadre5Line, { baseCents: number; amountCents: number }>
  /** Cadre 7: the withholding of each conventional line, in the order given. */
  conventionalWithholdingsCents: number[]
  /** Cadre 9 B: column C (A + B) of each line given. */
  regularisations5000Cents: number[]
  /** Every total box (cadres 7 to 13 and the payment boxes), cents of whole euros. */
  totals: Record<Form2777Total, number>
  /** Bases of the advance lines (cadre 11), rounded. */
  advanceBasesCents: Record<'RY' | 'ABA' | 'ABB' | 'ABC' | 'ABD', number>
  /** The credit of the return (OP + PS + PR + PG negative, or QR negative on a regularisation), positive. */
  creditCents: number
  /** The credit can be carried forward (QT): not on the February return. */
  carryForwardAllowed: boolean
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

export type Form2777Filing = 'monthly' | 'advance' | 'january_regularisation' | 'february_regularisation'

/** Optional parts of the 2777-SD beyond the dividends and interest paid to residents. */
export interface Form2777More {
  /** A day of the month of the payments (yyyy-mm-dd); the rates of the articles are those of this day. */
  month?: string
  /** The line of the cadre « Paiement »: A (monthly), B (advance of September, ticking the 15 October box) or C (January or February regularisation). */
  filing?: Form2777Filing
  /** Bases carried on « base × taux » lines, cents; added for AB, EA, QG, QI, QH, AAC and AAI to the bases of `payments`. */
  bases?: { line: Form2777RateLine; baseCents: number }[]
  /** Cadre 5: A, B, C, D in cents; `rateBasisPoints` (hundredths of a percent) for the conventional lines CZ and CY. */
  cadre5?: { line: Form2777Cadre5Line; aCents: number; bCents: number; cCents: number; dCents: number; rateBasisPoints?: number }[]
  /** Cadre 7: lines at a conventional rate (hundredths of a percent, 15 % = 1500). */
  conventionalWithholdings?: { naturalPerson: boolean; rateBasisPoints: number; baseCents: number }[]
  /** HL (of which CGI 119 bis A) and HJ (exempted under 119 bis, 2), cents. */
  hlCents?: number
  hjCents?: number
  /** JK: earlier credit not refunded, cents. */
  jkCents?: number
  /** Cadre 9 B: regularisations of the forms 5000/5001 (month of payment, A outside the PFU, B PFU). */
  regularisations5000?: { month: string; outsidePfuCents: number; pfuCents: number }[]
  /** MM, NP, NQ, cents. */
  mmCents?: number
  npCents?: number
  nqCents?: number
  /** Cadre 11 bases (advance return): RY, ABA, ABB (17,2 %), ABC, ABD (18,6 %), cents. */
  advanceBases?: Partial<Record<'RY' | 'ABA' | 'ABB' | 'ABC' | 'ABD', number>>
  /** Cadre 12: advances paid on 15 October of the previous year, cents. */
  advancesPaid?: Partial<Record<'RY' | 'ABA' | 'ABB' | 'ABC' | 'ABD', number>>
  /** TC: the credit of the January return carried to the February one (positive), cents. */
  carriedCreditCents?: number
  /** Demande de report (QT) or de remboursement (QS) of a credit. */
  creditRequest?: 'none' | 'carry_forward' | 'refund'
}

const basisPoints = (n: number, name: string): R.Decimal => {
  if (!Number.isSafeInteger(n) || n < 0) throw new RangeError(`${name} must be a whole number of hundredths of a percent, got ${n}`)
  return new R.Decimal(BigInt(n), 10_000n)
}
const lower = (code: string) => code.charAt(0) + code.slice(1).toLowerCase()

/**
 * Every box of the return n° 2777-SD (millésime 2026). With only `payments`,
 * the monthly return (A) for the dividends and interest paid in a month to
 * natural persons domiciled in France: withholdings (AB, EA, IL, OP), CSG (QG
 * or QI, PQ), prélèvement de solidarité (QH, PG), CRDS (AAC, AAI, PU) and the
 * total to pay (QR). The other inputs fill the other boxes: the rate of a
 * line is that of the article it applies (125 A, 117 quater, 187 and 219,
 * CSS L136-8, 235 ter, ordonnance 96-50 art. 19, 1678 quater for the 90 %
 * advance) or, when the article is not in Catala, the rate printed. Each base
 * and amount is rounded to the nearest euro. Interest goes to the CRDS line
 * AAI (« autres produits »). Due by the 15th of the next month
 * (`form2777DueDate`).
 */
export function form2777Lines(input: { millesime: number; payments: Form2777Payment[] } & Form2777More): ForMillesime<Form2777Lines> {
  const src = FORM_SOURCES.f2777[input.millesime]
  if (!src) return { available: false, millesime: input.millesime }
  const month = input.month ?? (input.payments.length ? input.payments.map((p) => p.paidOn).sort().at(-1)! : '2026-01-01')
  const filing = input.filing ?? 'monthly'
  const filings = {
    monthly: Rcm2777.Declaration2777.Mensuelle,
    advance: Rcm2777.Declaration2777.DeclarationDAcompte,
    january_regularisation: Rcm2777.Declaration2777.RegularisationDeJanvier,
    february_regularisation: Rcm2777.Declaration2777.RegularisationDeFevrier,
  }
  const requests = {
    none: Rcm2777.DemandeSurCredit.AucuneDemande,
    carry_forward: Rcm2777.DemandeSurCredit.Report,
    refund: Rcm2777.DemandeSurCredit.Remboursement,
  }
  const opt = (c: number | undefined, name: string) => money(c ?? 0, name)
  const r = Rcm2777.declaration({
    moisDeclareIn: day(month),
    ligneServieIn: filings[filing](unit),
    paiementsIn: input.payments.map((p, i) => ({
      nature: p.income === 'dividends' ? Rcm2777.NatureDuPaiement.RevenusDistribues(unit) : Rcm2777.NatureDuPaiement.Interets(unit),
      datePaiement: day(p.paidOn),
      basePrelevement: money(p.withholdingBaseCents, `payments[${i}].withholdingBaseCents`),
      baseContributions: money(p.socialLeviesBaseCents, `payments[${i}].socialLeviesBaseCents`),
    })),
    basesIn: (input.bases ?? []).map((b, i) => {
      if (!FORM_2777_RATE_LINES.includes(b.line)) throw new RangeError(`bases[${i}].line: no rate line ${b.line}`)
      return { ligne: Rcm2777.LigneATaux[b.line](unit), base: money(b.baseCents, `bases[${i}].baseCents`) }
    }),
    cadre5In: (input.cadre5 ?? []).map((l, i) => ({
      ligne: Rcm2777.LigneDuCadre5[l.line](unit),
      a: money(l.aCents, `cadre5[${i}].aCents`),
      b: money(l.bCents, `cadre5[${i}].bCents`),
      c: money(l.cCents, `cadre5[${i}].cCents`),
      d: money(l.dCents, `cadre5[${i}].dCents`),
      tauxConventionnel: basisPoints(l.rateBasisPoints ?? 0, `cadre5[${i}].rateBasisPoints`),
    })),
    retenuesConventionnellesIn: (input.conventionalWithholdings ?? []).map((w, i) => ({
      personnePhysique: w.naturalPerson,
      taux: basisPoints(w.rateBasisPoints, `conventionalWithholdings[${i}].rateBasisPoints`),
      base: money(w.baseCents, `conventionalWithholdings[${i}].baseCents`),
    })),
    montantHlIn: opt(input.hlCents, 'hlCents'),
    montantHjIn: opt(input.hjCents, 'hjCents'),
    montantJkIn: opt(input.jkCents, 'jkCents'),
    regularisations5000In: (input.regularisations5000 ?? []).map((g, i) => ({
      moisDeVersement: day(g.month),
      horsPfu: money(g.outsidePfuCents, `regularisations5000[${i}].outsidePfuCents`),
      pfu: money(g.pfuCents, `regularisations5000[${i}].pfuCents`),
    })),
    montantMmIn: opt(input.mmCents, 'mmCents'),
    montantNpIn: opt(input.npCents, 'npCents'),
    montantNqIn: opt(input.nqCents, 'nqCents'),
    baseRyIn: opt(input.advanceBases?.RY, 'advanceBases.RY'),
    baseAbaIn: opt(input.advanceBases?.ABA, 'advanceBases.ABA'),
    baseAbbIn: opt(input.advanceBases?.ABB, 'advanceBases.ABB'),
    baseAbcIn: opt(input.advanceBases?.ABC, 'advanceBases.ABC'),
    baseAbdIn: opt(input.advanceBases?.ABD, 'advanceBases.ABD'),
    verseRyIn: opt(input.advancesPaid?.RY, 'advancesPaid.RY'),
    verseAbaIn: opt(input.advancesPaid?.ABA, 'advancesPaid.ABA'),
    verseAbbIn: opt(input.advancesPaid?.ABB, 'advancesPaid.ABB'),
    verseAbcIn: opt(input.advancesPaid?.ABC, 'advancesPaid.ABC'),
    verseAbdIn: opt(input.advancesPaid?.ABD, 'advancesPaid.ABD'),
    creditTcIn: opt(input.carriedCreditCents, 'carriedCreditCents'),
    demandeIn: requests[input.creditRequest ?? 'none'](unit),
  })
  const field = (name: string): R.Money => (r as unknown as Record<string, R.Money>)[name]
  const rateLines = Object.fromEntries(
    FORM_2777_RATE_LINES.map((l) => [l, { baseCents: cents(field(`base${lower(l)}`)), amountCents: cents(field(`ligne${lower(l)}`)) }]),
  ) as Form2777Lines['rateLines']
  const cadre5 = Object.fromEntries(
    FORM_2777_CADRE5_LINES.map((l) => [l, { baseCents: cents(field(`base${lower(l)}`)), amountCents: cents(field(`ligne${lower(l)}`)) }]),
  ) as Form2777Lines['cadre5']
  const totals = Object.fromEntries(FORM_2777_TOTALS.map((t) => [t, cents(field(`ligne${lower(t)}`))])) as Form2777Lines['totals']
  const line = (l: Form2777RateLine) => rateLines[l]
  return {
    available: true,
    millesime: input.millesime,
    sources: src,
    lineABBaseCents: line('AB').baseCents,
    lineABCents: line('AB').amountCents,
    lineEABaseCents: line('EA').baseCents,
    lineEACents: line('EA').amountCents,
    lineILCents: totals.IL,
    lineOPCents: totals.OP,
    lineQGBaseCents: line('QG').baseCents,
    lineQGCents: line('QG').amountCents,
    lineQIBaseCents: line('QI').baseCents,
    lineQICents: line('QI').amountCents,
    linePQCents: totals.PQ,
    lineQHBaseCents: line('QH').baseCents,
    lineQHCents: line('QH').amountCents,
    linePGCents: totals.PG,
    lineAACBaseCents: line('AAC').baseCents,
    lineAACCents: line('AAC').amountCents,
    lineAAIBaseCents: line('AAI').baseCents,
    lineAAICents: line('AAI').amountCents,
    linePUCents: totals.PU,
    lineQRCents: totals.QR,
    month,
    filing,
    advanceBoxTicked: r.acompteAu15Octobre,
    rateLines,
    cadre5,
    conventionalWithholdingsCents: r.retenuesConventionnellesCalculees.map(cents),
    regularisations5000Cents: r.regularisations5000C.map(cents),
    totals,
    advanceBasesCents: {
      RY: cents(r.baseRyArrondie),
      ABA: cents(r.baseAbaArrondie),
      ABB: cents(r.baseAbbArrondie),
      ABC: cents(r.baseAbcArrondie),
      ABD: cents(r.baseAbdArrondie),
    },
    creditCents: cents(r.credit),
    carryForwardAllowed: r.reportPossible,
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

/** The amount zones of the feuillet n° 2561, in the order of the form. */
export const IFU_AMOUNT_ZONES = [
  'AW', 'AZ', 'BA', 'BW', 'AY', 'BJ', 'BB', 'BN', 'BP', 'BV', 'BS', 'DQ', 'BU', 'BX', 'BZ', 'AV', 'AX', 'AT', 'AP', 'BG',
  'AM', 'AL', 'KB', 'KC', 'KA', 'AR', 'AS', 'KR', 'KS', 'AN', 'AK', 'BC', 'BQ', 'BT', 'BI', 'BH', 'BM', 'CV', 'CX', 'JA',
  'JB', 'AJ', 'AA', 'AD', 'KF',
] as const
export type IfuAmountZone = (typeof IFU_AMOUNT_ZONES)[number]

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
  /** Every amount zone, cents of whole euros: those of the payments plus the amounts given zone by zone. */
  zones: Record<IfuAmountZone, number>
  /** AB: « B » for the beneficiary's own account, « T » for an undisclosed third party. */
  zoneAB: 'B' | 'T'
  /** AH: 1 bank account, 2 insurance contract, 3 other; null when not given (optional zone). */
  zoneAH: 1 | 2 | 3 | null
  /** BR: 1 simple, 2 joint (spouses or PACS partners), 3 collective, 4 indivision, 5 estate, 6 other; null when not given. */
  zoneBR: 1 | 2 | 3 | 4 | 5 | 6 | null
  /** AO (code sexe): 1 or 2 for a natural person (1 for a joint account), null for a legal person. */
  zoneAO: 1 | 2 | null
  /** AF: '99' for a person born abroad, 'department' when the department code is to be copied, null for a legal person. */
  zoneAF: '99' | 'department' | null
  /** AQ (période de référence), AC (birth date), BE, BF (PEA dates), BL (PEP opening): yyyy-mm-dd or null. */
  zoneAQ: string | null
  zoneAC: string | null
  zoneBE: string | null
  zoneBF: string | null
  zoneBL: string | null
  /** CY: « Exercice ne coïncidant pas avec l'année civile ». */
  zoneCY: boolean
}

/** Optional parts of the feuillet n° 2561 beyond the payments to residents. */
export interface IfuMore {
  /** Amounts carried zone by zone, cents (added to those of `payments` for AY, AZ, AR, AD, DQ and BX, and of `nonResidentPayments` for BN and BP). */
  amounts?: { zone: IfuAmountZone; cents: number }[]
  /**
   * Payments to a beneficiary established or domiciled outside France: the
   * gross amount goes to BN, the levy or withholding operated (social levies
   * excluded, 0 for an exempted income) to BP, each summed then rounded to
   * the nearest euro (notice of the 2561). Default none.
   */
  nonResidentPayments?: { grossCents: number; withholdingCents: number }[]
  /** For an undisclosed third party (AB = T). */
  forThirdParty?: boolean
  /** Default: a natural person, man. */
  beneficiary?: 'man' | 'woman' | 'legal_person'
  bornAbroad?: boolean
  accountNature?: 'bank_account' | 'insurance_contract' | 'other'
  accountType?: 'simple' | 'joint' | 'collective' | 'indivision' | 'estate' | 'other'
  referencePeriod?: string
  birthDate?: string
  planOpenedOn?: string
  firstWithdrawalOn?: string
  pepOpenedOn?: string
  /** CY ticked. */
  offCalendarYear?: boolean
}

const optionalDay = (d: string | undefined | null): R.Option<R.CDate> => (d == null ? R.absent : R.present(day(d)))
const optionalIso = (o: R.Option<R.CDate>): string | null => (o.tag === 'Absent' ? null : iso(o.value))

/**
 * The zones of the IFU feuillet n° 2561 (millésime 2026) for one beneficiary,
 * from the year's payments to a resident natural person (AY, AZ, AR, AD, DQ,
 * BX: the boxes 2DC, 2TS, 2TR, 2CK, 2BH, 2DG of the 2042), from the payments
 * to a non-resident (BN, BP) and the amounts given zone by zone, rounded to the nearest euro; with the coded zones the
 * notice fills (AB, AH, BR, AO, AF), the dates and CY.
 */
export function ifuBoxes(input: { millesime: number; payments: IfuPayment[] } & IfuMore): ForMillesime<IfuBoxes> {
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
  const natures = {
    bank_account: Ifu2561.NatureDuCompte.CompteBancaire,
    insurance_contract: Ifu2561.NatureDuCompte.ContratDAssurance,
    other: Ifu2561.NatureDuCompte.AutreNature,
  }
  const types = {
    simple: Ifu2561.TypeDeCompte.CompteSimple,
    joint: Ifu2561.TypeDeCompte.CompteJointEntreEpouxOuPartenairesDePacs,
    collective: Ifu2561.TypeDeCompte.CompteCollectif,
    indivision: Ifu2561.TypeDeCompte.Indivision,
    estate: Ifu2561.TypeDeCompte.Succession,
    other: Ifu2561.TypeDeCompte.AutreType,
  }
  const beneficiaries = {
    man: Ifu2561.Beneficiaire.PersonnePhysiqueHomme,
    woman: Ifu2561.Beneficiaire.PersonnePhysiqueFemme,
    legal_person: Ifu2561.Beneficiaire.PersonneMorale,
  }
  const r = Ifu2561.feuillet({
    paiementsIn: input.payments.map((p, i) => ({
      nature: nature[p.income](unit),
      montantBrut: money(p.grossCents, `payments[${i}].grossCents`),
      prelevement: money(p.withholdingCents, `payments[${i}].withholdingCents`),
      prelevementsSociaux: levies[p.socialLevies](unit),
    })),
    paiementsNonResidentsIn: (input.nonResidentPayments ?? []).map((p, i) => ({
      montantBrut: money(p.grossCents, `nonResidentPayments[${i}].grossCents`),
      retenue: money(p.withholdingCents, `nonResidentPayments[${i}].withholdingCents`),
    })),
    montantsIn: (input.amounts ?? []).map((a, i) => {
      if (!IFU_AMOUNT_ZONES.includes(a.zone)) throw new RangeError(`amounts[${i}].zone: no amount zone ${a.zone}`)
      return { zone: Ifu2561.ZoneDeMontant[`Zone${a.zone}`](unit), montant: money(a.cents, `amounts[${i}].cents`) }
    }),
    pourCompteDeTiersIn: input.forThirdParty ?? false,
    beneficiaireIn: beneficiaries[input.beneficiary ?? 'man'](unit),
    neALEtrangerIn: input.bornAbroad ?? false,
    natureDuCompteIn: input.accountNature ? natures[input.accountNature](unit) : Ifu2561.NatureDuCompte.NonIndiquee(unit),
    typeDeCompteIn: input.accountType ? types[input.accountType](unit) : Ifu2561.TypeDeCompte.NonIndique(unit),
    periodeDeReferenceIn: optionalDay(input.referencePeriod),
    dateDeNaissanceIn: optionalDay(input.birthDate),
    dateDOuvertureDuPlanIn: optionalDay(input.planOpenedOn),
    dateDuPremierRetraitIn: optionalDay(input.firstWithdrawalOn),
    dateDOuvertureDuPepIn: optionalDay(input.pepOpenedOn),
    exerciceDecaleIn: input.offCalendarYear ?? false,
  })
  const field = (name: string): R.Money => (r as unknown as Record<string, R.Money>)[name]
  const zones = Object.fromEntries(IFU_AMOUNT_ZONES.map((z) => [z, cents(field(`zone${lower(z)}`))])) as IfuBoxes['zones']
  const ah = { NonIndiquee: null, CompteBancaire: 1, ContratDAssurance: 2, AutreNature: 3 } as const
  const br = {
    NonIndique: null,
    CompteSimple: 1,
    CompteJointEntreEpouxOuPartenairesDePacs: 2,
    CompteCollectif: 3,
    Indivision: 4,
    Succession: 5,
    AutreType: 6,
  } as const
  return {
    available: true,
    millesime: input.millesime,
    sources: src,
    zoneAYCents: zones.AY,
    zoneAZCents: zones.AZ,
    zoneARCents: zones.AR,
    zoneADCents: zones.AD,
    zoneDQCents: zones.DQ,
    zoneBXCents: zones.BX,
    zones,
    zoneAB: r.zoneAb.tag,
    zoneAH: ah[r.zoneAh.tag],
    zoneBR: br[r.zoneBr.tag],
    zoneAO: ({ AucunCode: null, Case1: 1, Case2: 2 } as const)[r.zoneAo.tag],
    zoneAF: ({ SansObjet: null, CodeDuDepartement: 'department', Code99: '99' } as const)[r.zoneAf.tag],
    zoneAQ: optionalIso(r.zoneAq),
    zoneAC: optionalIso(r.zoneAc),
    zoneBE: optionalIso(r.zoneBe),
    zoneBF: optionalIso(r.zoneBf),
    zoneBL: optionalIso(r.zoneBl),
    zoneCY: r.zoneCy,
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
