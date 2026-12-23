/**
 * Company law around the annual accounts: retention of the books, equity
 * below half the share capital, management report, legal reserve,
 * distributable profit, dividend payment, filing with the greffe and its
 * confidentiality options, subsidiaries, stakes and control, sector payment
 * terms (Code de commerce), and the retention period of the tax procedures
 * code (LPF art. L102 B).
 *
 * Every function reads one article in Catala (codes/.../article_<n>.catala_fr)
 * and returns Dated<T>: the result with the version of the law that gave it,
 * or { applicable: false } when no version held applies on `asOf`. What each
 * article leaves to judgment is an input here and is said in the article's
 * own file.
 */

import * as R from '@kledg/catala-runtime'
import { art, cents, day, iso, money, type Dated, type LawSource } from '../commun/common.js'
import { percentOf } from '../commun/decimals.js'
import type { SizeCategory } from '../comptabilite/comptabilite.js'
import * as L12316 from '../../generated/Ccom_l123_16.js'
import * as L12322 from '../../generated/Ccom_l123_22.js'
import * as L12325 from '../../generated/Ccom_l123_25.js'
import * as L22342 from '../../generated/Ccom_l223_42.js'
import * as L2242 from '../../generated/Ccom_l224_2.js'
import * as L225248 from '../../generated/Ccom_l225_248.js'
import * as L2271 from '../../generated/Ccom_l227_1.js'
import * as L2321 from '../../generated/Ccom_l232_1.js'
import * as L23263 from '../../generated/Ccom_l232_6_3.js'
import * as L23210 from '../../generated/Ccom_l232_10.js'
import * as L23211 from '../../generated/Ccom_l232_11.js'
import * as L23213 from '../../generated/Ccom_l232_13.js'
import * as L23221 from '../../generated/Ccom_l232_21.js'
import * as L23222 from '../../generated/Ccom_l232_22.js'
import * as L23223 from '../../generated/Ccom_l232_23.js'
import * as L23225 from '../../generated/Ccom_l232_25.js'
import * as L2331 from '../../generated/Ccom_l233_1.js'
import * as L2332 from '../../generated/Ccom_l233_2.js'
import * as L2336 from '../../generated/Ccom_l233_6.js'
import * as L23313 from '../../generated/Ccom_l233_13.js'
import * as L23315 from '../../generated/Ccom_l233_15.js'
import * as L23316 from '../../generated/Ccom_l233_16.js'
import * as L44111 from '../../generated/Ccom_l441_11.js'
import * as L102B from '../../generated/Lpf_l102_b.js'
import * as L22537 from '../../generated/Ccom_l225_37.js'
import * as R22336 from '../../generated/Ccom_r223_36.js'
import * as R225166 from '../../generated/Ccom_r225_166.js'
import * as R2473 from '../../generated/Ccom_r247_3.js'
import * as L12351 from '../../generated/Ccom_l123_5_1.js'
import * as A123611 from '../../generated/Ccom_a123_61_1.js'

type Versions<T extends { tag: string }> = Record<Exclude<T['tag'], 'AucunTexte'>, LawSource[]>

const CATEGORY: Record<SizeCategory, L12316.Categorie> = {
  micro: L12316.Categorie.Micro(null),
  small: L12316.Categorie.Petite(null),
  medium: L12316.Categorie.Moyenne(null),
  large: L12316.Categorie.Grande(null),
}

/** A share given in basis points (5000 = 50 %), from 0 to 10000. */
function share(bp: number, name: string): R.Decimal {
  if (!Number.isSafeInteger(bp) || bp < 0 || bp > 10_000) throw new RangeError(`${name} must be a whole number of basis points from 0 to 10000, got ${bp}`)
  return new R.Decimal(BigInt(bp), 10_000n)
}

// Legal forms

/** Legal forms of the companies the API covers (SCI: any société civile). */
export const COMPANY_LEGAL_FORMS = ['SARL', 'EURL', 'SELARL', 'SA', 'SAS', 'SASU', 'SELAS', 'SCA', 'SNC', 'SCS', 'SCI', 'EI'] as const
export type CompanyLegalForm = (typeof COMPANY_LEGAL_FORMS)[number]

const FORME: Record<CompanyLegalForm, L23210.FormeSociale> = {
  SARL: L23210.FormeSociale.SocieteAResponsabiliteLimitee(null),
  EURL: L23210.FormeSociale.EntrepriseUnipersonnelleAResponsabiliteLimitee(null),
  SELARL: L23210.FormeSociale.SocieteDExerciceLiberalAResponsabiliteLimitee(null),
  SA: L23210.FormeSociale.SocieteAnonyme(null),
  SAS: L23210.FormeSociale.SocieteParActionsSimplifiee(null),
  SASU: L23210.FormeSociale.SocieteParActionsSimplifieeUnipersonnelle(null),
  SELAS: L23210.FormeSociale.SocieteDExerciceLiberalParActionsSimplifiee(null),
  SCA: L23210.FormeSociale.SocieteEnCommanditeParActions(null),
  SNC: L23210.FormeSociale.SocieteEnNomCollectif(null),
  SCS: L23210.FormeSociale.SocieteEnCommanditeSimple(null),
  SCI: L23210.FormeSociale.SocieteCivile(null),
  EI: L23210.FormeSociale.EntrepreneurIndividuel(null),
}

// Retention of accounting documents (Code de commerce art. L123-22, al. 2)

export interface RecordsRetention {
  years: number
  /** Last day of the period, counted from `asOf` (yyyy-mm-dd). */
  keepUntil: string
}

const RETENTION_SOURCES: Versions<L12322.Texte> = {
  Ccoml12322_2003_01_04: [art('Code de commerce, art. L123-22, al. 2', 'LEGIARTI000006219327')],
}

/**
 * End of the ten years accounting documents and their supporting documents
 * are kept, counted from `asOf`. The article does not say where the period
 * starts: pass the closing day of the fiscal year for the books, the day of
 * the document for a supporting document.
 */
export function accountingRecordsRetention(input: { asOf: string }): Dated<RecordsRetention> {
  const asOf = day(input.asOf)
  const { texte } = L12322.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = L12322.conservation({ dateAppreciationIn: asOf })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: RETENTION_SOURCES[texte.tag],
    years: Number(r.dureeAnnees),
    keepUntil: iso(r.finDeConservation),
  }
}

// Simplified accounting under the régime simplifié d'imposition (Code de commerce art. L123-25)

export interface SimplifiedAccountingInput {
  /** Closing day of the fiscal year. */
  asOf: string
  /** A natural person (entrepreneur individuel); false for a legal person. */
  naturalPerson: boolean
  /** A legal person that is a commerçant (al. 2); ignored for a natural person. */
  merchant: boolean
  /** Under the régime simplifié d'imposition, by option or by right. */
  simplifiedTaxRegime: boolean
  /** Controlled by a company that draws up consolidated accounts (L233-16), al. 3; default false. */
  controlledByConsolidatingCompany?: boolean
}

export interface SimplifiedAccounting {
  /** May draw up no annex (al. 1, natural persons). */
  noAnnexAllowed: boolean
  /** May present the abridged annex (al. 2, legal persons). */
  abridgedAnnexAllowed: boolean
  /** May record receivables and payables at the closing only (al. 1 and 3). */
  receivablesAndPayablesAtClosingAllowed: boolean
}

const SIMPLIFIED_SOURCES: Versions<L12325.Texte> = {
  Ccoml12325_2014_02_02: [art('Code de commerce, art. L123-25', 'LEGIARTI000028556295')],
}

