/**
 * Payslip lines outside the régime général, and taxes on wages:
 * unemployment insurance and AGS, AGIRC-ARRCO complementary pension, death
 * cover of cadres, training and apprenticeship contributions, headcount
 * rules, taxe sur les salaires and the default rate of the income tax
 * withholding.
 *
 * Rules written in an article of a code come from its Catala module. Rates
 * set outside the codes come from the texts of accords/, each in Catala: the
 * conventions d'assurance chômage of 14 April 2017 and 15 November 2024 and
 * the règlement annexed to décret n° 2019-797, the decisions of the board of
 * the AGS, the AGIRC-ARRCO agreement of 17 November 2017 with the Agirc-Arrco
 * circular 2019-1-DRJ, the agreement of 17 November 2017 on the prévoyance
 * des cadres, the Agirc-Arrco circulars of the parameters of the year (APEC
 * contribution).
 */

import * as R from '@kledg/catala-runtime'
import { art, cents, day, iso, money, type Dated, type LawSource } from '../commun/common.js'
import { monthlyCeilingOn } from './securite-sociale.js'
import { employerThresholds, type HeadcountMeasure } from './seuils-effectif.js'
import * as Chomage from '../../generated/Travail_l5422_9.js'
import * as Unedic2017 from '../../generated/Unedic_2017_4.js'
import * as Reglement2019Assiette from '../../generated/Reglement_chomage_2019_49.js'
import * as Reglement2019Taux from '../../generated/Reglement_chomage_2019_50_1.js'
import * as Reglement2024Assiette from '../../generated/Unedic_2024_reglement_49.js'
import * as Reglement2024Taux from '../../generated/Unedic_2024_reglement_50_1.js'
import * as Ags from '../../generated/Ags_taux.js'
import * as AgircArrcoTranches from '../../generated/Agirc_arrco_32.js'
import * as AgircArrcoContributions from '../../generated/Agirc_arrco_37.js'
import * as AgircArrcoRepartition from '../../generated/Agirc_arrco_circulaire_fiche_4.js'
import * as PrevoyanceCadres from '../../generated/Prevoyance_cadres_1er.js'
import * as Apec from '../../generated/Agirc_arrco_apec.js'
import * as FormMoins11 from '../../generated/Travail_l6331_1.js'
import * as Form11 from '../../generated/Travail_l6331_3.js'
import * as CpfCdd from '../../generated/Travail_l6331_6.js'
import * as TaExo from '../../generated/Travail_l6241_1.js'
import * as Ta from '../../generated/Travail_l6241_1_1.js'
import * as TaParts from '../../generated/Travail_l6241_2.js'
import * as Csa from '../../generated/Travail_l6242_1.js'
import * as Seuil from '../../generated/Securite_sociale_l130_1.js'
import * as Effectif from '../../generated/Securite_sociale_r130_1.js'
import * as Ts from '../../generated/Cgi_231.js'
import * as TsBisD from '../../generated/Cgi_231_bis_d.js'
import * as TsBisI from '../../generated/Cgi_231_bis_i.js'
import * as TsBisL from '../../generated/Cgi_231_bis_l.js'
import * as TsBisN from '../../generated/Cgi_231_bis_n.js'
import * as TsBisP from '../../generated/Cgi_231_bis_p.js'
import * as TsBisQ from '../../generated/Cgi_231_bis_q.js'
import * as TsBisR from '../../generated/Cgi_231_bis_r.js'
import * as TsBisS from '../../generated/Cgi_231_bis_s.js'
import * as TsBisU from '../../generated/Cgi_231_bis_u.js'
import * as TsBisV from '../../generated/Cgi_231_bis_v.js'
import * as TsReleve from '../../generated/Cgian2_142.js'
import * as TsRegularisation from '../../generated/Cgian2_143.js'
import * as TsMembre from '../../generated/Cgi_231_a.js'
import * as TsDecote from '../../generated/Cgi_1679.js'
import * as TsAbattement from '../../generated/Cgi_1679_a.js'
import * as Pas from '../../generated/Cgi_204_h.js'
import * as DialogueSocial from '../../generated/Travail_d2135_34.js'
import * as HealthCover from '../../generated/Securite_sociale_l911_7.js'

/** LEGIARTI id of each version, by the date at the end of its Texte constructor. */
const VERSION_IDS = {
  cgi_231: { '2019_01_01': 'LEGIARTI000037947826', '2019_06_08': 'LEGIARTI000038687036', '2020_07_25': 'LEGIARTI000042159738', '2021_06_12': 'LEGIARTI000043662490', '2022_05_07': 'LEGIARTI000045764651', '2023_06_03': 'LEGIARTI000047622885', '2023_12_28': 'LEGIARTI000048684800', '2024_06_02': 'LEGIARTI000049641628', '2025_01_01': 'LEGIARTI000048827004', '2025_03_01': 'LEGIARTI000052487640', '2025_06_19': 'LEGIARTI000051764961', '2026_07_01': 'LEGIARTI000054370158', '2027_01_01': 'LEGIARTI000054567303' },
  cgi_231_a: { '2025_02_16': 'LEGIARTI000051203013', '2027_01_01': 'LEGIARTI000054567345' },
  cgi_1679: { '2014_01_01': 'LEGIARTI000026950015' },
  cgi_1679_a: { '2018_06_23': 'LEGIARTI000037100453', '2019_06_08': 'LEGIARTI000038686407', '2020_07_25': 'LEGIARTI000042160214', '2021_06_12': 'LEGIARTI000043662848', '2022_05_07': 'LEGIARTI000045764814', '2023_06_03': 'LEGIARTI000047623343', '2024_06_02': 'LEGIARTI000049641164', '2025_06_19': 'LEGIARTI000051764500', '2025_12_31': 'LEGIARTI000053278878', '2026_07_01': 'LEGIARTI000054373070' },
  cgi_204_h: { '2019_01_01': 'LEGIARTI000037985556', '2019_06_08': 'LEGIARTI000038687193', '2020_01_01': 'LEGIARTI000041464037', '2020_12_31': 'LEGIARTI000042907548', '2021_06_12': 'LEGIARTI000043662565', '2022_01_01': 'LEGIARTI000044978296', '2022_05_07': 'LEGIARTI000045764668', '2023_01_01': 'LEGIARTI000046860732', '2023_06_03': 'LEGIARTI000047622957', '2024_01_01': 'LEGIARTI000048805400', '2024_06_02': 'LEGIARTI000049641730', '2025_02_16': 'LEGIARTI000051212951', '2025_06_19': 'LEGIARTI000051765116', '2026_02_21': 'LEGIARTI000053542654', '2026_07_01': 'LEGIARTI000054373568' },
  travail_l5422_9: { '2019_01_01': 'LEGIARTI000037388368', '2019_08_23': 'LEGIARTI000038951969' },
  travail_l6331_1: { '2019_01_01': 'LEGIARTI000037387044', '2022_01_01': 'LEGIARTI000044981927' },
  travail_l6331_3: { '2019_01_01': 'LEGIARTI000037387032', '2020_01_01': 'LEGIARTI000038610044', '2022_01_01': 'LEGIARTI000044981918' },
  travail_l6331_6: { '2019_01_01': 'LEGIARTI000037387015', '2019_08_23': 'LEGIARTI000038952116', '2022_01_01': 'LEGIARTI000043701735' },
  travail_l6241_1: { '2019_01_01': 'LEGIARTI000037992096', '2022_01_01': 'LEGIARTI000044981949', '2025_02_16': 'LEGIARTI000051220359', '2026_02_21': 'LEGIARTI000053564455' },
  travail_l6241_1_1: { '2022_01_01': 'LEGIARTI000044981935', '2025_02_16': 'LEGIARTI000051227941' },
  travail_l6241_2: { '2019_01_01': 'LEGIARTI000037386928', '2019_08_23': 'LEGIARTI000038951775', '2022_01_01': 'LEGIARTI000043701705' },
  travail_l6242_1: { '2014_08_10': 'LEGIARTI000029355070', '2022_01_01': 'LEGIARTI000043701803', '2023_12_31': 'LEGIARTI000048839886' },
  securite_sociale_l130_1: { '2020_01_01': 'LEGIARTI000038610270', '2025_01_01': 'LEGIARTI000051287151' },
  cgi_231_bis_d: { '2013_06_17': 'LEGIARTI000027565898' },
  cgi_231_bis_i: { '1997_04_11': 'LEGIARTI000006303786' },
  cgi_231_bis_l: { '1983_07_10': 'LEGIARTI000006303790', '2027_01_01': 'LEGIARTI000053154609' },
  cgi_231_bis_n: { '2016_06_13': 'LEGIARTI000032701654' },
  cgi_231_bis_p: { '2008_05_01': 'LEGIARTI000018619609' },
  cgi_231_bis_q: { '2017_01_01': 'LEGIARTI000033805452' },
  cgi_231_bis_r: { '2006_01_01': 'LEGIARTI000006303803' },
  cgi_231_bis_s: { '2008_05_01': 'LEGIARTI000018619606' },
  cgi_231_bis_u: { '2015_06_06': 'LEGIARTI000030701106' },
  cgi_231_bis_v: { '2016_01_01': 'LEGIARTI000031768756' },
  cgian2_142: { '2018_06_23': 'LEGIARTI000037094692' },
  cgian2_143: { '2023_06_03': 'LEGIARTI000047623550', '2024_06_02': 'LEGIARTI000049642259', '2025_06_19': 'LEGIARTI000051759735', '2026_07_01': 'LEGIARTI000054363256' },
  securite_sociale_r130_1: { '2018_01_01': 'LEGIARTI000034668388', '2020_01_02': 'LEGIARTI000041455619' },
} as const

type Article = keyof typeof VERSION_IDS

/** The source of the version a Texte constructor names (its last ten characters are the version's start date). */
function versionSource(article: Article, label: string, tag: string): LawSource {
  const id = (VERSION_IDS[article] as Record<string, string>)[tag.slice(-10)]
  if (!id) throw new RangeError(`Unknown version ${tag} of ${article}`)
  return art(label, id)
}

const kali = (label: string, id: string): LawSource => ({ label, url: `https://www.legifrance.gouv.fr/conv_coll/id/${id}` })

