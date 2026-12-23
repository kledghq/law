/**
 * Legal interest rate (taux de l'intérêt légal, Code monétaire et financier
 * L313-2): the two rates the minister fixes by arrêté each semester, one for
 * the claims of natural persons not acting for professional needs, one for
 * every other case (a creditor acting for its business). Each arrêté from the
 * first semester of 2015 is in Catala under its article 1; the rates are
 * fractions (0.0262 for 2,62 %).
 */

import * as R from '@kledg/catala-runtime'
import { art, day, type Dated, type LawSource } from '../commun/common.js'
import { decimalOf, percentOf } from '../commun/decimals.js'
import * as A2015H1 from '../../generated/Arrete_2014_12_23_964913_1.js'
import * as A2015H2 from '../../generated/Arrete_2015_06_24_785042_1.js'
import * as A2016H1 from '../../generated/Arrete_2015_12_23_691930_1.js'
import * as A2016H2 from '../../generated/Arrete_2016_06_24_770232_1.js'
import * as A2017H1 from '../../generated/Arrete_2016_12_29_735433_1.js'
import * as A2017H2 from '../../generated/Arrete_2017_06_26_058592_1.js'
import * as A2018H1 from '../../generated/Arrete_2017_12_28_336005_1.js'
import * as A2018H2 from '../../generated/Arrete_2018_06_27_111972_1.js'
import * as A2019H1 from '../../generated/Arrete_2018_12_21_883620_1.js'
import * as A2019H2 from '../../generated/Arrete_2019_06_26_689341_1.js'
import * as A2020H1 from '../../generated/Arrete_2019_12_23_667408_1.js'
import * as A2020H2 from '../../generated/Arrete_2020_06_15_007291_1.js'
import * as A2021H1 from '../../generated/Arrete_2020_12_21_738880_1.js'
import * as A2021H2 from '../../generated/Arrete_2021_06_16_699419_1.js'
import * as A2022H1 from '../../generated/Arrete_2021_12_26_571483_1.js'
import * as A2022H2 from '../../generated/Arrete_2022_06_27_003556_1.js'
import * as A2023H1 from '../../generated/Arrete_2022_12_26_829005_1.js'
import * as A2023H2 from '../../generated/Arrete_2023_06_27_752803_1.js'
import * as A2024H1 from '../../generated/Arrete_2023_12_21_659680_1.js'
import * as A2024H2 from '../../generated/Arrete_2024_06_26_797659_.js'
import * as A2025H1 from '../../generated/Arrete_2024_12_17_793726_1.js'
import * as A2025H2 from '../../generated/Arrete_2025_06_19_783186_1.js'
import * as A2026H1 from '../../generated/Arrete_2025_12_15_165408_1.js'
import * as A2026H2 from '../../generated/Arrete_2026_06_26_341315_1.js'

import * as T2019Q1 from '../../generated/Avis_2019_03_27_273352_.js'
import * as T2019Q2 from '../../generated/Avis_2019_06_27_689989_.js'
import * as T2019Q3 from '../../generated/Avis_2019_09_25_127241_.js'
import * as T2019Q4 from '../../generated/Avis_2019_12_26_668565_.js'
import * as T2020Q1 from '../../generated/Avis_2999_01_01_756253_.js'
import * as T2020Q2 from '../../generated/Avis_2020_06_26_041729_.js'
import * as T2020Q3 from '../../generated/Avis_2020_09_25_365472_.js'
import * as T2020Q4 from '../../generated/Avis_2999_01_01_741224_.js'
import * as T2021Q1 from '../../generated/Avis_2021_03_26_291011_.js'
import * as T2021Q2 from '../../generated/Avis_2999_01_01_700038_.js'
import * as T2021Q3 from '../../generated/Avis_2021_09_27_106601_.js'
import * as T2021Q4 from '../../generated/Avis_2021_12_26_574006_.js'
import * as T2022Q1 from '../../generated/Avis_2022_03_28_423521_.js'
import * as T2022Q2 from '../../generated/Avis_2022_06_27_980902_.js'
import * as T2022Q3 from '../../generated/Avis_2999_01_01_338600_.js'
import * as T2022Q4 from '../../generated/Avis_2999_01_01_821890_.js'
import * as T2023Q1 from '../../generated/Avis_2023_03_24_351691_.js'
import * as T2023Q2 from '../../generated/Avis_2023_06_27_750146_.js'
import * as T2023Q3 from '../../generated/Avis_2023_09_28_119988_.js'
import * as T2023Q4 from '../../generated/Avis_2023_12_26_709275_.js'
import * as T2024Q1 from '../../generated/Avis_2024_03_27_332028_.js'
import * as T2024Q2 from '../../generated/Avis_2024_06_27_833497_.js'
import * as T2024Q3 from '../../generated/Avis_2999_01_01_270060_.js'
import * as T2024Q4 from '../../generated/Avis_2024_12_23_842814_.js'
import * as T2025Q1 from '../../generated/Avis_2025_03_26_384974_.js'
import * as T2025Q2 from '../../generated/Avis_2025_06_25_801483_.js'
import * as T2025Q3 from '../../generated/Avis_2025_09_26_304709_.js'
import * as T2025Q4 from '../../generated/Avis_2025_12_22_160376_.js'
import * as T2026Q1 from '../../generated/Avis_2026_03_26_724000_.js'
import * as T2026Q2 from '../../generated/Avis_2026_06_26_323743_.js'
import * as T2026Q3 from '../../generated/Avis_2026_09_25_903528_.js'

