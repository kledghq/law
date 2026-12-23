/**
 * Pay of company managers: who is treated as an employee (CSS L311-3), the
 * bases, rates and contributions of the self-employed (gérant majoritaire:
 * CSS L131-6, L136-3, D136-5, D613-1, D621-1 to D621-3, D632-1, D632-2,
 * D633-2, D633-3, D635-7; code du travail L6331-48), the CSG base and rate
 * (CSS L136-2, L136-8) and the income tax of the simulator (CGI 83, 158,
 * 197, 200 A).
 *
 * Amounts are cents. Rates are fractions (0.1715 for 17,15 %). The ceiling
 * of the social security (PASS), the hourly SMIC and the rates fixed outside
 * the codes are inputs. Results are rounded to the cent; the rounding to the
 * euro of declared bases and contributions (CSS L133-10) and of the tax
 * (CGI 1657) is left to the caller.
 *
 * Reform of the base of the self-employed: the texts of loi n° 2023-1250
 * (art. 18) and décret n° 2024-688 (art. 6) are in the codes from 2023-12-28
 * and 2024-07-07 but apply to periods from 2025-01-01. For a day of 2024 the
 * functions return the previous computation, with the version in force in
 * the code that day.
 */

import * as R from '@kledg/catala-runtime'
import { art, cents, day, money, type Applicable, type Dated, type LawSource } from '../commun/common.js'
import { percentOf } from '../commun/decimals.js'
import * as L1316 from '../../generated/Securite_sociale_l131_6.js'
import * as L1363 from '../../generated/Securite_sociale_l136_3.js'
import * as D1365 from '../../generated/Securite_sociale_d136_5.js'
import * as L1362 from '../../generated/Securite_sociale_l136_2.js'
import * as L1368 from '../../generated/Securite_sociale_l136_8.js'
import * as L3113 from '../../generated/Securite_sociale_l311_3.js'
import * as D6131 from '../../generated/Securite_sociale_d613_1.js'
import * as D6211 from '../../generated/Securite_sociale_d621_1.js'
import * as D6212 from '../../generated/Securite_sociale_d621_2.js'
import * as D6213 from '../../generated/Securite_sociale_d621_3.js'
import * as D6321 from '../../generated/Securite_sociale_d632_1.js'
import * as D6322 from '../../generated/Securite_sociale_d632_2.js'
import * as D6332 from '../../generated/Securite_sociale_d633_2.js'
import * as D6333 from '../../generated/Securite_sociale_d633_3.js'
import * as D6357 from '../../generated/Securite_sociale_d635_7.js'
import * as L633148 from '../../generated/Travail_l6331_48.js'
import * as Cgi83 from '../../generated/Cgi_83.js'
import * as Cgi158 from '../../generated/Cgi_158.js'
import * as Cgi197 from '../../generated/Cgi_197.js'
import * as Cgi194 from '../../generated/Cgi_194.js'
import * as Cgi1657 from '../../generated/Cgi_1657.js'
import * as Cgi200A from '../../generated/Cgi_200_a.js'
import * as Cgi235ter from '../../generated/Cgi_235_ter.js'