/** Unemployment insurance outside the code (accords/): each text and the day its rate applies from. */
const UNEDIC_2017: LawSource = {
  label: "Convention du 14 avril 2017 relative à l'assurance chômage (agréée par arrêté du 4 mai 2017), art. 4",
  url: 'https://www.unedic.org/ged/documents/regulatory_texts/pdf/TXT-CNV-1496138928665.pdf',
}
const REGLEMENT_2019_49 = art("Décret n° 2019-797 du 26 juillet 2019, annexe A, règlement d'assurance chômage, art. 49", 'LEGIARTI000038869344')
const REGLEMENT_2019_50_1 = art("Décret n° 2019-797 du 26 juillet 2019, annexe A, règlement d'assurance chômage, art. 50-1", 'LEGIARTI000038869392')
const DECRET_2019_797_5 = art('Décret n° 2019-797 du 26 juillet 2019, art. 5 (entrée en vigueur au 1er novembre 2019)', 'LEGIARTI000044129091')
const REGLEMENT_2024_49 = kali("Convention du 15 novembre 2024 relative à l'assurance chômage (agréée par arrêté du 19 décembre 2024), règlement général, art. 49", 'KALIARTI000051473909')
const REGLEMENT_2024_50_1 = kali("Convention du 15 novembre 2024 relative à l'assurance chômage, règlement général, art. 50-1", 'KALIARTI000051474222')
const CONVENTION_2024_11 = kali("Convention du 15 novembre 2024 relative à l'assurance chômage, art. 11 § 3 (taux de 4 % pour les périodes d'emploi à compter du 1er mai 2025)", 'KALIARTI000051473052')
const AGS_SOURCES: Record<Exclude<Ags.Texte['tag'], 'AucunTexte'>, LawSource> = {
  Ags2017_07_01: { label: "Décision du conseil d'administration de l'AGS du 29 juin 2017 (circulaire Unédic n° 2017-19 du 21 juillet 2017) : 0,15 %", url: 'https://www.unedic.org/ged/documents/circulars/pdf/PRE-CIRC-Ci2017-19.pdf' },
  Ags2024_01_01: { label: "Décision du conseil d'administration de l'AGS du 27 novembre 2023 (communiqué de l'AGS) : 0,20 %", url: 'https://www.ags-garantie-salaires.org/files/ags-theme/ags/2023/CP%20AGS%20Taux%20de%20cotisation%20AGS%200,20.pdf' },
  Ags2024_07_01: { label: "Décision du conseil d'administration de l'AGS du 18 juin 2024 (communiqué de l'AGS), taux maintenu en 2026 (communiqué du 17 décembre 2025) : 0,25 %", url: 'https://www.ags-garantie-salaires.org/files/ags-theme/ags/2024/CP%20taux%20de%20cotisation%20AGS%20025%20.pdf' },
}

/** AGIRC-ARRCO agreement of 17 November 2017 (KALI), by the version of its articles 32 and 35 in force. */
const ANI_2017_VERSIONS: Record<Exclude<AgircArrcoTranches.Texte['tag'], 'AucunTexte'>, { art32: string; art35: string }> = {
  Agircarrco2019_01_01: { art32: 'KALIARTI000036731893', art35: 'KALIARTI000036731898' },
  Agircarrco2024_12_18: { art32: 'KALIARTI000051451421', art35: 'KALIARTI000051451419' },
  Agircarrco2025_06_19: { art32: 'KALIARTI000052361580', art35: 'KALIARTI000052361578' },
}
const ANI_2017 = 'Accord national interprofessionnel du 17 novembre 2017 relatif au régime AGIRC-ARRCO de retraite complémentaire (étendu par arrêté du 24 avril 2018)'
function agircArrcoSources(asOf: R.CDate): LawSource[] {
  const { texte } = AgircArrcoTranches.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return []
  const v = ANI_2017_VERSIONS[texte.tag]
  return [
    kali(`${ANI_2017}, art. 32`, v.art32),
    kali(`${ANI_2017}, art. 35`, v.art35),
    kali(`${ANI_2017}, art. 36`, 'KALIARTI000036731899'),
    kali(`${ANI_2017}, art. 37`, 'KALIARTI000036731900'),
    kali(`${ANI_2017}, art. 38`, 'KALIARTI000036731799'),
    { label: 'Circulaire Agirc-Arrco 2019-1-DRJ du 9 janvier 2019, fiche 4, II.1 (arrondi des taux répartis)', url: 'https://www.agirc-arrco.fr/wp-content/uploads/2021/10/2019-1-DRJ_Reglementation__applicable_aux_entreprises.pdf' },
  ]
}
const ANI_PREVOYANCE = kali('Accord national interprofessionnel du 17 novembre 2017 relatif à la prévoyance des cadres, art. 1er', 'KALIARTI000036732016')

/** A rate as a percentage with at most four decimals: 0,0055 gives 0.55. */
const percent = (d: R.Decimal) => Number((d.num * 1_000_000n) / d.den) / 10_000

/** A Catala decimal as a number with at most four decimals. */
const number = (d: R.Decimal) => Number((d.num * 10_000n) / d.den) / 10_000

/** A non-negative number with at most four decimals as a Catala decimal. */
function decimal(n: number, name: string): R.Decimal {
  if (!Number.isFinite(n) || n < 0) throw new RangeError(`${name} must be a non-negative number, got ${n}`)
  return new R.Decimal(BigInt(Math.round(n * 10_000)), 10_000n)
}

function year(n: number): bigint {
  if (!Number.isInteger(n) || n < 1900 || n > 2200) throw new RangeError(`year must be a calendar year, got ${n}`)
  return BigInt(n)
}

/** The monthly plafond de la sécurité sociale on `asOf` (the yearly arrêté, socialSecurityCeiling), unless the caller gives the ceiling of the pay period. */
function ceilingOf(asOf: R.CDate, ceilingCents: number | undefined): bigint | null {
  if (ceilingCents !== undefined) {
    if (ceilingCents <= 0) throw new RangeError('ceilingCents must be positive')
    return money(ceilingCents, 'ceilingCents')
  }
  return monthlyCeilingOn(asOf)
}

const min = (a: bigint, b: bigint) => (a < b ? a : b)

/** Whether the threshold of a measure applies, from the headcount the caller gives (employerThresholds); null when no threshold is in force. */
function thresholdApplies(input: { asOf: string; headcount?: number; previousFiveYears?: readonly number[] }, measure: HeadcountMeasure): boolean | null {
  if (input.headcount === undefined) throw new RangeError(`give the headcount (or the flag of the threshold) for ${measure}`)
  const r = employerThresholds({ asOf: input.asOf, headcount: input.headcount, previousFiveYears: input.previousFiveYears })
  if (!r.applicable) return null
  const t = r.thresholds.find((x) => x.measure === measure)
  return t ? t.applies : null
}

// Unemployment insurance and AGS (Code du travail art. L5422-9, L3253-18; conventions d'assurance chômage, AGS)

export interface UnemploymentInsurance {
  /** Plafond de la sécurité sociale of the pay period used for the ceiling. */
  ceilingCents: number
  /** Gross pay up to four times the ceiling. */
  baseCents: number
  employerCents: number
  /** 0 since 1 January 2019 for the general case (L5422-9 keeps employee contributions for its 2° to 4° only). */
  employeeCents: number
  agsCents: number
  /** Rates of the base up to four ceilings, basis points (unemploymentInsuranceRates). */
  employerRateBp: number
  employeeRateBp: number
  agsRateBp: number
}

/** A rate in basis points, exact to 0,0001 basis point: 0,0405 gives 405. */
const bp = (d: R.Decimal) => Number((d.num * 100_000_000n) / d.den) / 10_000

/** The texts of the unemployment insurance outside the code in force on `asOf`: employer rate, ceiling multiple, sources; null when none applies. */
function unemploymentRules(asOf: R.CDate): { employerRate: R.Decimal; ceilingMultiple: bigint; sources: LawSource[] } | null {
  const r2024 = Reglement2024Taux.tauxContribution({ dateAppreciationIn: asOf })
  if (r2024.applicable) {
    const a = Reglement2024Assiette.assiette({ dateAppreciationIn: asOf, remunerationsIn: 0n, plafondIn: 0n })
    return { employerRate: r2024.tauxEmployeur, ceilingMultiple: a.multiplePlafond, sources: [REGLEMENT_2024_49, REGLEMENT_2024_50_1, CONVENTION_2024_11] }
  }
  const r2019 = Reglement2019Taux.tauxContribution({ dateAppreciationIn: asOf })
  if (r2019.applicable) {
    const a = Reglement2019Assiette.assiette({ dateAppreciationIn: asOf, remunerationsIn: 0n, plafondIn: 0n })
    return { employerRate: r2019.tauxEmployeur, ceilingMultiple: a.multiplePlafond, sources: [REGLEMENT_2019_49, REGLEMENT_2019_50_1, DECRET_2019_797_5] }
  }
  const c = Unedic2017.contributions({ dateAppreciationIn: asOf })
  if (c.applicable) {
    // 4 % plus the contribution exceptionnelle temporaire of 0,05 %, both employer-only.
    return { employerRate: R.addRat(c.tauxEmployeur, c.tauxContributionExceptionnelle), ceilingMultiple: c.multiplePlafond, sources: [UNEDIC_2017] }
  }
  return null
}

/** The AGS rate on `asOf` and its source, or null. */
function agsRule(asOf: R.CDate): { rate: R.Decimal; source: LawSource } | null {
  const r = Ags.tauxCotisation({ dateAppreciationIn: asOf })
  if (!r.applicable) return null
  const { texte } = Ags.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return null
  return { rate: r.taux, source: AGS_SOURCES[texte.tag] }
}

/** An amount times a rate, rounded to the nearest cent. */
const times = (amount: bigint, rate: R.Decimal) => R.multMonRat(amount, rate)

/**
 * Rates of the unemployment insurance (employer and employee) and of the AGS
 * on the pay up to four plafonds de la sécurité sociale, in basis points
 * (Code du travail art. L5422-9, L3253-18; rates of the convention
 * d'assurance chômage of 14 April 2017 until 31 October 2019, of the
 * règlement annexed to décret n° 2019-797 from 1 November 2019, of the
 * règlement général annexed to the convention of 15 November 2024 for
 * periods from 1 May 2025, and of the board of the AGS). The bonus-malus
 * modulation of the employer rate (L5422-12) is not applied.
 */
export function unemploymentInsuranceRates(input: { asOf: string }): Dated<{ employerRateBp: number; employeeRateBp: number; agsRateBp: number; ceilingMultiple: number }> {
  const asOf = day(input.asOf)
  const { texte } = Chomage.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const rules = unemploymentRules(asOf)
  const ags = agsRule(asOf)
  if (rules === null || ags === null) return { applicable: false, asOf: input.asOf }
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [
      versionSource('travail_l5422_9', 'Code du travail, art. L5422-9', texte.tag),
      art('Code du travail, art. L3253-18', 'LEGIARTI000018767219'),
      ...rules.sources,
      ags.source,
    ],
    employerRateBp: bp(rules.employerRate),
    employeeRateBp: 0,
    agsRateBp: bp(ags.rate),
    ceilingMultiple: Number(rules.ceilingMultiple),
  }
}