/** What L123-25 allows a person under the régime simplifié d'imposition; the article sets no size condition. */
export function simplifiedAccounting(input: SimplifiedAccountingInput): Dated<SimplifiedAccounting> {
  const asOf = day(input.asOf)
  const { texte } = L12325.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = L12325.comptabiliteSimplifiee({
    dateAppreciationIn: asOf,
    personnePhysiqueIn: input.naturalPerson,
    commercantIn: input.merchant,
    regimeSimplifieImpositionIn: input.simplifiedTaxRegime,
    controleeParSocieteConsolidanteIn: input.controlledByConsolidatingCompany ?? false,
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: SIMPLIFIED_SOURCES[texte.tag],
    noAnnexAllowed: r.dispenseAnnexe,
    abridgedAnnexAllowed: r.annexeAbregee,
    receivablesAndPayablesAtClosingAllowed: r.creancesDettesALaCloture,
  }
}

// Minimum share capital (Code de commerce art. L224-2; L227-1 for the SAS)

const MIN_CAPITAL_SOURCES: Versions<L2242.Texte> = {
  Ccoml2242_2009_04_01: [art('Code de commerce, art. L224-2', 'LEGIARTI000020148425')],
}
const SAS_RULES_SOURCES: Versions<L2271.Texte> = {
  Ccoml2271_2009_01_01: [art('Code de commerce, art. L227-1 (version 2009-2014)', 'LEGIARTI000019291777')],
  Ccoml2271_2015_01_01: [art('Code de commerce, art. L227-1 (version 2015-2016)', 'LEGIARTI000030053998')],
  Ccoml2271_2016_12_11: [art('Code de commerce, art. L227-1 (version 2016-2019)', 'LEGIARTI000033613539')],
  Ccoml2271_2019_05_24: [art('Code de commerce, art. L227-1 (version de mai 2019)', 'LEGIARTI000038612784')],
  Ccoml2271_2019_07_21: [art('Code de commerce, art. L227-1 (version 2019-2023)', 'LEGIARTI000038799575')],
  Ccoml2271_2023_05_26: [art('Code de commerce, art. L227-1 (version 2023-2024)', 'LEGIARTI000047591332')],
  Ccoml2271_2025_01_01: [art('Code de commerce, art. L227-1', 'LEGIARTI000048535177')],
}

/** Sociétés par actions whose minimum capital these articles set: SA and SCA (L224-2), SAS and SASU (L227-1 sets L224-2 aside). */
export type SharesCompanyForm = 'SA' | 'SCA' | 'SAS' | 'SASU'

export interface MinimumShareCapital {
  /** Minimum share capital; 0 for an SAS, which L227-1 exempts from L224-2. */
  minimumCents: number
  /** The capital given reaches it. */
  sufficient: boolean
}

/**
 * Minimum share capital of a société par actions on `asOf`: 37 000 € for an
 * SA or an SCA (L224-2, al. 1; 300 € for a société de rédacteurs de presse
 * formed as an SA, al. 3), none for an SAS or an SASU (L227-1, al. 3).
 */
export function minimumShareCapital(input: { asOf: string; form: SharesCompanyForm; shareCapitalCents: number; pressEditorsCompany?: boolean }): Dated<MinimumShareCapital> {
  const asOf = day(input.asOf)
  const capital = money(input.shareCapitalCents, 'shareCapitalCents')
  if (input.form === 'SAS' || input.form === 'SASU') {
    const { texte } = L2271.texteApplicable({ dateAppreciationIn: asOf })
    if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
    const r = L2271.regleDesSocietesAnonymes({ dateAppreciationIn: asOf, dispositionIn: L2271.RegleSocieteAnonyme.ArticleL224_2(null) })
    if (r.applicable) throw new Error('L227-1 applies L224-2 to the SAS: not a version held')
    return { applicable: true, asOf: input.asOf, version: texte.tag, sources: SAS_RULES_SOURCES[texte.tag], minimumCents: 0, sufficient: capital >= 0n }
  }
  const { texte } = L2242.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = L2242.capitalMinimal({ dateAppreciationIn: asOf, societeDeRedacteursDePresseIn: input.pressEditorsCompany ?? false, capitalSocialIn: capital })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: MIN_CAPITAL_SOURCES[texte.tag], minimumCents: cents(r.capitalMinimal), sufficient: r.capitalSuffisant }
}

// Equity below half the share capital (Code de commerce art. L223-42 SARL, L225-248 SA and, by L227-1, SAS)

export interface EquityBelowHalfCapitalInput {
  /** Day the accounts showing the loss were approved: it picks the version and starts the four months. */
  asOf: string
  /** 'SARL' (L223-42, EURL and SELARL included), 'SA' (L225-248, SCA too) or 'SAS' (L225-248 by L227-1, SASU and SELAS included). */
  form: 'SARL' | 'SA' | 'SAS'
  /** Capitaux propres at the closing, the result of the year included. */
  equityCents: number
  shareCapitalCents: number
  /** Closing day of the fiscal year during which the losses were noted (the one the approval falls in). */
  lossesNotedYearEnd: string
  /** In sauvegarde or redressement judiciaire, or under such a plan (last alinéa); default false. */
  inSafeguardOrReceivership?: boolean
  /** Balance sheet total at the last closing, for the capital threshold of al. 4 (2023 version); omit to skip it. */
  totalAssetsCents?: number
  /** Minimum share capital of the legal form; default: 37 000 € for an SA (L224-2), none for an SAS (L227-1) or a SARL. */
  minimumCapitalCents?: number
}

export interface EquityBelowHalfCapital {
  /** Twice the equity is below the capital. */
  belowHalf: boolean
  /** Below half and not in sauvegarde or redressement: the article applies. */
  applies: boolean
  /** Last day to decide on an early dissolution (SARL) or to convene the extraordinary meeting (SA): four months after the approval. */
  decisionDeadline: string
  /** Close of the second fiscal year after the one the losses were noted in, twelve-month years assumed. */
  restoreBy: string
  /** The delays as values: months after the approval to decide (4), fiscal years after the one of the losses to restore the equity (2). */
  monthsToDecide: number
  fiscalYearsToRestore: number
  /**
   * Al. 4 of the 2023 version, when the equity is still not restored at
   * `restoreBy`: the capital threshold (1 % of the balance sheet total, or
   * the minimum capital when higher), whether the capital exceeds it, and
   * the last day to bring the capital down to it. Null under the earlier
   * version or when `totalAssetsCents` is not given.
   */
  capitalReduction: { thresholdCents: number; capitalAboveThreshold: boolean; reduceBy: string } | null
}

const EQUITY_SOURCES_SARL: Versions<L22342.Texte> = {
  Ccoml22342_2003_08_05: [art('Code de commerce, art. L223-42 (version 2003-2023)', 'LEGIARTI000006223372')],
  Ccoml22342_2023_03_11: [art('Code de commerce, art. L223-42', 'LEGIARTI000047292166'), art('Code de commerce, art. R223-37', 'LEGIARTI000047883222')],
}
const EQUITY_SOURCES_SA: Versions<L225248.Texte> = {
  Ccoml225248_2000_09_21: [art('Code de commerce, art. L225-248 (version 2000-2023)', 'LEGIARTI000006226307')],
  Ccoml225248_2023_03_11: [art('Code de commerce, art. L225-248', 'LEGIARTI000047292156'), art('Code de commerce, art. R225-166-1', 'LEGIARTI000047883225')],
}

/**
 * Equity below half the share capital: the test, the four months to decide
 * after the approval, the close of the second following fiscal year to
 * restore the equity, and since 2023 the capital threshold a company that
 * has not restored it must come down to.
 */