/** LEGIARTI id of each version (Texte constructor) of each article. */
const IDS: Record<string, Record<string, string>> = {
  l131_6: {
    Securitesocialel1316_2018_12_23: 'LEGIARTI000038039727',
    Securitesocialel1316_2020_01_01: 'LEGIARTI000037948729',
    Securitesocialel1316_2022_05_15: 'LEGIARTI000044978581',
    Securitesocialel1316_2023_12_28: 'LEGIARTI000048683707',
  },
  l136_3: {
    Securitesocialel1363_2018_09_01: 'LEGIARTI000037074479',
    Securitesocialel1363_2020_01_01: 'LEGIARTI000037948717',
    Securitesocialel1363_2023_12_28: 'LEGIARTI000048683641',
    Securitesocialel1363_2025_02_28: 'LEGIARTI000051284498',
  },
  d136_5: {
    Securitesocialed1365_2024_07_07: 'LEGIARTI000049899286',
  },
  l136_2: {
    Securitesocialel1362_2018_09_01: 'LEGIARTI000037074485',
    Securitesocialel1362_2020_12_16: 'LEGIARTI000042683568',
  },
  l136_8: {
    Securitesocialel1368_2019_01_01: 'LEGIARTI000037947799',
    Securitesocialel1368_2019_12_28: 'LEGIARTI000041398360',
    Securitesocialel1368_2020_12_16: 'LEGIARTI000042683546',
    Securitesocialel1368_2025_07_01: 'LEGIARTI000051287395',
    Securitesocialel1368_2025_12_31: 'LEGIARTI000053278668',
    Securitesocialel1368_2026_06_27: 'LEGIARTI000054336623',
  },
  l311_3: {
    Securitesocialel3113_2019_01_01: 'LEGIARTI000036390750',
    Securitesocialel3113_2019_12_28: 'LEGIARTI000041395936',
    Securitesocialel3113_2020_12_16: 'LEGIARTI000042683874',
    Securitesocialel3113_2023_01_01: 'LEGIARTI000046805349',
    Securitesocialel3113_2025_02_28: 'LEGIARTI000051284232',
    Securitesocialel3113_2027_01_01: 'LEGIARTI000053151645',
    Securitesocialel3113_2030_01_01: 'LEGIARTI000046902997',
  },
  d621_1: {
    Securitesocialed6211_2018_01_01: 'LEGIARTI000036469673',
    Securitesocialed6211_2020_05_25: 'LEGIARTI000041966835',
    Securitesocialed6211_2022_12_10: 'LEGIARTI000046714760',
    Securitesocialed6211_2024_07_07: 'LEGIARTI000049904610',
  },
  d621_2: {
    Securitesocialed6212_2018_01_01: 'LEGIARTI000036469691',
    Securitesocialed6212_2020_05_25: 'LEGIARTI000041966818',
    Securitesocialed6212_2022_12_10: 'LEGIARTI000046714747',
    Securitesocialed6212_2024_07_07: 'LEGIARTI000049904592',
  },
  d621_3: {
    Securitesocialed6213_2018_01_01: 'LEGIARTI000036469693',
    Securitesocialed6213_2020_05_25: 'LEGIARTI000041966801',
    Securitesocialed6213_2021_06_14: 'LEGIARTI000043656764',
    Securitesocialed6213_2022_12_10: 'LEGIARTI000046714732',
    Securitesocialed6213_2024_07_07: 'LEGIARTI000049904537',
    Securitesocialed6213_2026_11_04: 'LEGIARTI000055052937',
    Securitesocialed6213_2026_12_17: 'LEGIARTI000055271346',
  },
  d633_2: {
    Securitesocialed6332_2016_01_01: 'LEGIARTI000031799409',
    Securitesocialed6332_2020_05_25: 'LEGIARTI000041966730',
    Securitesocialed6332_2023_12_31: 'LEGIARTI000048838330',
  },
  d633_3: {
    Securitesocialed6333_2016_01_01: 'LEGIARTI000031799496',
    Securitesocialed6333_2020_05_25: 'LEGIARTI000041967101',
    Securitesocialed6333_2024_07_07: 'LEGIARTI000049904636',
  },
  d635_7: {
    Securitesocialed6357_2017_05_06: 'LEGIARTI000034624601',
    Securitesocialed6357_2020_05_25: 'LEGIARTI000041966498',
    Securitesocialed6357_2024_07_07: 'LEGIARTI000049904623',
  },
  d632_1: {
    Securitesocialed6321_2018_01_01: 'LEGIARTI000036475376',
    Securitesocialed6321_2020_05_25: 'LEGIARTI000041966755',
  },
  d632_2: {
    Securitesocialed6322_2018_01_01: 'LEGIARTI000036471466',
  },
  l6331_48: {
    Travaill633148_2018_06_14: 'LEGIARTI000037062300',
    Travaill633148_2020_01_01: 'LEGIARTI000041474405',
    Travaill633148_2020_12_31: 'LEGIARTI000042914240',
    Travaill633148_2022_01_01: 'LEGIARTI000044981898',
    Travaill633148_2022_09_01: 'LEGIARTI000045178384',
    Travaill633148_2023_01_01: 'LEGIARTI000044056633',
  },
  '197': {
    Cgi197_2018_12_31: 'LEGIARTI000037985566',
    Cgi197_2019_06_08: 'LEGIARTI000038687475',
    Cgi197_2020_01_01: 'LEGIARTI000041464047',
    Cgi197_2020_07_25: 'LEGIARTI000042159500',
    Cgi197_2020_12_31: 'LEGIARTI000042907517',
    Cgi197_2022_01_01: 'LEGIARTI000044978323',
    Cgi197_2023_01_01: 'LEGIARTI000046860759',
    Cgi197_2024_01_01: 'LEGIARTI000048805432',
    Cgi197_2025_02_16: 'LEGIARTI000051212954',
    Cgi197_2026_02_21: 'LEGIARTI000053542636',
  },
  '194': {
    Cgi194_2018_01_01: 'LEGIARTI000033817781',
  },
  '1657': {
    Cgi1657_2023: 'LEGIARTI000041464766',
    Cgi1657_2025: 'LEGIARTI000051219510',
  },
  '235_ter': {
    Cgi235ter_2019_01_01: 'LEGIARTI000037949145',
  },
  '158': {
    Cgi158_2018_12_31: 'LEGIARTI000037987843',
    Cgi158_2019_06_08: 'LEGIARTI000038687554',
    Cgi158_2019_10_01: 'LEGIARTI000038836594',
    Cgi158_2019_12_31: 'LEGIARTI000041468289',
    Cgi158_2020_07_25: 'LEGIARTI000042158853',
    Cgi158_2020_12_31: 'LEGIARTI000042909707',
    Cgi158_2021_06_12: 'LEGIARTI000043662629',
    Cgi158_2022_05_07: 'LEGIARTI000045768992',
    Cgi158_2023_01_01: 'LEGIARTI000044983195',
    Cgi158_2023_06_03: 'LEGIARTI000047622551',
    Cgi158_2024_01_01: 'LEGIARTI000042978882',
    Cgi158_2024_06_02: 'LEGIARTI000049641834',
    Cgi158_2025_02_16: 'LEGIARTI000051218040',
    Cgi158_2025_06_19: 'LEGIARTI000051765203',
    Cgi158_2026_01_01: 'LEGIARTI000053542725',
    Cgi158_2026_07_01: 'LEGIARTI000054373673',
  },
  '200_a': {
    Cgi200a_2018_12_31: 'LEGIARTI000037988447',
    Cgi200a_2020_01_01: 'LEGIARTI000041464316',
    Cgi200a_2020_12_31: 'LEGIARTI000042909847',
    Cgi200a_2026_02_21: 'LEGIARTI000053546896',
  },
  '83': {
    Cgi83_2018_12_31: 'LEGIARTI000037985819',
    Cgi83_2019_06_08: 'LEGIARTI000038687715',
    Cgi83_2019_10_01: 'LEGIARTI000038836866',
    Cgi83_2020_01_01: 'LEGIARTI000041471577',
    Cgi83_2020_07_25: 'LEGIARTI000042159036',
    Cgi83_2021_06_12: 'LEGIARTI000043662712',
    Cgi83_2022_01_01: 'LEGIARTI000044626684',
    Cgi83_2022_03_01: 'LEGIARTI000046559951',
    Cgi83_2022_05_07: 'LEGIARTI000045765903',
    Cgi83_2022_08_18: 'LEGIARTI000046197322',
    Cgi83_2023_06_03: 'LEGIARTI000047622408',
    Cgi83_2024_06_02: 'LEGIARTI000049641925',
    Cgi83_2025_06_19: 'LEGIARTI000051765287',
    Cgi83_2026_02_21: 'LEGIARTI000053545390',
    Cgi83_2026_07_01: 'LEGIARTI000054373766',
  },
  d613_1: {
    Securitesocialed6131_2018_01_01: 'LEGIARTI000036475218',
    Securitesocialed6131_2020_05_25: 'LEGIARTI000041966324',
  },
}

const LABELS: Record<string, string> = {
  l131_6: 'CSS, art. L131-6',
  l136_3: 'CSS, art. L136-3',
  d136_5: 'CSS, art. D136-5',
  l136_2: 'CSS, art. L136-2',
  l136_8: 'CSS, art. L136-8',
  l311_3: 'CSS, art. L311-3',
  d613_1: 'CSS, art. D613-1',
  d621_1: 'CSS, art. D621-1',
  d621_2: 'CSS, art. D621-2',
  d621_3: 'CSS, art. D621-3',
  d632_1: 'CSS, art. D632-1',
  d632_2: 'CSS, art. D632-2',
  d633_2: 'CSS, art. D633-2',
  d633_3: 'CSS, art. D633-3',
  d635_7: 'CSS, art. D635-7',
  l6331_48: 'Code du travail, art. L6331-48',
  '83': 'CGI, art. 83, 3°',
  '158': 'CGI, art. 158, 3, 2°',
  '235_ter': 'CGI, art. 235 ter',
  '197': 'CGI, art. 197, I',
  '194': 'CGI, art. 194',
  '1657': 'CGI, art. 1657, 1',
  '200_a': 'CGI, art. 200 A',
}

interface Tagged {
  tag: string
}

/** The source of the version `texte` of `article`, or null when no version applies. */
function source(article: string, texte: Tagged): LawSource | null {
  if (texte.tag === 'AucunTexte') return null
  // The generated tag may drop an underscore of the Catala constructor (Cgi200a_2026_02_21).
  const bare = texte.tag.replaceAll('_', '')
  const id = Object.entries(IDS[article] ?? {}).find(([ctor]) => ctor.replaceAll('_', '') === bare)?.[1]
  if (id === undefined) throw new Error(`No LEGIARTI id for ${article} ${texte.tag}`)
  return art(LABELS[article] ?? article, id)
}

function applicable(asOf: string, version: string, sources: (LawSource | null)[]): Applicable {
  return { applicable: true, asOf, version, sources: sources.filter((s): s is LawSource => s !== null) }
}

const fraction = (d: R.Decimal): number => Number(d.num) / Number(d.den)

function decimal(x: number, name: string): R.Decimal {
  if (!Number.isFinite(x) || x < 0) throw new RangeError(`${name} must be a non-negative number, got ${x}`)
  return R.Decimal.of(x.toFixed(10))
}

const unit: R.Unit = null

// Who is treated as an employee (CSS L311-3)

export type ManagerOffice =
  /** Gérant of a SARL or SELARL (11°). */
  | 'sarl_manager'
  /** Président du conseil d'administration, directeur général or directeur général délégué of a SA or SELAFA (12°). */
  | 'sa_officer'
  /** Same offices in a société coopérative de production (13°). */
  | 'scop_officer'
  /** Président or dirigeant of a SAS or SELAS (23°). */
  | 'sas_officer'