/**
 * Employer contributions to unemployment insurance and to the AGS on a gross
 * pay: base capped at four times the plafond de la sécurité sociale of the
 * period (Code du travail art. L5422-9; the ceiling and the rates of the
 * texts of unemploymentInsuranceRates), each amount rounded to the nearest
 * cent. The modulation of the employer rate (bonus-malus, art. L5422-12) and
 * the schemes of annexes VIII and X are not computed.
 */
export function unemploymentInsurance(input: { asOf: string; grossCents: number; ceilingCents?: number }): Dated<UnemploymentInsurance> {
  const asOf = day(input.asOf)
  const { texte } = Chomage.texteApplicable({ dateAppreciationIn: asOf })
  const pass = ceilingOf(asOf, input.ceilingCents)
  if (texte.tag === 'AucunTexte' || pass === null) return { applicable: false, asOf: input.asOf }
  const rules = unemploymentRules(asOf)
  const ags = agsRule(asOf)
  if (rules === null || ags === null) return { applicable: false, asOf: input.asOf }
  const gross = money(input.grossCents, 'grossCents')
  const base = Chomage.assiette({ dateAppreciationIn: asOf, remunerationBruteIn: gross, plafondIn: pass * rules.ceilingMultiple }).assiette
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [
      versionSource('travail_l5422_9', 'Code du travail, art. L5422-9', texte.tag),
      art('Code du travail, art. L3253-18', 'LEGIARTI000018767219'),
      ...rules.sources,
      ags.source,
    ],
    ceilingCents: cents(pass),
    baseCents: cents(base),
    employerCents: cents(times(base, rules.employerRate)),
    employeeCents: 0,
    agsCents: cents(times(base, ags.rate)),
    employerRateBp: bp(rules.employerRate),
    employeeRateBp: 0,
    agsRateBp: bp(ags.rate),
  }
}

// Contribution au dialogue social (C. trav. art. L2135-15-1, D2135-34)

/**
 * Employer contribution to the financing of trade unions and employers'
 * organisations ("contribution au dialogue social"): 0,016 % of the pay in
 * the base of CSS art. L242-1 (C. trav. art. D2135-34; the contribution of
 * art. L2135-10, II until 15 February 2025, of art. L2135-15-1, I since,
 * whose rate an agreement or a decree sets between 0,014 % and 0,02 %: no
 * text other than D2135-34 sets it). Rounded to the nearest cent.
 */
export function dialogueSocialContribution(input: { asOf: string; baseCents: number }): Dated<{ rateBp: number; contributionCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = DialogueSocial.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = DialogueSocial.contributionDialogueSocial({ dateAppreciationIn: asOf, assietteIn: money(input.baseCents, 'baseCents') })
  const ids = { Travaild213534_2015_01_01: 'LEGIARTI000030045816', Travaild213534_2015_02_01: 'LEGIARTI000030190792' } as const
  const law = input.asOf >= '2025-02-16'
    ? art('Code du travail, art. L2135-15-1, I', 'LEGIARTI000051179031')
    : { label: 'Code du travail, art. L2135-10, II (rédaction antérieure au 16 février 2025)', url: 'https://www.legifrance.gouv.fr/codes/section_lc/LEGITEXT000006072050/LEGISCTA000028694706/' }
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [art('Code du travail, art. D2135-34', ids[texte.tag]), law],
    rateBp: Number((r.taux.num * 1_000_000n) / r.taux.den) / 100,
    contributionCents: cents(r.contribution),
  }
}

// AGIRC-ARRCO complementary pension (ANI of 17 November 2017)

export interface ComplementaryPensionShare {
  /** Pension contribution on tranche 1 (up to the ceiling) and tranche 2 (from 1 to 8 ceilings). */
  tranche1Cents: number
  tranche2Cents: number
  /** Contribution d'équilibre général on each tranche. */
  cegTranche1Cents: number
  cegTranche2Cents: number
  /** Contribution d'équilibre technique: on tranches 1 and 2 when the pay exceeds the ceiling. */
  cetCents: number
  /** APEC, cadres only: 0,036 % employer and 0,024 % employee up to four ceilings (Agirc-Arrco circulars, from 2021), or the rates of `apec` when given; 0 when neither applies. */
  apecCents: number
}

export interface ComplementaryPension {
  ceilingCents: number
  tranche1BaseCents: number
  tranche2BaseCents: number
  employer: ComplementaryPensionShare
  employee: ComplementaryPensionShare
}

/**
 * Rates of the APEC contribution of cadres, percent, and the number of
 * ceilings its base is capped at: an override of the rates of the
 * Agirc-Arrco circulars of the parameters of the year (0,036 % employer,
 * 0,024 % employee, up to four ceilings, held from 2021), for instance for a
 * year before 2021, which no held text covers.
 */
export interface ApecRates {
  employerPercent: number
  employeePercent: number
  ceilingMultiple: number
}

const APEC_SOURCES: Record<Exclude<Apec.Texte['tag'], 'AucunTexte'>, LawSource> = {
  Agircarrcoapec2021_01_01: { label: 'Circulaire Agirc-Arrco 2020-22-DRJ du 31 décembre 2020, paramètres 2020-2021 : cotisation Apec (protocole Agirc-Apec)', url: 'https://www.agirc-arrco.fr/wp-content/uploads/2021/11/2020-22-DRJ_Circulaire_Parametres-2020-2021.pdf' },
  Agircarrcoapec2025_01_01: { label: 'Circulaire Agirc-Arrco 2024-18-DRJ du 23 décembre 2024, paramètres 2025 : cotisation Apec (protocole Agirc-Arrco - Apec du 24 avril 2024)', url: 'https://www.agirc-arrco.fr/storage/2024/12/CirculaireAgircArrco2024_18drj.pdf' },
  Agircarrcoapec2026_01_01: { label: 'Circulaire Agirc-Arrco 2025-16-SG-DRJ du 30 octobre 2025, paramètres 2026 : cotisation Apec (protocole Agirc-Arrco - Apec du 24 avril 2024)', url: 'https://www.agirc-arrco.fr/storage/CirculaireAgircArrco2025-16sg-drj.pdf' },
}

/** The AGIRC-ARRCO rates split between employer and employee on `asOf` (articles 36 to 38, circular 2019-1-DRJ), or null before 2019. */
function agircArrcoRates(asOf: R.CDate) {
  const r = AgircArrcoRepartition.tauxRepartis({ dateAppreciationIn: asOf })
  return r.applicable ? r : null
}

/** A percentage with at most four decimals as a rate: 0.036 gives 0,00036. */
function percentRate(n: number, name: string): R.Decimal {
  if (!Number.isFinite(n) || n < 0 || n > 100) throw new RangeError(`${name} must be a percentage from 0 to 100, got ${n}`)
  return new R.Decimal(BigInt(Math.round(n * 10_000)), 1_000_000n)
}

/** The APEC rates on `asOf`: those of `override` when given, else those of the circular in force, with its source; null when neither. */
function apecOf(asOf: R.CDate, override: ApecRates | undefined): { employer: R.Decimal; employee: R.Decimal; multiple: bigint; source?: LawSource } | null {
  if (override !== undefined) {
    if (!Number.isInteger(override.ceilingMultiple) || override.ceilingMultiple < 1) throw new RangeError(`apec.ceilingMultiple must be a positive integer, got ${override.ceilingMultiple}`)
    return { employer: percentRate(override.employerPercent, 'apec.employerPercent'), employee: percentRate(override.employeePercent, 'apec.employeePercent'), multiple: BigInt(override.ceilingMultiple) }
  }
  const r = Apec.cotisation({ dateAppreciationIn: asOf, remunerationIn: 0n, plafondIn: 0n })
  const { texte } = Apec.texteApplicable({ dateAppreciationIn: asOf })
  if (!r.applicable || texte.tag === 'AucunTexte') return null
  return { employer: r.tauxEmployeur, employee: r.tauxSalarie, multiple: r.multiplePlafond, source: APEC_SOURCES[texte.tag] }
}

/**
 * AGIRC-ARRCO contributions on a gross pay, employer and employee shares:
 * pension and CEG on tranche 1 and tranche 2, CET when the pay exceeds the
 * ceiling (agreement of 17 November 2017, art. 32 and 35 to 38; the standard
 * split, 60 % employer and 40 % employee, the split rates rounded to the
 * hundredth by the Agirc-Arrco circular 2019-1-DRJ; a company agreement may
 * set another split), and APEC for a cadre (0,036 % employer and 0,024 %
 * employee up to four ceilings, Agirc-Arrco circulars of the parameters of
 * the year, held from 2021; `apec` overrides them). Each amount rounded to the
 * nearest cent. No rule before 2019.
 */
