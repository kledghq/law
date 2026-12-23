/**
 * Accounting: size categories of a company (Code de commerce L123-16,
 * L123-16-1, D123-200), the annex it owes (PCG art. 811-7 to 811-9) and the
 * depreciation rules of PCG art. 214-3, 214-4 and 214-13.
 *
 * The PCG articles are read in the ANC consolidation of 1 January 2026, the
 * only version this package holds: their functions take no date.
 */

import * as R from '@kledg/catala-runtime'
import { art, cents, count, day, money, type Dated, type LawSource } from '../commun/common.js'
import * as D123200 from '../../generated/Ccom_d123_200.js'
import * as L123161 from '../../generated/Ccom_l123_16_1.js'
import * as L12316 from '../../generated/Ccom_l123_16.js'
import * as Pcg8117 from '../../generated/Pcg_811_7.js'
import * as Pcg8118 from '../../generated/Pcg_811_8.js'
import * as Pcg8119 from '../../generated/Pcg_811_9.js'
import * as Pcg2143 from '../../generated/Pcg_214_3.js'
import * as Pcg2144 from '../../generated/Pcg_214_4.js'
import * as Pcg21413 from '../../generated/Pcg_214_13.js'

const PCG_PDF = 'https://www.anc.gouv.fr/files/anc/files/1_Normes_fran%C3%A7aises/recueil/2026/PCG--1er-janvier-2026.pdf'

/** An article of the PCG (règlement ANC n° 2014-03), consolidation of 1 January 2026. */
const pcg = (num: string, page: number): LawSource => ({ label: `PCG, art. ${num}`, url: `${PCG_PDF}#page=${page}` })

function headcount(n: number, name: string): R.Integer {
  if (!Number.isSafeInteger(n) || n < 0) throw new RangeError(`${name} must be a whole number, got ${n}`)
  return BigInt(n)
}

// Size categories (Code de commerce L123-16, L123-16-1, D123-200)

export const SIZE_CATEGORIES = ['micro', 'small', 'medium', 'large'] as const
export type SizeCategory = (typeof SIZE_CATEGORIES)[number]

const TO_CATALA: Record<SizeCategory, L12316.Categorie> = {
  micro: L12316.Categorie.Micro(null),
  small: L12316.Categorie.Petite(null),
  medium: L12316.Categorie.Moyenne(null),
  large: L12316.Categorie.Grande(null),
}
const FROM_CATALA: Record<L12316.Categorie['tag'], SizeCategory> = { Micro: 'micro', Petite: 'small', Moyenne: 'medium', Grande: 'large' }

export interface FiscalYearFigures {
  /** Total du bilan: sum of the net amounts of the assets (D123-200). */
  totalAssetsCents: number
  /** Montant net du chiffre d'affaires of the fiscal year, as booked. */
  revenueCents: number
  /**
   * Average headcount; null when unknown. Unknown counts as exceeded, so the
   * company stays within a set of thresholds only if the two other figures do
   * (a prudent reading, not the law's).
   */
  employees: number | null
  /** Length of the fiscal year in months, default 12: revenue is brought to twelve months ("sur une base annuelle"). */
  months?: number
}

export interface CompanySizeInput {
  /** Opening day of the fiscal year whose accounts are drawn up: it picks the thresholds of D123-200. */
  asOf: string
  /** Last closed fiscal year. */
  year: FiscalYearFigures
  /** The fiscal year before it; null for a first fiscal year. */
  previousYear: FiscalYearFigures | null
  /**
   * Category of the company for the previous fiscal year, kept when the
   * figures cross a set of thresholds on one fiscal year only. Default: the
   * category the previous year's figures give on their own.
   */
  previousCategory?: SizeCategory
}

export interface Thresholds {
  totalAssetsCents: number
  revenueCents: number
  employees: number
}

