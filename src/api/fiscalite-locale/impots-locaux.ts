/**
 * Impôts locaux des entreprises (CFE, CVAE, plafonnement de la CET) et taxes
 * annuelles sur les véhicules de tourisme affectés à des fins économiques,
 * and the rounding to the euro of the sums due (CGI art. 1724, CIBS art. L171-3).
 *
 * Yearly rules take the year of imposition: the version of the law is the
 * one in force on 1 January of that year. Rules whose version changes within
 * a year take a day (asOf).
 */

import * as R from '@kledg/catala-runtime'
import { art, cents, count, day, iso, money, type Dated, type LawSource } from '../commun/common.js'
import { percentOf } from '../commun/decimals.js'
import * as BareRental from '../../generated/Cgi_1447.js'
import * as Base from '../../generated/Cgi_1467.js'
import * as CfeDecl from '../../generated/Cgi_1477.js'
import * as CfeYear from '../../generated/Cgi_1478.js'
import * as Liability from '../../generated/Cgi_1586_ter.js'
import * as Rate from '../../generated/Cgi_1586_quater.js'
import * as FullYear from '../../generated/Cgi_1586_quinquies.js'
import * as VaCap from '../../generated/Cgi_1586_sexies.js'
import * as CvaeMin from '../../generated/Cgi_1586_septies.js'
import * as VaDecl from '../../generated/Cgi_1586_octies.js'
import * as ChamberTax from '../../generated/Cgi_1600.js'
import * as Cap from '../../generated/Cgi_1647_b_sexies.js'
import * as Minimum from '../../generated/Cgi_1647_d.js'
import * as CfeInst from '../../generated/Cgi_1679_quinquies.js'
import * as CfeSurcharge from '../../generated/Cgi_1731_b.js'
import * as DueDay from '../../generated/Cgian4_199_0.js'
import * as CvaeInst from '../../generated/Cgi_1679_septies.js'
import * as VehAmount from '../../generated/Cibs_l421_107.js'
import * as Cvae2025 from '../../generated/Loi_2025_127_62.js'
import * as VehWeighted from '../../generated/Cibs_l421_108.js'
import * as VehPeriod from '../../generated/Cibs_d421_48.js'
import * as VehDue from '../../generated/Cibs_a421_49.js'
import * as FilingPeriod from '../../generated/Cibs_d161_27.js'
import * as Rounding from '../../generated/Cgi_1724.js'
import * as CibsRounding from '../../generated/Cibs_l171_3.js'
import * as Wltp from '../../generated/Cibs_l421_120.js'
import * as Nedc from '../../generated/Cibs_l421_121.js'
import * as Power from '../../generated/Cibs_l421_122.js'
import * as E85 from '../../generated/Cibs_l421_125.js'
import * as Pollutants from '../../generated/Cibs_l421_135.js'
import * as Ex123 from '../../generated/Cibs_l421_123.js'
import * as Ex124 from '../../generated/Cibs_l421_124.js'
import * as Ex126 from '../../generated/Cibs_l421_126.js'
import * as Ex127 from '../../generated/Cibs_l421_127.js'
import * as Ex128 from '../../generated/Cibs_l421_128.js'
import * as Ex129 from '../../generated/Cibs_l421_129.js'
import * as Ex130 from '../../generated/Cibs_l421_130.js'
import * as Ex131 from '../../generated/Cibs_l421_131.js'
import * as Ex132 from '../../generated/Cibs_l421_132.js'
import * as Ex136 from '../../generated/Cibs_l421_136.js'
import * as Ex138 from '../../generated/Cibs_l421_138.js'
import * as Ex139 from '../../generated/Cibs_l421_139.js'
import * as Ex140 from '../../generated/Cibs_l421_140.js'
import * as Ex141 from '../../generated/Cibs_l421_141.js'
import * as Ex142 from '../../generated/Cibs_l421_142.js'
import * as Ex143 from '../../generated/Cibs_l421_143.js'
import * as Ex144 from '../../generated/Cibs_l421_144.js'
import * as Mileage from '../../generated/Cibs_l421_110.js'
import * as Minoration from '../../generated/Cibs_l421_111.js'
import * as Fleet from '../../generated/Cibs_l421_94.js'

const firstOfYear = (year: number): string => {
  if (!Number.isSafeInteger(year) || year < 1 || year > 9999) throw new RangeError(`year must be a calendar year, got ${year}`)
  return `${String(year).padStart(4, '0')}-01-01`
}
const number = (d: R.Decimal): number => Number(d.num) / Number(d.den)
const decimal = (x: number, name: string): R.Decimal => {
  if (!Number.isFinite(x) || x < 0) throw new RangeError(`${name} must be a number at least 0, got ${x}`)
  return R.Decimal.of(String(x))
}
const whole = (n: number, name: string): R.Integer => {
  if (!Number.isSafeInteger(n) || n < 0) throw new RangeError(`${name} must be a whole number at least 0, got ${n}`)
  return BigInt(n)
}
/** The LEGIARTI id of the version a Texte constructor names. */
const idOf = (ids: Readonly<Record<string, string>>, tag: string): string => {
  const id = ids[tag]
  if (id === undefined) throw new Error(`No LEGIARTI id for the version ${tag}`)
  return id
}

// CVAE: who is subject to it (CGI art. 1586 ter)

const IDS_1586_TER = {
  Cgi1586ter2014_01_01: 'LEGIARTI000028429161',
  Cgi1586ter2015_01_01: 'LEGIARTI000030023368',
  Cgi1586ter2017_01_01: 'LEGIARTI000033809254',
  Cgi1586ter2019_01_01: 'LEGIARTI000036363846',
  Cgi1586ter2020_12_31: 'LEGIARTI000042907997',
  Cgi1586ter2023_01_01: 'LEGIARTI000046875592',
  Cgi1586ter2024_01_01: 'LEGIARTI000048847020',
  Cgi1586ter2027_01_01: 'LEGIARTI000053188762',
}

/** Whether a turnover puts the company under the CVAE (above 152 500 €), and the rate of the value added the article sets (1,5 % until 2020, 0,75 % in 2021 and 2022, none since: 0). No rule from 2030, the CVAE is abolished. */
export function cvaeLiability(input: { year: number; turnoverCents: number }): Dated<{ thresholdCents: number; liable: boolean; rateSetByArticle: boolean; ratePercent: number }> {
  const asOf = firstOfYear(input.year)
  const { texte } = Liability.texteApplicable({ dateAppreciationIn: day(asOf) })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
  const r = Liability.assujettissement({ dateAppreciationIn: day(asOf), chiffreAffairesIn: money(input.turnoverCents, 'turnoverCents') })
  return { applicable: true, asOf, version: texte.tag, sources: [art('CGI, art. 1586 ter', idOf(IDS_1586_TER, texte.tag))], thresholdCents: cents(r.seuil), liable: r.soumise, rateSetByArticle: r.tauxFixeParLArticle, ratePercent: number(r.taux) }
}

/** Turnover above which a company is subject to the CVAE (CGI art. 1586 ter, I: 152 500 €) and the last year of the CVAE (2029: the article is repealed on 1 January 2030, loi n° 2023-1322, art. 79, as amended by loi n° 2025-127, art. 62), as cvaeLiability applies them; no rule from 2030. */
export function cvaeLiabilityRules(input: { year: number }): Dated<{ liableAboveTurnoverCents: number; lastYear: number }> {
  const asOf = firstOfYear(input.year)
  const { texte } = Liability.texteApplicable({ dateAppreciationIn: day(asOf) })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
  const r = Liability.assujettissement({ dateAppreciationIn: day(asOf), chiffreAffairesIn: 0n })
  return {
    applicable: true,
    asOf,
    version: texte.tag,
    sources: [art('CGI, art. 1586 ter', idOf(IDS_1586_TER, texte.tag)), art('Loi n° 2025-127 du 14 février 2025, art. 62', 'LEGIARTI000051173263')],
    liableAboveTurnoverCents: cents(r.seuil),
    lastYear: Number(r.derniereAnnee),
  }
}

// CVAE: rate and amount (CGI art. 1586 quater)

const IDS_1586_QUATER = {
  Cgi1586quater2011_01_01: 'LEGIARTI000023380918',
  Cgi1586quater2015_01_01: 'LEGIARTI000029355602',
  Cgi1586quater2018_01_01: 'LEGIARTI000036426633',
  Cgi1586quater2019_01_01: 'LEGIARTI000033805504',
  Cgi1586quater2020_12_31: 'LEGIARTI000042908009',
  Cgi1586quater2023_01_01: 'LEGIARTI000046875482',
  Cgi1586quater2024_01_01: 'LEGIARTI000048847002',
  Cgi1586quater2025_01_01: 'LEGIARTI000048860922',
  Cgi1586quater2026_01_01: 'LEGIARTI000048860944',
  Cgi1586quater2028_01_01: 'LEGIARTI000051242682',
  Cgi1586quater2029_01_01: 'LEGIARTI000051249022',
}
const quaterSource = (tag: string) => [art('CGI, art. 1586 quater', idOf(IDS_1586_QUATER, tag))]

/**
 * The rate of CVAE of a turnover (already brought to a full year), in percent rounded to the hundredth, and the dégrèvement under 2 000 000 € of turnover.
 * `zeroRateBelowCents`: the turnover under which the rate is nil (I, a, 500 000 €); above it the rate of I, b, rounded to the hundredth, may still be 0.
 * The last version has no end in LEGI: ask cvaeLiability whether the CVAE still exists.
 */
export function cvaeRate(input: { year: number; turnoverCents: number }): Dated<{ ratePercent: number; reliefCents: number; zeroRateBelowCents: number }> {
  const asOf = firstOfYear(input.year)
  const { texte } = Rate.texteApplicable({ dateAppreciationIn: day(asOf) })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
  const r = Rate.tauxCvae({ dateAppreciationIn: day(asOf), chiffreAffairesIn: money(input.turnoverCents, 'turnoverCents') })
  return { applicable: true, asOf, version: texte.tag, sources: quaterSource(texte.tag), ratePercent: number(r.taux), reliefCents: cents(r.degrevement), zeroRateBelowCents: cents(r.seuilTauxNul) }
}

// CVAE: minimum (to 2023), then franchise (from 2024) (CGI art. 1586 septies)

const IDS_1586_SEPTIES = {
  Cgi1586septies2010_01_01: 'LEGIARTI000021641654',
  Cgi1586septies2020_12_31: 'LEGIARTI000042908052',
  Cgi1586septies2023_01_01: 'LEGIARTI000046875474',
  Cgi1586septies2024_01_01: 'LEGIARTI000048846991',
}

export interface CvaeDue {
  /** Minimum of the year when the turnover exceeds 500 000 € (250 € to 2020, 125 € in 2021 and 2022, 63 € in 2023), else 0. */
  minimumCents: number
  minimumApplied: boolean
  /** From 2024: a CVAE of 63 € or less is not due. */
  franchise: boolean
  dueCents: number
}

/** The CVAE due after art. 1586 septies, from the CVAE of art. 1586 quater (dégrèvement included): raised to the minimum until 2023 when the turnover exceeds 500 000 € and the value added is not wholly exempt (`wholeValueAddedExempt`, reading of the notice of the 1329-DEF, cadre I1), nothing due from 2024 when it does not exceed 63 €. No rule before 2010 nor from 2030. To the cent: the rounding to the euro of art. 1724 is left to the caller. */
export function cvaeDue(input: { year: number; turnoverCents: number; cvaeCents: number; wholeValueAddedExempt?: boolean }): Dated<CvaeDue> {
  const asOf = firstOfYear(input.year)
  const { texte } = CvaeMin.texteApplicable({ dateAppreciationIn: day(asOf) })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
  const r = CvaeMin.cotisationDue({ dateAppreciationIn: day(asOf), chiffreAffairesIn: money(input.turnoverCents, 'turnoverCents'), cotisationIn: money(input.cvaeCents, 'cvaeCents'), valeurAjouteeIntegralementExonereeIn: input.wholeValueAddedExempt ?? false })
  return { applicable: true, asOf, version: texte.tag, sources: [art('CGI, art. 1586 septies', idOf(IDS_1586_SEPTIES, texte.tag))], minimumCents: cents(r.montantMinimum), minimumApplied: r.minimumApplique, franchise: r.franchise, dueCents: cents(r.cotisationDue) }
}

