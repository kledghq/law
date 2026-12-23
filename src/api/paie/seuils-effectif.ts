/**
 * Headcount thresholds of the employer's contributions, by date, each read
 * from the article that sets it (SeuilEffectif scope of its Catala module),
 * and whether an employer reaches them: the annual headcount of CSS art.
 * L130-1, I, and, for the thresholds that follow L130-1, II, the crossing
 * counted only after five consecutive calendar years (headcountThreshold).
 *
 * So a caller passes headcounts, not yes/no flags: `employerThresholds`
 * gives each measure's threshold and whether it applies.
 */

import * as R from '@kledg/catala-runtime'
import { art, day, type Dated, type LawSource } from '../commun/common.js'
import * as L6331_1 from '../../generated/Travail_l6331_1.js'
import * as L6331_3 from '../../generated/Travail_l6331_3.js'
import * as L6241_1_1 from '../../generated/Travail_l6241_1_1.js'
import * as L6242_1 from '../../generated/Travail_l6242_1.js'
import * as L137_15 from '../../generated/Securite_sociale_l137_15.js'
import * as L813_5 from '../../generated/Construction_et_de_l_habitation_l813_5.js'
import * as L2333_64 from '../../generated/General_des_collectivites_territoriales_l2333_64.js'
import * as L130_1 from '../../generated/Securite_sociale_l130_1.js'
import * as L5212_1 from '../../generated/Travail_l5212_1.js'
import * as L3322_2 from '../../generated/Travail_l3322_2.js'
import * as L313_1 from '../../generated/Construction_et_de_l_habitation_l313_1.js'

/**
 * - `training_contribution`: contribution à la formation professionnelle,
 *   0,55 % under the threshold (Code du travail art. L6331-1), 1 % from it
 *   (art. L6331-3);
 * - `apprenticeship_tax_apprentices`: under the threshold, apprentices' pay
 *   is left out of the taxe d'apprentissage (art. L6241-1-1);
 * - `additional_apprenticeship_contribution`: contribution supplémentaire à
 *   l'apprentissage from the threshold (art. L6242-1);
 * - `forfait_social_supplementary_benefits`: forfait social on the
 *   employer's prévoyance contributions from the threshold (CSS art.
 *   L137-15; rate 8 %, art. L137-16);
 * - `fnal_full_rate`: FNAL at 0,50 % of the whole pay from the threshold,
 *   0,10 % within the ceiling under it (CCH art. L813-5);
 * - `mobility_payment`: versement mobilité from the threshold (CGCT art.
 *   L2333-64);
 * - `disabled_employment`: obligation to employ disabled workers from the
 *   threshold (Code du travail art. L5212-1);
 * - `profit_sharing`: participation of the employees in the results from
 *   the threshold (Code du travail art. L3322-2);
 * - `housing_contribution`: participation des employeurs à l'effort de
 *   construction from the threshold (CCH art. L313-1).
 */
export type HeadcountMeasure =
  | 'training_contribution'
  | 'apprenticeship_tax_apprentices'
  | 'additional_apprenticeship_contribution'
  | 'forfait_social_supplementary_benefits'
  | 'fnal_full_rate'
  | 'mobility_payment'
  | 'disabled_employment'
  | 'profit_sharing'
  | 'housing_contribution'

interface Module {
  texteApplicable: (i: { dateAppreciationIn: R.CDate }) => { texte: { tag: string } }
  seuilEffectif: (i: { dateAppreciationIn: R.CDate }) => { applicable: boolean; seuil: R.Integer }
}

interface Measure {
  module: Module
  label: string
  ids: Record<string, string>
  /** The crossing of the threshold follows L130-1, II (five consecutive years); else the headcount of the year (L130-1, I). */
  fiveYears: boolean
}

const MEASURES: Record<HeadcountMeasure, Measure> = {
  training_contribution: { module: L6331_3, label: 'Code du travail, art. L6331-3', fiveYears: true, ids: { Travaill63313_2019_01_01: 'LEGIARTI000037387032', Travaill63313_2020_01_01: 'LEGIARTI000038610044', Travaill63313_2022_01_01: 'LEGIARTI000044981918' } },
  apprenticeship_tax_apprentices: { module: L6241_1_1, label: 'Code du travail, art. L6241-1-1', fiveYears: false, ids: { Travaill624111_2022_01_01: 'LEGIARTI000044981935', Travaill624111_2025_02_16: 'LEGIARTI000051227941' } },
  additional_apprenticeship_contribution: { module: L6242_1, label: 'Code du travail, art. L6242-1', fiveYears: true, ids: { Travaill62421_2014_08_10: 'LEGIARTI000029355070', Travaill62421_2022_01_01: 'LEGIARTI000043701803', Travaill62421_2023_12_31: 'LEGIARTI000048839886' } },
  forfait_social_supplementary_benefits: { module: L137_15, label: 'CSS, art. L137-15', fiveYears: true, ids: { Securitesocialel13715_2019_01_01: 'LEGIARTI000037947840', Securitesocialel13715_2020_01_01: 'LEGIARTI000038610242', Securitesocialel13715_2022_01_01: 'LEGIARTI000044626648', Securitesocialel13715_2023_09_01: 'LEGIARTI000047452686' } },
  fnal_full_rate: { module: L813_5, label: 'CCH, art. L813-5', fiveYears: true, ids: { Constructionetdelhabitationl8135_2019_09_01: 'LEGIARTI000038815002', Constructionetdelhabitationl8135_2020_01_01: 'LEGIARTI000038839912' } },
  mobility_payment: { module: L2333_64, label: 'CGCT, art. L2333-64', fiveYears: true, ids: { Generaldescollectivitesterritorialesl233364_2016_01_01: 'LEGIARTI000031843605', Generaldescollectivitesterritorialesl233364_2020_01_01: 'LEGIARTI000039802375', Generaldescollectivitesterritorialesl233364_2020_12_31: 'LEGIARTI000042913444' } },
  disabled_employment: { module: L5212_1, label: 'Code du travail, art. L5212-1', fiveYears: true, ids: { Travaill52121_2012_03_24: 'LEGIARTI000025578829', Travaill52121_2020_01_01: 'LEGIARTI000038610114', Travaill52121_2022_01_01: 'LEGIARTI000044982351' } },
  profit_sharing: { module: L3322_2, label: 'Code du travail, art. L3322-2', fiveYears: true, ids: { Travaill33222_2015_08_08: 'LEGIARTI000031012130', Travaill33222_2019_01_01: 'LEGIARTI000038613208' } },
  housing_contribution: { module: L313_1, label: 'CCH, art. L313-1', fiveYears: true, ids: { Constructionetdelhabitationl3131_2016_10_22: 'LEGIARTI000033282420', Constructionetdelhabitationl3131_2018_09_01: 'LEGIARTI000037075116', Constructionetdelhabitationl3131_2018_12_23: 'LEGIARTI000037949687', Constructionetdelhabitationl3131_2020_01_01: 'LEGIARTI000038610274' } },
}