export function complementaryPension(input: { asOf: string; grossCents: number; executive: boolean; ceilingCents?: number; apec?: ApecRates }): Dated<ComplementaryPension> {
  const asOf = day(input.asOf)
  const pass = ceilingOf(asOf, input.ceilingCents)
  if (pass === null) return { applicable: false, asOf: input.asOf }
  const rates = agircArrcoRates(asOf)
  if (rates === null) return { applicable: false, asOf: input.asOf }
  const apec = apecOf(asOf, input.apec)
  const raw = money(input.grossCents, 'grossCents')
  const gross = raw < 0n ? 0n : raw
  const t = AgircArrcoTranches.tranches({ dateAppreciationIn: asOf, assietteIn: gross, plafondIn: pass })
  const cetDue = AgircArrcoContributions.contributionTechniqueDue({ dateAppreciationIn: asOf, remunerationIn: gross, plafondIn: pass }).due
  const apecBase = apec ? min(gross, pass * apec.multiple) : 0n
  const share = (side: 'employeur' | 'salarie', apecRate: R.Decimal | undefined): ComplementaryPensionShare => ({
    tranche1Cents: cents(times(t.tranche1, rates.tranche1[side])),
    tranche2Cents: cents(times(t.tranche2, rates.tranche2[side])),
    cegTranche1Cents: cents(times(t.tranche1, rates.cegTranche1[side])),
    cegTranche2Cents: cents(times(t.tranche2, rates.cegTranche2[side])),
    cetCents: cetDue ? cents(times(t.tranche1 + t.tranche2, rates.cet[side])) : 0,
    apecCents: input.executive && apecRate ? cents(times(apecBase, apecRate)) : 0,
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: 'AGIRC-ARRCO 2019',
    sources: [...agircArrcoSources(asOf), ...(input.executive && apec?.source ? [apec.source] : [])],
    ceilingCents: cents(pass),
    tranche1BaseCents: cents(t.tranche1),
    tranche2BaseCents: cents(t.tranche2),
    employer: share('employeur', apec?.employer),
    employee: share('salarie', apec?.employee),
  }
}

export interface ComplementaryPensionRateShare {
  /** Pension contribution on tranche 1 (up to the ceiling) and tranche 2 (from 1 to 8 ceilings), percent. */
  tranche1Percent: number
  tranche2Percent: number
  /** Contribution d'équilibre général on each tranche, percent. */
  cegTranche1Percent: number
  cegTranche2Percent: number
  /** Contribution d'équilibre technique, on tranches 1 and 2 when the pay exceeds the ceiling, percent. */
  cetPercent: number
  /** APEC (cadres), percent: 0,036 employer and 0,024 employee (Agirc-Arrco circulars, from 2021), or the rates of `apec`; 0 when neither applies. */
  apecPercent: number
}

export interface ComplementaryPensionRates {
  employer: ComplementaryPensionRateShare
  employee: ComplementaryPensionRateShare
  /**
   * Employer rates on tranche 1 within the réduction générale (CSS art.
   * D241-7, I: the contributions of the régimes de retraite complémentaire of
   * art. L921-4 it covers): pension and CEG of tranche 1, percent (6,01 from
   * 2019).
   */
  generalReductionPercent: number
}

/**
 * AGIRC-ARRCO rates in force on `asOf`, employer and employee shares (the
 * standard split of the agreement of 17 November 2017, 60 % and 40 %,
 * rounded by the circular 2019-1-DRJ), as `complementaryPension` applies
 * them, with the APEC rates (Agirc-Arrco circulars, or `apec`); and the employer
 * rate in the scope of the réduction générale, for its split between the
 * URSSAF and the supplementary pension (generalReductionSplit). No rule
 * before 2019.
 */
export function complementaryPensionRates(input: { asOf: string; apec?: ApecRates }): Dated<ComplementaryPensionRates> {
  const asOf = day(input.asOf)
  const rates = agircArrcoRates(asOf)
  if (rates === null) return { applicable: false, asOf: input.asOf }
  const apec = apecOf(asOf, input.apec)
  const share = (side: 'employeur' | 'salarie', apecRate: R.Decimal | undefined): ComplementaryPensionRateShare => ({
    tranche1Percent: percent(rates.tranche1[side]),
    tranche2Percent: percent(rates.tranche2[side]),
    cegTranche1Percent: percent(rates.cegTranche1[side]),
    cegTranche2Percent: percent(rates.cegTranche2[side]),
    cetPercent: percent(rates.cet[side]),
    apecPercent: apecRate ? percent(apecRate) : 0,
  })
  const employer = share('employeur', apec?.employer)
  return {
    applicable: true,
    asOf: input.asOf,
    version: 'AGIRC-ARRCO 2019',
    sources: [...agircArrcoSources(asOf), ...(apec?.source ? [apec.source] : [])],
    employer,
    employee: share('salarie', apec?.employee),
    generalReductionPercent: percent(R.addRat(rates.tranche1.employeur, rates.cegTranche1.employeur)),
  }
}

/**
 * Mandatory death cover of cadres: the employer pays 1,50 % of tranche 1 (pay
 * up to the plafond de la sécurité sociale) to a provident scheme (agreement
 * of 17 November 2017 on the prévoyance des cadres, art. 1er, in force from
 * 1 January 2019), rounded to the nearest cent. The contract of the company
 * may provide more. No rule before 2019.
 */
export function executiveDeathCover(input: { asOf: string; grossCents: number; ceilingCents?: number }): Dated<{ ceilingCents: number; baseCents: number; ratePercent: number; employerCents: number }> {
  const asOf = day(input.asOf)
  const pass = ceilingOf(asOf, input.ceilingCents)
  if (pass === null) return { applicable: false, asOf: input.asOf }
  const r = PrevoyanceCadres.cotisation({ dateAppreciationIn: asOf, remunerationIn: money(input.grossCents, 'grossCents'), plafondIn: pass })
  if (!r.applicable) return { applicable: false, asOf: input.asOf }
  return {
    applicable: true,
    asOf: input.asOf,
    version: 'ANI prévoyance des cadres 2017',
    sources: [ANI_PREVOYANCE],
    ceilingCents: cents(pass),
    baseCents: cents(r.assiette),
    ratePercent: percent(r.taux),
    employerCents: cents(r.montant),
  }
}

// Training contributions (Code du travail art. L6331-1, L6331-3, L6331-6)

export interface Contribution {
  ratePercent: number
  baseCents: number
  contributionCents: number
}

/**
 * Contribution à la formation professionnelle: 0,55 % of the pay for an
 * employer of fewer than eleven employees, apprentices' pay left out (Code du
 * travail art. L6331-1), 1 % from eleven employees, apprentices' pay included
 * (art. L6331-3); until 2021 the pay exempt from taxe sur les salaires under
 * CGI art. 231 bis L was left out too. `elevenOrMore` is the threshold as
 * headcountThreshold gives it. Rounded to the nearest cent; the articles give
 * no rounding. Instead of `elevenOrMore`, the caller may give the annual
 * `headcount` (and `previousFiveYears`): the threshold and its crossing are
 * then those of employerThresholds.
 */
export function trainingContribution(input: { asOf: string; payCents: number; apprenticePayCents?: number; article231BisLPayCents?: number; elevenOrMore?: boolean; headcount?: number; previousFiveYears?: readonly number[] }): Dated<Contribution> {
  const asOf = day(input.asOf)
  const pay = money(input.payCents, 'payCents')
  const exempt = money(input.article231BisLPayCents ?? 0, 'article231BisLPayCents')
  const elevenOrMore = input.elevenOrMore ?? thresholdApplies(input, 'training_contribution')
  if (elevenOrMore === null) return { applicable: false, asOf: input.asOf }
  if (elevenOrMore) {
    const { texte } = Form11.texteApplicable({ dateAppreciationIn: asOf })
    if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
    const r = Form11.contribution({ dateAppreciationIn: asOf, revenuActiviteIn: pay, remunerations231BisLIn: exempt })
    return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [versionSource('travail_l6331_3', 'Code du travail, art. L6331-3', texte.tag)], ratePercent: percent(r.taux), baseCents: cents(r.assiette), contributionCents: cents(r.montant) }
  }
  const { texte } = FormMoins11.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = FormMoins11.contribution({ dateAppreciationIn: asOf, revenuActiviteIn: pay, remunerationsApprentisIn: money(input.apprenticePayCents ?? 0, 'apprenticePayCents'), remunerations231BisLIn: exempt })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [versionSource('travail_l6331_1', 'Code du travail, art. L6331-1', texte.tag)], ratePercent: percent(r.taux), baseCents: cents(r.assiette), contributionCents: cents(r.montant) }
}

/**
 * Contribution to the compte personnel de formation on fixed-term contracts
 * ("CPF-CDD"): 1 % of the pay of the holders of a fixed-term contract (Code du
 * travail art. L6331-6). `fixedTermPayCents` leaves out the contracts that do
 * not give rise to it (seasonal jobs, contracts listed by decree). Rounded to
 * the nearest cent; the article gives no rounding.
 */
export function fixedTermTrainingContribution(input: { asOf: string; fixedTermPayCents: number }): Dated<Contribution> {
  const asOf = day(input.asOf)
  const { texte } = CpfCdd.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const pay = money(input.fixedTermPayCents, 'fixedTermPayCents')
  const r = CpfCdd.contribution({ dateAppreciationIn: asOf, revenuActiviteCddIn: pay })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [versionSource('travail_l6331_6', 'Code du travail, art. L6331-6', texte.tag)], ratePercent: percent(r.taux), baseCents: pay < 0n ? 0 : cents(pay), contributionCents: cents(r.montant) }
}

// Apprenticeship tax (Code du travail art. L6241-1, L6241-1-1, L6241-2) and CSA (art. L6242-1)

export interface ApprenticeshipTax {
  ratePercent: number
  /** Apprentices' pay is left out of the base (fewer than eleven employees, or a mutuelle from 16 February 2025). */
  apprenticesExempt: boolean
  baseCents: number
  taxCents: number
  /** Base and tax as declared: rounded to the nearest euro (CSS art. L133-10), the tax computed on the rounded base. */
  declaredBaseCents: number
  declaredTaxCents: number
  /** Rates of the part principale (0,59) and of the solde (0,09) on the base, in percent (art. L6241-2, I and II, from 2022); null for an establishment of Alsace-Moselle, which art. L6241-2 does not split. */
  mainPartRatePercent: number | null
  balanceRatePercent: number | null
  /** Part principale (0,59 %) and solde (0,09 %), in cents; null for an establishment of Alsace-Moselle, which art. L6241-2 does not split. */
  mainPartCents: number | null
  balanceCents: number | null
  declaredMainPartCents: number | null
  declaredBalanceCents: number | null
}

/**
 * Taxe d'apprentissage of an establishment from 2022: 0,68 % of the pay
 * (0,44 % in Bas-Rhin, Haut-Rhin and Moselle), apprentices' pay left out for
 * an employer of fewer than eleven employees (Code du travail art.
 * L6241-1-1; instead of `underEleven`, the caller may give the annual
 * `headcount`, compared with the threshold of the article), split between the part principale paid with each period's
 * contributions and the solde paid once a year (art. L6241-2). No rule here
 * before 2022 (CGI art. 1599 ter A and following).
 */