// Taxe additionnelle à la CVAE, for the chambers of commerce (CGI art. 1600, III)

const IDS_1600 = {
  Cgi1600_2014_01_01: 'LEGIARTI000028419613',
  Cgi1600_2014_05_30: 'LEGIARTI000029042655',
  Cgi1600_2015_01_01: 'LEGIARTI000030022843',
  Cgi1600_2015_05_17: 'LEGIARTI000030610635',
  Cgi1600_2016_01_01: 'LEGIARTI000031781610',
  Cgi1600_2016_03_16: 'LEGIARTI000032207147',
  Cgi1600_2017_01_01: 'LEGIARTI000033816435',
  Cgi1600_2018_01_01: 'LEGIARTI000036447495',
  Cgi1600_2019_01_01: 'LEGIARTI000037989925',
  Cgi1600_2020_01_01: 'LEGIARTI000041468876',
  Cgi1600_2020_12_31: 'LEGIARTI000042908122',
  Cgi1600_2023_01_01: 'LEGIARTI000046898530',
  Cgi1600_2024_01_01: 'LEGIARTI000048846993',
  Cgi1600_2025_01_01: 'LEGIARTI000048861233',
  Cgi1600_2025_02_16: 'LEGIARTI000051217786',
  Cgi1600_2026_01_01: 'LEGIARTI000048861263',
  Cgi1600_2026_02_21: 'LEGIARTI000053578862',
  Cgi1600_2026_03_01: 'LEGIARTI000053562172',
  Cgi1600_2027_01_01: 'LEGIARTI000055235535',
  Cgi1600_2028_01_01: 'LEGIARTI000055235690',
  Cgi1600_2029_01_01: 'LEGIARTI000051249045',
  Cgi1600_2030_01_01: 'LEGIARTI000051248679',
}

export interface CvaeChamberTax {
  /** False from 2015 to 2019: the text defines the national rate by a formula on amounts it does not give, and no text of LEGI publishes it. */
  rateSetByLaw: boolean
  /** Percent (9.23 is 9,23 %); null when the text does not give it. */
  ratePercent: number | null
  /** Rate times the CVAE, to the cent; null when the rate is not given. */
  taxCents: number | null
}

/** Taxe additionnelle à la CVAE (taxe pour frais de chambres, CGI art. 1600, III, 1): a rate of the CVAE of art. 1586 quater (dégrèvement included, before the minimum or franchise of art. 1586 septies). 5,59 % for 2014, 1,73 % for 2020, 3,46 % for 2021 and 2022, 6,92 % for 2023, 9,23 % for 2024, 13,84 % for 2025, 9,23 % for 2026 and 2027, 13,84 % for 2028, 27,68 % for 2029. No rule before 2014 nor from 2030 (III repealed). The exemptions of I are left to the caller. */
export function cvaeChamberTax(input: { year: number; cvaeCents: number }): Dated<CvaeChamberTax> {
  const asOf = firstOfYear(input.year)
  const { texte } = ChamberTax.texteApplicable({ dateAppreciationIn: day(asOf) })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
  const r = ChamberTax.taxeAdditionnelleCvae({ dateAppreciationIn: day(asOf), cotisationIn: money(input.cvaeCents, 'cvaeCents') })
  if (!r.taxeExiste) return { applicable: false, asOf }
  return {
    applicable: true, asOf, version: texte.tag, sources: [art('CGI, art. 1600, III', idOf(IDS_1600, texte.tag))],
    rateSetByLaw: r.tauxFixe, ratePercent: r.tauxFixe ? number(r.taux) : null, taxCents: r.tauxFixe ? cents(r.taxe) : null,
  }
}

export interface Cvae {
  ratePercent: number
  beforeReliefCents: number
  reliefCents: number
  /** CVAE of art. 1586 quater: rate times value added, less the dégrèvement, never below 0. */
  cvaeCents: number
  /** CVAE due after the minimum or the franchise of art. 1586 septies (cvaeDue); cvaeCents when that article does not apply. */
  dueCents: number
  minimumCents: number
  franchise: boolean
  /** Taxe additionnelle of art. 1600 on cvaeCents (cvaeChamberTax); null when no rule or no rate is given for the year. */
  chamberTaxRatePercent: number | null
  chamberTaxCents: number | null
}

/** The CVAE of a value added (art. 1586 quater: rate times value added, less the dégrèvement, never below 0), then the CVAE due after art. 1586 septies and the taxe additionnelle of art. 1600. The version is that of art. 1586 quater; the sources list each article that applied. */
export function cvae(input: { year: number; turnoverCents: number; valueAddedCents: number }): Dated<Cvae> {
  const asOf = firstOfYear(input.year)
  const { texte } = Rate.texteApplicable({ dateAppreciationIn: day(asOf) })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
  const r = Rate.cotisationCvae({ dateAppreciationIn: day(asOf), chiffreAffairesIn: money(input.turnoverCents, 'turnoverCents'), valeurAjouteeIn: money(input.valueAddedCents, 'valueAddedCents') })
  const cvaeCents = cents(r.cotisation)
  const due = cvaeDue({ year: input.year, turnoverCents: input.turnoverCents, cvaeCents })
  const tax = cvaeChamberTax({ year: input.year, cvaeCents })
  return {
    applicable: true, asOf, version: texte.tag,
    sources: [...quaterSource(texte.tag), ...(due.applicable ? due.sources : []), ...(tax.applicable ? tax.sources : [])],
    ratePercent: number(r.taux), beforeReliefCents: cents(r.cotisationAvantDegrevement), reliefCents: cents(r.degrevement), cvaeCents,
    dueCents: due.applicable ? due.dueCents : cvaeCents, minimumCents: due.applicable ? due.minimumCents : 0, franchise: due.applicable && due.franchise,
    chamberTaxRatePercent: tax.applicable ? tax.ratePercent : null, chamberTaxCents: tax.applicable ? tax.taxCents : null,
  }
}

// CVAE: turnover of a period that is not twelve months (CGI art. 1586 quinquies)

const IDS_1586_QUINQUIES = { Cgi1586quinquies2010_05_01: 'LEGIARTI000022202122', Cgi1586quinquies2010_12_31: 'LEGIARTI000023380915' }

/** The turnover brought to a full year, x 12 / months, when the period of reference is not twelve months. */
export function cvaeFullYearTurnover(input: { year: number; turnoverCents: number; months: number }): Dated<{ corrected: boolean; fullYearTurnoverCents: number }> {
  const asOf = firstOfYear(input.year)
  const { texte } = FullYear.texteApplicable({ dateAppreciationIn: day(asOf) })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
  const r = FullYear.chiffreAffairesAnneePleine({ dateAppreciationIn: day(asOf), chiffreAffairesIn: money(input.turnoverCents, 'turnoverCents'), dureeMoisIn: count(input.months, 'months') })
  return { applicable: true, asOf, version: texte.tag, sources: [art('CGI, art. 1586 quinquies', idOf(IDS_1586_QUINQUIES, texte.tag))], corrected: r.corrige, fullYearTurnoverCents: cents(r.chiffreAffairesAnneePleine) }
}

// CVAE: cap of the value added (CGI art. 1586 sexies, I, 7)

const IDS_1586_SEXIES = {
  Cgi1586sexies2014_01_01: 'LEGIARTI000027653769',
  Cgi1586sexies2017_04_08: 'LEGIARTI000034387946',
  Cgi1586sexies2018_01_01: 'LEGIARTI000036426761',
  Cgi1586sexies2020_12_31: 'LEGIARTI000042908014',
  Cgi1586sexies2022_01_01: 'LEGIARTI000043048297',
  Cgi1586sexies2029_01_01: 'LEGIARTI000054591243',
}

/** The value added kept: at most 80 % of the turnover up to 7 600 000 €, 85 % above. A negative value added is returned unchanged. */
export function cvaeValueAddedCap(input: { year: number; turnoverCents: number; valueAddedCents: number }): Dated<{ capPercent: number; capCents: number; capped: boolean; valueAddedCents: number }> {
  const asOf = firstOfYear(input.year)
  const { texte } = VaCap.texteApplicable({ dateAppreciationIn: day(asOf) })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
  const r = VaCap.plafondValeurAjoutee({ dateAppreciationIn: day(asOf), chiffreAffairesIn: money(input.turnoverCents, 'turnoverCents'), valeurAjouteeIn: money(input.valueAddedCents, 'valueAddedCents') })
  return { applicable: true, asOf, version: texte.tag, sources: [art('CGI, art. 1586 sexies, I, 7', idOf(IDS_1586_SEXIES, texte.tag))], capPercent: Number(r.pourcentage.num * 100n) / Number(r.pourcentage.den), capCents: cents(r.plafond), capped: r.plafonnee, valueAddedCents: cents(r.valeurAjouteeRetenue) }
}

// CVAE: turnover and value added of the general case (CGI art. 1586 sexies, I, 1, 4 and 7)

/** The items of CGI art. 1586 sexies, I, 1 and 4, in cents; all positive except stockChangeCents (positive: increase, added; negative: decrease, deducted). Which accounts go where is the caller's. */
export interface CvaeValueAddedInput {
  year: number
  /** I, 1: sales of goods, services and merchandise. */
  salesCents: number
  royaltiesCents?: number
  /** Gains on disposals of fixed assets from the normal and current activity. */
  ordinaryDisposalGainsCents?: number
  /** Re-invoiced costs booked on the transfer-of-charges account. */
  reinvoicedCostsCents?: number
  /** I, 4, a: other current operating income (not in turnover, joint-operation shares excluded). */
  otherOperatingIncomeCents?: number
  /** Capitalised production, up to the deductible charges that made it. */
  capitalisedProductionCents?: number
  operatingGrantsCents?: number
  stockChangeCents?: number
  /** Transfers of deductible charges not in turnover. */
  chargeTransfersCents?: number
  /** Recoveries on written-off receivables from operations. */
  recoveredBadDebtsCents?: number
  /** I, 4, b: purchases with ancillary costs, net of rebates obtained. */
  purchasesCents?: number
  /** External services net of rebates, rents and royalties of more than six months (or leasing) excluded. */
  externalServicesCents?: number
  /** Turnover taxes and similar, indirect contributions, TICPE. */
  turnoverTaxesCents?: number
  otherOperatingChargesCents?: number
  /** Depreciation of tangible assets let for more than six months, leased or under location-gérance. */
  leasedAssetsDepreciationCents?: number
  /** Losses on disposals of fixed assets from the normal and current activity. */
  ordinaryDisposalLossesCents?: number
}

/**
 * Turnover (I, 1) and value added (I, 4) of the general case of CVAE, with
 * the cap of I, 7 (80 % of turnover up to 7 600 000 €, 85 % above).
 */
