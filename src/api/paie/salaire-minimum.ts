/**
 * Salaire minimum de croissance (SMIC) by date: the hourly amount set by the
 * yearly décrets "portant relèvement du salaire minimum de croissance" and by
 * the arrêtés of the revaluations during the year (Code du travail art.
 * L3231-5 to L3231-11), each one written in Catala under its text, from 1
 * January 2014; and the monthly amount for the legal working time (art.
 * L3242-1: hourly amount times 35 x 52 / 12, rounded to the cent), null
 * before 10 August 2016, when the article on the legal working time held
 * (L3121-27) starts.
 *
 * Every text stays in force once published (LEGI keeps none of them
 * repealed): the amount due on a day is the one of the latest text whose
 * date of effect ("à compter du ...") is on or before that day. A décret
 * published before its date of effect does not apply until then.
 */

import * as R from '@kledg/catala-runtime'
import { art, cents, day, iso, type Dated, type LawSource } from '../commun/common.js'
import * as L3242_1 from '../../generated/Travail_l3242_1.js'
import * as D2013_1190 from '../../generated/Decret_2013_1190_1.js'
import * as D2014_1569 from '../../generated/Decret_2014_1569_1.js'
import * as D2015_1688 from '../../generated/Decret_2015_1688_1.js'
import * as D2016_1818 from '../../generated/Decret_2016_1818_1.js'
import * as D2017_1719 from '../../generated/Decret_2017_1719_1.js'
import * as D2018_1173 from '../../generated/Decret_2018_1173_1.js'
import * as D2019_1387 from '../../generated/Decret_2019_1387_1.js'
import * as D2020_1598 from '../../generated/Decret_2020_1598_1.js'
import * as A2021_09_27 from '../../generated/Arrete_2021_09_27_126026_2.js'
import * as D2021_1741 from '../../generated/Decret_2021_1741_1.js'
import * as A2022_04_19 from '../../generated/Arrete_2022_04_19_602317_2.js'
import * as A2022_07_29 from '../../generated/Arrete_2022_07_29_113517_2.js'
import * as D2022_1608 from '../../generated/Decret_2022_1608_1.js'
import * as A2023_04_26 from '../../generated/Arrete_2023_04_26_495817_2.js'
import * as D2023_1216 from '../../generated/Decret_2023_1216_1.js'
import * as D2024_951 from '../../generated/Decret_2024_951_1.js'
import * as D2025_1228 from '../../generated/Decret_2025_1228_1.js'
import * as A2026_05_22 from '../../generated/Arrete_2026_05_22_126589_1.js'
import * as D2026_1082 from '../../generated/Decret_2026_1082_1.js'

interface SmicResult {
  applicable: boolean
  enVigueur: boolean
  montantFixe: boolean
  montantHoraire: bigint
  dateEffet: Parameters<typeof iso>[0]
}

interface SmicText {
  label: string
  /** LEGIARTI id of the article that sets the amount. */
  id: string
  version: string
  rule: (input: { dateAppreciationIn: ReturnType<typeof day>; mayotteIn: boolean }) => SmicResult
}