export interface CompanySize {
  /** Category at the end of the last closed fiscal year (two consecutive fiscal years rule). */
  category: SizeCategory
  /** The category the last fiscal year's figures alone would give. */
  categoryOfYear: SizeCategory
  /** Revenue brought to twelve months. */
  annualRevenueCents: number
  /** Thresholds of D123-200; `medium` is null for fiscal years opened before 2019-05-31 (no medium companies then). */
  thresholds: { micro: Thresholds; small: Thresholds; medium: Thresholds | null }
}

const SIZE_SOURCES: Record<Exclude<D123200.Texte['tag'], 'AucunTexte'>, LawSource[]> = {
  Ccom2014: [
    art('Code de commerce, art. L123-16 (version 2014-2019)', 'LEGIARTI000028556283'),
    art('Code de commerce, art. L123-16-1', 'LEGIARTI000028556285'),
    art('Code de commerce, art. D123-200 (version 2014-2019)', 'LEGIARTI000028620622'),
  ],
  Ccom2019: [
    art('Code de commerce, art. L123-16', 'LEGIARTI000038611029'),
    art('Code de commerce, art. L123-16-1', 'LEGIARTI000028556285'),
    art('Code de commerce, art. D123-200 (version 2019-2020)', 'LEGIARTI000038617141'),
  ],
  Ccom2020: [
    art('Code de commerce, art. L123-16', 'LEGIARTI000038611029'),
    art('Code de commerce, art. L123-16-1', 'LEGIARTI000028556285'),
    art('Code de commerce, art. D123-200 (version 2020-2024)', 'LEGIARTI000041553396'),
  ],
  Ccom2024: [
    art('Code de commerce, art. L123-16', 'LEGIARTI000038611029'),
    art('Code de commerce, art. L123-16-1', 'LEGIARTI000028556285'),
    art('Code de commerce, art. D123-200', 'LEGIARTI000049216681'),
  ],
}

function exercice(y: FiscalYearFigures, name: string): L123161.Exercice {
  return {
    totalBilan: money(y.totalAssetsCents, `${name}.totalAssetsCents`),
    chiffreAffaires: money(y.revenueCents, `${name}.revenueCents`),
    // Unknown headcount: above every threshold.
    salaries: y.employees === null ? BigInt(Number.MAX_SAFE_INTEGER) : headcount(y.employees, `${name}.employees`),
    dureeMois: count(y.months ?? 12, `${name}.months`),
  }
}

function thresholds(s: D123200.Seuil): Thresholds {
  return { totalAssetsCents: cents(s.totalBilan), revenueCents: cents(s.chiffreAffaires), employees: Number(s.salaries) }
}

/**
 * Size category of a company under the Code de commerce: micro (L123-16-1),
 * small or medium (L123-16), large beyond. For a fiscal year opened before
 * 2019-05-24, L123-16 knows no medium companies: above the small
 * thresholds, the category is large. Thresholds of D123-200 held for
 * fiscal years opened from 2014-02-20. A company belongs to a category
 * when it does not exceed two of its three thresholds (D123-200, at the
 * opening day of the fiscal year), and crossing a set of thresholds, either
 * way, only counts when it holds on two consecutive fiscal years.
 */
export function companySize(input: CompanySizeInput): Dated<CompanySize> {
  const asOf = day(input.asOf)
  const { texte } = D123200.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  if (L12316.texteApplicable({ dateAppreciationIn: asOf }).texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const year = exercice(input.year, 'year')
  const previous = input.previousYear === null ? null : exercice(input.previousYear, 'previousYear')
  const alone = (e: L123161.Exercice) =>
    L12316.categorieEntreprise({ dateAppreciationIn: asOf, exerciceIn: e, exercicePrecedentIn: R.absent, categorieAnterieureIn: TO_CATALA.micro })
  const previousCategory = input.previousCategory !== undefined ? TO_CATALA[input.previousCategory] : previous === null ? TO_CATALA.micro : alone(previous).categorie
  const r = L12316.categorieEntreprise({
    dateAppreciationIn: asOf,
    exerciceIn: year,
    exercicePrecedentIn: previous === null ? R.absent : R.present(previous),
    categorieAnterieureIn: previousCategory,
  })
  const s = D123200.seuils({ dateAppreciationIn: asOf })
  const { chiffreAffairesAnnuel } = L123161.dansLesSeuils({ exerciceIn: year, seuilIn: s.micro })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: SIZE_SOURCES[texte.tag],
    category: FROM_CATALA[r.categorie.tag],
    categoryOfYear: FROM_CATALA[r.categorieDeLExercice.tag],
    annualRevenueCents: cents(chiffreAffairesAnnuel),
    thresholds: { micro: thresholds(s.micro), small: thresholds(s.petite), medium: s.moyenne.tag === 'Present' ? thresholds(s.moyenne.value) : null },
  }
}