export function cvaeValueAdded(input: CvaeValueAddedInput): Dated<{ turnoverCents: number; valueAddedCents: number; capped: boolean; valueAddedKeptCents: number }> {
  const asOf = firstOfYear(input.year)
  const { texte } = VaCap.texteApplicable({ dateAppreciationIn: day(asOf) })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
  const m = (c: number | undefined, name: string) => money(c ?? 0, name)
  const r = VaCap.valeurAjouteeGenerale({
    dateAppreciationIn: day(asOf),
    ventesIn: m(input.salesCents, 'salesCents'),
    redevancesIn: m(input.royaltiesCents, 'royaltiesCents'),
    plusValuesCourantesIn: m(input.ordinaryDisposalGainsCents, 'ordinaryDisposalGainsCents'),
    refacturationsDeFraisIn: m(input.reinvoicedCostsCents, 'reinvoicedCostsCents'),
    autresProduitsDeGestionCouranteIn: m(input.otherOperatingIncomeCents, 'otherOperatingIncomeCents'),
    productionImmobiliseeRetenueIn: m(input.capitalisedProductionCents, 'capitalisedProductionCents'),
    subventionsDExploitationIn: m(input.operatingGrantsCents, 'operatingGrantsCents'),
    variationDesStocksIn: m(input.stockChangeCents, 'stockChangeCents'),
    transfertsDeChargesDeductiblesIn: m(input.chargeTransfersCents, 'chargeTransfersCents'),
    rentreesSurCreancesAmortiesIn: m(input.recoveredBadDebtsCents, 'recoveredBadDebtsCents'),
    achatsNetsIn: m(input.purchasesCents, 'purchasesCents'),
    servicesExterieursRetenusIn: m(input.externalServicesCents, 'externalServicesCents'),
    taxesSurLeChiffreDAffairesEtAssimileesIn: m(input.turnoverTaxesCents, 'turnoverTaxesCents'),
    autresChargesDeGestionCouranteIn: m(input.otherOperatingChargesCents, 'otherOperatingChargesCents'),
    dotationsBiensDonnesEnLocationIn: m(input.leasedAssetsDepreciationCents, 'leasedAssetsDepreciationCents'),
    moinsValuesCourantesIn: m(input.ordinaryDisposalLossesCents, 'ordinaryDisposalLossesCents'),
  })
  return { applicable: true, asOf, version: texte.tag, sources: [art('CGI, art. 1586 sexies, I', idOf(IDS_1586_SEXIES, texte.tag))], turnoverCents: cents(r.chiffreAffaires), valueAddedCents: cents(r.valeurAjoutee), capped: r.plafonnee, valueAddedKeptCents: cents(r.valeurAjouteeRetenue) }
}

// CVAE: declaration (CGI art. 1586 octies)

const IDS_1586_OCTIES = {
  Cgi1586octies2014_01_01: 'LEGIARTI000028419463',
  Cgi1586octies2014_07_01: 'LEGIARTI000028724350',
  Cgi1586octies2017_01_01: 'LEGIARTI000033816165',
  Cgi1586octies2018_01_01: 'LEGIARTI000036426607',
  Cgi1586octies2021_01_01: 'LEGIARTI000042909509',
}

/** Day the declaration of value added and of employees (1330-CVAE) of a year is due: the second working day after 1 May of the next year. `workingDayRank`: the rank of that working day in May (2). */
export function cvaeDeclarationDue(input: { year: number }): Dated<{ dueOn: string; workingDayRank: number }> {
  const asOf = firstOfYear(input.year)
  const { texte } = VaDecl.texteApplicable({ dateAppreciationIn: day(asOf) })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
  const r = VaDecl.declarationValeurAjoutee({ dateAppreciationIn: day(asOf) })
  return { applicable: true, asOf, version: texte.tag, sources: [art('CGI, art. 1586 octies, II, 1', idOf(IDS_1586_OCTIES, texte.tag))], dueOn: iso(r.dateLimite), workingDayRank: Number(r.rangJourOuvre) }
}

/** Day the declaration is due after a transfer, a cessation or the opening of insolvency proceedings on `asOf`: 60 days later. */
export function cvaeEventDeclarationDue(input: { asOf: string }): Dated<{ dueOn: string }> {
  const asOf = day(input.asOf)
  const { texte } = VaDecl.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = VaDecl.delaiEvenement({ dateAppreciationIn: asOf })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CGI, art. 1586 octies, II, 2', idOf(IDS_1586_OCTIES, texte.tag))], dueOn: iso(r.dateLimite) }
}

// CVAE: instalments (CGI art. 1679 septies)

const IDS_1679_SEPTIES = {
  Cgi1679septies2014_01_01: 'LEGIARTI000028447935',
  Cgi1679septies2017_01_01: 'LEGIARTI000033812726',
  Cgi1679septies2019_01_01: 'LEGIARTI000037992829',
  Cgi1679septies2021_01_01: 'LEGIARTI000042908204',
}

export interface CvaeInstalments {
  /** 3 000 € until 2020, 1 500 € since 2021. */
  thresholdCents: number
  /** The CVAE of the year before exceeds the threshold. */
  due: boolean
  /** Each of the two instalments: 50 % of the CVAE of reference (0 when none is due). */
  instalmentCents: number
  firstDueOn: string
  secondDueOn: string
  /** Declaration of liquidation (1329-DEF): second working day after 1 May of the next year. */
  settlementDueOn: string
  /** Rank of the working day of May the 1329-DEF is due on (2). */
  settlementWorkingDayRank: number
}

/** The two instalments of CVAE of a year (15 June and 15 September): due when the CVAE of the year before exceeds the threshold, each 50 % of the CVAE computed on the last value added declared (`referenceCvaeCents`). */
export function cvaeInstalments(input: { year: number; previousYearCvaeCents: number; referenceCvaeCents: number }): Dated<CvaeInstalments> {
  const asOf = firstOfYear(input.year)
  const { texte } = CvaeInst.texteApplicable({ dateAppreciationIn: day(asOf) })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
  const r = CvaeInst.acomptesCvae({ dateAppreciationIn: day(asOf), cotisationAnneePrecedenteIn: money(input.previousYearCvaeCents, 'previousYearCvaeCents'), cotisationDeReferenceIn: money(input.referenceCvaeCents, 'referenceCvaeCents') })
  return {
    applicable: true,
    asOf,
    version: texte.tag,
    sources: [art('CGI, art. 1679 septies', idOf(IDS_1679_SEPTIES, texte.tag))],
    thresholdCents: cents(r.seuil),
    due: r.acomptesDus,
    instalmentCents: cents(r.montantAcompte),
    firstDueOn: iso(r.datePremierAcompte),
    secondDueOn: iso(r.dateSecondAcompte),
    settlementDueOn: iso(r.dateLiquidation),
    settlementWorkingDayRank: Number(r.rangJourOuvre),
  }
}

export interface CvaeInstalmentRules {
  /** CVAE of the year before above which the instalments are due (3 000 € until 2020, 1 500 € since 2021). */
  thresholdCents: number
  /** Share of the CVAE of reference of each instalment (50). */
  sharePercent: number
  /** 15 June and 15 September of the year. */
  firstDueOn: string
  secondDueOn: string
  /** Declaration of liquidation: second working day after 1 May of the next year. */
  settlementDueOn: string
}

/** Threshold, share and days of the instalments of CVAE of `year` (CGI art. 1679 septies), as cvaeInstalments applies them whatever the CVAE. */
export function cvaeInstalmentRules(input: { year: number }): Dated<CvaeInstalmentRules> {
  const asOf = firstOfYear(input.year)
  const { texte } = CvaeInst.texteApplicable({ dateAppreciationIn: day(asOf) })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
  const r = CvaeInst.acomptesCvae({ dateAppreciationIn: day(asOf), cotisationAnneePrecedenteIn: 0n, cotisationDeReferenceIn: 0n })
  return {
    applicable: true,
    asOf,
    version: texte.tag,
    sources: [art('CGI, art. 1679 septies', idOf(IDS_1679_SEPTIES, texte.tag))],
    thresholdCents: cents(r.seuil),
    sharePercent: percentOf(r.fractionAcompte),
    firstDueOn: iso(r.datePremierAcompte),
    secondDueOn: iso(r.dateSecondAcompte),
    settlementDueOn: iso(r.dateLiquidation),
  }
}

export interface CvaeSecondInstalmentAdjustment {
  due: boolean
  /** 50 % of the CVAE computed on the value added of the return due on the day of the second instalment: what the first instalment should have been, and the second before adjustment. */
  correctedInstalmentCents: number
  /** Box J (increase) or K (decrease) of the 1329-AC: the corrected instalment less the first paid, or the reverse. */
  increaseCents: number
  decreaseCents: number
  /** The second instalment: corrected + increase − decrease, never below 0. */
  secondInstalmentCents: number
}

/**
 * The second instalment of CVAE of `year` adjusted (CGI art. 1679 septies, fourth paragraph, last sentence) so that the
 * first one matches the value added of the return due on the day of the second (`secondReferenceCvaeCents`: the CVAE of
 * the year computed on that value added); `firstInstalmentPaidCents`: the first instalment paid. To the cent: the
 * rounding to the euro of the 1329-AC is the form's (cvaeInstalment1329Ac, boxes J and K).
 */
export function cvaeSecondInstalmentAdjustment(input: { year: number; previousYearCvaeCents: number; secondReferenceCvaeCents: number; firstInstalmentPaidCents: number }): Dated<CvaeSecondInstalmentAdjustment> {
  const asOf = firstOfYear(input.year)
  const { texte } = CvaeInst.texteApplicable({ dateAppreciationIn: day(asOf) })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
  const r = CvaeInst.ajustementSecondAcompte({
    dateAppreciationIn: day(asOf),
    cotisationAnneePrecedenteIn: money(input.previousYearCvaeCents, 'previousYearCvaeCents'),
    cotisationDeReferenceSecondAcompteIn: money(input.secondReferenceCvaeCents, 'secondReferenceCvaeCents'),
    premierAcompteVerseIn: money(input.firstInstalmentPaidCents, 'firstInstalmentPaidCents'),
  })
  return {
    applicable: true, asOf, version: texte.tag, sources: [art('CGI, art. 1679 septies', idOf(IDS_1679_SEPTIES, texte.tag))],
    due: r.acomptesDus, correctedInstalmentCents: cents(r.acompteCorrige), increaseCents: cents(r.augmentation), decreaseCents: cents(r.diminution), secondInstalmentCents: cents(r.secondAcompte),
  }
}

// Plafonnement of the CET by the value added (CGI art. 1647 B sexies)

const IDS_1647_B_SEXIES = {
  Cgi1647bsexies2011_07_31: 'LEGIARTI000024430111',
  Cgi1647bsexies2014_03_27: 'LEGIARTI000028810594',
  Cgi1647bsexies2015_01_01: 'LEGIARTI000029479878',
  Cgi1647bsexies2018_01_01: 'LEGIARTI000033849303',
  Cgi1647bsexies2018_06_23: 'LEGIARTI000037100481',
  Cgi1647bsexies2020_12_31: 'LEGIARTI000042908174',
  Cgi1647bsexies2023_01_01: 'LEGIARTI000046928442',
  Cgi1647bsexies2024_01_01: 'LEGIARTI000048847070',
  Cgi1647bsexies2025_01_01: 'LEGIARTI000048860242',
  Cgi1647bsexies2026_01_01: 'LEGIARTI000048860555',
  Cgi1647bsexies2028_01_01: 'LEGIARTI000051248428',
  Cgi1647bsexies2029_01_01: 'LEGIARTI000051248495',
  Cgi1647bsexies2030_01_01: 'LEGIARTI000048860644',
}

export interface CetCapInput {
  year: number
  valueAddedCents: number
  /** CFE of the year, before the plafonnement. */
  cfeCents: number
  cvaeCents: number
  /** Cotisation minimum of CFE (art. 1647 D), below which the dégrèvement cannot bring the contribution. */
  minimumCfeCents: number
}

/** The dégrèvement of the plafonnement: the CFE and the CVAE above a rate of the value added (3 % until 2020, 2 % in 2021 and 2022, 1,625 % in 2023, 1,531 % in 2024, 2026 and 2027, 1,438 % in 2025 and 2028, 1,344 % in 2029, 1,25 % from 2030), taken on the CFE and not below the cotisation minimum. contributionCents is what the cap is compared with: CFE and CVAE, the CFE alone from 2030. */
export function cetCap(input: CetCapInput): Dated<{ ratePercent: number; capCents: number; contributionCents: number; reliefCents: number }> {
  const asOf = firstOfYear(input.year)
  const { texte } = Cap.texteApplicable({ dateAppreciationIn: day(asOf) })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
  const r = Cap.plafonnement({
    dateAppreciationIn: day(asOf),
    valeurAjouteeIn: money(input.valueAddedCents, 'valueAddedCents'),
    cotisationFonciereIn: money(input.cfeCents, 'cfeCents'),
    cotisationValeurAjouteeIn: money(input.cvaeCents, 'cvaeCents'),
    cotisationMinimumIn: money(input.minimumCfeCents, 'minimumCfeCents'),
  })
  return { applicable: true, asOf, version: texte.tag, sources: [art('CGI, art. 1647 B sexies', idOf(IDS_1647_B_SEXIES, texte.tag))], ratePercent: number(r.taux), capCents: cents(r.plafond), contributionCents: cents(r.contributionPlafonnee), reliefCents: cents(r.degrevement) }
}