/** The texts held, oldest first. */
const TEXTS: readonly SmicText[] = [
  { label: 'Décret n° 2013-1190 du 19 décembre 2013, art. 1', id: 'LEGIARTI000028350447', version: 'Decret_2013_1190_1', rule: D2013_1190.salaireMinimum },
  { label: 'Décret n° 2014-1569 du 22 décembre 2014, art. 1', id: 'LEGIARTI000030058406', version: 'Decret_2014_1569_1', rule: D2014_1569.salaireMinimum },
  { label: 'Décret n° 2015-1688 du 17 décembre 2015, art. 1', id: 'LEGIARTI000031640909', version: 'Decret_2015_1688_1', rule: D2015_1688.salaireMinimum },
  { label: 'Décret n° 2016-1818 du 22 décembre 2016, art. 1', id: 'LEGIARTI000033709196', version: 'Decret_2016_1818_1', rule: D2016_1818.salaireMinimum },
  { label: 'Décret n° 2017-1719 du 20 décembre 2017, art. 1', id: 'LEGIARTI000036244107', version: 'Decret_2017_1719_1', rule: D2017_1719.salaireMinimum },
  { label: 'Décret n° 2018-1173 du 19 décembre 2018, art. 1', id: 'LEGIARTI000037838021', version: 'Decret_2018_1173_1', rule: D2018_1173.salaireMinimum },
  { label: 'Décret n° 2019-1387 du 18 décembre 2019, art. 1', id: 'LEGIARTI000039640195', version: 'Decret_2019_1387_1', rule: D2019_1387.salaireMinimum },
  { label: 'Décret n° 2020-1598 du 16 décembre 2020, art. 1', id: 'LEGIARTI000042682083', version: 'Decret_2020_1598_1', rule: D2020_1598.salaireMinimum },
  { label: 'Arrêté du 27 septembre 2021, art. 2', id: 'LEGIARTI000044131672', version: 'Arrete_2021_09_27_126026_2', rule: A2021_09_27.salaireMinimum },
  { label: 'Décret n° 2021-1741 du 22 décembre 2021, art. 1', id: 'LEGIARTI000044607970', version: 'Decret_2021_1741_1', rule: D2021_1741.salaireMinimum },
  { label: 'Arrêté du 19 avril 2022, art. 2', id: 'LEGIARTI000045602831', version: 'Arrete_2022_04_19_602317_2', rule: A2022_04_19.salaireMinimum },
  { label: 'Arrêté du 29 juillet 2022, art. 2', id: 'LEGIARTI000046123941', version: 'Arrete_2022_07_29_113517_2', rule: A2022_07_29.salaireMinimum },
  { label: 'Décret n° 2022-1608 du 22 décembre 2022, art. 1', id: 'LEGIARTI000046783051', version: 'Decret_2022_1608_1', rule: D2022_1608.salaireMinimum },
  { label: 'Arrêté du 26 avril 2023, art. 2', id: 'LEGIARTI000047496674', version: 'Arrete_2023_04_26_495817_2', rule: A2023_04_26.salaireMinimum },
  { label: 'Décret n° 2023-1216 du 20 décembre 2023, art. 1', id: 'LEGIARTI000048632880', version: 'Decret_2023_1216_1', rule: D2023_1216.salaireMinimum },
  { label: 'Décret n° 2024-951 du 23 octobre 2024, art. 1', id: 'LEGIARTI000050393533', version: 'Decret_2024_951_1', rule: D2024_951.salaireMinimum },
  { label: 'Décret n° 2025-1228 du 17 décembre 2025, art. 1', id: 'LEGIARTI000053044705', version: 'Decret_2025_1228_1', rule: D2025_1228.salaireMinimum },
  { label: 'Arrêté du 22 mai 2026, art. 1', id: 'LEGIARTI000054128446', version: 'Arrete_2026_05_22_126589_1', rule: A2026_05_22.salaireMinimum },
  { label: 'Décret n° 2026-1082 du 25 novembre 2026, art. 1', id: 'LEGIARTI000055145981', version: 'Decret_2026_1082_1', rule: D2026_1082.salaireMinimum },
]

const L3242_1_IDS: Record<string, string> = { Travaill32421_2008_05_01: 'LEGIARTI000006902858' }

export interface MinimumWage {
  /** Hourly SMIC, cents. */
  hourlyCents: number
  /** Monthly SMIC for the legal working time of 35 hours a week (Code du travail art. L3242-1): hourly x 35 x 52 / 12, to the cent. */
  monthlyCents: number | null
  monthlyHours: number | null
  /** Day the amount took effect ("à compter du"). */
  effectiveFrom: string
  /** The text that set the amount. */
  text: string
}

/**
 * SMIC in force on `asOf`: hourly and monthly amounts, with the décret or
 * arrêté that set them. `mayotte`: the amount of Mayotte, set by the same
 * texts from 2018 (before, by other texts not held: no rule). Every other
 * territory (metropolitan France, Guadeloupe, Guyane, Martinique, La Réunion,
 * Saint-Barthélemy, Saint-Martin, Saint-Pierre-et-Miquelon) has the
 * metropolitan amount. No rule before 1 January 2014.
 */
export function minimumWage(input: { asOf: string; mayotte?: boolean }): Dated<MinimumWage> {
  const asOf = day(input.asOf)
  const mayotte = input.mayotte ?? false
  for (let i = TEXTS.length - 1; i >= 0; i--) {
    const t = TEXTS[i]
    const r = t.rule({ dateAppreciationIn: asOf, mayotteIn: mayotte })
    if (!r.enVigueur) continue
    if (!r.montantFixe) return { applicable: false, asOf: input.asOf }
    const sources: LawSource[] = [art(t.label, t.id)]
    let m: ReturnType<typeof L3242_1.mensualisation> | null = null
    try {
      m = L3242_1.mensualisation({ dateAppreciationIn: asOf, remunerationHoraireIn: r.montantHoraire })
    } catch (e) {
      // The legal working time is held from 10 August 2016 (art. L3121-27).
      if (!(e instanceof R.CatalaError && e.kind === 'NoValue')) throw e
    }
    const tag = (L3242_1.texteApplicable({ dateAppreciationIn: asOf }).texte as { tag: string }).tag
    if (m && L3242_1_IDS[tag]) sources.push(art('Code du travail, art. L3242-1', L3242_1_IDS[tag]))
    return {
      applicable: true,
      asOf: input.asOf,
      version: t.version,
      sources,
      hourlyCents: cents(r.montantHoraire),
      monthlyCents: m ? cents(m.remunerationMensuelle) : null,
      monthlyHours: m ? Number(m.heuresMensuelles.num) / Number(m.heuresMensuelles.den) : null,
      effectiveFrom: iso(r.dateEffet),
      text: t.label,
    }
  }
  return { applicable: false, asOf: input.asOf }
}