// Annex of the annual accounts (PCG art. 811-7 to 811-9)

export type AnnexList = 'micro' | 'simplified' | 'small' | 'full'

export type MicroMention =
  | 'regulationReference'
  | 'offBalanceSheetCommitments'
  | 'pensionCommitments'
  | 'relatedEntityCommitments'
  | 'directorAdvances'
  | 'ownShares'

const MENTIONS: Record<Pcg8117.Mention['tag'], MicroMention> = {
  ReferenceAuReglement: 'regulationReference',
  EngagementsFinanciersGarantiesSuretes: 'offBalanceSheetCommitments',
  EngagementsDeRetraite: 'pensionCommitments',
  EngagementsEntitesLiees: 'relatedEntityCommitments',
  AvancesEtCreditsAuxDirigeants: 'directorAdvances',
  ActionsPropres: 'ownShares',
}

export interface AnnexInput {
  category: SizeCategory
  /** Legal person under the régime réel simplifié d'imposition (C. com. L123-25). */
  simplifiedRegime: boolean
  /** Its activity is managing participations and securities: a micro company still owes an annex (L123-16-1). */
  securitiesHolding?: boolean
}

export interface Annex {
  list: AnnexList
  /** Micro company exempt from the annex (L123-16-1): the annex is optional. */
  optional: boolean
  /** Articles of PCG title VIII chapter III to give, as "832-1"; "838-1 et suivants" for the last. Empty for 'micro' and 'full' (all of chapter III). */
  articles: string[]
  /** What a micro company without an annex states after its balance sheet (PCG art. 811-7). */
  mentionsAfterBalanceSheet: MicroMention[]
  sources: LawSource[]
}

const articleNum = (a: Pcg8118.ArticleAnnexe) => `${a.chapitre}-${a.numero}${a.etSuivants ? ' et suivants' : ''}`

/**
 * Which annex the annual accounts carry: none required for a micro company
 * (PCG art. 811-7, unless it manages securities), the list of art. 811-8
 * under the régime réel simplifié, that of art. 811-9 for a small company,
 * all of chapter III otherwise. Under the régime réel simplifié the abridged
 * annex is an option of any trading legal person (C. com. L123-25, al. 2,
 * whatever its size): a fuller annex stays allowed.
 */
export function annexRequirements(input: AnnexInput): Annex {
  const exempt = input.category === 'micro' && !(input.securitiesHolding ?? false)
  const m = Pcg8117.annexeMicroEntreprise({ dispenseeDAnnexeIn: exempt, sansAnnexeIn: true })
  if (m.annexeFacultative) {
    return {
      list: 'micro',
      optional: true,
      articles: [],
      mentionsAfterBalanceSheet: m.mentionsALaSuiteDuBilan.map((x) => MENTIONS[x.tag]),
      sources: [art('Code de commerce, art. L123-16-1', 'LEGIARTI000028556285'), pcg('811-7', 93)],
    }
  }
  const simplified = Pcg8118.annexeRegimeSimplifie({ regimeReelSimplifieIn: input.simplifiedRegime })
  if (simplified.applicable) {
    return { list: 'simplified', optional: false, articles: simplified.informations.map(articleNum), mentionsAfterBalanceSheet: [], sources: [art('Code de commerce, art. L123-25', 'LEGIARTI000028556295'), pcg('811-8', 93)] }
  }
  const small = Pcg8119.annexePetiteEntreprise({ petiteEntrepriseIn: input.category === 'micro' || input.category === 'small' })
  if (small.applicable) {
    return {
      list: 'small',
      optional: false,
      articles: small.informations.map(articleNum),
      mentionsAfterBalanceSheet: [],
      sources: [art('Code de commerce, art. L123-16', 'LEGIARTI000038611029'), pcg('811-9', 93)],
    }
  }
  return { list: 'full', optional: false, articles: [], mentionsAfterBalanceSheet: [], sources: [pcg('811-6', 92)] }
}