/** The value added of a company under a micro regime, for the plafonnement: 80 % of the receipts less the purchases. */
export function cetCapMicroValueAdded(input: { year: number; receiptsCents: number; purchasesCents: number }): Dated<{ valueAddedCents: number }> {
  const asOf = firstOfYear(input.year)
  const { texte } = Cap.texteApplicable({ dateAppreciationIn: day(asOf) })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
  const r = Cap.valeurAjouteeMicro({ dateAppreciationIn: day(asOf), recettesIn: money(input.receiptsCents, 'receiptsCents'), achatsIn: money(input.purchasesCents, 'purchasesCents') })
  return { applicable: true, asOf, version: texte.tag, sources: [art('CGI, art. 1647 B sexies, I', idOf(IDS_1647_B_SEXIES, texte.tag))], valueAddedCents: cents(r.valeurAjoutee) }
}

// CFE: who owes it when renting out bare premises (CGI art. 1447, I)

const IDS_1447 = { Cgi1447_2011_01_01: 'LEGIARTI000023380872', Cgi1447_2026_02_21: 'LEGIARTI000053544997', Cgi1447_2030_01_01: 'LEGIARTI000046875608' }

/** Whether renting out bare premises is an activity under the CFE: not for housing, and receipts brought to twelve months of 100 000 € at least. */
export function cfeBareRental(input: { year: number; residential: boolean; receiptsCents: number; months: number }): Dated<{ thresholdCents: number; receiptsTwelveMonthsCents: number; due: boolean }> {
  const asOf = firstOfYear(input.year)
  const { texte } = BareRental.texteApplicable({ dateAppreciationIn: day(asOf) })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
  const r = BareRental.locationImmeublesNus({ dateAppreciationIn: day(asOf), usageHabitationIn: input.residential, recettesIn: money(input.receiptsCents, 'receiptsCents'), dureeMoisIn: count(input.months, 'months') })
  return { applicable: true, asOf, version: texte.tag, sources: [art('CGI, art. 1447, I', idOf(IDS_1447, texte.tag))], thresholdCents: cents(r.seuil), receiptsTwelveMonthsCents: cents(r.recettesSurDouzeMois), due: r.cotisationDue }
}

// CFE: base (CGI art. 1467)

const IDS_1467 = { Cgi1467_2011_01_01: 'LEGIARTI000023380831', Cgi1467_2014_12_30: 'LEGIARTI000030060638', Cgi1467_2023_12_31: 'LEGIARTI000048835773' }

/** The base of the CFE from the rental values: the industrial ones less 30 %, each rounded to the nearest euro. */
export function cfeBase(input: { year: number; industrialRentalValueCents: number; otherRentalValueCents: number }): Dated<{ industrialRentalValueKeptCents: number; baseCents: number }> {
  const asOf = firstOfYear(input.year)
  const { texte } = Base.texteApplicable({ dateAppreciationIn: day(asOf) })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
  const r = Base.baseImposition({ dateAppreciationIn: day(asOf), valeurLocativeIndustrielleIn: money(input.industrialRentalValueCents, 'industrialRentalValueCents'), valeurLocativeAutreIn: money(input.otherRentalValueCents, 'otherRentalValueCents') })
  return { applicable: true, asOf, version: texte.tag, sources: [art('CGI, art. 1467', idOf(IDS_1467, texte.tag))], industrialRentalValueKeptCents: cents(r.valeurLocativeIndustrielleRetenue), baseCents: cents(r.base) }
}

// CFE: declarations (CGI art. 1477)

const IDS_1477 = { Cgi1477_2012_01_01: 'LEGIARTI000025092016', Cgi1477_2015_06_20: 'LEGIARTI000030752139' }

/** Days the declarations of CFE filed in a year are due: the 1447-M of changes, second working day after 1 May (`changesWorkingDayRank`: 2); the 1447-C of a creation or a change of operator, 31 December. */
export function cfeDeclarationsDue(input: { year: number }): Dated<{ changesDueOn: string; changesWorkingDayRank: number; creationDueOn: string }> {
  const asOf = firstOfYear(input.year)
  const { texte } = CfeDecl.texteApplicable({ dateAppreciationIn: day(asOf) })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
  const r = CfeDecl.declarationsCfe({ dateAppreciationIn: day(asOf) })
  return { applicable: true, asOf, version: texte.tag, sources: [art('CGI, art. 1477', idOf(IDS_1477, texte.tag))], changesDueOn: iso(r.dateLimiteDeclaration), changesWorkingDayRank: Number(r.rangJourOuvre), creationDueOn: iso(r.dateLimiteDeclarationProvisoire) }
}

// CFE: year of creation and the next (CGI art. 1478, II)

const IDS_1478 = { Cgi1478_2012_01_01: 'LEGIARTI000025092116', Cgi1478_2025_02_16: 'LEGIARTI000051202382', Cgi1478_2026_02_21: 'LEGIARTI000053544711' }

export type CfeYearSituation = 'before-creation' | 'creation-year' | 'first-taxed-year' | 'normal-year'

/** The CFE of a year for an establishment created in `creationYear`: none the year of creation, half the base the next year; the base is the one at 31 December of the creation year for the two years after it. */
export function cfeYearSituation(input: { year: number; creationYear: number }): Dated<{ situation: CfeYearSituation; due: boolean; baseShare: number; baseAtEndOfCreationYear: boolean }> {
  const asOf = firstOfYear(input.year)
  const { texte } = CfeYear.texteApplicable({ dateAppreciationIn: day(asOf) })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
  const r = CfeYear.situationAnnee({ dateAppreciationIn: day(asOf), anneeCreationIn: count(input.creationYear, 'creationYear') })
  const situation = ({ AvantCreation: 'before-creation', AnneeDeCreation: 'creation-year', PremiereAnneeImposition: 'first-taxed-year', AnneeNormale: 'normal-year' } as const)[r.situation.tag]
  return { applicable: true, asOf, version: texte.tag, sources: [art('CGI, art. 1478, II', idOf(IDS_1478, texte.tag))], situation, due: r.cotisationDue, baseShare: number(r.partDeLaBase), baseAtEndOfCreationYear: r.baseAu31DecembreDeLaCreation }
}

/** Reduction of the CFE base of the first year taxed, the year after the creation (CGI art. 1478, II, third paragraph: 50 %), as cfeYearSituation applies it. */
export function cfeFirstYearReduction(input: { year: number }): Dated<{ reductionPercent: number }> {
  const asOf = firstOfYear(input.year)
  const { texte } = CfeYear.texteApplicable({ dateAppreciationIn: day(asOf) })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
  const r = CfeYear.situationAnnee({ dateAppreciationIn: day(asOf), anneeCreationIn: count(input.year - 1, 'year') })
  return { applicable: true, asOf, version: texte.tag, sources: [art('CGI, art. 1478, II', idOf(IDS_1478, texte.tag))], reductionPercent: percentOf(r.reductionPremiereAnnee) }
}

// CFE: minimum base (CGI art. 1647 D)

const IDS_1647_D = {
  Cgi1647d2014_01_01: 'LEGIARTI000028429156',
  Cgi1647d2014_05_30: 'LEGIARTI000029042507',
  Cgi1647d2015_06_06: 'LEGIARTI000030702244',
  Cgi1647d2016_06_13: 'LEGIARTI000032702199',
  Cgi1647d2017_01_29: 'LEGIARTI000033975476',
  Cgi1647d2017_05_05: 'LEGIARTI000034596347',
  Cgi1647d2018_06_23: 'LEGIARTI000037100472',
  Cgi1647d2019_01_01: 'LEGIARTI000036432138',
  Cgi1647d2019_06_08: 'LEGIARTI000038686433',
  Cgi1647d2020_07_25: 'LEGIARTI000042160236',
  Cgi1647d2020_12_08: 'LEGIARTI000042656762',
  Cgi1647d2021_06_12: 'LEGIARTI000043662856',
  Cgi1647d2022_05_07: 'LEGIARTI000045764831',
  Cgi1647d2023_06_03: 'LEGIARTI000047623353',
  Cgi1647d2024_06_02: 'LEGIARTI000049641172',
  Cgi1647d2025_02_16: 'LEGIARTI000051217350',
  Cgi1647d2025_06_19: 'LEGIARTI000051764567',
  Cgi1647d2026_01_01: 'LEGIARTI000052093335',
  Cgi1647d2026_07_01: 'LEGIARTI000054373077',
}

export interface CfeMinimumBase {
  turnoverTwelveMonthsCents: number
  /** Band of the table, 1 (up to 10 000 €) to 6 (above 500 000 €). */
  band: number
  /** Limits between which the commune sets the minimum base of the band. */
  floorCents: number
  ceilingCents: number
  /** The version in force exempts the turnovers of 5 000 € at most (since 2019). */
  exemptionProvided: boolean
  exempt: boolean
}

/** The band of the minimum base of CFE of a turnover (of the reference period, brought to twelve months) in the version of art. 1647 D in force on `asOf`, and the exemption of the cotisation minimum up to 5 000 €. The table is revalued each year in the course of the year: the caller picks the day. */
export function cfeMinimumBase(input: { asOf: string; turnoverCents: number; months: number }): Dated<CfeMinimumBase> {
  const asOf = day(input.asOf)
  const { texte } = Minimum.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Minimum.baseMinimum({ dateAppreciationIn: asOf, chiffreAffairesIn: money(input.turnoverCents, 'turnoverCents'), dureeMoisIn: count(input.months, 'months') })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [art('CGI, art. 1647 D, I', idOf(IDS_1647_D, texte.tag))],
    turnoverTwelveMonthsCents: cents(r.chiffreAffairesSurDouzeMois),
    band: Number(r.tranche),
    floorCents: cents(r.baseMinimumPlancher),
    ceilingCents: cents(r.baseMinimumPlafond),
    exemptionProvided: r.exonerationPrevue,
    exempt: r.exonere,
  }
}

// CFE: instalment (CGI art. 1679 quinquies)

const IDS_1679_QUINQUIES = { Cgi1679quinquies2011_01_01: 'LEGIARTI000023380791', Cgi1679quinquies2019_01_01: 'LEGIARTI000033812199' }

export interface CfeInstalment {
  thresholdCents: number
  /** The CFE of the year before reaches 3 000 €. */
  due: boolean
  /** 50 % of the CFE of the year before, rounded to the euro (0 when none is due). */
  instalmentCents: number
  payableFrom: string
  /** 15 June; null when the version does not give the day. */
  dueOn: string | null
  /** The balance is payable from 1 December. */
  balancePayableFrom: string
}

const SURCHARGE_SOURCES = [art('CGI, art. 1731 B', 'LEGIARTI000023376534')]

/**
 * Last day to pay the sums of a CFE roll without the 5 % surcharge (CGI art.
 * 1731 B, 1°): the forty-fifth day after the roll is put into collection
 * ("mise en recouvrement", the date on the notice), never before 14
 * September for the tax of the current year. A roll put into collection on 31
 * October gives 15 December, the day the doctrine names (BOI-IF-CFE-40). Not
 * moved to the next working day (CGI ann. IV art. 199-0).
 */
export function cfeRollPaymentDeadline(input: { rollCollectionDate: string; currentYearTax: boolean }): Dated<{ lastDayWithoutSurcharge: string }> {
  const asOf = day(input.rollCollectionDate)
  const r = CfeSurcharge.role({ dateAppreciationIn: asOf, impotDeLAnneeEnCoursIn: input.currentYearTax })
  if (!r.applicable) return { applicable: false, asOf: input.rollCollectionDate }
  const { texte } = CfeSurcharge.texteApplicable({ dateAppreciationIn: asOf })
  return { applicable: true, asOf: input.rollCollectionDate, version: texte.tag, sources: SURCHARGE_SOURCES, lastDayWithoutSurcharge: iso(r.dernierJourSansMajoration) }
}