const CMF_L313_2 = art('Code monétaire et financier, art. L313-2', 'LEGIARTI000029401471')

function jorf(label: string, id: string): LawSource {
  return { label, url: `https://www.legifrance.gouv.fr/jorf/article_jo/${id}` }
}

interface LegalInterestRule {
  (input: { dateAppreciationIn: R.CDate }): { enVigueur: boolean; tauxParticuliers: R.Decimal; tauxAutresCas: R.Decimal }
}

/** The arrêtés, oldest first: the semester whose rates each fixes. */
const LEGAL_INTEREST_ORDERS: readonly { semester: string; version: string; rule: LegalInterestRule; source: LawSource }[] = [
  { semester: '2015-H1', version: 'Arrete_2014_12_23_964913_1', rule: A2015H1.tauxInteretLegal, source: art("Arrêté du 23 décembre 2014 relatif à la fixation du taux de l'intérêt légal, art. 1", 'LEGIARTI000030085592') },
  { semester: '2015-H2', version: 'Arrete_2015_06_24_785042_1', rule: A2015H2.tauxInteretLegal, source: art("Arrêté du 24 juin 2015 relatif à la fixation du taux de l'intérêt légal, art. 1", 'LEGIARTI000030788647') },
  { semester: '2016-H1', version: 'Arrete_2015_12_23_691930_1', rule: A2016H1.tauxInteretLegal, source: art("Arrêté du 23 décembre 2015 relatif à la fixation du taux de l'intérêt légal, art. 1", 'LEGIARTI000031833293') },
  { semester: '2016-H2', version: 'Arrete_2016_06_24_770232_1', rule: A2016H2.tauxInteretLegal, source: art("Arrêté du 24 juin 2016 relatif à la fixation du taux de l'intérêt légal, art. 1", 'LEGIARTI000032787679') },
  { semester: '2017-H1', version: 'Arrete_2016_12_29_735433_1', rule: A2017H1.tauxInteretLegal, source: jorf("Arrêté du 29 décembre 2016 relatif à la fixation du taux de l'intérêt légal, art. 1", 'JORFARTI000033735439') },
  { semester: '2017-H2', version: 'Arrete_2017_06_26_058592_1', rule: A2017H2.tauxInteretLegal, source: jorf("Arrêté du 26 juin 2017 relatif à la fixation du taux de l'intérêt légal, art. 1", 'JORFARTI000035058598') },
  { semester: '2018-H1', version: 'Arrete_2017_12_28_336005_1', rule: A2018H1.tauxInteretLegal, source: jorf("Arrêté du 28 décembre 2017 relatif à la fixation du taux de l'intérêt légal, art. 1", 'JORFARTI000036336011') },
  { semester: '2018-H2', version: 'Arrete_2018_06_27_111972_1', rule: A2018H2.tauxInteretLegal, source: jorf("Arrêté du 27 juin 2018 relatif à la fixation du taux de l'intérêt légal, art. 1", 'JORFARTI000037111978') },
  { semester: '2019-H1', version: 'Arrete_2018_12_21_883620_1', rule: A2019H1.tauxInteretLegal, source: jorf("Arrêté du 21 décembre 2018 relatif à la fixation du taux de l'intérêt légal, art. 1", 'JORFARTI000037883626') },
  { semester: '2019-H2', version: 'Arrete_2019_06_26_689341_1', rule: A2019H2.tauxInteretLegal, source: art("Arrêté du 26 juin 2019 relatif à la fixation du taux de l'intérêt légal, art. 1", 'LEGIARTI000038693074') },
  { semester: '2020-H1', version: 'Arrete_2019_12_23_667408_1', rule: A2020H1.tauxInteretLegal, source: art("Arrêté du 23 décembre 2019 relatif à la fixation du taux de l'intérêt légal, art. 1", 'LEGIARTI000039678345') },
  { semester: '2020-H2', version: 'Arrete_2020_06_15_007291_1', rule: A2020H2.tauxInteretLegal, source: jorf("Arrêté du 15 juin 2020 relatif à la fixation du taux de l'intérêt légal, art. 1", 'JORFARTI000042007297') },
  { semester: '2021-H1', version: 'Arrete_2020_12_21_738880_1', rule: A2021H1.tauxInteretLegal, source: jorf("Arrêté du 21 décembre 2020 relatif à la fixation du taux de l'intérêt légal, art. 1", 'JORFARTI000042738886') },
  { semester: '2021-H2', version: 'Arrete_2021_06_16_699419_1', rule: A2021H2.tauxInteretLegal, source: jorf("Arrêté du 16 juin 2021 relatif à la fixation du taux de l'intérêt légal, art. 1", 'JORFARTI000043699425') },
  { semester: '2022-H1', version: 'Arrete_2021_12_26_571483_1', rule: A2022H1.tauxInteretLegal, source: jorf("Arrêté du 26 décembre 2021 relatif à la fixation du taux de l'intérêt légal, art. 1", 'JORFARTI000044571489') },
  { semester: '2022-H2', version: 'Arrete_2022_06_27_003556_1', rule: A2022H2.tauxInteretLegal, source: jorf("Arrêté du 27 juin 2022 relatif à la fixation du taux de l'intérêt légal, art. 1", 'JORFARTI000046003561') },
  { semester: '2023-H1', version: 'Arrete_2022_12_26_829005_1', rule: A2023H1.tauxInteretLegal, source: jorf("Arrêté du 26 décembre 2022 relatif à la fixation du taux de l'intérêt légal, art. 1", 'JORFARTI000046829011') },
  { semester: '2023-H2', version: 'Arrete_2023_06_27_752803_1', rule: A2023H2.tauxInteretLegal, source: art("Arrêté du 27 juin 2023 relatif à la fixation du taux de l'intérêt légal, art. 1", 'LEGIARTI000047778728') },
  { semester: '2024-H1', version: 'Arrete_2023_12_21_659680_1', rule: A2024H1.tauxInteretLegal, source: jorf("Arrêté du 21 décembre 2023 relatif à la fixation du taux de l'intérêt légal, art. 1", 'JORFARTI000048659686') },
  { semester: '2024-H2', version: 'Arrete_2024_06_26_797659_', rule: A2024H2.tauxInteretLegal, source: jorf("Arrêté du 26 juin 2024 relatif à la fixation du taux de l'intérêt légal, article unique", 'JORFARTI000049797660') },
  { semester: '2025-H1', version: 'Arrete_2024_12_17_793726_1', rule: A2025H1.tauxInteretLegal, source: jorf("Arrêté du 17 décembre 2024 relatif à la fixation du taux de l'intérêt légal, art. 1", 'JORFARTI000050793735') },
  { semester: '2025-H2', version: 'Arrete_2025_06_19_783186_1', rule: A2025H2.tauxInteretLegal, source: jorf("Arrêté du 19 juin 2025 relatif à la fixation du taux de l'intérêt légal, art. 1", 'JORFARTI000051783195') },
  { semester: '2026-H1', version: 'Arrete_2025_12_15_165408_1', rule: A2026H1.tauxInteretLegal, source: art("Arrêté du 15 décembre 2025 relatif à la fixation du taux de l'intérêt légal, art. 1", 'LEGIARTI000053170766') },
  { semester: '2026-H2', version: 'Arrete_2026_06_26_341315_1', rule: A2026H2.tauxInteretLegal, source: art("Arrêté du 26 juin 2026 relatif à la fixation du taux de l'intérêt légal, art. 1", 'LEGIARTI000054352292') },
]