export interface ManagerStatusInput {
  asOf: string
  office: ManagerOffice
  /** SARL: share capital, cents. */
  capitalCents?: number
  /** SARL: shares held by all the gérants together, with those of their spouses, PACS partners and minor children, cents of capital. */
  managersSharesCents?: number
  /** SCOP: the office is paid. */
  paid?: boolean
  /** SCOP: the officer also holds an employment contract in the company. */
  employedInCompany?: boolean
}

export interface ManagerStatus {
  /** Affiliated to the general scheme as an employee (assimilé salarié). */
  treatedAsEmployee: boolean
  /** Number of the item of L311-3 that gives the affiliation (11, 12, 13 or 23), else null. */
  item: number | null
}

/** Whether a manager is affiliated to the general scheme (CSS L311-3, 11°, 12°, 13°, 23°). */
export function managerTreatedAsEmployee(input: ManagerStatusInput): Dated<ManagerStatus> {
  const asOf = day(input.asOf)
  const texte = L3113.texteApplicable({ dateAppreciationIn: asOf }).texte
  const src = source('l311_3', texte)
  if (src === null) return { applicable: false, asOf: input.asOf }
  const office = {
    sarl_manager: L3113.FonctionDirigeant.GerantSarl,
    sa_officer: L3113.FonctionDirigeant.DirigeantSocieteAnonyme,
    scop_officer: L3113.FonctionDirigeant.DirigeantCooperativeProduction,
    sas_officer: L3113.FonctionDirigeant.DirigeantSas,
  }[input.office](unit)
  if (input.office === 'sarl_manager' && (input.capitalCents === undefined || input.managersSharesCents === undefined)) {
    throw new TypeError('capitalCents and managersSharesCents are required for a SARL manager (CSS L311-3, 11°)')
  }
  const r = L3113.dirigeantAssimileSalarie({
    dateAppreciationIn: asOf,
    fonctionIn: office,
    capitalIn: money(input.capitalCents ?? 0, 'capitalCents'),
    partsDesGerantsIn: money(input.managersSharesCents ?? 0, 'managersSharesCents'),
    remunereIn: input.paid ?? true,
    emploiSalarieDansLaSocieteIn: input.employedInCompany ?? false,
  })
  const item = Number(r.alinea)
  return { ...applicable(input.asOf, texte.tag, [src]), treatedAsEmployee: r.assimileSalarie, item: item === 0 ? null : item }
}

// Dividends of the self-employed above 10 % (CSS L131-6 then L136-3, II, 2°)

export interface DividendShareInput {
  asOf: string
  /** Dividends received by the manager, spouse or PACS partner and minor children, cents. */
  dividendsCents: number
  /** Share capital and share premiums held by the same persons, cents. */
  capitalAndPremiumsCents: number
  /** Sums on their partners' current accounts, cents. */
  currentAccountsCents: number
}

export interface DividendShare {
  /** 10 % of capital, premiums and current accounts, cents. */
  thresholdCents: number
  /** Part of the dividends in the base of contributions, cents. */
  subjectCents: number
  /** Part that stays income from capital, cents. */
  capitalIncomeCents: number
}

/**
 * Part of the dividends of a self-employed manager that is activity income.
 * The rule is in CSS L131-6 until 2023-12-27 and in L136-3, II, 2° from
 * 2023-12-28.
 */
export function selfEmployedDividendShare(input: DividendShareInput): Dated<DividendShare> {
  const asOf = day(input.asOf)
  const args = {
    dateAppreciationIn: asOf,
    dividendesIn: money(input.dividendsCents, 'dividendsCents'),
    capitalEtPrimesIn: money(input.capitalAndPremiumsCents, 'capitalAndPremiumsCents'),
    comptesCourantsIn: money(input.currentAccountsCents, 'currentAccountsCents'),
  }
  const inL1363 = input.asOf >= '2023-12-28'
  const texte = inL1363 ? L1363.texteApplicable({ dateAppreciationIn: asOf }).texte : L1316.texteApplicable({ dateAppreciationIn: asOf }).texte
  const src = source(inL1363 ? 'l136_3' : 'l131_6', texte)
  if (src === null) return { applicable: false, asOf: input.asOf }
  const r = inL1363 ? L1363.partDividendesAssujettie(args) : L1316.partDividendesAssujettie(args)
  return {
    ...applicable(input.asOf, texte.tag, [src]),
    thresholdCents: cents(r.seuil),
    subjectCents: cents(r.partAssujettie),
    capitalIncomeCents: input.dividendsCents - cents(r.partAssujettie),
  }
}

/**
 * Share of the capital, premiums and current accounts above which the dividends of a self-employed manager are
 * activity income (CSS L136-3, II, 2°: 10 %), from 2023-12-28. Before, the rule was in L131-6, whose figure is not
 * exposed here: not applicable.
 */
export function selfEmployedDividendThreshold(input: { asOf: string }): Dated<{ thresholdPercent: number }> {
  const asOf = day(input.asOf)
  if (input.asOf < '2023-12-28') return { applicable: false, asOf: input.asOf }
  const texte = L1363.texteApplicable({ dateAppreciationIn: asOf }).texte
  const src = source('l136_3', texte)
  if (src === null) return { applicable: false, asOf: input.asOf }
  const r = L1363.partDividendesAssujettie({ dateAppreciationIn: asOf, dividendesIn: 0n, capitalEtPrimesIn: 0n, comptesCourantsIn: 0n })
  return { ...applicable(input.asOf, texte.tag, [src]), thresholdPercent: percentOf(r.fractionSeuil) }
}

// CSG base of the self-employed (CSS L136-3, III and D136-5)

export interface SelfEmployedCsgBaseInput {
  asOf: string
  /** Base of L136-3, I and II before the abatement (income with contributions added back), cents. */
  amountCents: number
  /** Annual ceiling of the social security of the period, cents. */
  ceilingCents: number
}

export interface SelfEmployedCsgBase {
  /** The 26 % abatement applies (periods from 2025-01-01). */
  abatementApplies: boolean
  /** Rate of the abatement (L136-3, III: 0,26 when it applies, else 0). */
  abatementRate: number
  abatementCents: number
  /** Floor and cap of the abatement (D136-5: 1,76 % and 130 % of the ceiling), else null. */
  abatementFloorCents: number | null
  abatementCapCents: number | null
  baseCents: number
}

/** CSG and CRDS base of a self-employed manager: 26 % abatement between its floor and cap. */
export function selfEmployedCsgBase(input: SelfEmployedCsgBaseInput): Dated<SelfEmployedCsgBase> {
  const asOf = day(input.asOf)
  const texte = L1363.texteApplicable({ dateAppreciationIn: asOf }).texte
  const src = source('l136_3', texte)
  if (src === null) return { applicable: false, asOf: input.asOf }
  const boundsTexte = D1365.texteApplicable({ dateAppreciationIn: asOf }).texte
  const bounds = D1365.bornesAbattement({ dateAppreciationIn: asOf, plafondIn: money(input.ceilingCents, 'ceilingCents') })
  const r = L1363.assietteContribution({
    dateAppreciationIn: asOf,
    montantIn: money(input.amountCents, 'amountCents'),
    plancherIn: bounds.plancher,
    plafondAbattementIn: bounds.plafondAbattement,
  })
  return {
    ...applicable(input.asOf, texte.tag, [src, bounds.applicable ? source('d136_5', boundsTexte) : null]),
    abatementApplies: r.abattementApplicable,
    abatementRate: fraction(r.tauxAbattement),
    abatementCents: cents(r.abattement),
    abatementFloorCents: bounds.applicable ? cents(bounds.plancher) : null,
    abatementCapCents: bounds.applicable ? cents(bounds.plafondAbattement) : null,
    baseCents: cents(r.assiette),
  }
}