const L130_1_IDS: Record<string, string> = { Securitesocialel1301_2020_01_01: 'LEGIARTI000038610270', Securitesocialel1301_2025_01_01: 'LEGIARTI000051287151' }

export interface HeadcountThreshold {
  measure: HeadcountMeasure
  /** Number of employees from which the measure changes. */
  threshold: number
  /** The crossing follows CSS art. L130-1, II: counted after five consecutive calendar years at or above it. */
  fiveYearRule: boolean
  version: string
  source: LawSource
}

function threshold(measure: HeadcountMeasure, asOf: R.CDate): HeadcountThreshold | null {
  const m = MEASURES[measure]
  const r = m.module.seuilEffectif({ dateAppreciationIn: asOf })
  if (!r.applicable) return null
  const tag = m.module.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  const id = m.ids[tag]
  if (!id) throw new RangeError(`Unknown version ${tag} of ${m.label}`)
  return { measure, threshold: Number(r.seuil), fiveYearRule: m.fiveYears, version: tag, source: art(m.label, id) }
}

/** The headcount thresholds in force on `asOf`, one per measure whose article applies that day. */
export function headcountThresholds(input: { asOf: string }): Dated<{ thresholds: HeadcountThreshold[] }> {
  const asOf = day(input.asOf)
  const thresholds = (Object.keys(MEASURES) as HeadcountMeasure[]).map((m) => threshold(m, asOf)).filter((t): t is HeadcountThreshold => t !== null)
  if (thresholds.length === 0) return { applicable: false, asOf: input.asOf }
  return { applicable: true, asOf: input.asOf, version: thresholds.map((t) => t.version).join(' '), sources: thresholds.map((t) => t.source), thresholds }
}

export interface EmployerThreshold extends HeadcountThreshold {
  /** The headcount of the year is at or above the threshold. */
  reachedThisYear: boolean
  /** The threshold applies to the employer this year (after the five years of L130-1, II, where they apply). */
  applies: boolean
}

function decimal(n: number, name: string): R.Decimal {
  if (!Number.isFinite(n) || n < 0) throw new RangeError(`${name} must be a non-negative number, got ${n}`)
  return new R.Decimal(BigInt(Math.round(n * 100)), 100n)
}

/**
 * Whether an employer reaches each headcount threshold in force on `asOf`.
 * `headcount` is the annual headcount of the year (CSS art. L130-1, I and
 * R130-1: annualHeadcount), `previousFiveYears` those of the five calendar
 * years before, most recent first or not (fewer when the employer did not
 * exist). Where L130-1, II applies (from 2020), a threshold reached applies
 * once reached five consecutive years; the transitional rules of the loi n°
 * 2019-486 for employers above a threshold in 2019 are not applied. Before
 * 2020, or for a measure that counts the year's headcount only, it applies as
 * soon as the year's headcount reaches it.
 */
export function employerThresholds(input: { asOf: string; headcount: number; previousFiveYears?: readonly number[] }): Dated<{ thresholds: EmployerThreshold[] }> {
  const asOf = day(input.asOf)
  const previous = input.previousFiveYears ?? []
  if (previous.length > 5) throw new RangeError('previousFiveYears holds at most five years')
  const all = headcountThresholds({ asOf: input.asOf })
  if (!all.applicable) return { applicable: false, asOf: input.asOf }
  const sources = [...all.sources]
  const l130Tag = L130_1.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  const thresholds = all.thresholds.map((t): EmployerThreshold => {
    const reached = input.headcount >= t.threshold
    if (!t.fiveYearRule || l130Tag === 'AucunTexte') return { ...t, reachedThisYear: reached, applies: reached }
    const r = L130_1.franchissementSeuil({
      dateAppreciationIn: asOf,
      seuilIn: decimal(t.threshold, 'threshold'),
      effectifAnneeIn: decimal(input.headcount, 'headcount'),
      effectifsCinqAnneesPrecedentesIn: previous.map((n, i) => decimal(n, `previousFiveYears[${i}]`)),
    })
    return { ...t, reachedThisYear: r.seuilAtteintCetteAnnee, applies: r.seuilPrisEnCompte }
  })
  if (l130Tag !== 'AucunTexte' && L130_1_IDS[l130Tag]) sources.push(art('CSS, art. L130-1, II', L130_1_IDS[l130Tag]))
  return { applicable: true, asOf: input.asOf, version: all.version, sources, thresholds }
}