export interface LegalInterestRate {
  /** Semester the rates are fixed for: "2026-H1" (January to June) or "2026-H2". */
  semester: string
  /** 1° Claims of natural persons not acting for professional needs, a fraction. */
  privateIndividualRate: number
  /** 2° Every other case (a creditor acting for professional needs), a fraction. */
  otherCasesRate: number
}

/**
 * Legal interest rates of the semester of `asOf` (CMF L313-2), from the
 * arrêté fixing them; not applicable for a semester whose arrêté is not held
 * (before 2015, or not yet published: it is published at the end of the
 * previous semester). The arrêté fixes the rate of the whole semester, the
 * days before its publication included (the arrêté of 27 June 2022 was
 * published on 2 July).
 */
export function legalInterestRate(input: { asOf: string }): Dated<LegalInterestRate> {
  const asOf = day(input.asOf)
  for (const o of LEGAL_INTEREST_ORDERS) {
    const r = o.rule({ dateAppreciationIn: asOf })
    if (!r.enVigueur) continue
    return {
      applicable: true,
      asOf: input.asOf,
      version: o.version,
      sources: [o.source, CMF_L313_2],
      semester: o.semester,
      privateIndividualRate: decimalOf(r.tauxParticuliers),
      otherCasesRate: decimalOf(r.tauxAutresCas),
    }
  }
  return { applicable: false, asOf: input.asOf }
}