/** Last day to pay a CFE instalment without the 5 % surcharge (CGI art. 1731 B, 2°): the 15th of the month after the one it became due in. */
export function cfeInstalmentPaymentDeadline(input: { dueSince: string }): Dated<{ lastDayWithoutSurcharge: string }> {
  const asOf = day(input.dueSince)
  const r = CfeSurcharge.acompte({ dateAppreciationIn: asOf })
  if (!r.applicable) return { applicable: false, asOf: input.dueSince }
  const { texte } = CfeSurcharge.texteApplicable({ dateAppreciationIn: asOf })
  return { applicable: true, asOf: input.dueSince, version: texte.tag, sources: SURCHARGE_SOURCES, lastDayWithoutSurcharge: iso(r.dernierJourSansMajoration) }
}

/** The instalment of CFE of a year, from the CFE of the year before. */
export function cfeInstalment(input: { year: number; previousYearCfeCents: number }): Dated<CfeInstalment> {
  const asOf = firstOfYear(input.year)
  const { texte } = CfeInst.texteApplicable({ dateAppreciationIn: day(asOf) })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
  const r = CfeInst.acompteCfe({ dateAppreciationIn: day(asOf), cotisationAnneePrecedenteIn: money(input.previousYearCfeCents, 'previousYearCfeCents') })
  return {
    applicable: true,
    asOf,
    version: texte.tag,
    sources: [art('CGI, art. 1679 quinquies', idOf(IDS_1679_QUINQUIES, texte.tag))],
    thresholdCents: cents(r.seuil),
    due: r.acompteDu,
    instalmentCents: cents(r.acompte),
    payableFrom: iso(r.dateExigibiliteAcompte),
    dueOn: r.dateLimiteConnue ? iso(r.dateLimiteAcompte) : null,
    balancePayableFrom: iso(r.dateExigibiliteSolde),
  }
}

// Yearly taxes on passenger vehicles used for business (CIBS art. L421-94 and following)

const IDS_L421_120 = { Cibsl421120_2022_01_01: 'LEGIARTI000044602983', Cibsl421120_2023_12_31: 'LEGIARTI000048844602', Cibsl421120_2025_01_01: 'LEGIARTI000048886183', Cibsl421120_2026_01_01: 'LEGIARTI000048886472', Cibsl421120_2027_01_01: 'LEGIARTI000048886572' }
const IDS_L421_121 = { Cibsl421121_2022_01_01: 'LEGIARTI000044602981', Cibsl421121_2023_12_31: 'LEGIARTI000048844592', Cibsl421121_2025_01_01: 'LEGIARTI000048886368', Cibsl421121_2026_01_01: 'LEGIARTI000048886515', Cibsl421121_2027_01_01: 'LEGIARTI000048886599' }
const IDS_L421_122 = { Cibsl421122_2022_01_01: 'LEGIARTI000044602979', Cibsl421122_2023_12_31: 'LEGIARTI000048844579', Cibsl421122_2025_01_01: 'LEGIARTI000048886433', Cibsl421122_2026_01_01: 'LEGIARTI000048886543', Cibsl421122_2027_01_01: 'LEGIARTI000048886626' }
const IDS_L421_125 = { Cibsl421125_2022_01_01: 'LEGIARTI000044602969', Cibsl421125_2025_01_01: 'LEGIARTI000048844564' }
const IDS_L421_135 = { Cibsl421135_2022_01_01: 'LEGIARTI000044602939', Cibsl421135_2023_12_31: 'LEGIARTI000048844528', Cibsl421135_2026_03_01: 'LEGIARTI000053545036', Cibsl421135_2027_01_01: 'LEGIARTI000053571998' }
const L421_119_1 = art('CIBS, art. L421-119-1', 'LEGIARTI000048802414')

export interface Co2Tariff {
  /** Marginal scale by fraction (since 2024), else the table of 2022. */
  marginalScale: boolean
  /** Tariff of a whole year. */
  tariffCents: number
}

/** Yearly tariff of the tax on CO2 emissions of a vehicle under the WLTP scale, by its emissions in g/km. */
export function vehicleCo2TariffWltp(input: { asOf: string; emissions: number }): Dated<Co2Tariff> {
  const asOf = day(input.asOf)
  const { texte } = Wltp.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Wltp.tarifWltp({ dateAppreciationIn: asOf, emissionsIn: decimal(input.emissions, 'emissions') })
  const sources = [art('CIBS, art. L421-120', idOf(IDS_L421_120, texte.tag))]
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: r.baremeMarginal ? [...sources, L421_119_1] : sources, marginalScale: r.baremeMarginal, tariffCents: cents(r.tarif) }
}

/** Yearly tariff of the tax on CO2 emissions of a vehicle under the NEDC scale, by its emissions in g/km. */
export function vehicleCo2TariffNedc(input: { asOf: string; emissions: number }): Dated<Co2Tariff> {
  const asOf = day(input.asOf)
  const { texte } = Nedc.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Nedc.tarifNedc({ dateAppreciationIn: asOf, emissionsIn: decimal(input.emissions, 'emissions') })
  const sources = [art('CIBS, art. L421-121', idOf(IDS_L421_121, texte.tag))]
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: r.baremeMarginal ? [...sources, L421_119_1] : sources, marginalScale: r.baremeMarginal, tariffCents: cents(r.tarif) }
}

/** Yearly tariff of the tax on CO2 emissions of a vehicle under the scale in administrative power (CV). */
export function vehicleCo2TariffPower(input: { asOf: string; horsepower: number }): Dated<Co2Tariff> {
  const asOf = day(input.asOf)
  const { texte } = Power.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Power.tarifPuissance({ dateAppreciationIn: asOf, puissanceIn: count(input.horsepower, 'horsepower') })
  const sources = [art('CIBS, art. L421-122', idOf(IDS_L421_122, texte.tag))]
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: r.baremeMarginal ? [...sources, L421_119_1] : sources, marginalScale: r.baremeMarginal, tariffCents: cents(r.tarif) }
}

/** Emissions and administrative power to carry into the CO2 scales for a vehicle running on E85 (since 2025): emissions less 40 % unless above 250 g/km, power less 2 CV unless above 12 CV. Before 2025 the article held another rule (hybrid exemption, not written): values come back unchanged with allowanceProvided false. */
export function vehicleE85Allowance(input: { asOf: string; e85: boolean; emissions: number; horsepower: number }): Dated<{ allowanceProvided: boolean; emissions: number; horsepower: number }> {
  const asOf = day(input.asOf)
  const { texte } = E85.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = E85.abattementE85({ dateAppreciationIn: asOf, superethanolE85In: input.e85, emissionsIn: decimal(input.emissions, 'emissions'), puissanceIn: whole(input.horsepower, 'horsepower') })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CIBS, art. L421-125', idOf(IDS_L421_125, texte.tag))], allowanceProvided: r.abattementPrevu, emissions: number(r.emissionsRetenues), horsepower: Number(r.puissanceRetenue) }
}

/** Category of pollutant emissions (CIBS art. L421-134): electric or hydrogen only; spark ignition Euro 5 or 6; the others. */
export type PollutantCategory = 'E' | '1' | 'most-polluting'

/** Yearly tariff of the tax on pollutant emissions in force on `asOf` (since 2024). Two tariffs follow each other in 2026 (1 March): the weighted average of art. L421-108 is left to the caller. Before 2024 the article held another rule: tariffProvided false, tariff 0. */
export function vehiclePollutantTariff(input: { asOf: string; category: PollutantCategory }): Dated<{ tariffProvided: boolean; tariffCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = Pollutants.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const C = Pollutants.CategoriePolluants
  const category = { E: C.CategorieE, '1': C.Categorie1, 'most-polluting': C.PlusPolluants }[input.category]
  const r = Pollutants.tarifPolluants({ dateAppreciationIn: asOf, categorieIn: category(null) })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CIBS, art. L421-135', idOf(IDS_L421_135, texte.tag))], tariffProvided: r.tarifPrevu, tariffCents: cents(r.tarif) }
}

/** Amount of a yearly vehicle tax: the yearly tariff in proportion of the days the vehicle was used for business in the calendar year of `asOf` (365 or 366 days). */
export function vehicleTaxAmount(input: { asOf: string; daysUsed: number; yearlyTariffCents: number }): Dated<{ daysInYear: number; amountCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = VehAmount.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = VehAmount.montantTaxe({ dateAppreciationIn: asOf, joursAffectationIn: whole(input.daysUsed, 'daysUsed'), tarifAnnuelIn: money(input.yearlyTariffCents, 'yearlyTariffCents') })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CIBS, art. L421-107', 'LEGIARTI000044603019')], daysInYear: Number(r.joursAnnee), amountCents: cents(r.montant) }
}

/** A period of the calendar year during which a yearly tariff applies to the vehicle in business use (first and last day included). */
export interface VehicleTariffPeriod {
  from: string
  to: string
  yearlyTariffCents: number
}

/**
 * The yearly tariff that replaces the one of CIBS L421-107, 2° when several
 * tariffs follow each other in the calendar year of `asOf` for the same
 * tax, vehicle and company: the average of the tariffs, each weighted by
 * its number of days of application during the business use; on a day two
 * tariffs may apply, the higher one (CIBS L421-108). Also the days of
 * business use in the year, for the numerator of L421-107, 1°. Days outside
 * the calendar year and days no period covers do not count; the average is
 * rounded to the nearest cent. Since 2022-01-01.
 */
export function vehicleTaxWeightedTariff(input: { asOf: string; periods: VehicleTariffPeriod[] }): Dated<{ daysUsed: number; severalTariffs: boolean; yearlyTariffCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = VehWeighted.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const periodes = input.periods.map((p, i) => {
    if (p.to < p.from) throw new RangeError(`periods[${i}] ends before it starts`)
    return { premierJour: day(p.from), dernierJour: day(p.to), tarif: money(p.yearlyTariffCents, `periods[${i}].yearlyTariffCents`) }
  })
  const r = VehWeighted.tarifMoyen({ dateAppreciationIn: asOf, periodesIn: periodes })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CIBS, art. L421-108', 'LEGIARTI000044603017')], daysUsed: Number(r.joursAffectation), severalTariffs: r.plusieursTarifs, yearlyTariffCents: cents(r.tarifAnnuel) }
}

/** Régime déclaratif of CIBS art. D161-26. */
export type CibsFilingRegime = 'monthly' | 'quarterly' | 'agricultural' | 'simplified' | 'annual'

/**
 * The période déclarative of the taxes on vehicles used for business: the
 * calendar year for the monthly and quarterly regimes (CIBS D421-48, by
 * derogation to D161-27, 1° and 2°), else the period of D161-27 (the
 * exercice under the simplified regime, the calendar year under the
 * agricultural and annual ones). Its due date: under the monthly, quarterly
 * and annual regimes, in the month of January of the year after the end of
 * the period (CIBS A421-49, by derogation to A161-28; BOI-AIS-MOB-10-30-10,
 * § 360, agrees), given as `dueFrom` and `dueBy` when `periodEnd` is given;
 * under the agricultural and simplified regimes, that of A161-28
 * (`vatReturnDueDate`), `januaryDue` false and no days given. `form` is
 * the return that regime files, where notices 3310-A-SD (lines 117, 118)
 * and 3517-S-NOT-SD (lines 70B, 70C) put the taxes: the annex 3310-A of the
 * CA3, or the CA12; null for the other regimes. Since 2025-01-01.
 */