export function apprenticeshipTax(input: { asOf: string; payCents: number; apprenticePayCents?: number; underEleven?: boolean; headcount?: number; mutual?: boolean; alsaceMoselle?: boolean }): Dated<ApprenticeshipTax> {
  const asOf = day(input.asOf)
  const { texte } = Ta.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const alsaceMoselle = input.alsaceMoselle ?? false
  const elevenOrMore = input.underEleven === undefined ? thresholdApplies(input, 'apprenticeship_tax_apprentices') : !input.underEleven
  if (elevenOrMore === null) return { applicable: false, asOf: input.asOf }
  const r = Ta.taxe({ dateAppreciationIn: asOf, revenuActiviteIn: money(input.payCents, 'payCents'), remunerationsApprentisIn: money(input.apprenticePayCents ?? 0, 'apprenticePayCents'), moinsDeOnzeSalariesIn: !elevenOrMore, mutuelleIn: input.mutual ?? false, alsaceMoselleIn: alsaceMoselle })
  const sources = [versionSource('travail_l6241_1_1', 'Code du travail, art. L6241-1-1', texte.tag), art('Code de la sécurité sociale, art. L133-10', 'LEGIARTI000029956107')]
  const parts = alsaceMoselle ? null : TaParts.parts({ dateAppreciationIn: asOf, assietteIn: r.assiette, taxeIn: r.montant })
  if (parts) sources.push(versionSource('travail_l6241_2', 'Code du travail, art. L6241-2', parts.texte.tag))
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources,
    ratePercent: percent(r.taux),
    apprenticesExempt: r.apprentisExoneres,
    baseCents: cents(r.assiette),
    taxCents: cents(r.montant),
    declaredBaseCents: cents(r.assietteDeclaree),
    declaredTaxCents: cents(r.montantDeclare),
    mainPartRatePercent: parts ? percent(parts.tauxPartPrincipale) : null,
    balanceRatePercent: parts ? percent(parts.tauxSolde) : null,
    mainPartCents: parts ? cents(parts.partPrincipale) : null,
    balanceCents: parts ? cents(parts.solde) : null,
    declaredMainPartCents: parts ? cents(parts.partPrincipaleDeclaree) : null,
    declaredBalanceCents: parts ? cents(parts.soldeDeclare) : null,
  }
}

/**
 * Monthly exemption from the taxe d'apprentissage (Code du travail art.
 * L6241-1, IV, from 2022): an employer with at least one apprentice owes no
 * tax for a month whose pay does not exceed six times the monthly SMIC.
 */
export function apprenticeshipTaxMonthlyExemption(input: { asOf: string; hasApprentice: boolean; monthlyPayCents: number; monthlyMinimumWageCents: number }): Dated<{ exempt: boolean; limitCents: number }> {
  const asOf = day(input.asOf)
  const r = TaExo.exonerationMensuelle({ dateAppreciationIn: asOf, occupeUnApprentiIn: input.hasApprentice, remunerationsDuMoisIn: money(input.monthlyPayCents, 'monthlyPayCents'), smicMensuelIn: money(input.monthlyMinimumWageCents, 'monthlyMinimumWageCents') })
  if (!r.regleDansCeTexte) return { applicable: false, asOf: input.asOf }
  return { applicable: true, asOf: input.asOf, version: r.texte.tag, sources: [versionSource('travail_l6241_1', 'Code du travail, art. L6241-1, IV', r.texte.tag)], exempt: r.exoneration, limitCents: cents(r.plafond) }
}

export interface ApprenticeshipSurcharge {
  /** Share of work-study employees in the headcount, in percent. */
  quotaPercent: number
  /** At least 3 % of work-study employees, up by at least 10 % over a year: no contribution. */
  progressExemption: boolean
  liable: boolean
  ratePercent: number
  contributionCents: number
  declaredBaseCents: number
  declaredContributionCents: number
}

/**
 * Contribution supplémentaire à l'apprentissage of a company of at least 250
 * employees whose work-study employees are under 5 % of the headcount (Code
 * du travail art. L6242-1, from 2022): 0,4 % under 1 % (0,6 % above 2 000
 * employees), 0,2 %, 0,1 % then 0,05 %; rates at 52 % in Alsace-Moselle. The
 * two thresholds are those of headcountThreshold on the headcount of the year
 * the contribution is due for. Declared amounts rounded to the euro.
 */
export function apprenticeshipSurcharge(input: {
  asOf: string
  atLeast250: boolean
  above2000: boolean
  headcount: number
  workStudyHeadcount: number
  previousWorkStudyHeadcount: number
  baseCents: number
  alsaceMoselle?: boolean
}): Dated<ApprenticeshipSurcharge> {
  const asOf = day(input.asOf)
  const r = Csa.contribution({
    dateAppreciationIn: asOf,
    auMoins250SalariesIn: input.atLeast250,
    plusDe2000SalariesIn: input.above2000,
    effectifIn: decimal(input.headcount, 'headcount'),
    effectifAlternantsIn: decimal(input.workStudyHeadcount, 'workStudyHeadcount'),
    effectifAlternantsAnneePrecedenteIn: decimal(input.previousWorkStudyHeadcount, 'previousWorkStudyHeadcount'),
    assietteIn: money(input.baseCents, 'baseCents'),
    alsaceMoselleIn: input.alsaceMoselle ?? false,
  })
  if (!r.regleDansCeTexte) return { applicable: false, asOf: input.asOf }
  return {
    applicable: true,
    asOf: input.asOf,
    version: r.texte.tag,
    sources: [versionSource('travail_l6242_1', 'Code du travail, art. L6242-1', r.texte.tag), art('Code de la sécurité sociale, art. L133-10', 'LEGIARTI000029956107')],
    quotaPercent: percent(r.quotient),
    progressExemption: r.exonerationProgression,
    liable: r.redevable,
    ratePercent: percent(r.taux),
    contributionCents: cents(r.montant),
    declaredBaseCents: cents(r.assietteDeclaree),
    declaredContributionCents: cents(r.montantDeclare),
  }
}

// Headcount (CSS art. L130-1 and R130-1)

/**
 * Annual headcount of an employer (CSS art. R130-1, I): the average of the
 * headcounts of the months of the previous calendar year, months without any
 * employee left out, cut to two decimals.
 */