// Limit rate of the interest paid on the sums the associés leave with the
// company (CGI art. 39, 1, 3°; art. 212, I)

const CGI_39 = art('CGI, art. 39, 1, 3°', 'LEGIARTI000053542680')
const BOFIP_LIMIT_RATE: LawSource = { label: 'BOI-BIC-CHG-50-50-30, § 60 à 110 (doctrine : pondération par mois)', url: 'https://bofip.impots.gouv.fr/bofip/5505-PGP.html' }

interface TmpRule {
  (input: { dateAppreciationIn: R.CDate }): { publie: boolean; debutPeriode: R.CDate; finPeriode: R.CDate; taux: R.Decimal }
}

/**
 * Avis on usury of the Journal officiel whose paragraph "Taux moyen pratiqué
 * (TMP)" gives the average effective rate of the loans to companies of more
 * than two years at a variable rate over a calendar quarter, oldest first.
 */
const TMP_ORDERS: readonly { quarter: string; version: string; rule: TmpRule; source: LawSource }[] = [
  { quarter: '2019-Q1', version: 'Avis_2019_03_27_273352_', rule: T2019Q1.tauxMoyenPratique, source: jorf("Avis du 27 mars 2019 relatif à l'application des articles L. 314-6 du code de la consommation et L. 313-5-1 du code monétaire et financier concernant l'usure", 'JORFARTI000038273353') },
  { quarter: '2019-Q2', version: 'Avis_2019_06_27_689989_', rule: T2019Q2.tauxMoyenPratique, source: jorf("Avis du 27 juin 2019 relatif à l'application des articles L. 314-6 du code de la consommation et L. 313-5-1 du code monétaire et financier concernant l'usure", 'JORFARTI000038689990') },
  { quarter: '2019-Q3', version: 'Avis_2019_09_25_127241_', rule: T2019Q3.tauxMoyenPratique, source: jorf("Avis du 25 septembre 2019 relatif à l'application des articles L. 314-6 du code de la consommation et L. 313-5-1 du code monétaire et financier concernant l'usure", 'JORFARTI000039127242') },
  { quarter: '2019-Q4', version: 'Avis_2019_12_26_668565_', rule: T2019Q4.tauxMoyenPratique, source: jorf("Avis du 26 décembre 2019 relatif à l'application des articles L. 314-6 du code de la consommation et L. 313-5-1 du code monétaire et financier concernant l'usure", 'JORFARTI000039668566') },
  { quarter: '2020-Q1', version: 'Avis_2999_01_01_756253_', rule: T2020Q1.tauxMoyenPratique, source: jorf("Avis relatif à l'application des articles L. 314-6 du code de la consommation et L. 313-5-1 du code monétaire et financier concernant l'usure", 'JORFARTI000041756254') },
  { quarter: '2020-Q2', version: 'Avis_2020_06_26_041729_', rule: T2020Q2.tauxMoyenPratique, source: jorf("Avis du 26 juin 2020 relatif à l'application des articles L. 314-6 du code de la consommation et L. 313-5-1 du code monétaire et financier concernant l'usure", 'JORFARTI000042041730') },
  { quarter: '2020-Q3', version: 'Avis_2020_09_25_365472_', rule: T2020Q3.tauxMoyenPratique, source: jorf("Avis du 25 septembre 2020 relatif à l'application des articles L. 314-6 du code de la consommation et L. 313-5-1 du code monétaire et financier concernant l'usure", 'JORFARTI000042365473') },
  { quarter: '2020-Q4', version: 'Avis_2999_01_01_741224_', rule: T2020Q4.tauxMoyenPratique, source: jorf("Avis relatif à l'application des articles L. 314-6 du code de la consommation et L. 313-5-1 du code monétaire et financier concernant l'usure", 'JORFARTI000042741225') },
  { quarter: '2021-Q1', version: 'Avis_2021_03_26_291011_', rule: T2021Q1.tauxMoyenPratique, source: jorf("Avis du 26 mars 2021 relatif à l'application des articles L. 314-6 du code de la consommation et L. 313-5-1 du code monétaire et financier concernant l'usure", 'JORFARTI000043291012') },
  { quarter: '2021-Q2', version: 'Avis_2999_01_01_700038_', rule: T2021Q2.tauxMoyenPratique, source: jorf("Avis relatif à l'application des articles L. 314-6 du code de la consommation et L. 313-5-1 du code monétaire et financier concernant l'usure", 'JORFARTI000043700039') },
  { quarter: '2021-Q3', version: 'Avis_2021_09_27_106601_', rule: T2021Q3.tauxMoyenPratique, source: jorf("Avis du 27 septembre 2021 relatif à l'application des articles L. 314-6 du code de la consommation et L. 313-5-1 du code monétaire et financier concernant l'usure", 'JORFARTI000044106602') },
  { quarter: '2021-Q4', version: 'Avis_2021_12_26_574006_', rule: T2021Q4.tauxMoyenPratique, source: jorf("Avis du 26 décembre 2021 relatif à l'application des articles L. 314-6 du code de la consommation et L. 313-5-1 du code monétaire et financier concernant l'usure", 'JORFARTI000044574007') },
  { quarter: '2022-Q1', version: 'Avis_2022_03_28_423521_', rule: T2022Q1.tauxMoyenPratique, source: jorf("Avis du 28 mars 2022 relatif à l'application des articles L. 314-6 du code de la consommation et L. 313-5-1 du code monétaire et financier concernant l'usure", 'JORFARTI000045423522') },
  { quarter: '2022-Q2', version: 'Avis_2022_06_27_980902_', rule: T2022Q2.tauxMoyenPratique, source: jorf("Avis du 27 juin 2022 relatif à l'application des articles L. 314-6 du code de la consommation et L. 313-5-1 du code monétaire et financier concernant l'usure", 'JORFARTI000045980903') },
  { quarter: '2022-Q3', version: 'Avis_2999_01_01_338600_', rule: T2022Q3.tauxMoyenPratique, source: jorf("Avis relatif à l'application des articles L. 314-6 du code de la consommation et L. 313-5-1 du code monétaire et financier concernant l'usure", 'JORFARTI000046338601') },
  { quarter: '2022-Q4', version: 'Avis_2999_01_01_821890_', rule: T2022Q4.tauxMoyenPratique, source: jorf("Avis relatif à l'application des articles L. 314-6 du code de la consommation et L. 313-5-1 du code monétaire et financier concernant l'usure", 'JORFARTI000046821891') },
  { quarter: '2023-Q1', version: 'Avis_2023_03_24_351691_', rule: T2023Q1.tauxMoyenPratique, source: jorf("Avis du 24 mars 2023 relatif à l'application des articles L. 314-6 du code de la consommation et L. 313-5-1 du code monétaire et financier concernant l'usure", 'JORFARTI000047351692') },
  { quarter: '2023-Q2', version: 'Avis_2023_06_27_750146_', rule: T2023Q2.tauxMoyenPratique, source: jorf("Avis du 27 juin 2023 relatif à l'application des articles L. 314-6 du code de la consommation et L. 313-5-1 du code monétaire et financier concernant l'usure, et de l'arrêté du 27 janvier 2023 portant adoption de mesures transitoires sur le calcul de l'usure en application de l'article L. 314-8 du code de la consommation et de l'article L. 313-5 du code monétaire et financier", 'JORFARTI000047750147') },
  { quarter: '2023-Q3', version: 'Avis_2023_09_28_119988_', rule: T2023Q3.tauxMoyenPratique, source: jorf("Avis du 28 septembre 2023 relatif à l'application des articles L. 314-6 du code de la consommation et L. 313-5 du code monétaire et financier concernant l'usure et de l'arrêté du 27 juin 2023 modifiant l'arrêté du 26 janvier 2023 portant adoption des mesures transitoires sur le calcul de l'usure en application de l'article L. 314-8 du code de la consommation et de l'article L. 313-5 du code monétaire et financier", 'JORFARTI000048119989') },
  { quarter: '2023-Q4', version: 'Avis_2023_12_26_709275_', rule: T2023Q4.tauxMoyenPratique, source: jorf("Avis du 26 décembre 2023 relatif à l'application des articles L. 314-6 du code de la consommation et L. 313-5-1 du code monétaire et financier concernant l'usure", 'JORFARTI000048709276') },
  { quarter: '2024-Q1', version: 'Avis_2024_03_27_332028_', rule: T2024Q1.tauxMoyenPratique, source: jorf("Avis du 27 mars 2024 relatif à l'application des articles L. 314-6 du code de la consommation et L. 313-5-1 du code monétaire et financier concernant l'usure", 'JORFARTI000049332029') },
  { quarter: '2024-Q2', version: 'Avis_2024_06_27_833497_', rule: T2024Q2.tauxMoyenPratique, source: jorf("Avis du 27 juin 2024 relatif à l'application des articles L. 314-6 du code de la consommation et L. 313-5-1 du code monétaire et financier concernant l'usure", 'JORFARTI000049833498') },
  { quarter: '2024-Q3', version: 'Avis_2999_01_01_270060_', rule: T2024Q3.tauxMoyenPratique, source: jorf("Avis relatif à l'application des articles L. 314-6 du code de la consommation et L. 313-5-1 du code monétaire et financier concernant l'usure", 'JORFARTI000050270061') },
  { quarter: '2024-Q4', version: 'Avis_2024_12_23_842814_', rule: T2024Q4.tauxMoyenPratique, source: jorf("Avis du 23 décembre 2024 relatif à l'application des articles L. 314-6 du code de la consommation et L. 313-5-1 du code monétaire et financier concernant l'usure", 'JORFARTI000050842815') },
  { quarter: '2025-Q1', version: 'Avis_2025_03_26_384974_', rule: T2025Q1.tauxMoyenPratique, source: jorf("Avis du 26 mars 2025 relatif à l'application des articles L. 314-6 du code de la consommation et L. 313-5-1 du code monétaire et financier concernant l'usure", 'JORFARTI000051384975') },
  { quarter: '2025-Q2', version: 'Avis_2025_06_25_801483_', rule: T2025Q2.tauxMoyenPratique, source: jorf("Avis du 25 juin 2025 relatif à l'application des articles L. 314-6 du code de la consommation et L. 313-5-1 du code monétaire et financier concernant l'usure", 'JORFARTI000051801484') },
  { quarter: '2025-Q3', version: 'Avis_2025_09_26_304709_', rule: T2025Q3.tauxMoyenPratique, source: jorf("Avis du 26 septembre 2025 relatif à l'application des articles L. 314-6 du code de la consommation et L. 313-5-1 du code monétaire et financier concernant l'usure", 'JORFARTI000052304710') },
  { quarter: '2025-Q4', version: 'Avis_2025_12_22_160376_', rule: T2025Q4.tauxMoyenPratique, source: jorf("Avis du 22 décembre 2025 relatif à l'application des articles L. 314-6 du code de la consommation et L. 313-5-1 du code monétaire et financier concernant l'usure", 'JORFARTI000053160377') },
  { quarter: '2026-Q1', version: 'Avis_2026_03_26_724000_', rule: T2026Q1.tauxMoyenPratique, source: jorf("Avis du 26 mars 2026 relatif à l'application des articles L. 314-6 du code de la consommation et L. 313-5-1 du code monétaire et financier concernant l'usure", 'JORFARTI000053724001') },
  { quarter: '2026-Q2', version: 'Avis_2026_06_26_323743_', rule: T2026Q2.tauxMoyenPratique, source: jorf("Avis du 26 juin 2026 relatif à l'application des articles L. 314-6 du code de la consommation et L. 313-5-1 du code monétaire et financier concernant l'usure", 'JORFARTI000054323744') },
  { quarter: '2026-Q3', version: 'Avis_2026_09_25_903528_', rule: T2026Q3.tauxMoyenPratique, source: jorf("Avis du 25 septembre 2026 relatif à l'application des articles L. 314-6 du code de la consommation et L. 313-5-1 du code monétaire et financier concernant l'usure", 'JORFARTI000054903529') },
]