export function vehicleTaxFilingPeriod(input: { asOf: string; regime: CibsFilingRegime; periodEnd?: string }): Dated<{
  period: 'calendar_month' | 'calendar_quarter' | 'calendar_year' | 'exercice'
  form: '3310-A' | '3517-S' | null
  /** CIBS A421-49: the return is due in January of the year after the period. */
  januaryDue: boolean
  /** First and last day of that January, when `periodEnd` (last day of the period) is given; null otherwise or under A161-28. */
  dueFrom: string | null
  dueBy: string | null
}> {
  const asOf = day(input.asOf)
  const { texte } = VehPeriod.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const G = FilingPeriod.Regime
  const regime = { monthly: G.Mensuel, quarterly: G.Trimestriel, agricultural: G.Agricole, simplified: G.Simplifie, annual: G.Annuel }[input.regime](null)
  const r = VehPeriod.periodeDeclarative({ dateAppreciationIn: asOf, regimeIn: regime })
  if (r.periode.tag !== 'Present') return { applicable: false, asOf: input.asOf }
  const kinds = { MoisCivil: 'calendar_month', TrimestreCivil: 'calendar_quarter', AnneeCivile: 'calendar_year', ExerciceComptable: 'exercice' } as const
  const tag = r.periode.value.tag
  if (tag === 'PeriodePropre') throw new Error('D421-48 gave a period of its own')
  const sources = [art('CIBS, art. D421-48', 'LEGIARTI000049804000')]
  if (input.regime !== 'monthly' && input.regime !== 'quarterly') sources.push(art('CIBS, art. D161-27', 'LEGIARTI000049803714'))
  const form = input.regime === 'monthly' || input.regime === 'quarterly' ? '3310-A' : input.regime === 'simplified' ? '3517-S' : null
  const R = VehDue.Regime
  const due = VehDue.echeanceDeclarative({
    dateAppreciationIn: asOf,
    regimeIn: { monthly: R.Mensuel, quarterly: R.Trimestriel, agricultural: R.Agricole, simplified: R.Simplifie, annual: R.Annuel }[input.regime](null),
    finPeriodeIn: day(input.periodEnd ?? input.asOf),
  })
  if (due.derogation) sources.push(art('CIBS, art. A421-49', 'LEGIARTI000049804002'))
  const dated = due.derogation && input.periodEnd !== undefined
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources,
    period: kinds[tag],
    form,
    januaryDue: due.derogation,
    dueFrom: dated ? iso(due.premierJourDeLEcheance) : null,
    dueBy: dated ? iso(due.dernierJourDeLEcheance) : null,
  }
}

/**
 * The contribution complémentaire to the CVAE instituted by the loi de
 * finances pour 2025 (loi n° 2025-127, art. 62, V): due on the CVAE of the
 * year 2025 only (B, C), at 47,4 % (D), paid by a single instalment of 100 %
 * by 2025-09-15 and settled by 2026-05-05 (F), outside the cap on value
 * added (G). `year` is the year of the CVAE; `cvaeCents` the CVAE due for
 * it. No rule before 2025-02-16.
 */
export function cvaeComplementaryContribution(input: { asOf: string; year: number; cvaeCents: number }): Dated<{ due: boolean; rate: number; contributionCents: number; instalmentDueDate: string; settlementDueDate: string; outsideValueAddedCap: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = Cvae2025.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  if (!Number.isInteger(input.year)) throw new RangeError(`year must be a whole year, got ${input.year}`)
  const r = Cvae2025.contributionComplementaire({ dateAppreciationIn: asOf, anneeCotisationIn: BigInt(input.year), cotisationIn: money(input.cvaeCents, 'cvaeCents') })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [art('Loi n° 2025-127 du 14 février 2025, art. 62, V', 'LEGIARTI000051173263')],
    due: r.due,
    rate: Number(r.taux.num) / Number(r.taux.den),
    contributionCents: cents(r.contribution),
    instalmentDueDate: iso(r.dateAcompte),
    settlementDueDate: iso(r.dateLiquidation),
    outsideValueAddedCap: r.plafonnementExclu,
  }
}

// Rounding to the euro of the sums to pay (CGI art. 1724; CIBS art. L171-3 for the taxes of the CIBS)

/** A sum to pay, in cents: zero or more. */
const due = (c: number, name: string): R.Money => {
  if (!Number.isSafeInteger(c) || c < 0) throw new RangeError(`${name} must be a whole number of cents at least 0, got ${c}`)
  return money(c, name)
}

/**
 * The sum due for a tax (CGI art. 1724), rounded to the nearest euro, 0,50 €
 * counted as 1 euro. Round the total of each tax, not each of its lines
 * (second paragraph). No rule before 31 March 2002.
 */
export function taxRoundedToEuro(input: { asOf: string; amountCents: number }): Dated<{ amountCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = Rounding.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Rounding.arrondiEuro({ dateAppreciationIn: asOf, montantIn: due(input.amountCents, 'amountCents') })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CGI, art. 1724', 'LEGIARTI000006312863')], amountCents: cents(r.montantArrondi) }
}

/**
 * The sum due for a tax of the CIBS (the yearly taxes on passenger
 * vehicles, for instance), rounded as CIBS art. L171-3 says by its reference
 * to CGI art. 1724: to the nearest euro, 0,50 € counted as 1 euro, on the
 * total of each tax. No rule before 1 January 2022.
 */
export function cibsTaxRoundedToEuro(input: { asOf: string; amountCents: number }): Dated<{ amountCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = CibsRounding.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = CibsRounding.arrondiMontantAcquitte({ dateAppreciationIn: asOf, montantIn: due(input.amountCents, 'amountCents') })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [art('CIBS, art. L171-3', 'LEGIARTI000044604065'), art('CGI, art. 1724', 'LEGIARTI000006312863')],
    amountCents: cents(r.montantArrondi),
  }
}

// Exemptions of the taxes on the affectation of passenger vehicles (CIBS L421-123 to L421-132, L421-136 to L421-144)

/** Ground of exemption, as the articles name it. */
export type VehicleExemptionGround =
  | 'wheelchair'
  | 'electric-hydrogen'
  | 'vat-exempt-activity'
  | 'sole-proprietor'
  | 'rental'
  | 'short-rental'
  | 'public-transport'
  | 'agricultural'
  | 'driving-school-or-competition'

/** The tax: on CO2 emissions (L421-94, 1° a) or on pollutant emissions (1° b). */
export type VehicleTax = 'co2' | 'pollutants'

type ExemptionCall = { num: string; ids: Record<string, string>; texte: (d: R.CDate) => { tag: string }; exempt: (d: R.CDate) => boolean }

const exemption = (num: string, ids: Record<string, string>, m: { texteApplicable: (i: { dateAppreciationIn: R.CDate }) => { texte: { tag: string } } }, exempt: (d: R.CDate) => boolean): ExemptionCall => ({
  num,
  ids,
  texte: (d) => m.texteApplicable({ dateAppreciationIn: d }).texte,
  exempt,
})

const EXEMPTIONS: Record<VehicleTax, Partial<Record<VehicleExemptionGround, ExemptionCall>>> = {
  co2: {
    wheelchair: exemption('L421-123', { Cibsl421123_2022_01_01: 'LEGIARTI000044602975' }, Ex123, (d) => Ex123.exoneration({ dateAppreciationIn: d, accessibleEnFauteuilRoulantIn: true }).exonere),
    'electric-hydrogen': exemption('L421-124', { Cibsl421124_2022_01_01: 'LEGIARTI000044602971' }, Ex124, (d) => Ex124.exoneration({ dateAppreciationIn: d, electriciteHydrogeneExclusivementIn: true }).exonere),
    'vat-exempt-activity': exemption('L421-126', { Cibsl421126_2022_01_01: 'LEGIARTI000044602965', Cibsl421126_2027_01_01: 'LEGIARTI000053150476' }, Ex126, (d) => Ex126.exoneration({ dateAppreciationIn: d, operationsExonereesDeTvaIn: true }).exonere),
    'sole-proprietor': exemption('L421-127', { Cibsl421127_2022_01_01: 'LEGIARTI000044602963' }, Ex127, (d) => Ex127.exoneration({ dateAppreciationIn: d, personnePhysiqueEnNomPropreIn: true }).exonere),
    rental: exemption('L421-128', { Cibsl421128_2022_01_01: 'LEGIARTI000044602959' }, Ex128, (d) => Ex128.exoneration({ dateAppreciationIn: d, locationOuRemplacementIn: true }).exonere),
    'short-rental': exemption('L421-129', { Cibsl421129_2022_01_01: 'LEGIARTI000044602957' }, Ex129, (d) => Ex129.exoneration({ dateAppreciationIn: d, locationCourteIn: true }).exonere),
    'public-transport': exemption('L421-130', { Cibsl421130_2022_01_01: 'LEGIARTI000044602953' }, Ex130, (d) => Ex130.exoneration({ dateAppreciationIn: d, transportPublicIn: true }).exonere),
    agricultural: exemption('L421-131', { Cibsl421131_2022_01_01: 'LEGIARTI000044602951' }, Ex131, (d) => Ex131.exoneration({ dateAppreciationIn: d, agricoleOuForestierIn: true }).exonere),
    'driving-school-or-competition': exemption('L421-132', { Cibsl421132_2022_01_01: 'LEGIARTI000044602949' }, Ex132, (d) => Ex132.exoneration({ dateAppreciationIn: d, conduiteOuCompetitionIn: true }).exonere),
  },
  pollutants: {
    wheelchair: exemption('L421-136', { Cibsl421136_2022_01_01: 'LEGIARTI000044602935' }, Ex136, (d) => Ex136.exoneration({ dateAppreciationIn: d, accessibleEnFauteuilRoulantIn: true }).exonere),
    'vat-exempt-activity': exemption('L421-138', { Cibsl421138_2022_01_01: 'LEGIARTI000044602927', Cibsl421138_2027_01_01: 'LEGIARTI000053150468' }, Ex138, (d) => Ex138.exoneration({ dateAppreciationIn: d, operationsExonereesDeTvaIn: true }).exonere),
    'sole-proprietor': exemption('L421-139', { Cibsl421139_2022_01_01: 'LEGIARTI000044602925' }, Ex139, (d) => Ex139.exoneration({ dateAppreciationIn: d, personnePhysiqueEnNomPropreIn: true }).exonere),
    rental: exemption('L421-140', { Cibsl421140_2022_01_01: 'LEGIARTI000044602921' }, Ex140, (d) => Ex140.exoneration({ dateAppreciationIn: d, locationOuRemplacementIn: true }).exonere),
    'short-rental': exemption('L421-141', { Cibsl421141_2022_01_01: 'LEGIARTI000044602919' }, Ex141, (d) => Ex141.exoneration({ dateAppreciationIn: d, locationCourteIn: true }).exonere),
    'public-transport': exemption('L421-142', { Cibsl421142_2022_01_01: 'LEGIARTI000044602915' }, Ex142, (d) => Ex142.exoneration({ dateAppreciationIn: d, transportPublicIn: true }).exonere),
    agricultural: exemption('L421-143', { Cibsl421143_2022_01_01: 'LEGIARTI000044602913' }, Ex143, (d) => Ex143.exoneration({ dateAppreciationIn: d, agricoleOuForestierIn: true }).exonere),
    'driving-school-or-competition': exemption('L421-144', { Cibsl421144_2022_01_01: 'LEGIARTI000044602911' }, Ex144, (d) => Ex144.exoneration({ dateAppreciationIn: d, conduiteOuCompetitionIn: true }).exonere),
  },
}

/**
 * Whether a ground exempts a passenger vehicle from the tax on CO2 emissions
 * (CIBS L421-123 to L421-132) or on pollutant emissions (L421-136 to
 * L421-144), from 2022-01-01. The pollutant tax has no ground
 * 'electric-hydrogen' in force (L421-137, until 2023-12-31, is not held):
 * since 2024 category E carries a zero tariff (vehiclePollutantTariff), so
 * the answer is { applicable: false }. The de minimis conditions of the
 * sole-proprietor and agricultural grounds are left to the caller.
 */
export function vehicleTaxExemption(input: { asOf: string; tax: VehicleTax; ground: VehicleExemptionGround }): Dated<{ exempt: boolean }> {
  const asOf = day(input.asOf)
  const call = EXEMPTIONS[input.tax]?.[input.ground]
  if (!call) return { applicable: false, asOf: input.asOf }
  const texte = call.texte(asOf)
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art(`CIBS, art. ${call.num}`, idOf(call.ids, texte.tag))], exempt: call.exempt(asOf) }
}