// Contribution base of the self-employed (CSS L131-6)

export interface SelfEmployedContributionBaseInput {
  asOf: string
  /**
   * Periods from 2025-01-01: the CSG base of L136-3 after its abatement
   * (`selfEmployedCsgBase`). Before: the activity income kept for income
   * tax, restated, contributions included (2020 to 2024) or not (2019).
   */
  amountCents: number
  /** Periods of 2020 to 2024: sum of the contribution rates that apply to the net base (L131-6, V). Default 0. */
  rateSum?: number
  /** Periods from 2025: intéressement, participation and abondement paid to the self-employed, cents. Default 0. */
  profitSharingCents?: number
  /** Periods from 2025: replacement income added to the base, cents. Default 0. */
  replacementIncomeCents?: number
}

export interface SelfEmployedContributionBase {
  /** Contributions taken off the income (2020 to 2024), cents. */
  deductedContributionsCents: number
  baseCents: number
}

/** Base of the social security contributions of a self-employed manager. */
export function selfEmployedContributionBase(input: SelfEmployedContributionBaseInput): Dated<SelfEmployedContributionBase> {
  const asOf = day(input.asOf)
  const texte = L1316.texteApplicable({ dateAppreciationIn: asOf }).texte
  const src = source('l131_6', texte)
  if (src === null) return { applicable: false, asOf: input.asOf }
  const r = L1316.assietteCotisations({
    dateAppreciationIn: asOf,
    montantIn: money(input.amountCents, 'amountCents'),
    sommeTauxIn: decimal(input.rateSum ?? 0, 'rateSum'),
    epargneSalarialeIn: money(input.profitSharingCents ?? 0, 'profitSharingCents'),
    revenusRemplacementIn: money(input.replacementIncomeCents ?? 0, 'replacementIncomeCents'),
  })
  return { ...applicable(input.asOf, texte.tag, [src]), deductedContributionsCents: cents(r.cotisationsDeduites), baseCents: cents(r.assiette) }
}

// CSG base on the pay of a manager treated as an employee (CSS L136-2)

export interface EmployeeCsgBaseInput {
  asOf: string
  /** Gross pay that gets the 1,75 % reduction, cents. */
  grossCents: number
  /** Sums in the base without reduction (employer contributions to prévoyance and supplementary pension, L136-2, I, 1°), cents. Default 0. */
  withoutReductionCents?: number
  /** Ceiling of the social security of the pay period, cents (the reduction stops at four ceilings). */
  ceilingCents: number
}

export interface EmployeeCsgBase {
  /** Part of the gross pay under four ceilings, cents. */
  reducedPartCents: number
  reductionCents: number
  baseCents: number
}

/** CSG and CRDS base on employee pay: 1,75 % reduction up to four ceilings. */
export function employeeCsgBase(input: EmployeeCsgBaseInput): Dated<EmployeeCsgBase> {
  const asOf = day(input.asOf)
  const texte = L1362.texteApplicable({ dateAppreciationIn: asOf }).texte
  const src = source('l136_2', texte)
  if (src === null) return { applicable: false, asOf: input.asOf }
  const r = L1362.assietteContributionActivite({
    dateAppreciationIn: asOf,
    revenuBrutIn: money(input.grossCents, 'grossCents'),
    revenuSansReductionIn: money(input.withoutReductionCents ?? 0, 'withoutReductionCents'),
    plafondIn: money(input.ceilingCents, 'ceilingCents'),
  })
  return { ...applicable(input.asOf, texte.tag, [src]), reducedPartCents: cents(r.partReduite), reductionCents: cents(r.reduction), baseCents: cents(r.assiette) }
}

/** Figures of the reduction of the CSG and CRDS base on pay (CSS L136-2, I): the rate (0.0175) and the number of social security ceilings it stops at (4). employeeCsgBase applies them. */
export function employeeCsgReductionRules(input: { asOf: string }): Dated<{ rate: number; ceilings: number }> {
  const asOf = day(input.asOf)
  const texte = L1362.texteApplicable({ dateAppreciationIn: asOf }).texte
  const src = source('l136_2', texte)
  if (src === null) return { applicable: false, asOf: input.asOf }
  const r = L1362.parametresReduction({ dateAppreciationIn: asOf })
  return { ...applicable(input.asOf, texte.tag, [src]), rate: fraction(r.taux), ceilings: fraction(r.nombreDePlafonds) }
}

// CSG rate (CSS L136-8)

export type CsgIncomeKind =
  /** Activity income (I, 1°). */
  | 'activity'
  /** Investment income of L136-7, dividends included (I, 2°). */
  | 'investment'
  /** Investment income that keeps the 9,2 % rate from 2026 (life insurance, PEL, CEL and the like). */
  | 'investment_kept_rate'

/** CSG rate on activity income and on investment income (dividends: 9,2 %, then 10,6 % from 2026-01-01). */
export function csgRate(input: { asOf: string; kind: CsgIncomeKind }): Dated<{ rate: number }> {
  const asOf = day(input.asOf)
  const texte = L1368.texteApplicable({ dateAppreciationIn: asOf }).texte
  const src = source('l136_8', texte)
  if (src === null) return { applicable: false, asOf: input.asOf }
  const nature = {
    activity: L1368.NatureRevenu.RevenuActivite,
    investment: L1368.NatureRevenu.ProduitPlacement,
    investment_kept_rate: L1368.NatureRevenu.ProduitPlacementDuIV,
  }[input.kind](unit)
  const r = L1368.tauxContribution({ dateAppreciationIn: asOf, natureIn: nature })
  return { ...applicable(input.asOf, texte.tag, [src]), rate: fraction(r.taux) }
}

// Contributions of the self-employed

export interface SelfEmployedInput {
  asOf: string
  /** Annual contribution base (CSS L131-6), cents. */
  baseCents: number
  /** Annual ceiling of the social security, cents. */
  ceilingCents: number
}

export interface FamilyAllowance {
  /** 110 % and 140 % of the ceiling, cents. */
  lowThresholdCents: number
  highThresholdCents: number
  /** Nil under the low threshold, 3,10 % above the high one, linear between. */
  rate: number
  contributionCents: number
}

/** Family allowance contribution of the self-employed (CSS D613-1). */
export function selfEmployedFamilyAllowance(input: SelfEmployedInput): Dated<FamilyAllowance> {
  const asOf = day(input.asOf)
  const texte = D6131.texteApplicable({ dateAppreciationIn: asOf }).texte
  const src = source('d613_1', texte)
  if (src === null) return { applicable: false, asOf: input.asOf }
  const r = D6131.tauxAllocationsFamiliales({ dateAppreciationIn: asOf, revenuIn: money(input.baseCents, 'baseCents'), plafondIn: money(input.ceilingCents, 'ceilingCents') })
  return {
    ...applicable(input.asOf, texte.tag, [src]),
    lowThresholdCents: cents(r.seuilBas),
    highThresholdCents: cents(r.seuilHaut),
    rate: fraction(r.taux),
    contributionCents: cents(r.cotisation),
  }
}