export interface PartnerInterestLimitRate {
  /** Month-weighted average of the quarterly rates, a fraction (to the billionth). */
  rate: number
  /** The same, rounded to the hundredth of a percent as the administration publishes it (0.0445 for 4,45 %). */
  roundedRate: number
  /** Months of the exercice counted. */
  months: number
  /** Quarter rates used, with the months each weighs. */
  quarters: { quarter: string; months: number; rate: number }[]
}

function quarterOf(year: number, month: number): string {
  return `${year}-Q${Math.floor((month - 1) / 3) + 1}`
}

/**
 * Limit rate of the interest on the sums the associés leave with the
 * company for an exercice (CGI art. 39, 1, 3°: "la moyenne annuelle des taux
 * effectifs moyens pratiqués [...] pour des prêts à taux variable aux
 * entreprises, d'une durée initiale supérieure à deux ans").
 *
 * The quarterly rates are those of the Journal officiel (avis on usury,
 * paragraph TMP), from the first quarter of 2019. The average weighs each
 * month of the exercice by the rate of its quarter (BOI-BIC-CHG-50-50-30 § 60
 * to 110, doctrine): the opening month counts whole, the closing month only
 * when the exercice closes on its last day; a month whose quarter rate is not
 * yet published on the closing day takes the last rate published by then.
 * Not applicable when a month falls before 2019 or the closing precedes the
 * opening.
 */