/**
 * Whether a rental is short enough for the exemption of the CO2 tax (CIBS
 * L421-129) and of the pollutant tax (L421-141), from 2022: the rental lies
 * within one calendar month, or lasts at most thirty consecutive days
 * (`from` and `to` both included).
 */
export function vehicleShortRental(input: { from: string; to: string }): Dated<{ shortRental: boolean; withinCalendarMonth: boolean; days: number; maxConsecutiveDays: number }> {
  const co2 = Ex129.locationCourte({ premierJourIn: day(input.from), dernierJourIn: day(input.to) })
  const pol = Ex141.locationCourte({ premierJourIn: day(input.from), dernierJourIn: day(input.to) })
  if (!co2.applicable) return { applicable: false, asOf: input.from }
  if (co2.locationCourte !== pol.locationCourte) throw new Error('L421-129 and L421-141 disagree')
  return {
    applicable: true,
    asOf: input.from,
    version: 'Cibsl421129_2022_01_01',
    sources: [art('CIBS, art. L421-129', 'LEGIARTI000044602957'), art('CIBS, art. L421-141', 'LEGIARTI000044602919')],
    shortRental: co2.locationCourte,
    withinCalendarMonth: co2.dansUnMoisCivil,
    days: number(co2.dureeEnJours),
    maxConsecutiveDays: Number(co2.joursConsecutifs),
  }
}

// Vehicles whose costs a company bears (CIBS L421-95, 2°; L421-109 to L421-111)

const IDS_L421_110: Record<string, string> = { Cibsl421110_2022_01_01: 'LEGIARTI000044603009', Cibsl421110_2022_08_18: 'LEGIARTI000046196651' }

/**
 * Percentage by which the affectation factor of L421-107, 1° is multiplied
 * when the costs refunded depend on the distance (CIBS L421-110): 0 % up to
 * 15 000 km a year, 25 %, 50 %, 75 %, 100 % beyond 45 000 km. The distance
 * is the sum of all the vehicles one natural person used in the year.
 */
export function companyBorneVehicleShare(input: { asOf: string; yearlyKm: number }): Dated<{ percent: number }> {
  if (!Number.isSafeInteger(input.yearlyKm) || input.yearlyKm < 0) throw new RangeError(`yearlyKm must be a whole number of km, got ${input.yearlyKm}`)
  const asOf = day(input.asOf)
  const r = Mileage.pourcentage({ dateAppreciationIn: asOf, distanceAnnuelleIn: BigInt(input.yearlyKm) })
  if (!r.applicable) return { applicable: false, asOf: input.asOf }
  const { texte } = Mileage.texteApplicable({ dateAppreciationIn: asOf })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CIBS, art. L421-110', idOf(IDS_L421_110, texte.tag))], percent: number(r.pourcentage) * 100 }
}

/**
 * Minoration of 15 000 € of the cumulated taxes on the vehicles whose costs
 * the company bears (CIBS L421-111): the amount due, never negative. The de
 * minimis condition is left to the caller.
 */
export function companyBorneVehicleMinoration(input: { asOf: string; cumulatedTaxesCents: number }): Dated<{ minorationCents: number; dueCents: number }> {
  const asOf = day(input.asOf)
  const r = Minoration.minoration({ dateAppreciationIn: asOf, montantCumuleIn: money(input.cumulatedTaxesCents, 'cumulatedTaxesCents') })
  if (!r.applicable) return { applicable: false, asOf: input.asOf }
  return { applicable: true, asOf: input.asOf, version: 'Cibsl421111_2022_01_01', sources: [art('CIBS, art. L421-111', 'LEGIARTI000044603007')], minorationCents: cents(r.minoration), dueCents: cents(r.montantDu) }
}

/** Amount of the minoration of the cumulated taxes on the passenger cars of a company (CIBS art. L421-111: 15 000 €; its de minimis condition is the caller's). Applying it is companyBorneVehicleMinoration. */
export function companyBorneVehicleMinorationAmount(input: { asOf: string }): Dated<{ minorationCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = Minoration.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Minoration.parametresMinoration({ dateAppreciationIn: asOf })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CIBS, art. L421-111', 'LEGIARTI000044603007')], minorationCents: cents(r.montant) }
}

const FLEET_IDS = { Cibsl42194_2022_01_01: 'LEGIARTI000044603059', Cibsl42194_2023_12_31: 'LEGIARTI000048844376', Cibsl42194_2025_03_01: 'LEGIARTI000051214931' } as const

/**
 * The annual incentive tax on the acquisition of low-emission light vehicles
 * (CIBS art. L421-94, 1° bis, from 1 March 2025): due for a fleet of at least
 * 100 vehicles meeting the conditions of paragraph 3 bis (counted by the
 * caller). `thresholdVehicles` is 0 under the earlier wordings, which have no
 * such tax. The tax itself is not written.
 */
export function fleetIncentiveTaxLiability(input: { asOf: string; vehicles: number }): Dated<{ thresholdVehicles: number; liable: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = Fleet.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Fleet.taxeFlotte({ dateAppreciationIn: asOf, vehiculesIn: count(input.vehicles, 'vehicles') })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CIBS, art. L421-94', FLEET_IDS[texte.tag])], thresholdVehicles: Number(r.seuilVehicules), liable: r.soumise }
}

// Figures of the rules above, read from the Catala that applies them

export interface CvaeRateBand {
  /** Turnover from which the band applies (included), and up to which (excluded; null for the last band). */
  fromCents: number
  toCents: number | null
  /** Rate at the start of the band, in percent, and the points added linearly across it (0 for a flat band). */
  startPercent: number
  risePercent: number
}

export interface CvaeRateScale {
  /** I, a to e: the rate is nil below 500 000 €, then rises across bands b to d, flat in e. */
  bands: CvaeRateBand[]
  /** Turnover from which the rate is the maximum of band e (50 000 000 €), and that rate: the start of the last band. */
  maximumRateFromCents: number
  maximumRatePercent: number
  /** II: dégrèvement for a turnover below `reliefBelowCents`. */
  reliefCents: number
  reliefBelowCents: number
}

/** The scale of the CVAE rate of a year (CGI art. 1586 quater, I and II), as the rule applies it. */
export function cvaeRateScale(input: { year: number }): Dated<CvaeRateScale> {
  const asOf = firstOfYear(input.year)
  const { texte } = Rate.texteApplicable({ dateAppreciationIn: day(asOf) })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
  const r = Rate.tauxCvae({ dateAppreciationIn: day(asOf), chiffreAffairesIn: 0n })
  const [a, b, c, d] = [cents(r.seuilTauxNul), cents(r.seuilB), cents(r.seuilC), cents(r.seuilD)]
  return {
    applicable: true,
    asOf,
    version: texte.tag,
    sources: quaterSource(texte.tag),
    bands: [
      { fromCents: 0, toCents: a, startPercent: 0, risePercent: 0 },
      { fromCents: a, toCents: b, startPercent: 0, risePercent: number(r.tauxB) },
      { fromCents: b, toCents: c, startPercent: number(r.tauxB), risePercent: number(r.tauxC) },
      { fromCents: c, toCents: d, startPercent: number(r.baseD), risePercent: number(r.tauxD) },
      { fromCents: d, toCents: null, startPercent: number(r.tauxE), risePercent: 0 },
    ],
    maximumRateFromCents: d,
    maximumRatePercent: number(r.tauxE),
    reliefCents: cents(r.degrevementPetiteEntreprise),
    reliefBelowCents: cents(r.seuilDegrevement),
  }
}

/** The cap of the value added (CGI art. 1586 sexies, I, 7): 80 % of the turnover up to 7 600 000 €, 85 % above. */
export function cvaeValueAddedCapRates(input: { year: number }): Dated<{ thresholdCents: number; upToPercent: number; abovePercent: number }> {
  const asOf = firstOfYear(input.year)
  const { texte } = VaCap.texteApplicable({ dateAppreciationIn: day(asOf) })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
  const r = VaCap.plafondValeurAjoutee({ dateAppreciationIn: day(asOf), chiffreAffairesIn: 0n, valeurAjouteeIn: 0n })
  return {
    applicable: true,
    asOf,
    version: texte.tag,
    sources: [art('CGI, art. 1586 sexies, I, 7', idOf(IDS_1586_SEXIES, texte.tag))],
    thresholdCents: cents(r.seuilChiffreAffaires),
    upToPercent: percentOf(r.pourcentageJusquAuSeuil),
    abovePercent: percentOf(r.pourcentageAuDelaDuSeuil),
  }
}

export interface CvaeMinimumRules {
  /** Minimum CVAE (to 2023) and the turnover above which it applies; 0 when the version has none. */
  minimumCents: number
  minimumAboveTurnoverCents: number
  /** From 2024: a CVAE up to `franchiseUpToCents` is not due. */
  franchiseProvided: boolean
  franchiseUpToCents: number
}

/** The minimum (to 2023) or the franchise (from 2024) of the CVAE of a year (CGI art. 1586 septies). */
export function cvaeMinimumRules(input: { year: number }): Dated<CvaeMinimumRules> {
  const asOf = firstOfYear(input.year)
  const { texte } = CvaeMin.texteApplicable({ dateAppreciationIn: day(asOf) })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
  const r = CvaeMin.cotisationDue({ dateAppreciationIn: day(asOf), chiffreAffairesIn: 0n, cotisationIn: 0n, valeurAjouteeIntegralementExonereeIn: false })
  return {
    applicable: true,
    asOf,
    version: texte.tag,
    sources: [art('CGI, art. 1586 septies', idOf(IDS_1586_SEPTIES, texte.tag))],
    minimumCents: cents(r.minimumPrevu),
    minimumAboveTurnoverCents: cents(r.seuilChiffreAffairesMinimum),
    franchiseProvided: r.franchisePrevue,
    franchiseUpToCents: cents(r.seuilFranchise),
  }
}

export interface CfeMinimumBand {
  band: number
  /** Turnover above which the band applies (null for the first) and up to which it applies (null for the last). */
  aboveCents: number | null
  upToCents: number | null
  /** Limits between which the commune sets the minimum base (the floor is the same for all the bands). */
  floorCents: number
  ceilingCents: number
}

export interface CfeMinimumBaseTable {
  bands: CfeMinimumBand[]
  /** Turnover up to which the cotisation minimum is not due (5 000 € since 2019); null when the version has no such exemption. */
  exemptUpToCents: number | null
}

/** The table of the minimum base of CFE (CGI art. 1647 D, I, 1) in the version in force on `asOf`. */
export function cfeMinimumBaseTable(input: { asOf: string }): Dated<CfeMinimumBaseTable> {
  const asOf = day(input.asOf)
  const { texte } = Minimum.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Minimum.baseMinimum({ dateAppreciationIn: asOf, chiffreAffairesIn: 0n, dureeMoisIn: 12n })
  const limits = r.bornesTranches.map(cents)
  const scale = r.bareme.map(cents)
  // The table reads « entre 250 et 597 », « entre 250 et 1 194 »...: one floor for all the bands.
  const bands: CfeMinimumBand[] = scale.slice(1).map((ceilingCents, i) => ({
    band: i + 1,
    aboveCents: i === 0 ? null : limits[i - 1]!,
    upToCents: i < limits.length ? limits[i]! : null,
    floorCents: scale[0]!,
    ceilingCents,
  }))
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [art('CGI, art. 1647 D, I', idOf(IDS_1647_D, texte.tag))],
    bands,
    exemptUpToCents: r.exonerationPrevue ? cents(r.seuilExoneration) : null,
  }
}

export interface CfeInstalmentRules {
  /** Share of the CFE of the year before paid as an instalment (50). */
  sharePercent: number
  /** CFE of the year before from which the instalment is due (3 000 €). */
  thresholdCents: number
  /** Day the instalment is payable (31 May of the year). */
  instalmentPayableFrom: string
  /** Last day to pay it, the 15 of the next month (15 June); null when the version does not give it (before 2019). */
  instalmentDueOn: string | null
  /** Day the balance is payable from (1 December); its due day follows the avis d'imposition (art. 1663), which the article does not give. */
  balancePayableFrom: string
}