export interface HealthContribution {
  /** Base rate (7,20 %, then 8,50 % from 2025). */
  baseRate: number
  /** Rate under the threshold: the reduced rate of D621-2 for this base, or the base rate. */
  rate: number
  reducedRateApplies: boolean
  /** 6,5 % above the threshold. */
  rateAboveThreshold: number
  /** Five ceilings, then three from 2025, cents. */
  thresholdCents: number
  /** The threshold in annual ceilings: 5, then 3 for periods from 2025 (décret n° 2024-688). */
  thresholdCeilings: number
  /** 40 % of the ceiling until 2024, then 0, cents. */
  minimumBaseCents: number
  /** Base kept (at least the minimum), cents. */
  baseKeptCents: number
  contributionCents: number
}

/**
 * Health and maternity contribution of a self-employed who is not a
 * micro-entrepreneur (CSS D621-1, with the reduced rate of D621-2 computed
 * on the declared base).
 */
export function selfEmployedHealthContribution(input: SelfEmployedInput): Dated<HealthContribution> {
  const asOf = day(input.asOf)
  const texte = D6211.texteApplicable({ dateAppreciationIn: asOf }).texte
  const src = source('d621_1', texte)
  if (src === null) return { applicable: false, asOf: input.asOf }
  const assiette = money(input.baseCents, 'baseCents')
  const plafond = money(input.ceilingCents, 'ceilingCents')
  const first = D6211.cotisationMaladie({ dateAppreciationIn: asOf, assietteIn: assiette, plafondIn: plafond, tauxSousLeSeuilIn: new R.Decimal(0n) })
  const reduced = D6212.tauxReduitMaladie({ dateAppreciationIn: asOf, assietteIn: assiette, plafondIn: plafond, tauxBaseIn: first.tauxBase })
  const r = D6211.cotisationMaladie({ dateAppreciationIn: asOf, assietteIn: assiette, plafondIn: plafond, tauxSousLeSeuilIn: reduced.taux })
  return {
    ...applicable(input.asOf, texte.tag, [src, source('d621_2', D6212.texteApplicable({ dateAppreciationIn: asOf }).texte)]),
    baseRate: fraction(r.tauxBase),
    rate: fraction(reduced.taux),
    reducedRateApplies: reduced.reductionApplicable,
    rateAboveThreshold: fraction(r.tauxAuDela),
    thresholdCents: cents(r.seuil),
    thresholdCeilings: fraction(r.nombreDePlafonds),
    minimumBaseCents: cents(r.assietteMinimale),
    baseKeptCents: cents(r.assietteRetenue),
    contributionCents: cents(r.cotisation),
  }
}

export type SelfEmployedCategory = 'craft_trade' | 'liberal'

export interface DailyAllowanceContribution {
  /** The version provides this contribution for the category. */
  provided: boolean
  rate: number
  /** Base between 40 % of the ceiling and its upper limit, cents. */
  baseKeptCents: number
  contributionCents: number
}

/** Contribution for daily sickness allowances of the self-employed (CSS D621-3; D621-2 for the earlier rate of craftsmen and traders is not covered). */
export function selfEmployedDailyAllowanceContribution(input: SelfEmployedInput & { category: SelfEmployedCategory }): Dated<DailyAllowanceContribution> {
  const asOf = day(input.asOf)
  const texte = D6213.texteApplicable({ dateAppreciationIn: asOf }).texte
  const src = source('d621_3', texte)
  if (src === null) return { applicable: false, asOf: input.asOf }
  const r = D6213.cotisationIndemnitesJournalieres({
    dateAppreciationIn: asOf,
    categorieIn: (input.category === 'liberal' ? D6213.Categorie.ProfessionLiberale : D6213.Categorie.ArtisanCommercant)(unit),
    assietteIn: money(input.baseCents, 'baseCents'),
    plafondIn: money(input.ceilingCents, 'ceilingCents'),
  })
  return { ...applicable(input.asOf, texte.tag, [src]), provided: r.prevue, rate: fraction(r.taux), baseKeptCents: cents(r.assietteRetenue), contributionCents: cents(r.cotisation) }
}

export interface BasicPensionInput extends SelfEmployedInput {
  /** Hourly SMIC in force on 1 January of the year, cents (minimum base from 2023-12-31: 450 times). */
  hourlyMinimumWageCents: number
  /** Days of affiliation in the year (the minimum base needs 90). Default 365. */
  affiliationDays?: number
}

export interface BasicPension {
  /** 11,5 % of the ceiling, then 450 hourly SMIC; 0 under 90 days of affiliation. Cents. */
  minimumBaseCents: number
  cappedBaseCents: number
  totalBaseCents: number
  /** 17,15 % up to the ceiling. */
  cappedRate: number
  /** 0,60 %, then 0,72 % from 2025, on the whole base. */
  totalRate: number
  cappedContributionCents: number
  totalContributionCents: number
  contributionCents: number
}

/** Basic old-age contribution of craftsmen, traders and majority managers (CSS D633-2 and D633-3). */
export function selfEmployedBasicPension(input: BasicPensionInput): Dated<BasicPension> {
  const asOf = day(input.asOf)
  const texte = D6333.texteApplicable({ dateAppreciationIn: asOf }).texte
  const baseTexte = D6332.texteApplicable({ dateAppreciationIn: asOf }).texte
  const src = source('d633_3', texte)
  const baseSrc = source('d633_2', baseTexte)
  if (src === null || baseSrc === null) return { applicable: false, asOf: input.asOf }
  const days = input.affiliationDays ?? 365
  if (!Number.isSafeInteger(days) || days < 0) throw new RangeError(`affiliationDays must be a whole number of days, got ${days}`)
  const base = D6332.assietteRetraiteBase({
    dateAppreciationIn: asOf,
    revenuIn: money(input.baseCents, 'baseCents'),
    plafondIn: money(input.ceilingCents, 'ceilingCents'),
    smicHoraireIn: money(input.hourlyMinimumWageCents, 'hourlyMinimumWageCents'),
    joursAffiliationIn: BigInt(days),
  })
  const r = D6333.cotisationRetraiteBase({ dateAppreciationIn: asOf, assiettePlafonneeIn: base.assiettePlafonnee, assietteTotaleIn: base.assietteTotale })
  return {
    ...applicable(input.asOf, texte.tag, [src, baseSrc]),
    minimumBaseCents: cents(base.assietteMinimale),
    cappedBaseCents: cents(base.assiettePlafonnee),
    totalBaseCents: cents(base.assietteTotale),
    cappedRate: fraction(r.tauxPlafonne),
    totalRate: fraction(r.tauxTotal),
    cappedContributionCents: cents(r.cotisationPlafonnee),
    totalContributionCents: cents(r.cotisationTotale),
    contributionCents: cents(r.cotisation),
  }
}

export interface SupplementaryPensionInput extends SelfEmployedInput {
  /**
   * Upper limit of the first bracket, cents. Periods until 2024: the ceiling
   * of the scheme, fixed outside the code (required). From 2025: the annual
   * ceiling of the social security (default `ceilingCents`). Prorated by the
   * caller for an affiliation shorter than the year.
   */
  firstBracketCeilingCents?: number
}

export interface SupplementaryPension {
  /** 7 %, then 8,1 % from 2025. */
  firstBracketRate: number
  /** 8 %, then 9,1 % from 2025, up to four ceilings. */
  secondBracketRate: number
  firstBracketCents: number
  secondBracketCents: number
  contributionCents: number
}