export function partnerInterestLimitRate(input: { openingDate: string; closingDate: string }): Dated<PartnerInterestLimitRate> {
  const opening = day(input.openingDate)
  const closing = day(input.closingDate)
  const na = { applicable: false as const, asOf: input.closingDate }
  if (input.closingDate < input.openingDate) return na
  const published = TMP_ORDERS.map((o) => ({ o, r: o.rule({ dateAppreciationIn: closing }) })).filter((x) => x.r.publie)
  if (published.length === 0) return na
  const byQuarter = new Map(published.map((x) => [x.o.quarter, x]))
  const last = published[published.length - 1]
  const lastDay = new Date(Date.UTC(closing.year, closing.month, 0)).getUTCDate()
  let y = opening.year
  let m = opening.month
  const endY = closing.year
  const endM = closing.month
  const weights = new Map<string, { x: (typeof published)[number]; months: number }>()
  let months = 0
  while (y < endY || (y === endY && m <= endM)) {
    const isClosingMonth = y === endY && m === endM
    if (!isClosingMonth || closing.day === lastDay) {
      const q = quarterOf(y, m)
      let x = byQuarter.get(q)
      if (x === undefined) {
        if (q < TMP_ORDERS[0].quarter || q < last.o.quarter) return na
        x = last
      }
      const w = weights.get(x.o.quarter) ?? { x, months: 0 }
      w.months += 1
      weights.set(x.o.quarter, w)
      months += 1
    }
    m += 1
    if (m > 12) {
      m = 1
      y += 1
    }
  }
  if (months === 0) return na
  // Quarterly rates are hundredths of a percent: sum in basis points, exactly.
  let sumBp = 0
  const quarters: PartnerInterestLimitRate['quarters'] = []
  for (const [quarter, w] of [...weights.entries()].sort()) {
    const bp = Math.round(percentOf(w.x.r.taux) * 100)
    sumBp += bp * w.months
    quarters.push({ quarter, months: w.months, rate: bp / 10_000 })
  }
  const roundedBp = Math.floor((2 * sumBp + months) / (2 * months))
  const versions = [...weights.values()].map((w) => w.x.o.version)
  return {
    applicable: true,
    asOf: input.closingDate,
    version: versions.join(' + '),
    sources: [CGI_39, ...[...weights.values()].map((w) => w.x.o.source), BOFIP_LIMIT_RATE],
    rate: Math.round((sumBp / months) * 100_000) / 1_000_000_000,
    roundedRate: roundedBp / 10_000,
    months,
    quarters,
  }
}