export function equityBelowHalfCapital(input: EquityBelowHalfCapitalInput): Dated<EquityBelowHalfCapital> {
  const asOf = day(input.asOf)
  const equity = money(input.equityCents, 'equityCents')
  const capital = money(input.shareCapitalCents, 'shareCapitalCents')
  const common = {
    dateAppreciationIn: asOf,
    capitauxPropresIn: equity,
    capitalSocialIn: capital,
    clotureExerciceConstatationIn: day(input.lossesNotedYearEnd),
    enSauvegardeOuRedressementIn: input.inSafeguardOrReceivership ?? false,
  }
  const result = (version: string, sources: LawSource[], r: L22342.CapitauxPropres | L225248.CapitauxPropres, p: { delaiDecisionMois: bigint; exercicesRegularisation: bigint }, reduction: EquityBelowHalfCapital['capitalReduction']): Dated<EquityBelowHalfCapital> => ({
    applicable: true,
    asOf: input.asOf,
    version,
    sources,
    belowHalf: r.inferieursALaMoitie,
    applies: r.articleApplicable,
    decisionDeadline: iso(r.dateLimiteDecision),
    restoreBy: iso(r.dateLimiteRegularisation),
    monthsToDecide: Number(p.delaiDecisionMois),
    fiscalYearsToRestore: Number(p.exercicesRegularisation),
    capitalReduction: reduction,
  })
  if (input.form === 'SARL') {
    const { texte } = L22342.texteApplicable({ dateAppreciationIn: asOf })
    if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
    const r = L22342.capitauxPropres(common)
    let reduction: EquityBelowHalfCapital['capitalReduction'] = null
    if (texte.tag === 'Ccoml22342_2023_03_11' && input.totalAssetsCents !== undefined) {
      const c = L22342.reductionDuCapital({
        dateAppreciationIn: asOf,
        capitalSocialIn: capital,
        totalBilanIn: money(input.totalAssetsCents, 'totalAssetsCents'),
        echeanceRegularisationIn: r.dateLimiteRegularisation,
      })
      reduction = { thresholdCents: cents(c.seuilDeCapital), capitalAboveThreshold: c.capitalSuperieurAuSeuil, reduceBy: iso(c.dateLimiteReduction) }
    }
    return result(texte.tag, EQUITY_SOURCES_SARL[texte.tag], r, L22342.parametresCapitauxPropres({ dateAppreciationIn: asOf }), reduction)
  }
  const { texte } = L225248.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  // L227-1, al. 3: the rules of the SA apply to the SAS, but for those it sets aside (L224-2 among them, never L225-248).
  let sasSources: LawSource[] = []
  if (input.form === 'SAS') {
    const sas = L2271.texteApplicable({ dateAppreciationIn: asOf }).texte
    if (sas.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
    const applies = L2271.regleDesSocietesAnonymes({ dateAppreciationIn: asOf, dispositionIn: L2271.RegleSocieteAnonyme.ArticleL225_248(null) }).applicable
    if (!applies) return { applicable: false, asOf: input.asOf }
    sasSources = SAS_RULES_SOURCES[sas.tag]
  }
  const r = L225248.capitauxPropres(common)
  let reduction: EquityBelowHalfCapital['capitalReduction'] = null
  if (texte.tag === 'Ccoml225248_2023_03_11' && input.totalAssetsCents !== undefined) {
    let minimum = input.minimumCapitalCents
    if (minimum === undefined) {
      const m = minimumShareCapital({ asOf: input.asOf, form: input.form, shareCapitalCents: input.shareCapitalCents })
      if (!m.applicable) return { applicable: false, asOf: input.asOf }
      minimum = m.minimumCents
      if (input.form === 'SA') sasSources = m.sources
    }
    const c = L225248.reductionDuCapital({
      dateAppreciationIn: asOf,
      capitalSocialIn: capital,
      totalBilanIn: money(input.totalAssetsCents, 'totalAssetsCents'),
      capitalMinimalIn: money(minimum, 'minimumCapitalCents'),
      echeanceRegularisationIn: r.dateLimiteRegularisation,
    })
    reduction = { thresholdCents: cents(c.seuilDeCapital), capitalAboveThreshold: c.capitalSuperieurAuSeuil, reduceBy: iso(c.dateLimiteReduction) }
  }
  return result(texte.tag, [...EQUITY_SOURCES_SA[texte.tag], ...sasSources], r, L225248.parametresCapitauxPropres({ dateAppreciationIn: asOf }), reduction)
}

export interface EquityBelowHalfCapitalRules {
  /** Months after the approval of the accounts showing the losses to decide on an early dissolution (al. 1). */
  decisionMonths: number
  /** The equity is restored at the latest at the close of this exercice after the one the losses were noted in (al. 2). */
  restoreByExercice: number
  /** From 11 March 2023 (al. 4 and R223-37 / R225-166-1): the capital threshold and the exercice after the restore deadline by which the capital comes down to it; null before. */
  capitalReduction: { totalAssetsSharePercent: number; reduceByExercice: number } | null
}

/**
 * Figures of the equity-below-half-capital rule (C. com. L223-42 SARL,
 * L225-248 SA and SAS by L227-1): four months to decide, the close of the
 * second following exercice to restore the equity and, from 2023, 1 % of the
 * balance sheet total for the capital threshold and the close of the second
 * exercice after that deadline to reduce the capital. Applying them to a
 * company's figures is equityBelowHalfCapital.
 */
export function equityBelowHalfCapitalRules(input: { asOf: string; form: 'SARL' | 'SA' | 'SAS' }): Dated<EquityBelowHalfCapitalRules> {
  const asOf = day(input.asOf)
  const shape = (version: string, sources: LawSource[], p: { delaiDecisionMois: bigint; exercicesRegularisation: bigint; exercicesReduction: bigint; partTotalBilan: R.Decimal }, from2023: boolean): Dated<EquityBelowHalfCapitalRules> => ({
    applicable: true,
    asOf: input.asOf,
    version,
    sources,
    decisionMonths: Number(p.delaiDecisionMois),
    restoreByExercice: Number(p.exercicesRegularisation),
    capitalReduction: from2023 ? { totalAssetsSharePercent: percentOf(p.partTotalBilan), reduceByExercice: Number(p.exercicesReduction) } : null,
  })
  if (input.form === 'SARL') {
    const { texte } = L22342.texteApplicable({ dateAppreciationIn: asOf })
    if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
    return shape(texte.tag, EQUITY_SOURCES_SARL[texte.tag], L22342.parametresCapitauxPropres({ dateAppreciationIn: asOf }), texte.tag === 'Ccoml22342_2023_03_11')
  }
  const { texte } = L225248.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  let sasSources: LawSource[] = []
  if (input.form === 'SAS') {
    const sas = L2271.texteApplicable({ dateAppreciationIn: asOf }).texte
    if (sas.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
    if (!L2271.regleDesSocietesAnonymes({ dateAppreciationIn: asOf, dispositionIn: L2271.RegleSocieteAnonyme.ArticleL225_248(null) }).applicable) return { applicable: false, asOf: input.asOf }
    sasSources = SAS_RULES_SOURCES[sas.tag]
  }
  return shape(texte.tag, [...EQUITY_SOURCES_SA[texte.tag], ...sasSources], L225248.parametresCapitauxPropres({ dateAppreciationIn: asOf }), texte.tag === 'Ccoml225248_2023_03_11')
}

// Management report (Code de commerce art. L232-1, II and IV)

export interface ManagementReportInput {
  /** Day the report is drawn up. */
  asOf: string
  /** Size category of the company (companySize). */
  category: SizeCategory
  /** One of the entities of L123-16-2 (credit institutions, insurers, listed companies, public appeal for donations). */
  excludedEntity: boolean
  /** Its activity is to manage titres de participations or valeurs mobilières. */
  holdsSecurities: boolean
}

export interface ManagementReport {
  /** Exempt from drawing up the report (IV). */
  exempt: boolean
  /** Items of II the version in force asks for. */
  items: {
    /** II (2018), II 1° (from 2025): situation of the year ended and its foreseeable outlook; every version. */
    situationAndOutlook: boolean
    /** Same sentence: significant events between the closing and the day the report is drawn up; every version. */
    postClosingEvents: boolean
    /** II (2018), II 2° (from 2025): research and development activities; every version. */
    researchAndDevelopment: boolean
    /** II (2018), II 3° (from 2025): existing branches (succursales); every version. */
    branches: boolean
    /** II 1°: analysis of the debt position. */
    debtAnalysis: boolean
    /** II 4°: key performance indicators, as far as needed. */
    keyIndicators: boolean
    /** II 5°: main risks and uncertainties. */
    risks: boolean
    /** II 5° bis: mécénat, from 2027-01-01. */
    patronage: boolean
    /** II 6°: hedging and exposure to risks, when relevant. */
    financialInstruments: boolean
    /** II 7°: essential intangible resources, large companies. */
    intangibleResources: boolean
  }
}

const REPORT_SOURCES: Versions<L2321.Texte> = {
  Ccoml2321_2018_08_12: [art('Code de commerce, art. L232-1 (version 2018-2024)', 'LEGIARTI000037313425')],
  Ccoml2321_2025_01_01: [art('Code de commerce, art. L232-1 (version du 1er janvier 2025)', 'LEGIARTI000048535240')],
  Ccoml2321_2025_05_03: [art('Code de commerce, art. L232-1 (version 2025-2026)', 'LEGIARTI000051559593')],
  Ccoml2321_2027_01_01: [art('Code de commerce, art. L232-1', 'LEGIARTI000054140365')],
}

/**
 * Whether a commercial company is exempt from the management report and
 * which items of L232-1 II apply. The version in force from 2025-01-01 to
 * 2025-05-02 names only the "petites entreprises" of L230-1, which excludes
 * micro-entreprises: read to the letter, a micro company is not exempt then.
 */
export function managementReport(input: ManagementReportInput): Dated<ManagementReport> {
  const asOf = day(input.asOf)
  const { texte } = L2321.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = L2321.rapportDeGestion({
    dateAppreciationIn: asOf,
    categorieIn: CATEGORY[input.category],
    societeL123_16_2In: input.excludedEntity,
    gestionDeTitresIn: input.holdsSecurities,
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: REPORT_SOURCES[texte.tag],
    exempt: r.dispensee,
    items: {
      situationAndOutlook: r.situationEtEvolution,
      postClosingEvents: r.evenementsPosterieurs,
      researchAndDevelopment: r.rechercheEtDeveloppement,
      branches: r.succursales,
      debtAnalysis: r.analyseEndettement,
      keyIndicators: r.indicateursClefs,
      risks: r.risquesEtIncertitudes,
      patronage: r.mecenat,
      financialInstruments: r.instrumentsFinanciers,
      intangibleResources: r.ressourcesIncorporelles,
    },
  }
}

// Sustainability information in the management report (Code de commerce art. L232-6-3)

export interface SustainabilityInformationInput {
  /** Day the report is drawn up. */
  asOf: string
  /** Size category within L230-1. */
  category: SizeCategory
  /** Subject to L233-28-4 (consolidated sustainability information), V al. 1; default false. */
  subjectToConsolidatedReporting?: boolean
  /** Included in the sustainability information of a consolidating entity that controls it, V al. 2; default false. */
  includedInParentReporting?: boolean
}

export interface SustainabilityInformation {
  largeCompany: boolean
  /** A distinct section of the management report gives sustainability information; such a company files its report (L232-23). */
  required: boolean
}

const SUSTAINABILITY_SOURCES: Versions<L23263.Texte> = {
  Ccoml23263_2025_01_01: [art('Code de commerce, art. L232-6-3 (version du 1er janvier 2025)', 'LEGIARTI000048521225')],
  Ccoml23263_2025_05_03: [art('Code de commerce, art. L232-6-3', 'LEGIARTI000051559591')],
}

/** Whether L232-6-3 asks a company for sustainability information; the phase-in calendar by size, outside the code, is not applied. */
export function sustainabilityInformation(input: SustainabilityInformationInput): Dated<SustainabilityInformation> {
  const asOf = day(input.asOf)
  const { texte } = L23263.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = L23263.informationsDurabilite({
    dateAppreciationIn: asOf,
    categorieIn: CATEGORY[input.category],
    soumiseL233_28_4In: input.subjectToConsolidatedReporting ?? false,
    incluseDansInformationsConsolidanteIn: input.includedInParentReporting ?? false,
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: SUSTAINABILITY_SOURCES[texte.tag],
    largeCompany: r.grandeEntreprise,
    required: r.informationsRequises,
  }
}

// Legal reserve (Code de commerce art. L232-10)

export interface LegalReserveInput {
  /** Day of the allocation decision. */
  asOf: string
  /** Legal form of the company: L232-10 decides whether it is subject (legalReserveRequired). Give it or `subject`. */
  legalForm?: CompanyLegalForm
  /** SARL or société par actions (SA, SAS, SCA and their one-person and liberal forms), when the form is not given. */
  subject?: boolean
  /** Result of the year, negative for a loss. */
  profitCents: number
  /** Prior losses not yet cleared (debit report à nouveau), positive. */
  priorLossesCents: number
  /** Legal reserve already set aside. */
  legalReserveCents: number
  shareCapitalCents: number
}

export interface LegalReserve {
  /** Profit of the year less prior losses, at least 0. */
  baseCents: number
  /** One twentieth of the base, rounded up to the cent. */
  twentiethCents: number
  /** What the reserve lacks to reach one tenth of the capital. */
  missingToTenthCents: number
  /** The levy is mandatory: subject company, positive base, reserve below the tenth. */
  mandatory: boolean
  /** The smaller of the twentieth and what reaches the tenth; 0 when not mandatory. */
  minimumAllocationCents: number
}

const RESERVE_SOURCES: Versions<L23210.Texte> = {
  Ccoml23210_2000_09_21: [art('Code de commerce, art. L232-10 (version 2000-2025)', 'LEGIARTI000006229005')],
  Ccoml23210_2025_10_01: [art('Code de commerce, art. L232-10', 'LEGIARTI000051322888')],
}

/**
 * Whether a company of this legal form funds a legal reserve: L232-10 names
 * the SARL (EURL and SELARL included) and the sociétés par actions (SA,
 * SAS, SASU, SELAS, SCA); not the SNC, SCS, sociétés civiles nor the
 * entrepreneur individuel.
 */
export function legalReserveRequired(input: { asOf: string; legalForm: CompanyLegalForm }): Dated<{ required: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = L23210.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = L23210.societeSoumise({ dateAppreciationIn: asOf, formeIn: FORME[input.legalForm] })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: RESERVE_SOURCES[texte.tag], required: r.soumise }
}

/**
 * Minimum allocation to the legal reserve: 5 % of the profit less prior
 * losses, until the reserve reaches 10 % of the capital. With `legalForm`,
 * the article decides whether the company is subject.
 */
export function legalReserve(input: LegalReserveInput): Dated<LegalReserve> {
  const asOf = day(input.asOf)
  const { texte } = L23210.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  if ((input.legalForm === undefined) === (input.subject === undefined)) throw new TypeError('legalReserve needs exactly one of legalForm and subject')
  const subject = input.legalForm !== undefined ? L23210.societeSoumise({ dateAppreciationIn: asOf, formeIn: FORME[input.legalForm] }).soumise : (input.subject as boolean)
  const r = L23210.reserveLegale({
    dateAppreciationIn: asOf,
    societeSoumiseIn: subject,
    beneficeIn: money(input.profitCents, 'profitCents'),
    pertesAnterieuresIn: money(input.priorLossesCents, 'priorLossesCents'),
    reserveLegaleIn: money(input.legalReserveCents, 'legalReserveCents'),
    capitalSocialIn: money(input.shareCapitalCents, 'shareCapitalCents'),
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: RESERVE_SOURCES[texte.tag],
    baseCents: cents(r.base),
    twentiethCents: cents(r.vingtieme),
    missingToTenthCents: cents(r.complementAuDixieme),
    mandatory: r.prelevementObligatoire,
    minimumAllocationCents: cents(r.dotationMinimale),
  }
}

// Distributable profit and distribution limit (Code de commerce art. L232-11)

export interface DistributableProfitInput {
  /** Day of the allocation decision. */
  asOf: string
  /** Result of the year, negative for a loss. */
  profitCents: number
  /** Prior losses not yet cleared, positive. */
  priorLossesCents: number
  /** Amounts the law (legal reserve) or the articles of association send to reserves. */
  reserveAllocationsCents: number
  /** Report à nouveau bénéficiaire. */
  retainedEarningsCents: number
}

const DISTRIBUTABLE_SOURCES: Versions<L23211.Texte> = {
  Ccoml23211_2003_01_04: [art('Code de commerce, art. L232-11', 'LEGIARTI000006229026')],
}

/** Distributable profit of L232-11 al. 1, at least 0; reserves the meeting may also distribute (al. 2) are not in it. */
export function distributableProfit(input: DistributableProfitInput): Dated<{ distributableCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = L23211.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = L23211.beneficeDistribuable({
    dateAppreciationIn: asOf,
    beneficeIn: money(input.profitCents, 'profitCents'),
    pertesAnterieuresIn: money(input.priorLossesCents, 'priorLossesCents'),
    dotationsAuxReservesIn: money(input.reserveAllocationsCents, 'reserveAllocationsCents'),
    reportBeneficiaireIn: money(input.retainedEarningsCents, 'retainedEarningsCents'),
  })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: DISTRIBUTABLE_SOURCES[texte.tag], distributableCents: cents(r.beneficeDistribuable) }
}

export interface DistributionLimitInput {
  /** Day of the distribution decision. */
  asOf: string
  /** Capitaux propres before the distribution, the result of the year included. */
  equityCents: number
  shareCapitalCents: number
  /** Reserves the law or the articles do not allow to distribute (legal reserve, statutory reserves, revaluation difference). */
  nonDistributableReservesCents: number
  /** The distribution considered. */
  distributionCents: number
}

export interface DistributionLimit {
  /** Capital plus non-distributable reserves: the equity may not fall below it. */
  equityFloorCents: number
  /** The most that can be distributed under that limit. */
  maxDistributionCents: number
  allowed: boolean
}

/** L232-11 al. 3: no distribution when the equity is, or would become, lower than the capital plus the non-distributable reserves. */
export function distributionLimit(input: DistributionLimitInput): Dated<DistributionLimit> {
  const asOf = day(input.asOf)
  const { texte } = L23211.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = L23211.limiteDeDistribution({
    dateAppreciationIn: asOf,
    capitauxPropresIn: money(input.equityCents, 'equityCents'),
    capitalSocialIn: money(input.shareCapitalCents, 'shareCapitalCents'),
    reservesNonDistribuablesIn: money(input.nonDistributableReservesCents, 'nonDistributableReservesCents'),
    distributionIn: money(input.distributionCents, 'distributionCents'),
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: DISTRIBUTABLE_SOURCES[texte.tag],
    equityFloorCents: cents(r.plancherCapitauxPropres),
    maxDistributionCents: cents(r.distributionMaximale),
    allowed: r.distributionPermise,
  }
}

// Payment of dividends (Code de commerce art. L232-13, al. 2)

const DIVIDEND_SOURCES: Versions<L23213.Texte> = {
  Ccoml23213_2000_09_21: [art('Code de commerce, art. L232-13, al. 2', 'LEGIARTI000006229032')],
}

/** Last day to pay the dividends voted: nine months after the closing day `asOf`, unless a court extends it. */
export function dividendPaymentDeadline(input: { asOf: string }): Dated<{ deadline: string }> {
  const asOf = day(input.asOf)
  const { texte } = L23213.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = L23213.miseEnPaiementDividendes({ dateAppreciationIn: asOf })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: DIVIDEND_SOURCES[texte.tag], deadline: iso(r.dateLimite) }
}

// Filing of the annual accounts with the greffe (Code de commerce art. L232-21 SNC, L232-22 SARL, L232-23 sociétés par actions)

export interface AccountsFilingInput {
  /** Day the accounts were approved. */
  asOf: string
  /** 'SNC' (L232-21), 'SARL' (L232-22, EURL included) or 'SA' (L232-23: SA, SAS, SCA). */
  form: 'SNC' | 'SARL' | 'SA'
  /** Filed electronically: two months instead of one. */
  online: boolean
  /** SNC: every partner with unlimited liability is a SARL or a société par actions (or an SNC or SCS made of such); default false. */
  partnersAllLimitedCompanies?: boolean
  /** Sociétés par actions: securities admitted to a regulated market or to an MTF under CMF L433-3 II (before 2016-12-11: an MTF that submits to the rules protecting investors); default false. */
  listed?: boolean
  /** Sociétés par actions: subject to L232-6-3 or L233-28-4 (sustainability information); default false. */
  subjectToSustainabilityReporting?: boolean
}

export interface AccountsFiling {
  /** The company files its accounts: always for a SARL or a société par actions, for an SNC only with limited-liability partners. */
  required: boolean
  /** Last day to file: one month after the approval, two months online. */
  deadline: string
  /** The delay of `deadline` in months after the approval: 1, or 2 online. */
  monthsAfterApproval: number
  /** The management report is filed with the accounts (sociétés par actions that are listed or, since 2025, subject to sustainability reporting). */
  managementReportFiled: boolean
}

const FILING_SOURCES_SNC: Versions<L23221.Texte> = {
  Ccoml23221_2012_03_24: [art('Code de commerce, art. L232-21 (version 2012-2024)', 'LEGIARTI000025559530')],
  Ccoml23221_2025_01_01: [art('Code de commerce, art. L232-21', 'LEGIARTI000048535225')],
}
const FILING_SOURCES_SARL: Versions<L23222.Texte> = {
  Ccoml23222_2012_03_24: [art('Code de commerce, art. L232-22 (version 2012-2024)', 'LEGIARTI000025559534')],
  Ccoml23222_2025_01_01: [art('Code de commerce, art. L232-22', 'LEGIARTI000048535223')],
}
const FILING_SOURCES_SA: Versions<L23223.Texte> = {
  Ccoml23223_2012_03_24: [art('Code de commerce, art. L232-23 (version 2012-2016)', 'LEGIARTI000025559536')],
  Ccoml23223_2016_12_11: [art('Code de commerce, art. L232-23 (version 2016-2017)', 'LEGIARTI000033611867')],
  Ccoml23223_2017_07_09: [art('Code de commerce, art. L232-23 (version 2017-2019)', 'LEGIARTI000035141326')],
  Ccoml23223_2019_09_01: [art('Code de commerce, art. L232-23 (version de septembre 2019)', 'LEGIARTI000038610337')],
  Ccoml23223_2019_10_23: [art('Code de commerce, art. L232-23 (version 2019-2024)', 'LEGIARTI000039260292')],
  Ccoml23223_2025_01_01: [art('Code de commerce, art. L232-23 (version du 1er janvier 2025)', 'LEGIARTI000048535220')],
  Ccoml23223_2025_05_03: [art('Code de commerce, art. L232-23', 'LEGIARTI000051559583')],
}

/**
 * Filing of the approved accounts: whether it is due, its last day (one
 * month after the approval, two months online, counted day to day: an
 * approval on 30 June gives 30 July or 30 August), and whether the
 * management report is filed too.
 */
export function accountsFiling(input: AccountsFilingInput): Dated<AccountsFiling> {
  const asOf = day(input.asOf)
  const applied = (version: string, sources: LawSource[], required: boolean, r: { dateLimite: R.CDate }, p: { delaiMois: bigint; delaiElectroniqueMois: bigint }, managementReportFiled: boolean): Dated<AccountsFiling> => ({
    applicable: true,
    asOf: input.asOf,
    version,
    sources,
    required,
    deadline: iso(r.dateLimite),
    monthsAfterApproval: Number(input.online ? p.delaiElectroniqueMois : p.delaiMois),
    managementReportFiled,
  })
  if (input.form === 'SNC') {
    const { texte } = L23221.texteApplicable({ dateAppreciationIn: asOf })
    if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
    const r = L23221.depotDesComptes({
      dateAppreciationIn: asOf,
      associesTousAResponsabiliteLimiteeIn: input.partnersAllLimitedCompanies ?? false,
      depotElectroniqueIn: input.online,
    })
    return applied(texte.tag, FILING_SOURCES_SNC[texte.tag], r.depotObligatoire, r, L23221.parametresDepot({ dateAppreciationIn: asOf }), false)
  }
  if (input.form === 'SARL') {
    const { texte } = L23222.texteApplicable({ dateAppreciationIn: asOf })
    if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
    const r = L23222.depotDesComptes({ dateAppreciationIn: asOf, depotElectroniqueIn: input.online })
    return applied(texte.tag, FILING_SOURCES_SARL[texte.tag], true, r, L23222.parametresDepot({ dateAppreciationIn: asOf }), false)
  }
  const { texte } = L23223.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = L23223.depotDesComptes({
    dateAppreciationIn: asOf,
    depotElectroniqueIn: input.online,
    titresAdmisAuxNegociationsIn: input.listed ?? false,
    soumiseAuxInformationsDeDurabiliteIn: input.subjectToSustainabilityReporting ?? false,
  })
  return applied(texte.tag, FILING_SOURCES_SA[texte.tag], true, r, L23223.parametresDepot({ dateAppreciationIn: asOf }), r.rapportDeGestionDepose)
}

/**
 * Delays of the filing of the approved accounts with the greffe, in months
 * after the approval: on paper, and online (C. com. L232-21 SNC, L232-22
 * SARL, L232-23 sociétés par actions, SAS included): one and two months in
 * every wording held. Applying them is accountsFiling.
 */
export function accountsFilingRules(input: { asOf: string; form: AccountsFilingInput['form'] }): Dated<{ monthsAfterApproval: number; onlineMonthsAfterApproval: number }> {
  const asOf = day(input.asOf)
  const shape = (version: string, sources: LawSource[], p: { delaiMois: bigint; delaiElectroniqueMois: bigint }) => ({
    applicable: true as const,
    asOf: input.asOf,
    version,
    sources,
    monthsAfterApproval: Number(p.delaiMois),
    onlineMonthsAfterApproval: Number(p.delaiElectroniqueMois),
  })
  if (input.form === 'SNC') {
    const { texte } = L23221.texteApplicable({ dateAppreciationIn: asOf })
    if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
    return shape(texte.tag, FILING_SOURCES_SNC[texte.tag], L23221.parametresDepot({ dateAppreciationIn: asOf }))
  }
  if (input.form === 'SARL') {
    const { texte } = L23222.texteApplicable({ dateAppreciationIn: asOf })
    if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
    return shape(texte.tag, FILING_SOURCES_SARL[texte.tag], L23222.parametresDepot({ dateAppreciationIn: asOf }))
  }
  const { texte } = L23223.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  return shape(texte.tag, FILING_SOURCES_SA[texte.tag], L23223.parametresDepot({ dateAppreciationIn: asOf }))
}

// Confidentiality of the filed accounts (Code de commerce art. L232-25)

export interface AccountsConfidentialityInput {
  /** Day of the filing. */
  asOf: string
  /** Size category of the company (companySize, thresholds of D123-200). */
  category: SizeCategory
  /** One of the entities of L123-16-2. */
  excludedEntity: boolean
  /** Its activity is to manage titres de participations and valeurs mobilières (al. 1). */
  holdsSecurities: boolean
  /** Belongs to a group within L233-16: controls or is controlled (al. 2 and 3). */
  groupMember: boolean
}

export interface AccountsConfidentiality {
  /** Al. 1: the annual accounts are not made public (micro-entreprises). */
  annualAccounts: boolean
  /** Al. 2: the income statement is not made public (small companies, micro included). */
  incomeStatement: boolean
  /** Al. 3: only a simplified balance sheet and annex are made public (medium companies, smaller ones included), since 2019-05-24. */
  simplifiedPresentation: boolean
}

const CONFIDENTIALITY_SOURCES: Versions<L23225.Texte> = {
  Ccoml23225_2015_08_08: [art('Code de commerce, art. L232-25 (version 2015-2019)', 'LEGIARTI000031013036')],
  Ccoml23225_2019_05_24: [art('Code de commerce, art. L232-25', 'LEGIARTI000038611013')],
}

/**
 * Confidentiality options a company may ask for when filing its accounts.
 * The definitions of L123-16 and L123-16-1 nest (a micro-entreprise also
 * stays within the thresholds of small and medium companies), so the options
 * of al. 2 and 3 are open to the smaller categories too.
 */
export function accountsConfidentiality(input: AccountsConfidentialityInput): Dated<AccountsConfidentiality> {
  const asOf = day(input.asOf)
  const { texte } = L23225.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = L23225.confidentialite({
    dateAppreciationIn: asOf,
    categorieIn: CATEGORY[input.category],
    societeL123_16_2In: input.excludedEntity,
    gestionDeTitresIn: input.holdsSecurities,
    appartientAUnGroupeIn: input.groupMember,
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: CONFIDENTIALITY_SOURCES[texte.tag],
    annualAccounts: r.comptesAnnuelsNonPublics,
    incomeStatement: r.compteDeResultatNonPublic,
    simplifiedPresentation: r.presentationSimplifiee,
  }
}

/** Shares of the legal reserve (C. com. L232-10): at least a twentieth (5 %) of the profit until the reserve reaches a tenth (10 %) of the capital. */
export function legalReserveRates(input: { asOf: string }): Dated<{ profitSharePercent: number; capitalSharePercent: number }> {
  const asOf = day(input.asOf)
  const { texte } = L23210.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = L23210.reserveLegale({ dateAppreciationIn: asOf, societeSoumiseIn: true, beneficeIn: 0n, pertesAnterieuresIn: 0n, reserveLegaleIn: 0n, capitalSocialIn: 0n })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: RESERVE_SOURCES[texte.tag], profitSharePercent: percentOf(r.fractionDuBenefice), capitalSharePercent: percentOf(r.fractionDuCapital) }
}

// Subsidiary (Code de commerce art. L233-1)

const SUBSIDIARY_SOURCES: Versions<L2331.Texte> = {
  Ccoml2331_2016_01_01: [art('Code de commerce, art. L233-1', 'LEGIARTI000030927196')],
}

/** A company is the subsidiary (filiale) of the one that holds more than half of its capital; `capitalBasisPoints` 5000 is exactly half. */
export function isSubsidiary(input: { asOf: string; capitalBasisPoints: number }): Dated<{ subsidiary: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = L2331.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = L2331.filiale({ dateAppreciationIn: asOf, fractionDuCapitalIn: share(input.capitalBasisPoints, 'capitalBasisPoints') })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: SUBSIDIARY_SOURCES[texte.tag], subsidiary: r.filiale }
}

/** Share of the capital above which a company is a subsidiary (C. com. L233-1: more than half, 50 % excluded). */
export function subsidiaryThreshold(input: { asOf: string }): Dated<{ capitalAbovePercent: number }> {
  const asOf = day(input.asOf)
  const { texte } = L2331.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = L2331.filiale({ dateAppreciationIn: asOf, fractionDuCapitalIn: R.Decimal.of('0') })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: SUBSIDIARY_SOURCES[texte.tag], capitalAbovePercent: percentOf(r.seuil) }
}

// Participation (Code de commerce art. L233-2), with the subsidiary of L233-1

export type ParticipationKind = 'subsidiary' | 'participation' | 'none'

const PARTICIPATION_SOURCES: Versions<L2332.Texte> = {
  Ccoml2332_2016_01_01: [art('Code de commerce, art. L233-2', 'LEGIARTI000030927192')],
}

/**
 * What a holding of `capitalBasisPoints` of another company's capital is,
 * for sections 2 and 4 of the chapter (and the 2033-G / 2059-G lists):
 * more than half, a subsidiary (L233-1); from 10 % to 50 %, both included,
 * a participation (L233-2); below 10 %, neither.
 */
export function participationKind(input: { asOf: string; capitalBasisPoints: number }): Dated<{ kind: ParticipationKind }> {
  const asOf = day(input.asOf)
  const fraction = share(input.capitalBasisPoints, 'capitalBasisPoints')
  const t1 = L2331.texteApplicable({ dateAppreciationIn: asOf }).texte
  const t2 = L2332.texteApplicable({ dateAppreciationIn: asOf }).texte
  if (t1.tag === 'AucunTexte' || t2.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const subsidiary = L2331.filiale({ dateAppreciationIn: asOf, fractionDuCapitalIn: fraction }).filiale
  const participation = L2332.participation({ dateAppreciationIn: asOf, fractionDuCapitalIn: fraction }).participation
  return {
    applicable: true,
    asOf: input.asOf,
    version: `${t1.tag}+${t2.tag}`,
    sources: [...SUBSIDIARY_SOURCES[t1.tag], ...PARTICIPATION_SOURCES[t2.tag]],
    kind: subsidiary ? 'subsidiary' : participation ? 'participation' : 'none',
  }
}

/** Bounds of the share of the capital that makes a participation (C. com. L233-2: from 10 % to 50 %, both included), as participationKind applies them. */
export function participationThresholds(input: { asOf: string }): Dated<{ capitalFromPercent: number; capitalUpToPercent: number }> {
  const asOf = day(input.asOf)
  const { texte } = L2332.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = L2332.participation({ dateAppreciationIn: asOf, fractionDuCapitalIn: R.Decimal.of('0') })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: PARTICIPATION_SOURCES[texte.tag], capitalFromPercent: percentOf(r.seuilBas), capitalUpToPercent: percentOf(r.seuilHaut) }
}

// Stakes taken during the year, to mention in the report (Code de commerce art. L233-6, al. 1)

export type StakeThreshold = 'none' | 'twentieth' | 'tenth' | 'fifth' | 'third' | 'half'

const THRESHOLDS: Record<L2336.Seuil['tag'], StakeThreshold> = {
  AucunSeuil: 'none',
  Vingtieme: 'twentieth',
  Dixieme: 'tenth',
  Cinquieme: 'fifth',
  Tiers: 'third',
  Moitie: 'half',
}

export interface StakeTakenInput {
  /** Closing day of the fiscal year. */
  asOf: string
  /** Share of the capital held at the opening of the year, in basis points. */
  openingBasisPoints: number
  /** Share of the capital held at the closing of the year, in basis points. */
  closingBasisPoints: number
  /** The company held has its registered office in France. */
  seatInFrance: boolean
  /** Control of the company was taken during the year (L233-3); default false. */
  controlTaken?: boolean
}

export interface StakeTaken {
  /** Highest threshold the share held at the closing exceeds (more than 1/20, 1/10, 1/5, 1/3, 1/2). */
  thresholdExceeded: StakeThreshold
  /** A threshold was crossed upwards during the year. */
  thresholdCrossed: boolean
  /** The report to the shareholders mentions the stake. */
  mentionRequired: boolean
}

const STAKE_SOURCES: Versions<L2336.Texte> = {
  Ccoml2336_2000_09_21: [art('Code de commerce, art. L233-6', 'LEGIARTI000006229196')],
}

/** Whether a stake taken during the year in a French company is mentioned in the report (L233-6 al. 1). */
export function stakeTaken(input: StakeTakenInput): Dated<StakeTaken> {
  const asOf = day(input.asOf)
  const { texte } = L2336.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = L2336.priseDeParticipation({
    dateAppreciationIn: asOf,
    fractionALOuvertureIn: share(input.openingBasisPoints, 'openingBasisPoints'),
    fractionALaClotureIn: share(input.closingBasisPoints, 'closingBasisPoints'),
    siegeEnFranceIn: input.seatInFrance,
    controlePrisIn: input.controlTaken ?? false,
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: STAKE_SOURCES[texte.tag],
    thresholdExceeded: THRESHOLDS[r.seuilDepasse.tag],
    thresholdCrossed: r.seuilFranchi,
    mentionRequired: r.mentionRequise,
  }
}

// Participations in the report and the annex (L233-6, L233-13, L233-15)

/** A stake the company holds in another company. */
export interface HeldStake {
  /** Caller's label, returned as is. */
  name: string
  /** Share of the capital held at the opening of the year, in basis points. */
  openingBasisPoints: number
  /** Share of the capital held at the closing, in basis points. */
  closingBasisPoints: number
  /** The company held has its registered office in France. */
  seatInFrance: boolean
  /** Control of the company was taken during the year (L233-3); default false. */
  controlTaken?: boolean
}

/** A person holding shares or voting rights of the company, as the notifications of L233-7 and L233-12 (or the share register) show. */
export interface Holder {
  /** Caller's label, returned as is. */
  name: string
  /** Higher of the shares of capital and voting rights held at the opening, direct and indirect, in basis points. */
  openingBasisPoints: number
  /** The same at the closing. */
  closingBasisPoints: number
  /** The holder is a company controlled by the company (L233-3); default false. */
  controlledCompany?: boolean
}

/** Highest threshold of L233-13 exceeded. */
export type HolderThreshold =
  | 'none' | 'twentieth' | 'tenth' | 'three-twentieths' | 'fifth' | 'quarter'
  | 'third' | 'half' | 'two-thirds' | 'eighteen-twentieths' | 'nineteen-twentieths'

const HOLDER_THRESHOLDS: Record<L23313.Seuil['tag'], HolderThreshold> = {
  AucunSeuil: 'none',
  Vingtieme: 'twentieth',
  Dixieme: 'tenth',
  TroisVingtiemes: 'three-twentieths',
  Cinquieme: 'fifth',
  Quart: 'quarter',
  Tiers: 'third',
  Moitie: 'half',
  DeuxTiers: 'two-thirds',
  DixHuitVingtiemes: 'eighteen-twentieths',
  DixNeufVingtiemes: 'nineteen-twentieths',
}

export interface ParticipationsDisclosure {
  /** Stakes taken during the year that the management report mentions (L233-6, al. 1). */
  stakesToMention: { name: string; thresholdExceeded: StakeThreshold; controlTaken: boolean }[]
  /** The annex includes the table of subsidiaries and participations (L233-15, since 2016): a holding above 10 % at the closing. */
  annexTableRequired: boolean | null
  /** Holders whose identity the report names (L233-13), with the change of their position during the year and, for a controlled company, its name and share of the capital. */
  holdersToMention: { name: string; thresholdExceeded: HolderThreshold; changedDuringYear: boolean; controlledCompanyShareMentioned: boolean }[]
}

const L23313_SOURCES: Versions<L23313.Texte> = {
  Ccoml23313_2007_12_19: [art('Code de commerce, art. L233-13', 'LEGIARTI000017735411')],
}
const L23315_SOURCES: Versions<L23315.Texte> = {
  Ccoml23315_2016_01_01: [art('Code de commerce, art. L233-15', 'LEGIARTI000030927201')],
}

/**
 * What the report on the year and the annex say of the company's
 * participations, from the holdings at the opening and the closing: the
 * stakes taken in French companies (L233-6, al. 1), the table of
 * subsidiaries and participations in the annex (L233-15, null before 2016,
 * when no version is held), and the holders of its own capital above the
 * thresholds of L233-13. A share is in basis points, so a third is
 * exceeded from 3334 and the two thirds from 6667.
 */
export function participationsDisclosure(input: { asOf: string; stakes: HeldStake[]; holders?: Holder[] }): Dated<ParticipationsDisclosure> {
  const asOf = day(input.asOf)
  const t6 = L2336.texteApplicable({ dateAppreciationIn: asOf }).texte
  if (t6.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const sources: LawSource[] = [...STAKE_SOURCES[t6.tag]]
  const stakesToMention: ParticipationsDisclosure['stakesToMention'] = []
  for (const s of input.stakes) {
    const r = stakeTaken({ asOf: input.asOf, openingBasisPoints: s.openingBasisPoints, closingBasisPoints: s.closingBasisPoints, seatInFrance: s.seatInFrance, controlTaken: s.controlTaken })
    if (r.applicable && r.mentionRequired) stakesToMention.push({ name: s.name, thresholdExceeded: r.thresholdExceeded, controlTaken: s.controlTaken ?? false })
  }
  const t15 = L23315.texteApplicable({ dateAppreciationIn: asOf }).texte
  let annexTableRequired: boolean | null = null
  if (t15.tag !== 'AucunTexte') {
    annexTableRequired = L23315.tableau({ dateAppreciationIn: asOf, fractionsDetenuesIn: input.stakes.map((s, i) => share(s.closingBasisPoints, `stakes[${i}].closingBasisPoints`)) }).tableauRequis
    sources.push(...L23315_SOURCES[t15.tag])
  }
  const holdersToMention: ParticipationsDisclosure['holdersToMention'] = []
  const t13 = L23313.texteApplicable({ dateAppreciationIn: asOf }).texte
  if (t13.tag !== 'AucunTexte') {
    for (const [i, h] of (input.holders ?? []).entries()) {
      const r = L23313.detenteur({
        dateAppreciationIn: asOf,
        fractionALOuvertureIn: share(h.openingBasisPoints, `holders[${i}].openingBasisPoints`),
        fractionALaClotureIn: share(h.closingBasisPoints, `holders[${i}].closingBasisPoints`),
        societeControleeIn: h.controlledCompany ?? false,
      })
      if (r.identiteMentionnee || r.modification || r.partDeLaSocieteControleeMentionnee) {
        holdersToMention.push({ name: h.name, thresholdExceeded: HOLDER_THRESHOLDS[r.seuilDepasse.tag], changedDuringYear: r.modification, controlledCompanyShareMentioned: r.partDeLaSocieteControleeMentionnee })
      }
    }
    if ((input.holders ?? []).length > 0) sources.push(...L23313_SOURCES[t13.tag])
  }
  return { applicable: true, asOf: input.asOf, version: t6.tag, sources, stakesToMention, annexTableRequired, holdersToMention }
}

// Exclusive or joint control, consolidated accounts (Code de commerce art. L233-16)

export interface ControlInput {
  /** Closing day of the fiscal year. */
  asOf: string
  /** Voting rights held, directly or indirectly, in basis points; for the presumption of II 2°, the lower of the two successive years. */
  votingRightsBasisPoints: number
  /** Largest share of the voting rights held by another partner or shareholder over the period, in basis points. */
  largestOtherHolderBasisPoints: number
  /** The share above was held during two successive fiscal years. */
  heldTwoSuccessiveYears: boolean
  /** Appointed, during two successive years, the majority of the members of the governing bodies (II 2°); default false. */
  appointedMajorityOfBoard?: boolean
  /** Right to exercise a dominant influence by contract or by the articles (II 3°); default false. */
  dominantInfluence?: boolean
  /** Joint control of an undertaking run in common (III); default false. */
  jointControl?: boolean
}

export interface Control {
  /** II 1°: more than half of the voting rights. */
  majorityOfVotingRights: boolean
  /** II 2°: appointment presumed (more than 40 % for two years, no other holder above). */
  presumedAppointment: boolean
  exclusiveControl: boolean
  /** Exclusive or joint control: consolidated accounts are due in principle (I); the exemptions of L233-17 are not applied. */
  consolidatedAccountsInPrinciple: boolean
}

const CONTROL_SOURCES: Versions<L23316.Texte> = {
  Ccoml23316_2016_01_01: [art('Code de commerce, art. L233-16', 'LEGIARTI000030927205')],
}

/** Exclusive control within L233-16 II from the voting rights, and whether consolidated accounts are due in principle. */
export function control(input: ControlInput): Dated<Control> {
  const asOf = day(input.asOf)
  const { texte } = L23316.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = L23316.controle({
    dateAppreciationIn: asOf,
    fractionDesDroitsDeVoteIn: share(input.votingRightsBasisPoints, 'votingRightsBasisPoints'),
    fractionDuPremierAutreAssocieIn: share(input.largestOtherHolderBasisPoints, 'largestOtherHolderBasisPoints'),
    detenueDeuxExercicesSuccessifsIn: input.heldTwoSuccessiveYears,
    majoriteDesOrganesDesigneeIn: input.appointedMajorityOfBoard ?? false,
    influenceDominanteIn: input.dominantInfluence ?? false,
    controleConjointIn: input.jointControl ?? false,
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: CONTROL_SOURCES[texte.tag],
    majorityOfVotingRights: r.majoriteDesDroitsDeVote,
    presumedAppointment: r.designationPresumee,
    exclusiveControl: r.controleExclusif,
    consolidatedAccountsInPrinciple: r.comptesConsolidesEnPrincipe,
  }
}

// Sector payment terms (Code de commerce art. L441-11, II and III)

export const PAYMENT_SECTORS = [
  'perishableFood',
  'seasonalProduceUnderIntegrationContract',
  'livestockAndFreshMeat',
  'spirits',
  'grapesMustAndWine',
  'nonPerishableFarmProducts',
  'transport',
  'groundsCareEquipment',
  'farmEquipment',
  'snowSportsEquipment',
  'leather',
  'watchesAndJewellery',
  'toys',
] as const
export type PaymentSector = (typeof PAYMENT_SECTORS)[number]

const SECTOR: Record<PaymentSector, L44111.Secteur> = {
  perishableFood: L44111.Secteur.DenreesPerissables(null),
  seasonalProduceUnderIntegrationContract: L44111.Secteur.ProduitsSaisonniersSousContratIntegration(null),
  livestockAndFreshMeat: L44111.Secteur.BetailEtViandesFraiches(null),
  spirits: L44111.Secteur.Alcools(null),
  grapesMustAndWine: L44111.Secteur.RaisinsMoutsEtVins(null),
  nonPerishableFarmProducts: L44111.Secteur.ProduitsAgricolesNonPerissables(null),
  transport: L44111.Secteur.TransportEtActivitesLiees(null),
  groundsCareEquipment: L44111.Secteur.AgroequipementEspacesVerts(null),
  farmEquipment: L44111.Secteur.AgroequipementMaterielsAgricoles(null),
  snowSportsEquipment: L44111.Secteur.ArticlesDeSportDeGlisse(null),
  leather: L44111.Secteur.Cuir(null),
  watchesAndJewellery: L44111.Secteur.HorlogerieBijouterie(null),
  toys: L44111.Secteur.Jouet(null),
}

export interface SectorPaymentDueDateInput {
  /** Issue day of the invoice, the day the law is read on. */
  asOf: string
  sector: PaymentSector
  /** Delivery day (food, livestock, spirits, buyer-issued invoices); default: the invoice day. */
  deliveryDate?: string
  /** Periodic invoice; default false. */
  periodic?: boolean
  /** Invoice issued by the buyer (non-perishable farm products): the 60 days run from the delivery; default false. */
  issuedByBuyer?: boolean
  /** The sector term is expressly agreed by contract (III, sectors of 6° to 10°); default false: 60 days. */
  expresslyAgreed?: boolean
}

export interface SectorPaymentDueDate {
  /** The version in force names the sector; false: the general rule of L441-10 is returned. */
  sectorNamed: boolean
  /** The sector term only exists when expressly agreed by contract (6° to 10°). */
  expressAgreementRequired: boolean
  /** The latest due date the invoice may carry (yyyy-mm-dd). */
  maxDueDate: string
}

const SECTOR_SOURCES: Versions<L44111.Texte> = {
  Ccoml44111_2019_04_26: [art('Code de commerce, art. L441-11, II et III (version 2019-2021)', 'LEGIARTI000038411642')],
  Ccoml44111_2021_11_01: [art('Code de commerce, art. L441-11, II et III (version 2021-2023)', 'LEGIARTI000043750788')],
  Ccoml44111_2024_01_01: [art('Code de commerce, art. L441-11, II et III (version 2024-2026)', 'LEGIARTI000048639492')],
  Ccoml44111_2027_01_01: [art('Code de commerce, art. L441-11, II et III', 'LEGIARTI000053151438')],
}

/**
 * Latest due date of an invoice in a sector L441-11 II names: shorter than
 * the general rule for food, livestock, spirits and transport, longer for
 * farm equipment, snow sports, leather, watches and jewellery, and toys.
 * "n days end of month" takes the later of the two readings, as
 * maxPaymentDueDate does.
 */
export function sectorPaymentDueDate(input: SectorPaymentDueDateInput): Dated<SectorPaymentDueDate> {
  const asOf = day(input.asOf)
  const { texte } = L44111.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = L44111.delaiSectoriel({
    dateAppreciationIn: asOf,
    secteurIn: SECTOR[input.sector],
    dateLivraisonIn: day(input.deliveryDate ?? input.asOf),
    facturePeriodiqueIn: input.periodic ?? false,
    factureEtablieParLAcheteurIn: input.issuedByBuyer ?? false,
    stipulationExpresseIn: input.expresslyAgreed ?? false,
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: SECTOR_SOURCES[texte.tag],
    sectorNamed: r.secteurPrevu,
    expressAgreementRequired: r.stipulationRequise,
    maxDueDate: iso(r.echeanceMaximale),
  }
}

// Retention of documents open to tax audit (LPF art. L102 B, I)

export interface TaxRecordsRetention {
  /** 6 years; 10 years for documents dated from 2027-01-01. */
  years: number
  /** Last day of the period, counted from `asOf`. */
  keepUntil: string
  /** A document drawn up or received electronically is kept in that form until this day. */
  electronicFormUntil: string
  /** Registers of the last alinéa of I: ten years from 31 December of the year of the operation. */
  registersKeepUntil: string
}

const TAX_RETENTION_SOURCES: Versions<L102B.Texte> = {
  Lpfl102b2017_03_31: [art('LPF, art. L102 B, I (version 2017-2021)', 'LEGIARTI000033815239')],
  Lpfl102b2021_07_01: [art('LPF, art. L102 B, I (version 2021-2022)', 'LEGIARTI000041471233')],
  Lpfl102b2023_01_01: [art('LPF, art. L102 B, I (version 2023-2026)', 'LEGIARTI000046869194')],
  Lpfl102b2027_01_01: [art('LPF, art. L102 B, I', 'LEGIARTI000054566874')],
}

/**
 * Retention of a book, register, document or supporting document open to
 * tax audit, from `asOf`: the day of the last operation recorded or the day
 * the document was drawn up. That day also picks the version: the article
 * does not say whether the ten years of 2027 reach earlier documents.
 */
export function taxRecordsRetention(input: { asOf: string }): Dated<TaxRecordsRetention> {
  const asOf = day(input.asOf)
  const { texte } = L102B.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = L102B.conservation({ dateAppreciationIn: asOf })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: TAX_RETENTION_SOURCES[texte.tag],
    years: Number(r.dureeAnnees),
    keepUntil: iso(r.finDeConservation),
    electronicFormUntil: iso(r.finDeFormeInformatique),
    registersKeepUntil: iso(r.finDeConservationDesRegistres),
  }
}

// Corporate governance report (C. com. L225-37)

const L225_37_SOURCES: Versions<L22537.Texte> = {
  Ccoml22537_2017_07_14: [art('Code de commerce, art. L225-37 (version 2017-2019)', 'LEGIARTI000035181666')],
  Ccoml22537_2019_07_21: [art('Code de commerce, art. L225-37 (version 2019-2024)', 'LEGIARTI000038799425')],
  Ccoml22537_2024_09_14: [art('Code de commerce, art. L225-37', 'LEGIARTI000049720518')],
}

/**
 * Whether the board of a société anonyme with a conseil d'administration
 * presents a report on corporate governance, which may be a section of the
 * management report (C. com. L225-37, last paragraph, from 2017-07-14).
 * `asOf`: the day of the meeting that approves the accounts.
 */
export function corporateGovernanceReport(input: { asOf: string; boardOfDirectors: boolean }): Dated<{ required: boolean; mayBeSectionOfManagementReport: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = L22537.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = L22537.rapportGouvernement({ dateAppreciationIn: asOf, conseilDAdministrationIn: input.boardOfDirectors })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: L225_37_SOURCES[texte.tag], required: r.rapportRequis, mayBeSectionOfManagementReport: r.sectionDuRapportDeGestionPossible }
}

// Publicity of the decision on equity below half the capital (C. com. R223-36, R225-166)

/**
 * Publicity of the decision taken when equity falls below half the capital
 * (C. com. L223-42 for a SARL, L225-248 for an SA and an SAS): published in
 * a journal of legal notices, filed at the greffe and registered at the RCS
 * (R223-36, R225-166, versions from 2020-02-12). These texts set no delay.
 */
export function equityBelowHalfPublicity(input: { asOf: string; form: 'SARL' | 'SA' | 'SAS'; equityBelowHalfCapital: boolean }): Dated<{ legalNotice: boolean; filingAtGreffe: boolean; rcsRegistration: boolean }> {
  const asOf = day(input.asOf)
  const sarl = input.form === 'SARL'
  const r = sarl
    ? R22336.publicite({ dateAppreciationIn: asOf, capitauxPropresInferieursALaMoitieIn: input.equityBelowHalfCapital })
    : R225166.publicite({ dateAppreciationIn: asOf, capitauxPropresInferieursALaMoitieIn: input.equityBelowHalfCapital })
  if (!r.applicable) return { applicable: false, asOf: input.asOf }
  return {
    applicable: true,
    asOf: input.asOf,
    version: sarl ? 'Ccomr22336_2020_02_12' : 'Ccomr225166_2020_02_12',
    sources: [sarl ? art('Code de commerce, art. R223-36', 'LEGIARTI000041564073') : art('Code de commerce, art. R225-166', 'LEGIARTI000041564042')],
    legalNotice: r.annonceLegale,
    filingAtGreffe: r.depotAuGreffe,
    rcsRegistration: r.inscriptionAuRcs,
  }
}

// Failure to file the accounts (C. com. R247-3, L123-5-1; C. pén. 131-13)

/**
 * Failure to file the documents of C. com. L232-21 to L232-23: a
 * contravention of the fifth class (R247-3, from 2007-03-27), fine of
 * 1 500 € at most, 3 000 € in recidivism (C. pén. 131-13, 5°, for a natural
 * person); and the president of the tribunal, in référé, may order the
 * manager to file under a penalty, or appoint an agent (L123-5-1, from
 * 2001-05-16).
 */
export function accountsFilingSanction(input: { asOf: string; filingMissing: boolean; recidivism?: boolean }): Dated<{ fifthClassContravention: boolean; maximumFineCents: number; injunctionPossible: boolean }> {
  const asOf = day(input.asOf)
  const r = R2473.defautDeDepot({ dateAppreciationIn: asOf, depotManquantIn: input.filingMissing, recidiveIn: input.recidivism ?? false })
  if (!r.applicable) return { applicable: false, asOf: input.asOf }
  const inj = L12351.injonction({ dateAppreciationIn: asOf, depotManquantIn: input.filingMissing })
  return {
    applicable: true,
    asOf: input.asOf,
    version: 'Ccomr2473_2007_03_27',
    sources: [art('Code de commerce, art. R247-3', 'LEGIARTI000006265627'), art('Code pénal, art. 131-13', 'LEGIARTI000006417259'), art('Code de commerce, art. L123-5-1', 'LEGIARTI000006219291')],
    fifthClassContravention: r.contraventionDeCinquiemeClasse,
    maximumFineCents: cents(r.amendeMaximale),
    injunctionPossible: inj.injonctionSousAstreintePossible,
  }
}

// Declaration of confidentiality or simplified publication (C. com. R123-111-1, A123-61-1 and its annexes)

const A123_61_1_SOURCES: Versions<A123611.Texte> = {
  Ccoma123611_2014_10_18: [art('Code de commerce, art. A123-61-1 (version 2014-2016)', 'LEGIARTI000029601594'), art('Code de commerce, annexe 1-5', 'LEGIARTI000029601673')],
  Ccoma123611_2016_06_11: [art('Code de commerce, art. A123-61-1 (version 2016-2019)', 'LEGIARTI000032674707'), art('Code de commerce, annexe 1-5', 'LEGIARTI000032674713'), art('Code de commerce, annexe 1-5-1', 'LEGIARTI000032674168')],
  Ccoma123611_2019_11_23: [art('Code de commerce, art. A123-61-1', 'LEGIARTI000039411680'), art('Code de commerce, annexe 1-5', 'LEGIARTI000032674713'), art('Code de commerce, annexe 1-5-1', 'LEGIARTI000032674168'), art('Code de commerce, annexe 1-5-2', 'LEGIARTI000039411280')],
}

export interface ConfidentialityDeclaration {
  /** Model of the declaration, as the annexes of book I (arrêtés) number it; null when none applies. */
  model: 'annexe-1-5' | 'annexe-1-5-1' | 'annexe-1-5-2' | null
  /** Object: the annual accounts are not made public (micro). */
  accountsNotPublic: boolean
  /** Object: the income statement is not made public (small). */
  incomeStatementNotPublic: boolean
  /** Object: balance sheet and notes published in a simplified presentation (medium). */
  simplifiedBalanceSheetAndNotes: boolean
  /** The legal representative attests the company is not one of C. com. L123-16-2. */
  attestsOutsideL123_16_2: boolean
  /** ... that it does not belong to a group of C. com. L233-16 (small, medium). */
  attestsOutsideGroup: boolean
  /** ... that its activity is not the management of shareholdings and securities (micro). */
  attestsNotHoldingActivity: boolean
}

/**
 * Model of the declaration filed with the accounts by a company that uses
 * C. com. L232-25 (R123-111-1), and what the legal representative attests
 * in it (A123-61-1 and annexes 1-5, 1-5-1, 1-5-2, from 2014-10-18). The
 * declarant's details (name, RCS number, representative, closing day) are
 * to fill in.
 */
export function accountsConfidentialityDeclaration(input: { asOf: string; category: 'micro' | 'small' | 'medium' }): Dated<ConfidentialityDeclaration> {
  const asOf = day(input.asOf)
  const { texte } = A123611.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const categorie = { tag: input.category === 'micro' ? 'MicroEntreprise' : input.category === 'small' ? 'PetiteEntreprise' : 'MoyenneEntreprise', value: R.UNIT } as A123611.CategorieDEntreprise
  const r = A123611.modeleDeDeclaration({ dateAppreciationIn: asOf, categorieIn: categorie })
  const model = r.modele.tag === 'Annexe1_5' ? 'annexe-1-5' : r.modele.tag === 'Annexe1_5_1' ? 'annexe-1-5-1' : r.modele.tag === 'Annexe1_5_2' ? 'annexe-1-5-2' : null
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: A123_61_1_SOURCES[texte.tag],
    model,
    accountsNotPublic: r.comptesAnnuelsNonPublies,
    incomeStatementNotPublic: r.compteDeResultatNonPublie,
    simplifiedBalanceSheetAndNotes: r.bilanEtAnnexeSimplifies,
    attestsOutsideL123_16_2: r.attesteHorsArticleL123_16_2,
    attestsOutsideGroup: r.attesteHorsGroupeL233_16,
    attestsNotHoldingActivity: r.attesteActiviteAutreQueGestionDeTitres,
  }
}