/** Supplementary old-age contribution of the self-employed (CSS D635-7). */
export function selfEmployedSupplementaryPension(input: SupplementaryPensionInput): Dated<SupplementaryPension> {
  const asOf = day(input.asOf)
  const texte = D6357.texteApplicable({ dateAppreciationIn: asOf }).texte
  const src = source('d635_7', texte)
  if (src === null) return { applicable: false, asOf: input.asOf }
  if (input.firstBracketCeilingCents === undefined && input.asOf < '2025-01-01') {
    throw new TypeError(`firstBracketCeilingCents is required on ${input.asOf} (CSS D635-7 before 2025: ceiling of the scheme)`)
  }
  const r = D6357.cotisationRetraiteComplementaire({
    dateAppreciationIn: asOf,
    assietteIn: money(input.baseCents, 'baseCents'),
    plafondPremiereTrancheIn: money(input.firstBracketCeilingCents ?? input.ceilingCents, 'firstBracketCeilingCents'),
    plafondIn: money(input.ceilingCents, 'ceilingCents'),
  })
  return {
    ...applicable(input.asOf, texte.tag, [src]),
    firstBracketRate: fraction(r.tauxPremiereTranche),
    secondBracketRate: fraction(r.tauxSecondeTranche),
    firstBracketCents: cents(r.premiereTranche),
    secondBracketCents: cents(r.secondeTranche),
    contributionCents: cents(r.cotisation),
  }
}

export interface DisabilityDeath {
  /** 11,5 % of the ceiling, cents. */
  minimumBaseCents: number
  /** Income between the minimum and the ceiling, cents. */
  baseKeptCents: number
  /** 1,3 %. */
  rate: number
  contributionCents: number
}

/** Disability and death contribution of the self-employed (CSS D632-1 and D632-2). */
export function selfEmployedDisabilityDeath(input: SelfEmployedInput): Dated<DisabilityDeath> {
  const asOf = day(input.asOf)
  const texte = D6322.texteApplicable({ dateAppreciationIn: asOf }).texte
  const baseTexte = D6321.texteApplicable({ dateAppreciationIn: asOf }).texte
  const src = source('d632_2', texte)
  const baseSrc = source('d632_1', baseTexte)
  if (src === null || baseSrc === null) return { applicable: false, asOf: input.asOf }
  const base = D6321.assietteInvaliditeDeces({ dateAppreciationIn: asOf, revenuIn: money(input.baseCents, 'baseCents'), plafondIn: money(input.ceilingCents, 'ceilingCents') })
  const r = D6322.cotisationInvaliditeDeces({ dateAppreciationIn: asOf, assietteIn: base.assiette })
  return {
    ...applicable(input.asOf, texte.tag, [src, baseSrc]),
    minimumBaseCents: cents(base.assietteMinimale),
    baseKeptCents: cents(base.assiette),
    rate: fraction(r.taux),
    contributionCents: cents(r.cotisation),
  }
}

export interface TrainingContributionInput {
  asOf: string
  /** Business of the crafts sector (0,29 %), else 0,25 %. */
  craft: boolean
  /** With a conjoint collaborateur (0,34 %, non-craft only). Default false. */
  collaboratingSpouse?: boolean
  /** Annual ceiling of the social security, cents. */
  ceilingCents: number
}

/** Training contribution of a self-employed who is not a micro-entrepreneur (code du travail L6331-48). */
export function selfEmployedTrainingContribution(input: TrainingContributionInput): Dated<{ rate: number; contributionCents: number }> {
  const asOf = day(input.asOf)
  const texte = L633148.texteApplicable({ dateAppreciationIn: asOf }).texte
  const src = source('l6331_48', texte)
  if (src === null) return { applicable: false, asOf: input.asOf }
  const r = L633148.contributionFormation({
    dateAppreciationIn: asOf,
    categorieIn: (input.craft ? L633148.Categorie.Artisan : L633148.Categorie.AutreTravailleurIndependant)(unit),
    conjointCollaborateurIn: input.collaboratingSpouse ?? false,
    plafondIn: money(input.ceilingCents, 'ceilingCents'),
  })
  return { ...applicable(input.asOf, texte.tag, [src]), rate: fraction(r.taux), contributionCents: cents(r.contribution) }
}

// Figures of the self-employed contributions (CSS D621-1, L136-3, D136-5; C. trav. L6331-48)

export interface SelfEmployedContributionRules {
  /** Health and maternity contribution (D621-1): rate up to the threshold (7,20 %, 8,50 % from 2025), rate above it (6,5 %), threshold in annual ceilings (five, three from 2025), minimum base in % of the ceiling (40, 0 from 2025). Null before 2018. */
  health: { baseRatePercent: number; rateAboveThresholdPercent: number; thresholdCeilings: number; minimumBaseCeilingPercent: number } | null
  /** Abatement of the single base (L136-3, III; D136-5): 26 %, at least 1,76 % and at most 130 % of the ceiling; null for periods before 2025. */
  csgAbatement: { ratePercent: number; floorCeilingPercent: number; capCeilingPercent: number } | null
  /** Training contribution (L6331-48), in % of the ceiling: 0,25, 0,34 with a conjoint collaborateur, 0,29 for crafts. Null before 14 June 2018. */
  training: { otherPercent: number; collaboratingSpousePercent: number; craftPercent: number } | null
}

/** The rates, thresholds and shares of the ceiling of the self-employed contributions for the period of `asOf`; not applicable when none of the three is. */
export function selfEmployedContributionRules(input: { asOf: string }): Dated<SelfEmployedContributionRules> {
  const asOf = day(input.asOf)
  const hTexte = D6211.texteApplicable({ dateAppreciationIn: asOf }).texte
  const cTexte = L1363.texteApplicable({ dateAppreciationIn: asOf }).texte
  const bTexte = D1365.texteApplicable({ dateAppreciationIn: asOf }).texte
  const tTexte = L633148.texteApplicable({ dateAppreciationIn: asOf }).texte
  const hSrc = source('d621_1', hTexte)
  const tSrc = source('l6331_48', tTexte)
  const h = D6211.cotisationMaladie({ dateAppreciationIn: asOf, assietteIn: 0n, plafondIn: 0n, tauxSousLeSeuilIn: new R.Decimal(0n) })
  const c = L1363.assietteContribution({ dateAppreciationIn: asOf, montantIn: 0n, plancherIn: 0n, plafondAbattementIn: 0n })
  const b = D1365.bornesAbattement({ dateAppreciationIn: asOf, plafondIn: 0n })
  const t = L633148.contributionFormation({ dateAppreciationIn: asOf, categorieIn: L633148.Categorie.Artisan(unit), conjointCollaborateurIn: false, plafondIn: 0n })
  const abatement = c.abattementApplicable && b.applicable
  if (hSrc === null && tSrc === null && !abatement) return { applicable: false, asOf: input.asOf }
  const version = [hTexte.tag, abatement ? cTexte.tag : null, abatement ? bTexte.tag : null, tTexte.tag].filter((x) => x !== null && x !== 'AucunTexte').join('+')
  return {
    ...applicable(input.asOf, version, [hSrc, abatement ? source('l136_3', cTexte) : null, abatement ? source('d136_5', bTexte) : null, tSrc]),
    health: hSrc === null ? null : { baseRatePercent: percentOf(h.tauxBase), rateAboveThresholdPercent: percentOf(h.tauxAuDela), thresholdCeilings: fraction(h.nombreDePlafonds), minimumBaseCeilingPercent: percentOf(h.fractionAssietteMinimale) },
    csgAbatement: abatement ? { ratePercent: percentOf(c.tauxAbattement), floorCeilingPercent: percentOf(b.fractionPlancher), capCeilingPercent: percentOf(b.fractionPlafond) } : null,
    training: tSrc === null ? null : { otherPercent: percentOf(t.tauxAutres), collaboratingSpousePercent: percentOf(t.tauxConjointCollaborateur), craftPercent: percentOf(t.tauxArtisan) },
  }
}