export function annualHeadcount(input: { asOf: string; monthlyHeadcounts: readonly number[] }): Dated<{ headcount: number; monthsCounted: number }> {
  const asOf = day(input.asOf)
  const r = Effectif.effectifAnnuel({ dateAppreciationIn: asOf, effectifsMensuelsIn: input.monthlyHeadcounts.map((n, i) => decimal(n, `monthlyHeadcounts[${i}]`)) })
  if (r.texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  return { applicable: true, asOf: input.asOf, version: r.texte.tag, sources: [versionSource('securite_sociale_r130_1', 'Code de la sécurité sociale, art. R130-1, I', r.texte.tag)], headcount: number(r.effectif), monthsCounted: input.monthlyHeadcounts.filter((n) => n > 0).length }
}

/**
 * Share of an employee in the headcount of a month (CSS art. R130-1, II):
 * the working-time fraction (1 full time) in proportion of the days of the
 * month the person was employed.
 */
export function monthlyHeadcountShare(input: { asOf: string; workingTimeFraction: number; daysEmployed: number; daysInMonth: number }): Dated<{ share: number }> {
  const asOf = day(input.asOf)
  if (!Number.isInteger(input.daysEmployed) || !Number.isInteger(input.daysInMonth)) throw new RangeError('daysEmployed and daysInMonth must be whole numbers')
  const r = Effectif.partDuSalarie({ dateAppreciationIn: asOf, quotiteIn: decimal(input.workingTimeFraction, 'workingTimeFraction'), joursEmployesIn: BigInt(input.daysEmployed), joursDuMoisIn: BigInt(input.daysInMonth) })
  if (r.texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  return { applicable: true, asOf: input.asOf, version: r.texte.tag, sources: [versionSource('securite_sociale_r130_1', 'Code de la sécurité sociale, art. R130-1, II', r.texte.tag)], share: number(r.part) }
}

/**
 * Whether a headcount threshold applies to an employer in a year (CSS art.
 * L130-1, II, from 2020): crossing it upwards counts only once it has been
 * reached for five consecutive calendar years, and a year below it starts
 * the five years again. `previousFiveYears` are the annual headcounts of the
 * five years before, fewer when the employer did not exist. The transitional
 * rules of the loi n° 2019-486 (employers already above a threshold in 2019)
 * are not applied.
 */
export function headcountThreshold(input: { asOf: string; threshold: number; headcount: number; previousFiveYears: readonly number[] }): Dated<{ reachedThisYear: boolean; applies: boolean }> {
  const asOf = day(input.asOf)
  if (input.previousFiveYears.length > 5) throw new RangeError('previousFiveYears holds at most five years')
  const r = Seuil.franchissementSeuil({ dateAppreciationIn: asOf, seuilIn: decimal(input.threshold, 'threshold'), effectifAnneeIn: decimal(input.headcount, 'headcount'), effectifsCinqAnneesPrecedentesIn: input.previousFiveYears.map((n, i) => decimal(n, `previousFiveYears[${i}]`)) })
  if (r.texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  return { applicable: true, asOf: input.asOf, version: r.texte.tag, sources: [versionSource('securite_sociale_l130_1', 'Code de la sécurité sociale, art. L130-1, II', r.texte.tag)], reachedThisYear: r.seuilAtteintCetteAnnee, applies: r.seuilPrisEnCompte }
}

// Taxe sur les salaires (CGI art. 231, 231 A, 1679, 1679 A)

export type PayrollTaxTerritory = 'mainland' | 'guadeloupe_martinique_reunion' | 'guyane_mayotte'

const TERRITORY = { mainland: Ts.Territoire.Metropole, guadeloupe_martinique_reunion: Ts.Territoire.GuadeloupeMartiniqueReunion, guyane_mayotte: Ts.Territoire.GuyaneMayotte }

/**
 * Limits of the higher rates of the taxe sur les salaires for the pay of
 * `year` (CGI art. 231, 2 bis): known from 2019 to the last year the article
 * holds; not applicable for a year whose limits are not published yet.
 */
export function payrollTaxThresholds(input: { year: number }): Dated<{ lowerCents: number; upperCents: number }> {
  const asOf = `${input.year}-12-31`
  const r = Ts.seuils({ millesimeIn: year(input.year) })
  if (!r.seuilsConnus) return { applicable: false, asOf }
  return { applicable: true, asOf, version: r.texte.tag, sources: [versionSource('cgi_231', 'CGI, art. 231, 2 bis', r.texte.tag)], lowerCents: cents(r.seuilBas), upperCents: cents(r.seuilHaut) }
}

export interface PayrollTaxOnEmployee {
  normalRatePercent: number
  /** Annual pay taxed at the normal rate, at 8,50 % and at 13,60 %. */
  normalBaseCents: number
  firstHigherBaseCents: number
  secondHigherBaseCents: number
  /** Tax on this pay before the rapport d'assujettissement, each bracket rounded to the nearest cent. */
  taxCents: number
}

/**
 * Taxe sur les salaires on the annual pay of one employee, before the
 * rapport d'assujettissement: 4,25 % up to the lower limit, 8,50 % between
 * the limits, 13,60 % above (CGI art. 231, 1 and 2 bis); overseas, one rate
 * of 2,95 % or 2,55 % (art. 231, 5). The law gives no rounding: form 2502
 * adds the bases of all employees per bracket and rounds bases and taxes to
 * the euro, which the bases returned here allow.
 */
export function payrollTaxOnEmployee(input: { year: number; annualPayCents: number; territory?: PayrollTaxTerritory }): Dated<PayrollTaxOnEmployee> {
  const asOf = `${input.year}-12-31`
  const pay = money(input.annualPayCents, 'annualPayCents')
  if (pay < 0n) throw new RangeError('annualPayCents must not be negative')
  const r = Ts.taxeIndividuelle({ millesimeIn: year(input.year), territoireIn: TERRITORY[input.territory ?? 'mainland'](null), remunerationAnnuelleIn: pay })
  if (!r.seuilsConnus) return { applicable: false, asOf }
  return {
    applicable: true,
    asOf,
    version: r.texte.tag,
    sources: [versionSource('cgi_231', 'CGI, art. 231', r.texte.tag)],
    normalRatePercent: percent(r.tauxNormal),
    normalBaseCents: cents(r.baseTauxNormal),
    firstHigherBaseCents: cents(r.basePremierTauxMajore),
    secondHigherBaseCents: cents(r.baseSecondTauxMajore),
    taxCents: cents(r.taxe),
  }
}

/**
 * Liability to the taxe sur les salaires for pay paid on `asOf` (CGI art.
 * 231, 1): liable when more than 10 % of the receipts of the previous
 * calendar year did not open a right to deduct VAT, unless the turnover of
 * that year is within the VAT franchise ceilings (`withinVatFranchise`).
 * `ratioPercent` is the exact rapport d'assujettissement; the truncation and
 * the table between 10 % and 20 % of BOI-TPS-TS-20-30 are doctrine, left to
 * the caller.
 */
export function payrollTaxLiability(input: { asOf: string; totalReceiptsCents: number; nonDeductibleReceiptsCents: number; withinVatFranchise: boolean }): Dated<{ liable: boolean; franchiseExemption: boolean; ratioPercent: number }> {
  const asOf = day(input.asOf)
  const r = Ts.assujettissement({ dateAppreciationIn: asOf, recettesTotalesIn: money(input.totalReceiptsCents, 'totalReceiptsCents'), recettesSansDroitADeductionIn: money(input.nonDeductibleReceiptsCents, 'nonDeductibleReceiptsCents'), dansLimitesFranchiseIn: input.withinVatFranchise })
  if (r.texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  return { applicable: true, asOf: input.asOf, version: r.texte.tag, sources: [versionSource('cgi_231', 'CGI, art. 231, 1', r.texte.tag)], liable: r.redevable, franchiseExemption: r.exonerationFranchise, ratioPercent: percent(r.rapport) }
}

/**
 * The rapport d'assujettissement as the administration admits it
 * (BOI-TPS-TS-20-30, doctrine, from its publication of 5 February 2025):
 * truncated to the whole percent (§ 80, a faculty of the employer), then,
 * between 10 % and 20 %, the share of the total pay taken as the base is
 * twice the excess over 10 % (§ 220 table); nothing at 10 % or below, the
 * rapport itself from 20 %. Not applicable before 5 February 2025.
 * The exact rapport is computed from the receipts, as payrollTaxLiability does.
 */
export function payrollTaxAdmittedRatio(input: { asOf: string; totalReceiptsCents: number; nonDeductibleReceiptsCents: number }): Dated<{ truncatedPercent: number; scaleApplies: boolean; payShareKeptPercent: number }> {
  const asOf = day(input.asOf)
  const exact = Ts.assujettissement({ dateAppreciationIn: asOf, recettesTotalesIn: money(input.totalReceiptsCents, 'totalReceiptsCents'), recettesSansDroitADeductionIn: money(input.nonDeductibleReceiptsCents, 'nonDeductibleReceiptsCents'), dansLimitesFranchiseIn: false })
  const r = Ts.rapportAdmis({ dateAppreciationIn: asOf, rapportIn: exact.rapport })
  if (!r.applicable) return { applicable: false, asOf: input.asOf }
  return {
    applicable: true,
    asOf: input.asOf,
    version: 'BOI-TPS-TS-20-30-20250205',
    sources: [{ label: 'BOI-TPS-TS-20-30, § 80 et § 220 (doctrine)', url: 'https://bofip.impots.gouv.fr/bofip/6693-PGP.html/identifiant=BOI-TPS-TS-20-30-20250205' }],
    truncatedPercent: percent(r.rapportTronque),
    scaleApplies: r.echelonnement,
    payShareKeptPercent: percent(r.partDesRemunerations),
  }
}

/**
 * Franchise and décote of the taxe sur les salaires (CGI art. 1679): nothing
 * due up to 1 200 € a year; up to 2 040 €, a décote of three quarters of the
 * difference between 2 040 € and the tax. Cents, the décote rounded to the
 * nearest cent (form 2502 rounds to the euro).
 */
export function payrollTaxRelief(input: { asOf: string; annualTaxCents: number }): Dated<{ franchise: boolean; decoteCents: number; dueCents: number }> {
  const asOf = day(input.asOf)
  const tax = money(input.annualTaxCents, 'annualTaxCents')
  if (tax < 0n) throw new RangeError('annualTaxCents must not be negative')
  const r = TsDecote.liquidation({ dateAppreciationIn: asOf, montantAnnuelIn: tax })
  if (r.texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  return { applicable: true, asOf: input.asOf, version: r.texte.tag, sources: [versionSource('cgi_1679', 'CGI, art. 1679', r.texte.tag)], franchise: r.franchise, decoteCents: cents(r.decote), dueCents: cents(r.taxeDue) }
}

/**
 * Abatement of the taxe sur les salaires of associations, foundations,
 * unions and mutuelles for the pay of `year` (CGI art. 1679 A): the tax,
 * after franchise and décote, is due only above the amount of the year. Not
 * applicable for a year whose amount is not published yet.
 */
export function payrollTaxAssociationAbatement(input: { year: number; taxCents: number }): Dated<{ abatementCents: number; dueCents: number }> {
  const asOf = `${input.year}-12-31`
  const r = TsAbattement.abattement({ millesimeIn: year(input.year), taxeIn: money(input.taxCents, 'taxCents') })
  if (!r.montantConnu) return { applicable: false, asOf }
  return { applicable: true, asOf, version: r.texte.tag, sources: [versionSource('cgi_1679_a', 'CGI, art. 1679 A', r.texte.tag)], abatementCents: cents(r.abattement), dueCents: cents(r.taxeExigible) }
}

/** Abatement of the taxe sur les salaires of associations, foundations, unions and mutuelles for the pay of `year` (CGI art. 1679 A), as payrollTaxAssociationAbatement applies it; not applicable for a year whose amount is not published yet. */
export function payrollTaxAssociationAbatementAmount(input: { year: number }): Dated<{ abatementCents: number }> {
  const asOf = `${input.year}-12-31`
  const r = TsAbattement.abattement({ millesimeIn: year(input.year), taxeIn: 0n })
  if (!r.montantConnu) return { applicable: false, asOf }
  return { applicable: true, asOf, version: r.texte.tag, sources: [versionSource('cgi_1679_a', 'CGI, art. 1679 A', r.texte.tag)], abatementCents: cents(r.abattement) }
}

/**
 * Exemption of the pay paid by a member of a VAT group (assujetti unique)
 * that would not be liable on its own, when at least 90 % of the group's
 * taxable turnover of the reference year opens a right to deduct (CGI art.
 * 231 A, from 16 February 2025). `inForceFrom` is the first day of the
 * article (its first version); the 90 % of 2° is payrollTaxVatGroupShare.
 */
export function payrollTaxVatGroupExemption(input: { asOf: string; liableOnItsOwn: boolean; deductibleTurnoverCents: number; taxableTurnoverCents: number }): Dated<{
  exempt: boolean
  deductibleSharePercent: number
  /** First day of CGI art. 231 A (yyyy-mm-dd): 2025-02-16. */
  inForceFrom: string
}> {
  const asOf = day(input.asOf)
  const r = TsMembre.exonerationMembre({ dateAppreciationIn: asOf, redevableHorsAssujettiUniqueIn: input.liableOnItsOwn, chiffreAffairesOuvrantDroitADeductionIn: money(input.deductibleTurnoverCents, 'deductibleTurnoverCents'), chiffreAffairesImposableIn: money(input.taxableTurnoverCents, 'taxableTurnoverCents') })
  if (r.texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  return { applicable: true, asOf: input.asOf, version: r.texte.tag, sources: [versionSource('cgi_231_a', 'CGI, art. 231 A', r.texte.tag)], exempt: r.exoneration, deductibleSharePercent: percent(r.partOuvrantDroit), inForceFrom: iso(r.premierJour) }
}

export interface PayrollTaxRates {
  /** Rates of art. 231, 1 (4,25 %; overseas 2,95 % or 2,55 %, art. 231, 5) and of 2 bis (8,50 % and 13,60 %; 0 overseas, 2 bis, second alinéa), in percent. */
  normalRatePercent: number
  /** Whether the higher rates of art. 231, 2 bis apply: not to employers established in the overseas departments (2 bis, second alinéa). */
  higherRatesApply: boolean
  firstHigherRatePercent: number
  secondHigherRatePercent: number
  /** Annual pay limits of the higher rates (art. 231, 2 bis). */
  lowerCents: number
  upperCents: number
}

/** Rates and pay limits of the taxe sur les salaires for the pay of `year` and the employer's territory (CGI art. 231, 1, 2 bis and 5: no higher rates overseas); not applicable for a year whose limits are not published yet. */
export function payrollTaxRates(input: { year: number; territory?: PayrollTaxTerritory }): Dated<PayrollTaxRates> {
  const asOf = `${input.year}-12-31`
  const r = Ts.taxeIndividuelle({ millesimeIn: year(input.year), territoireIn: TERRITORY[input.territory ?? 'mainland'](null), remunerationAnnuelleIn: 0n })
  if (!r.seuilsConnus) return { applicable: false, asOf }
  const limits = Ts.seuils({ millesimeIn: year(input.year) })
  return {
    applicable: true,
    asOf,
    version: r.texte.tag,
    sources: [versionSource('cgi_231', 'CGI, art. 231', r.texte.tag)],
    normalRatePercent: percent(r.tauxNormal),
    higherRatesApply: r.tauxMajoresApplicables,
    firstHigherRatePercent: percent(r.tauxPremierMajore),
    secondHigherRatePercent: percent(r.tauxSecondMajore),
    lowerCents: cents(limits.seuilBas),
    upperCents: cents(limits.seuilHaut),
  }
}

/** Share of the receipts of the previous year that must open a right to deduct VAT for the employer not to be liable (CGI art. 231, 1: 90 %, liable when more than 10 % do not). */
export function payrollTaxLiabilityShare(input: { asOf: string }): Dated<{ deductibleShareMinPercent: number; nonDeductibleShareAbovePercent: number }> {
  const asOf = day(input.asOf)
  if (Ts.texteApplicable({ dateAppreciationIn: asOf }).texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Ts.assujettissement({ dateAppreciationIn: asOf, recettesTotalesIn: 100n, recettesSansDroitADeductionIn: 0n, dansLimitesFranchiseIn: false })
  if (r.texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const share = percent(r.partAssujettieMinimale)
  return { applicable: true, asOf: input.asOf, version: r.texte.tag, sources: [versionSource('cgi_231', 'CGI, art. 231, 1', r.texte.tag)], deductibleShareMinPercent: share, nonDeductibleShareAbovePercent: Math.round((100 - share) * 10_000) / 10_000 }
}

/** Franchise (1 200 €), décote limit (2 040 €) and décote share (75 %) of the taxe sur les salaires (CGI art. 1679). */
export function payrollTaxReliefRules(input: { asOf: string }): Dated<{ franchiseUpToCents: number; decoteUpToCents: number; decoteSharePercent: number }> {
  const asOf = day(input.asOf)
  if (TsDecote.texteApplicable({ dateAppreciationIn: asOf }).texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = TsDecote.liquidation({ dateAppreciationIn: asOf, montantAnnuelIn: 0n })
  if (r.texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  return { applicable: true, asOf: input.asOf, version: r.texte.tag, sources: [versionSource('cgi_1679', 'CGI, art. 1679', r.texte.tag)], franchiseUpToCents: cents(r.seuilFranchise), decoteUpToCents: cents(r.seuilDecote), decoteSharePercent: percent(r.fractionDecote) }
}

/** Least share of the group's taxable turnover opening a right to deduct for the exemption of a member of a VAT group (CGI art. 231 A: 90 %), and the first day of the article (`inForceFrom`, 16 February 2025). */
export function payrollTaxVatGroupShare(input: { asOf: string }): Dated<{ deductibleShareMinPercent: number; inForceFrom: string }> {
  const asOf = day(input.asOf)
  const r = TsMembre.exonerationMembre({ dateAppreciationIn: asOf, redevableHorsAssujettiUniqueIn: false, chiffreAffairesOuvrantDroitADeductionIn: 100n, chiffreAffairesImposableIn: 100n })
  if (r.texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  return { applicable: true, asOf: input.asOf, version: r.texte.tag, sources: [versionSource('cgi_231_a', 'CGI, art. 231 A', r.texte.tag)], deductibleShareMinPercent: percent(r.partMinimale), inForceFrom: iso(r.premierJour) }
}

// Withholding of income tax at the default rate (CGI art. 204 H, III)

export type WithholdingTerritory = 'mainland' | 'guadeloupe_reunion_martinique' | 'guyane_mayotte'

const WITHHOLDING_TERRITORY = { mainland: Pas.Territoire.Metropole, guadeloupe_reunion_martinique: Pas.Territoire.GuadeloupeReunionMartinique, guyane_mayotte: Pas.Territoire.GuyaneMayotte }

/** First version of art. 204 H holding each grid (date at the end of its Texte constructor). */
const GRID_VERSION: Record<Exclude<Pas.Grille['tag'], 'AucuneGrille'>, keyof (typeof VERSION_IDS)['cgi_204_h']> = {
  Grille2019: '2019_01_01',
  Grille2020: '2020_01_01',
  Grille2021: '2020_12_31',
  Grille2022: '2022_01_01',
  Grille2023: '2023_01_01',
  Grille2024: '2024_01_01',
  Grille2025: '2025_02_16',
  Grille2026: '2026_02_21',
}

export interface DefaultWithholding {
  /** Grid applied: Grille2019 to Grille2026. */
  grid: string
  ratePercent: number
  /** Base after the abatement of short contracts; the base itself otherwise. */
  abatedBaseCents: number
  withholdingCents: number
}

/**
 * Income tax withheld at the default rate ("taux neutre", CGI art. 204 H,
 * III) on a pay paid on `asOf`, when the administration sent no rate: the
 * grid of the year (from 1 May in 2025 and 2026) and of the taxpayer's
 * territory, read on the base brought to one month (`periodMonths`, 1 by
 * default). `baseCents` is the net taxable pay (art. 204 F). For a fixed-term
 * contract of two months at most, `shortContract` deducts half the monthly
 * SMIC (`halfMonthlyMinimumWageCents`, published each year) and reads the
 * monthly grid without proration. Withholding rounded to the nearest cent;
 * the law gives no rounding.
 */
export function defaultWithholding(input: { asOf: string; baseCents: number; territory?: WithholdingTerritory; periodMonths?: number; shortContract?: boolean; halfMonthlyMinimumWageCents?: number }): Dated<DefaultWithholding> {
  const asOf = day(input.asOf)
  const base = money(input.baseCents, 'baseCents')
  if (base < 0n) throw new RangeError('baseCents must not be negative')
  const period = input.periodMonths ?? 1
  if (!(period > 0)) throw new RangeError('periodMonths must be positive')
  const short = input.shortContract ?? false
  if (short && input.halfMonthlyMinimumWageCents === undefined) throw new RangeError('halfMonthlyMinimumWageCents is required for a short contract')
  const r = Pas.tauxNeutre({
    dateAppreciationIn: asOf,
    territoireIn: WITHHOLDING_TERRITORY[input.territory ?? 'mainland'](null),
    baseIn: base,
    proportionPeriodeIn: decimal(period, 'periodMonths'),
    contratCourtIn: short,
    demiSmicMensuelIn: money(input.halfMonthlyMinimumWageCents ?? 0, 'halfMonthlyMinimumWageCents'),
  })
  if (r.grille.tag === 'AucuneGrille') return { applicable: false, asOf: input.asOf }
  return {
    applicable: true,
    asOf: input.asOf,
    version: r.texte.tag,
    sources: [art('CGI, art. 204 H, III', VERSION_IDS.cgi_204_h[GRID_VERSION[r.grille.tag]]), art('CGI, art. 204 F', 'LEGIARTI000036354271')],
    grid: r.grille.tag,
    ratePercent: percent(r.taux),
    abatedBaseCents: cents(r.baseApresAbattement),
    withholdingCents: cents(r.retenue),
  }
}

// Mandatory complementary health cover (CSS art. L911-7)

/**
 * Minimum share of the employer in the financing of the mandatory collective
 * health cover ("mutuelle obligatoire"): half of it, and whether the share
 * given reaches it (CSS art. L911-7, III, from 2016). The minimum
 * guarantees, the exemptions of affiliation, the Alsace-Moselle adaptations
 * and the exclusion of the employer's contribution from the contribution
 * base (CSS L242-1, II, 4°; D242-1) are not computed.
 */
export function healthCoverEmployerShare(input: { asOf: string; totalCents: number; employerCents: number }): Dated<{ minimumShareBp: number; minimumEmployerCents: number; compliant: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = HealthCover.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = HealthCover.financementEmployeur({ dateAppreciationIn: asOf, financementTotalIn: money(input.totalCents, 'totalCents'), partEmployeurIn: money(input.employerCents, 'employerCents') })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [art('CSS, art. L911-7, III', 'LEGIARTI000031686110')],
    minimumShareBp: Number((r.partMinimale.num * 10_000n) / r.partMinimale.den),
    minimumEmployerCents: cents(r.minimumEmployeur),
    compliant: r.conforme,
  }
}

// First year of hiring (CSS art. L130-1, I, al. 2)

/**
 * Headcount of an employer for a calendar year (CSS art. L130-1, I): in the
 * year of its first hire, the headcount at the last day of the month of that
 * hire; otherwise the annual average of R130-1 over the months of the
 * previous year. `monthlyHeadcounts` are those months, used only outside the
 * first year.
 */
export function yearHeadcount(input: { asOf: string; firstHireYear: boolean; headcountAtEndOfFirstHireMonth?: number; monthlyHeadcounts?: readonly number[] }): Dated<{ headcount: number }> {
  const asOf = day(input.asOf)
  const { texte } = Seuil.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Seuil.effectifDeLAnnee({
    dateAppreciationIn: asOf,
    anneeDeLaPremiereEmbaucheIn: input.firstHireYear,
    effectifFinDuMoisDeLaPremiereEmbaucheIn: decimal(input.headcountAtEndOfFirstHireMonth ?? 0, 'headcountAtEndOfFirstHireMonth'),
    effectifsMensuelsAnneePrecedenteIn: (input.monthlyHeadcounts ?? []).map((n, i) => decimal(n, `monthlyHeadcounts[${i}]`)),
  })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [versionSource('securite_sociale_l130_1', 'Code de la sécurité sociale, art. L130-1, I', texte.tag)], headcount: number(r.effectif) }
}

// Taxe sur les salaires: exempt pay (CGI art. 231 bis D to 231 bis V)

/**
 * Kind of pay an exemption of the taxe sur les salaires covers: the whole sum
 * for partial activity and unemployment allowances (231 bis D), CAE and
 * contrat d'avenir pay (231 bis N), CFA teachers (231 bis R), the advantage
 * of a reserved capital increase (231 bis S), technical industrial centres
 * (231 bis U), staff made available to a consular higher-education school
 * (231 bis V); an apprentice's pay (231 bis I); staff hired for a charity
 * event (231 bis L); a private employer's home employee (231 bis P); an
 * impatriate's bonus (231 bis Q).
 */
export type PayrollTaxExemptPay =
  | { kind: 'partial_activity_or_unemployment' }
  | { kind: 'cae_or_contrat_avenir' }
  | { kind: 'cfa_teacher' }
  | { kind: 'reserved_capital_increase' }
  | { kind: 'technical_industrial_centre' }
  | { kind: 'consular_school_staff' }
  | { kind: 'apprentice'; headcount: number; smicCents: number }
  | { kind: 'charity_event'; eligibleOrganisation: boolean; hiredForTheEvent: boolean }
  | { kind: 'home_employee'; employees: number; thirdPartyAssistance: boolean }
  | { kind: 'impatriate'; tookOfficeOn: string; article155BConditions: boolean; flatRateOption: boolean; exemptUnder155BCents: number }

const EXEMPT_LABEL = (letter: string) => `CGI, art. 231 bis ${letter}`

/**
 * The part of a pay that is exempt from the taxe sur les salaires, by the
 * kind of pay (CGI art. 231 bis D, I, L, N, P, Q, R, S, U, V). The kind is
 * the caller's qualification; the exempt part never exceeds the pay.
 */
export function payrollTaxExemption(input: { asOf: string; payCents: number } & PayrollTaxExemptPay): Dated<{ exemptCents: number; taxableCents: number }> {
  const asOf = day(input.asOf)
  const pay = money(input.payCents, 'payCents')
  if (pay < 0n) throw new RangeError('payCents must not be negative')
  const base = { dateAppreciationIn: asOf, remunerationIn: pay }
  type Rule = { texteApplicable: (i: { dateAppreciationIn: R.CDate }) => { texte: { tag: string } }; article: Article; letter: string; part: () => R.Money }
  const rule = ((): Rule => {
    switch (input.kind) {
      case 'partial_activity_or_unemployment': return { texteApplicable: TsBisD.texteApplicable, article: 'cgi_231_bis_d', letter: 'D', part: () => TsBisD.exoneration(base).partExoneree }
      case 'cae_or_contrat_avenir': return { texteApplicable: TsBisN.texteApplicable, article: 'cgi_231_bis_n', letter: 'N', part: () => TsBisN.exoneration(base).partExoneree }
      case 'cfa_teacher': return { texteApplicable: TsBisR.texteApplicable, article: 'cgi_231_bis_r', letter: 'R', part: () => TsBisR.exoneration(base).partExoneree }
      case 'reserved_capital_increase': return { texteApplicable: TsBisS.texteApplicable, article: 'cgi_231_bis_s', letter: 'S', part: () => TsBisS.exoneration(base).partExoneree }
      case 'technical_industrial_centre': return { texteApplicable: TsBisU.texteApplicable, article: 'cgi_231_bis_u', letter: 'U', part: () => TsBisU.exoneration(base).partExoneree }
      case 'consular_school_staff': return { texteApplicable: TsBisV.texteApplicable, article: 'cgi_231_bis_v', letter: 'V', part: () => TsBisV.exoneration(base).partExoneree }
      case 'apprentice': {
        const i = { ...base, effectifIn: decimal(input.headcount, 'headcount'), smicIn: money(input.smicCents, 'smicCents') }
        return { texteApplicable: TsBisI.texteApplicable, article: 'cgi_231_bis_i', letter: 'I', part: () => TsBisI.exoneration(i).partExoneree }
      }
      case 'charity_event': {
        const i = { ...base, organismeViseIn: input.eligibleOrganisation, recrutePourLaManifestationIn: input.hiredForTheEvent }
        return { texteApplicable: TsBisL.texteApplicable, article: 'cgi_231_bis_l', letter: 'L', part: () => TsBisL.exoneration(i).partExoneree }
      }
      case 'home_employee': {
        if (!Number.isSafeInteger(input.employees) || input.employees < 0) throw new RangeError(`employees must be a whole number, got ${input.employees}`)
        const i = { ...base, nombreDeSalariesIn: BigInt(input.employees), assistanceTiercePersonneIn: input.thirdPartyAssistance }
        return { texteApplicable: TsBisP.texteApplicable, article: 'cgi_231_bis_p', letter: 'P', part: () => TsBisP.exoneration(i).partExoneree }
      }
      case 'impatriate': {
        const i = { ...base, datePriseDeFonctionIn: day(input.tookOfficeOn), conditions155BIn: input.article155BConditions, optionForfaitaireIn: input.flatRateOption, montantExonere155BIn: money(input.exemptUnder155BCents, 'exemptUnder155BCents') }
        return { texteApplicable: TsBisQ.texteApplicable, article: 'cgi_231_bis_q', letter: 'Q', part: () => TsBisQ.exoneration(i).partExoneree }
      }
    }
  })()
  const { texte } = rule.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = { texte, partExoneree: rule.part() }
  const article = rule.article
  const letter = rule.letter
  const exempt = cents(r.partExoneree)
  return { applicable: true, asOf: input.asOf, version: r.texte.tag, sources: [versionSource(article, EXEMPT_LABEL(letter), r.texte.tag)], exemptCents: exempt, taxableCents: input.payCents - exempt }
}

// Taxe sur les salaires: relevé of a month or a quarter, annual regularisation (CGI ann. II art. 142 and 143)

/**
 * Tax of a relevé 2501 (CGI ann. II art. 142): the pay of the period at the
 * normal rate, and the higher rates on the twelfths of the yearly thresholds
 * of CGI art. 231 times the months of the period (1 for a month, 3 for a
 * quarter). Not applicable when the thresholds of `year` are not known.
 */
export function payrollTaxReleve(input: { asOf: string; year: number; payCents: number; months: number; territory?: PayrollTaxTerritory }): Dated<{ lowerThresholdCents: number; upperThresholdCents: number; firstHigherBaseCents: number; secondHigherBaseCents: number; normalTaxCents: number; increaseCents: number; taxCents: number }> {
  const asOf = day(input.asOf)
  const pay = money(input.payCents, 'payCents')
  if (pay < 0n) throw new RangeError('payCents must not be negative')
  if (!(input.months > 0)) throw new RangeError(`months must be positive, got ${input.months}`)
  const { texte } = TsReleve.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = TsReleve.taxeDuMois({ dateAppreciationIn: asOf, millesimeIn: year(input.year), territoireIn: TERRITORY[input.territory ?? 'mainland'](null), remunerationIn: pay, periodeEnMoisIn: decimal(input.months, 'months') })
  if (!r.seuilsConnus) return { applicable: false, asOf: input.asOf }
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [versionSource('cgian2_142', 'CGI, annexe II, art. 142', texte.tag)],
    lowerThresholdCents: cents(r.douziemeSeuilBas),
    upperThresholdCents: cents(r.douziemeSeuilHaut),
    firstHigherBaseCents: cents(r.basePremierTauxMajore),
    secondHigherBaseCents: cents(r.baseSecondTauxMajore),
    normalTaxCents: cents(r.taxeAuTauxNormal),
    increaseCents: cents(r.majoration),
    taxCents: cents(r.taxe),
  }
}

/**
 * Annual regularisation of the higher rates of the taxe sur les salaires for
 * an employee paid for only part of the year (CGI ann. II art. 143): the
 * higher-rate duties on the pay adjusted to a full year, within a ceiling,
 * keeping the lower of the two. `months` is the length of the period paid.
 * Not applicable for a year whose thresholds the article does not give.
 */
export function payrollTaxRegularisation(input: { year: number; annualPayCents: number; periodPayCents: number; months: number }): Dated<{ lowerThresholdCents: number; upperThresholdCents: number; dutiesCents: number; ceilingCents: number; increaseCents: number }> {
  const asOf = `${input.year}-12-31`
  if (!(input.months > 0 && input.months <= 12)) throw new RangeError(`months must be between 0 and 12, got ${input.months}`)
  const { texte } = TsRegularisation.texteApplicable({ dateAppreciationIn: day(asOf) })
  const r = TsRegularisation.regularisation({ millesimeIn: year(input.year), remunerationAnnuelleIn: money(input.annualPayCents, 'annualPayCents'), remunerationPeriodeIn: money(input.periodPayCents, 'periodPayCents'), moisPeriodeIn: decimal(input.months, 'months') })
  if (texte.tag === 'AucunTexte' || !r.seuilsConnus) return { applicable: false, asOf }
  return {
    applicable: true,
    asOf,
    version: texte.tag,
    sources: [versionSource('cgian2_143', 'CGI, annexe II, art. 143', texte.tag)],
    lowerThresholdCents: cents(r.seuilBas),
    upperThresholdCents: cents(r.seuilHaut),
    dutiesCents: cents(r.droits),
    ceilingCents: cents(r.plafond),
    increaseCents: cents(r.majoration),
  }
}

// Taxe sur les salaires: distinct sectors (BOI-TPS-TS-20-30, § 190 and § 200)

export interface PayrollTaxSector {
  payCents: number
  totalReceiptsCents: number
  nonDeductibleReceiptsCents: number
}

/**
 * Base of the taxe sur les salaires of an employer with distinct sectors of
 * activity for VAT: the pay of each sector times its own ratio, and the pay
 * common to several sectors times the general ratio. No CGI article gives
 * this rule; it is the doctrine of BOI-TPS-TS-20-30, § 190 and § 200 (CE, 28
 * July 1999), applicable from 5 February 2025.
 */
export function payrollTaxSectorBase(input: { asOf: string; sectors: readonly PayrollTaxSector[]; commonPayCents: number; totalReceiptsCents: number; nonDeductibleReceiptsCents: number }): Dated<{ generalRatioPercent: number; sectors: { ratioPercent: number; baseCents: number }[]; commonBaseCents: number; baseCents: number }> {
  const asOf = day(input.asOf)
  const r = Ts.assietteParSecteurs({
    dateAppreciationIn: asOf,
    secteursIn: input.sectors.map((x, i) => ({ remunerations: money(x.payCents, `sectors[${i}].payCents`), recettesTotales: money(x.totalReceiptsCents, `sectors[${i}].totalReceiptsCents`), recettesSansDroitADeduction: money(x.nonDeductibleReceiptsCents, `sectors[${i}].nonDeductibleReceiptsCents`) })),
    remunerationsCommunesIn: money(input.commonPayCents, 'commonPayCents'),
    recettesTotalesIn: money(input.totalReceiptsCents, 'totalReceiptsCents'),
    recettesSansDroitADeductionIn: money(input.nonDeductibleReceiptsCents, 'nonDeductibleReceiptsCents'),
  })
  if (!r.applicable) return { applicable: false, asOf: input.asOf }
  return {
    applicable: true,
    asOf: input.asOf,
    version: 'BOI-TPS-TS-20-30-20250205',
    sources: [{ label: 'BOI-TPS-TS-20-30, § 190 et § 200 (doctrine administrative)', url: 'https://bofip.impots.gouv.fr/bofip/5975-PGP.html/identifiant=BOI-TPS-TS-20-30-20250205' }],
    generalRatioPercent: percent(r.rapportGeneral),
    sectors: r.parSecteur.map((x) => ({ ratioPercent: percent(x.rapport), baseCents: cents(x.assiette) })),
    commonBaseCents: cents(r.assietteCommune),
    baseCents: cents(r.assiette),
  }
}