/** Figures and days of the instalment of CFE of `year` (CGI art. 1679 quinquies), as cfeInstalment applies them whatever the CFE of the year before. */
export function cfeInstalmentRules(input: { year: number }): Dated<CfeInstalmentRules> {
  const asOf = firstOfYear(input.year)
  const { texte } = CfeInst.texteApplicable({ dateAppreciationIn: day(asOf) })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
  const r = CfeInst.acompteCfe({ dateAppreciationIn: day(asOf), cotisationAnneePrecedenteIn: 0n })
  return {
    applicable: true,
    asOf,
    version: texte.tag,
    sources: [art('CGI, art. 1679 quinquies', idOf(IDS_1679_QUINQUIES, texte.tag))],
    sharePercent: percentOf(r.fractionAcompte),
    thresholdCents: cents(r.seuil),
    instalmentPayableFrom: iso(r.dateExigibiliteAcompte),
    instalmentDueOn: r.dateLimiteConnue ? iso(r.dateLimiteAcompte) : null,
    balancePayableFrom: iso(r.dateExigibiliteSolde),
  }
}

/**
 * A payment deadline of the CGI moved to the first working day after it when
 * it falls on a Saturday, a Sunday or a public holiday (CGI ann. IV art.
 * 199-0, from 2004; public holidays of C. trav. L3133-1). Returned as given
 * before 2004.
 */
export function paymentDeadline(input: { dueOn: string }): { dueOn: string; moved: boolean; sources: LawSource[] } {
  const r = DueDay.prorogation({ dateLimiteIn: day(input.dueOn) })
  return { dueOn: iso(r.dateLimiteProrogee), moved: r.prorogee, sources: [art('CGI, annexe IV, art. 199-0', 'LEGIARTI000006301997')] }
}

export interface VehicleE85AllowanceRules {
  allowanceProvided: boolean
  /** Emissions taken less this share (40), unless above `maxEmissions` g/km (250). */
  emissionsAllowancePercent: number
  maxEmissions: number
  /** Power taken less these CV (2), unless above `maxHorsepower` (12). */
  horsepowerAllowance: number
  maxHorsepower: number
}

/** The E85 allowance of the CO2 scales (CIBS art. L421-125) on `asOf`; all 0 before 2025, when the article held another rule. */
export function vehicleE85AllowanceRules(input: { asOf: string }): Dated<VehicleE85AllowanceRules> {
  const asOf = day(input.asOf)
  const { texte } = E85.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = E85.abattementE85({ dateAppreciationIn: asOf, superethanolE85In: true, emissionsIn: R.Decimal.of('0'), puissanceIn: 0n })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [art('CIBS, art. L421-125', idOf(IDS_L421_125, texte.tag))],
    allowanceProvided: r.abattementPrevu,
    emissionsAllowancePercent: percentOf(r.tauxAbattementEmissions),
    maxEmissions: number(r.emissionsMaximales),
    horsepowerAllowance: Number(r.abattementPuissance),
    maxHorsepower: Number(r.puissanceMaximale),
  }
}

// CVAE: the settlement of a year composed from the law (the 1329-DEF of any year)

export interface CvaeSettlementInput {
  year: number
  /** A1: turnover of the period of reference brought to twelve months (cvaeFullYearTurnover): it sets the rate, the dégrèvement and the minimum (CGI art. 1586 quinquies, II). */
  turnoverCents: number
  /** A2: turnover actually made in the period when it is not twelve months: the cap of the value added (art. 1586 sexies, I, 7) is a share of it. Defaults to `turnoverCents`. */
  periodTurnoverCents?: number
  /** C: value added produced. */
  valueAddedCents: number
  /** D0: the value added is not capped (some financial companies). */
  uncapped?: boolean
  /** G: optional exemptions (CGI art. 1586 nonies), H: additional reduction; the declarant's. */
  exemptionsCents?: number
  extraReductionCents?: number
  /** The whole value added is exempt: no minimum (years to 2023; notice of the 1329-DEF, cadre I1). */
  wholeValueAddedExempt?: boolean
  /** I2, J2, L2: instalments paid. */
  instalmentsPaidCents?: number
  chamberInstalmentsPaidCents?: number
  complementaryInstalmentPaidCents?: number
  /** J0: exempt from the taxe additionnelle (CGI art. 1600, I). */
  chamberTaxExempt?: boolean
}

/** Every amount in cents, each rounded to the euro as on the 1329-DEF (so a multiple of 100). */
export interface CvaeSettlement {
  /** C rounded, D: the cap (null with uncapped), and the value added kept: the smaller of C and D, C when uncapped. */
  valueAddedCents: number
  capCents: number | null
  valueAddedKeptCents: number
  /** B: rate of art. 1586 quater, in percent to the hundredth. */
  ratePercent: number
  /** E: kept value added × B; F: E less the dégrèvement of art. 1586 quater. */
  grossCents: number
  beforeReductionCents: number
  /** I1: F − G − H, then the minimum (to 2023) or the franchise (from 2024) of art. 1586 septies. */
  dueCents: number
  balanceCents: number
  excessCents: number
  /** J1: I1 × the rate of art. 1600, III, rounded; null when no rate is given for the year (2015 to 2019); 0 when exempt. */
  chamberTaxCents: number | null
  chamberBalanceCents: number | null
  chamberExcessCents: number | null
  /** L1: the contribution complémentaire of 2025 (I1 × 47,4 %, rounded); 0 for other years. */
  complementaryCents: number
  complementaryBalanceCents: number
  complementaryExcessCents: number
  /** N − O when positive (Y, line 27), O − N when positive (Z, line 28); null when the chamber tax is not given. */
  toPayCents: number | null
  overpaidCents: number | null
}

/**
 * The CVAE settlement of `year` composed from the law, as the 1329-DEF lays it out, for any year from 2018 (the forms held
 * cover 2024 and 2025, cvaeLiquidation1329Def): the value added capped on the turnover of the period (CGI art. 1586 sexies,
 * I, 7; not with D0), the rate and the dégrèvement on the turnover brought to twelve months (art. 1586 quater, 1586
 * quinquies), less the exemptions and reduction the declarant reports (G, H), the minimum or the franchise (art. 1586
 * septies), the taxe additionnelle on I1 (art. 1600, III; none when the rate is not set by the law, 2018 and 2019), the
 * contribution complémentaire of 2025 on I1 (loi n° 2025-127, art. 62), then the balances against the instalments paid.
 * Rounding as the 1329-DEF: every base and amount, the inputs included, to the nearest euro, 0,50 € counted as 1 (notice,
 * « Les arrondis fiscaux »; CGI art. 1724), each box computed from the rounded boxes before it (J1 and L1 on the rounded
 * I1); the rate B to the hundredth of a percent (art. 1586 quater). The balances need no further rounding.
 */
export function cvaeSettlement(input: CvaeSettlementInput): Dated<CvaeSettlement> {
  const asOf = firstOfYear(input.year)
  for (const [k, v] of Object.entries({ periodTurnoverCents: input.periodTurnoverCents, exemptionsCents: input.exemptionsCents, extraReductionCents: input.extraReductionCents, instalmentsPaidCents: input.instalmentsPaidCents, chamberInstalmentsPaidCents: input.chamberInstalmentsPaidCents, complementaryInstalmentPaidCents: input.complementaryInstalmentPaidCents })) {
    if (v !== undefined && (!Number.isSafeInteger(v) || v < 0)) throw new RangeError(`${k} must be a whole number of cents, zero or more, got ${v}`)
  }
  if (Rounding.texteApplicable({ dateAppreciationIn: day(asOf) }).texte.tag === 'AucunTexte') return { applicable: false, asOf }
  const euro = (c: number, name: string): number => cents(Rounding.arrondiEuro({ dateAppreciationIn: day(asOf), montantIn: money(c, name) }).montantArrondi)
  const turnover = euro(input.turnoverCents, 'turnoverCents')
  const periodTurnover = euro(input.periodTurnoverCents ?? input.turnoverCents, 'periodTurnoverCents')
  const valueAdded = euro(input.valueAddedCents, 'valueAddedCents')
  const cap = cvaeValueAddedCap({ year: input.year, turnoverCents: periodTurnover, valueAddedCents: valueAdded })
  if (!cap.applicable) return { applicable: false, asOf }
  const capCents = input.uncapped ? null : euro(cap.capCents, 'capCents')
  const kept = capCents === null || valueAdded <= capCents ? valueAdded : capCents
  const c = cvae({ year: input.year, turnoverCents: turnover, valueAddedCents: kept })
  if (!c.applicable) return { applicable: false, asOf }
  const pos = (x: number) => Math.max(0, x)
  const gross = euro(c.beforeReliefCents, 'grossCents')
  const beforeReduction = pos(gross - euro(c.reliefCents, 'reliefCents'))
  const reductions = euro(input.exemptionsCents ?? 0, 'exemptionsCents') + euro(input.extraReductionCents ?? 0, 'extraReductionCents')
  const afterReductions = pos(beforeReduction - reductions)
  const due = cvaeDue({ year: input.year, turnoverCents: turnover, cvaeCents: afterReductions, wholeValueAddedExempt: input.wholeValueAddedExempt })
  const dueCents = due.applicable ? euro(due.dueCents, 'dueCents') : afterReductions
  const paid = euro(input.instalmentsPaidCents ?? 0, 'instalmentsPaidCents')
  const chamber = input.chamberTaxExempt ? null : cvaeChamberTax({ year: input.year, cvaeCents: dueCents })
  const chamberTaxCents = input.chamberTaxExempt ? 0 : chamber && chamber.applicable && chamber.taxCents !== null ? euro(chamber.taxCents, 'chamberTaxCents') : null
  const chamberPaid = euro(input.chamberInstalmentsPaidCents ?? 0, 'chamberInstalmentsPaidCents')
  const compl = input.year === 2025 ? cvaeComplementaryContribution({ asOf: '2026-05-05', year: 2025, cvaeCents: dueCents }) : null
  const complementaryCents = compl && compl.applicable && compl.due ? euro(compl.contributionCents, 'complementaryCents') : 0
  const complPaid = euro(input.complementaryInstalmentPaidCents ?? 0, 'complementaryInstalmentPaidCents')
  const n = chamberTaxCents === null ? null : pos(dueCents - paid) + pos(chamberTaxCents - chamberPaid) + pos(complementaryCents - complPaid)
  const o = chamberTaxCents === null ? null : pos(paid - dueCents) + pos(chamberPaid - chamberTaxCents) + pos(complPaid - complementaryCents)
  const sources = [...cap.sources, ...c.sources, ...(due.applicable ? due.sources : []), ...(chamber && chamber.applicable ? chamber.sources : []), ...(compl && compl.applicable ? compl.sources : []), art('CGI, art. 1724', 'LEGIARTI000006312863')]
  const result: CvaeSettlement = {
    valueAddedCents: valueAdded, capCents, valueAddedKeptCents: kept, ratePercent: c.ratePercent, grossCents: gross, beforeReductionCents: beforeReduction,
    dueCents, balanceCents: pos(dueCents - paid), excessCents: pos(paid - dueCents),
    chamberTaxCents, chamberBalanceCents: chamberTaxCents === null ? null : pos(chamberTaxCents - chamberPaid), chamberExcessCents: chamberTaxCents === null ? null : pos(chamberPaid - chamberTaxCents),
    complementaryCents, complementaryBalanceCents: pos(complementaryCents - complPaid), complementaryExcessCents: pos(complPaid - complementaryCents),
    toPayCents: n === null || o === null ? null : pos(n - o), overpaidCents: n === null || o === null ? null : pos(o - n),
  }
  return { applicable: true, asOf, version: c.version, sources: [...new Map(sources.map((x) => [x.url, x])).values()], ...result }
}