// Income tax of the simulator (CGI 83, 158, 197, 200 A)

export interface ExpenseDeduction {
  /** Cap and minimum written in the version, cents. */
  capCents: number
  minimumCents: number
  deductionCents: number
  netCents: number
}

/**
 * 10 % deduction for professional expenses on the pay of one person (CGI
 * 83, 3°; extended to the majority manager by CGI 62). `asOf` is the day the
 * tax is computed: each version gives the amounts of a past year of pay.
 */
export function flatRateExpenseDeduction(input: { asOf: string; payCents: number }): Dated<ExpenseDeduction> {
  const asOf = day(input.asOf)
  const texte = Cgi83.texteApplicable({ dateAppreciationIn: asOf }).texte
  const src = source('83', texte)
  if (src === null) return { applicable: false, asOf: input.asOf }
  const r = Cgi83.deductionForfaitaire({ dateAppreciationIn: asOf, revenuBrutIn: money(input.payCents, 'payCents') })
  return { ...applicable(input.asOf, texte.tag, [src]), capCents: cents(r.plafond), minimumCents: cents(r.plancher), deductionCents: cents(r.deduction), netCents: cents(r.revenuNet) }
}

/** 40 % abatement on dividends taxed at the progressive scale (CGI 158, 3, 2°). */
export function dividendAbatement(input: { asOf: string; dividendsCents: number }): Dated<{ abatementCents: number; taxableCents: number }> {
  const asOf = day(input.asOf)
  const texte = Cgi158.texteApplicable({ dateAppreciationIn: asOf }).texte
  const src = source('158', texte)
  if (src === null) return { applicable: false, asOf: input.asOf }
  const r = Cgi158.abattementDividendes({ dateAppreciationIn: asOf, dividendesIn: money(input.dividendsCents, 'dividendsCents') })
  return { ...applicable(input.asOf, texte.tag, [src]), abatementCents: cents(r.abattement), taxableCents: cents(r.montantImposable) }
}

export interface DividendAbatementEligibilityInput {
  asOf: string
  /** The distributing company is liable to the IS (or an equivalent tax, or by option). */
  distributorLiableToCorporateTax: boolean
  /** Its seat is in the European Union or a State bound to France by an administrative assistance convention. */
  seatInEuOrConventionState: boolean
  /** The income results from a regular decision of the competent bodies. */
  regularDecision: boolean
  /** One of the cases of 3° (venture-capital companies, SIIC, income not paid to the associé as such...). */
  excludedCase?: boolean
}

/**
 * Whether distributed income is eligible to the 40 % abatement (CGI 158, 3,
 * 2° and 3°): the part of a distribution to report as eligible when it is
 * split (CGI 243 bis). A company at the impôt sur le revenu distributes no
 * eligible income.
 */
export function dividendAbatementEligibility(input: DividendAbatementEligibilityInput): Dated<{ eligible: boolean }> {
  const asOf = day(input.asOf)
  const texte = Cgi158.texteApplicable({ dateAppreciationIn: asOf }).texte
  const src = source('158', texte)
  if (src === null) return { applicable: false, asOf: input.asOf }
  const r = Cgi158.eligibiliteAbattement({
    dateAppreciationIn: asOf,
    distributricePassibleIsIn: input.distributorLiableToCorporateTax,
    siegeUeOuConventionIn: input.seatInEuOrConventionState,
    decisionReguliereIn: input.regularDecision,
    casExcluIn: input.excludedCase ?? false,
  })
  return { ...applicable(input.asOf, texte.tag, [src]), eligible: r.eligible }
}

/** Rate of the deduction for professional expenses (CGI 83, 3°: 10 %) with its cap and floor, in the version in force on `asOf`. */
export function flatRateExpenseDeductionRules(input: { asOf: string }): Dated<{ ratePercent: number; capCents: number; minimumCents: number }> {
  const asOf = day(input.asOf)
  const texte = Cgi83.texteApplicable({ dateAppreciationIn: asOf }).texte
  const src = source('83', texte)
  if (src === null) return { applicable: false, asOf: input.asOf }
  const r = Cgi83.deductionForfaitaire({ dateAppreciationIn: asOf, revenuBrutIn: 0n })
  return { ...applicable(input.asOf, texte.tag, [src]), ratePercent: percentOf(r.taux), capCents: cents(r.plafond), minimumCents: cents(r.plancher) }
}

/** Rate of the abatement on dividends taxed at the progressive scale (CGI 158, 3, 2°: 40 %). */
export function dividendAbatementRate(input: { asOf: string }): Dated<{ ratePercent: number }> {
  const asOf = day(input.asOf)
  const texte = Cgi158.texteApplicable({ dateAppreciationIn: asOf }).texte
  const src = source('158', texte)
  if (src === null) return { applicable: false, asOf: input.asOf }
  const r = Cgi158.abattementDividendes({ dateAppreciationIn: asOf, dividendesIn: 0n })
  return { ...applicable(input.asOf, texte.tag, [src]), ratePercent: percentOf(r.tauxAbattement) }
}

export interface DividendFlatTax {
  /** 12,8 %. */
  rate: number
  taxCents: number
  /** The option for the progressive scale is irrevocable (until 2026-02-20). */
  scaleOptionIrrevocable: boolean
}

/** Income tax at the flat rate on dividends (CGI 200 A, 1, B, 1°): the income tax part of the flat tax. */
export function dividendFlatTax(input: { asOf: string; grossCents: number }): Dated<DividendFlatTax> {
  const asOf = day(input.asOf)
  const texte = Cgi200A.texteApplicable({ dateAppreciationIn: asOf }).texte
  const src = source('200_a', texte)
  if (src === null) return { applicable: false, asOf: input.asOf }
  const r = Cgi200A.impositionForfaitaire({ dateAppreciationIn: asOf, revenusBrutsIn: money(input.grossCents, 'grossCents') })
  return { ...applicable(input.asOf, texte.tag, [src]), rate: fraction(r.taux), taxCents: cents(r.impot), scaleOptionIrrevocable: r.optionBaremeIrrevocable }
}

/** Rate of the income tax at the flat rate on dividends (CGI 200 A, 1, B, 1°: 12,8 %), as dividendFlatTax applies it, and whether the option for the scale is irrevocable. */
export function dividendFlatTaxRate(input: { asOf: string }): Dated<{ ratePercent: number; scaleOptionIrrevocable: boolean }> {
  const asOf = day(input.asOf)
  const texte = Cgi200A.texteApplicable({ dateAppreciationIn: asOf }).texte
  const src = source('200_a', texte)
  if (src === null) return { applicable: false, asOf: input.asOf }
  const r = Cgi200A.impositionForfaitaire({ dateAppreciationIn: asOf, revenusBrutsIn: 0n })
  return { ...applicable(input.asOf, texte.tag, [src]), ratePercent: percentOf(r.taux), scaleOptionIrrevocable: r.optionBaremeIrrevocable }
}