// Depreciation (PCG art. 214-3, 214-4, 214-13)

export interface DepreciationPeriodInput {
  nature: 'developmentCosts' | 'goodwill'
  /** Estimated useful life in years, when it can be determined reliably; null otherwise. */
  estimatedYears: number | null
  /** Goodwill: useful life limited under the criteria of PCG art. 214-1. */
  limitedLife?: boolean
  /** Goodwill of a small company (L123-16) that opted to depreciate all its goodwill over ten years. */
  tenYearOption?: boolean
}

export interface DepreciationPeriod {
  depreciated: boolean
  /** Depreciation period in years; null when not depreciated. */
  years: number | null
  sources: LawSource[]
}

/** Depreciation period of development costs and goodwill (PCG art. 214-3). */
export function depreciationPeriod(input: DepreciationPeriodInput): DepreciationPeriod {
  const r = Pcg2143.dureeAmortissement({
    natureIn: input.nature === 'goodwill' ? Pcg2143.Nature.FondsCommercial(null) : Pcg2143.Nature.FraisDeDeveloppement(null),
    dureeEstimeeIn: input.estimatedYears === null ? R.absent : R.present(count(input.estimatedYears, 'estimatedYears')),
    dureeLimiteeIn: input.limitedLife ?? false,
    optionDixAnsIn: input.tenYearOption ?? false,
  })
  return { depreciated: r.amorti, years: r.dureeAnnees.tag === 'Present' ? Number(r.dureeAnnees.value) : null, sources: [pcg('214-3', 22)] }
}

export interface DepreciableAmountInput {
  grossCents: number
  residualCents: number
  /** The residual value is both significant and measurable. */
  residualSignificantAndMeasurable: boolean
}

/** Depreciable amount: gross value less the residual value when significant and measurable (PCG art. 214-4). */
export function depreciableAmount(input: DepreciableAmountInput): { amountCents: number; sources: LawSource[] } {
  const r = Pcg2144.montantAmortissable({
    valeurBruteIn: money(input.grossCents, 'grossCents'),
    valeurResiduelleIn: money(input.residualCents, 'residualCents'),
    residuelleSignificativeEtMesurableIn: input.residualSignificantAndMeasurable,
  })
  return { amountCents: cents(r.montant), sources: [pcg('214-4', 23)] }
}

export interface DepreciationMethodInput {
  /** The company determined a method better suited to the consumption of the benefits (time or units). */
  betterSuitedMethod: boolean
  /** Individual (not consolidated) accounts. */
  individualAccounts: boolean
  /** Small company (L123-16) for the fiscal year the asset entered the balance sheet. */
  smallCompanyAtEntry: boolean
}

export interface DepreciationMethod {
  method: 'straightLine' | 'betterSuited'
  /** The tax useful life (CGI art. 39, 1, 2°) may replace the useful life. */
  taxUsefulLifeAllowed: boolean
  sources: LawSource[]
}

/** Method of the depreciation plan and whether a small company may use the tax useful life (PCG art. 214-13). */
export function depreciationMethod(input: DepreciationMethodInput): DepreciationMethod {
  const r = Pcg21413.planAmortissement({
    modeMieuxAdapteIn: input.betterSuitedMethod,
    comptesIndividuelsIn: input.individualAccounts,
    petiteEntrepriseALEntreeIn: input.smallCompanyAtEntry,
  })
  return { method: r.mode.tag === 'MieuxAdapte' ? 'betterSuited' : 'straightLine', taxUsefulLifeAllowed: r.dureeDUsageAdmise, sources: [pcg('214-13', 24)] }
}