/**
 * Prélèvement de solidarité on income from assets (CSS L136-6) or on
 * investment income, dividends included (CSS L136-7): 7,5 % of the base of
 * that CSG since 2019-01-01 (CGI 235 ter, I and III). The base is the
 * caller's; the levy is rounded to the nearest cent. Before 2019, no rule.
 */
export function solidarityLevy(input: { asOf: string; income: 'assets' | 'investment'; baseCents: number }): Dated<{ rate: number; levyCents: number }> {
  const asOf = day(input.asOf)
  const texte = Cgi235ter.texteApplicable({ dateAppreciationIn: asOf }).texte
  const src = source('235_ter', texte)
  if (src === null) return { applicable: false, asOf: input.asOf }
  const revenus = input.income === 'assets' ? Cgi235ter.Revenus.RevenusDuPatrimoine(unit) : Cgi235ter.Revenus.ProduitsDePlacement(unit)
  const r = Cgi235ter.prelevementDeSolidarite({ dateAppreciationIn: asOf, revenusIn: revenus, assietteIn: money(input.baseCents, 'baseCents') })
  return { ...applicable(input.asOf, texte.tag, [src]), rate: fraction(r.taux), levyCents: cents(r.prelevement) }
}

export interface IncomeTaxInput {
  /** The day the tax is computed: each version gives the scale of the income of the previous year. */
  asOf: string
  /** Net taxable income of the household, cents (rounded by the caller, CGI 1657). */
  taxableIncomeCents: number
  /** Parts of quotient familial (CGI 194 and 195), a multiple of 0.25. */
  parts: number
  /** Married or PACS partners taxed together. */
  jointTaxation: boolean
}

export interface IncomeTax {
  /** Tax with all the parts, before the cap, cents. */
  taxWithQuotientCents: number
  /** Tax with one part (two for joint taxation), cents. */
  taxBasePartsCents: number
  /** The cap of the quotient familial advantage applies (I, 2, first paragraph). */
  quotientCapApplied: boolean
  /** Tax before the décote, cents. */
  grossTaxCents: number
  /** Décote (I, 4, a), cents. */
  discountCents: number
  taxCents: number
  /** Rate of the last bracket reached. */
  marginalRate: number
}

/**
 * Income tax by the progressive scale: scale, general cap of the quotient
 * familial and décote (CGI 197, I, 1, 2 first paragraph and 4, a). Not
 * covered: the special caps of I, 2, the 20 % reduction of I, 4, b (2018 to
 * 2020), tax reductions and credits.
 */
export function incomeTaxByScale(input: IncomeTaxInput): Dated<IncomeTax> {
  const asOf = day(input.asOf)
  const texte = Cgi197.texteApplicable({ dateAppreciationIn: asOf }).texte
  const src = source('197', texte)
  if (src === null) return { applicable: false, asOf: input.asOf }
  const quarters = input.parts * 4
  if (!Number.isSafeInteger(quarters) || quarters < (input.jointTaxation ? 8 : 4)) {
    throw new RangeError(`parts must be a multiple of 0.25, at least ${input.jointTaxation ? 2 : 1}, got ${input.parts}`)
  }
  const r = Cgi197.impotBareme({
    dateAppreciationIn: asOf,
    revenuImposableIn: money(input.taxableIncomeCents, 'taxableIncomeCents'),
    nombrePartsIn: new R.Decimal(BigInt(quarters), 4n),
    impositionCommuneIn: input.jointTaxation,
  })
  return {
    ...applicable(input.asOf, texte.tag, [src]),
    taxWithQuotientCents: cents(r.impotAvecQuotient),
    taxBasePartsCents: cents(r.impotPartsDeBase),
    quotientCapApplied: r.plafonnementApplique,
    grossTaxCents: cents(r.impotBrut),
    discountCents: cents(r.decote),
    taxCents: cents(r.impot),
    marginalRate: fraction(r.tauxMarginal),
  }
}

// Quotient familial (CGI 194) and rounding of direct taxes (CGI 1657)

export type FamilySituation = 'single' | 'married' | 'widowed'

export interface FamilyQuotientInput {
  asOf: string
  /** single: célibataire or divorcé, and spouses taxed separately (CGI 6, 4); married: married or PACS partners taxed jointly; widowed: veuf. */
  situation: FamilySituation
  /** Children in the exclusive or main charge of the taxpayer (and the persons of CGI 196 A bis). */
  mainChildren: number
  /** Minor children in alternating residence, deemed in the equal charge of both parents. */
  alternatingChildren?: number
  /** A single or divorced taxpayer who lives alone (II). */
  livesAlone?: boolean
}

export interface FamilyQuotient {
  /** Parts of the table of I, children in alternating residence left out. */
  tableParts: number
  /** Increase for the children in alternating residence (I, a to c). */
  alternatingIncrease: number
  /** Increase of II for a single parent living alone. */
  singleParentIncrease: number
  parts: number
}

/**
 * Parts of quotient familial of a household (CGI 194, version in force since
 * 2018): one part (two when married, or widowed with a child), half a part
 * for each of the first two children and one from the third; the increases
 * for children in alternating residence (I, a, b, c) and for a single parent
 * living alone (II). Not covered: the half parts of CGI 195 and the cap of
 * the advantage (CGI 197, I, 2), see incomeTaxByScale.
 */
export function familyQuotientParts(input: FamilyQuotientInput): Dated<FamilyQuotient> {
  const asOf = day(input.asOf)
  const texte = Cgi194.texteApplicable({ dateAppreciationIn: asOf }).texte
  const src = source('194', texte)
  if (src === null) return { applicable: false, asOf: input.asOf }
  const count = (n: number, name: string): R.Integer => {
    if (!Number.isSafeInteger(n) || n < 0) throw new RangeError(`${name} must be a whole number, zero or more, got ${n}`)
    return BigInt(n)
  }
  const S = Cgi194.SituationFamille
  const situation = { single: S.Celibataire, married: S.Marie, widowed: S.Veuf }[input.situation]
  if (!situation) throw new RangeError(`situation must be single, married or widowed, got ${String(input.situation)}`)
  const r = Cgi194.quotientFamilial({
    dateAppreciationIn: asOf,
    situationIn: situation(unit),
    enfantsChargePrincipaleIn: count(input.mainChildren, 'mainChildren'),
    enfantsResidenceAlterneeIn: count(input.alternatingChildren ?? 0, 'alternatingChildren'),
    vitSeulIn: input.livesAlone ?? false,
  })
  return { ...applicable(input.asOf, texte.tag, [src]), tableParts: fraction(r.partsTableau), alternatingIncrease: fraction(r.majorationResidenceAlternee), singleParentIncrease: fraction(r.majorationParentSeul), parts: fraction(r.parts) }
}

/**
 * Rounding of the bases and amounts of direct taxes, the income tax
 * included, to the nearest euro, 0,50 counted as 1 (CGI 1657, 1). No rule
 * held before 2023.
 */
export function directTaxRounding(input: { asOf: string; amountCents: number }): Dated<{ roundedCents: number }> {
  const asOf = day(input.asOf)
  const texte = Cgi1657.texteApplicable({ dateAppreciationIn: asOf }).texte
  const src = source('1657', texte)
  if (src === null) return { applicable: false, asOf: input.asOf }
  const r = Cgi1657.arrondiCotisation({ dateAppreciationIn: asOf, montantIn: money(input.amountCents, 'amountCents') })
  return { ...applicable(input.asOf, texte.tag, [src]), roundedCents: cents(r.montantArrondi) }
}

