/** Social security parameters: plafond de la sécurité sociale (PASS). */

import * as R from '@kledg/catala-runtime'
import { art, cents, day, type Dated, type LawSource } from './common.js'
import * as Pss from '../generated/Openfisca_ps_pss.js'
import * as D242_19 from '../generated/Securite_sociale_d242_19.js'
import * as A2014 from '../generated/Arrete_2013_11_07_214098_1.js'
import * as A2015 from '../generated/Arrete_2014_11_26_862934_1.js'
import * as A2016 from '../generated/Arrete_2015_12_17_680291_1.js'
import * as A2017 from '../generated/Arrete_2016_12_05_578230_1.js'
import * as A2018 from '../generated/Arrete_2017_12_05_171732_1.js'
import * as A2019 from '../generated/Arrete_2018_12_11_814803_1.js'
import * as A2020 from '../generated/Arrete_2019_12_02_440180_1.js'
import * as A2021 from '../generated/Arrete_2020_12_22_748904_1.js'
import * as A2022 from '../generated/Arrete_2021_12_15_514684_1.js'
import * as A2023 from '../generated/Arrete_2022_12_09_745084_1.js'
import * as A2024 from '../generated/Arrete_2023_12_19_708693_1.js'
import * as A2025 from '../generated/Arrete_2024_12_19_854392_1.js'
import * as A2026 from '../generated/Arrete_2025_12_22_143451_1.js'
import * as A2027 from '../generated/Arrete_2026_11_18_159295_1.js'

interface PassRule {
  (input: { dateAppreciationIn: R.CDate }): { enVigueur: boolean; dateEffet: R.CDate; valeurMensuelle: R.Money; valeurJournaliere: R.Money }
}

/**
 * Arrêtés setting the monthly and daily values of the PASS of a year (CSS
 * art. L241-3 and D242-17), each in Catala under its article 1, oldest first.
 * The arrêtés of 2015, 2016 and 2027 are consolidated in LEGI (LEGIARTI); the
 * others are only in the Journal officiel (JORFTEXT).
 */
const PASS_ORDERS: readonly { year: number; rule: PassRule; source: LawSource }[] = [
  { year: 2014, rule: A2014.plafondSecuriteSociale, source: { label: 'Arrêté du 7 novembre 2013 portant fixation du plafond de la sécurité sociale pour 2014, art. 1', url: 'https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000028214098' } },
  { year: 2015, rule: A2015.plafondSecuriteSociale, source: art('Arrêté du 26 novembre 2014 portant fixation du plafond de la sécurité sociale pour 2015, art. 1', 'LEGIARTI000029878049') },
  { year: 2016, rule: A2016.plafondSecuriteSociale, source: art('Arrêté du 17 décembre 2015 portant fixation du plafond de la sécurité sociale pour 2016, art. 1', 'LEGIARTI000031729850') },
  { year: 2017, rule: A2017.plafondSecuriteSociale, source: { label: 'Arrêté du 5 décembre 2016 portant fixation du plafond de la sécurité sociale pour 2017, art. 1', url: 'https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000033578230' } },
  { year: 2018, rule: A2018.plafondSecuriteSociale, source: { label: 'Arrêté du 5 décembre 2017 portant fixation du plafond de la sécurité sociale pour 2018, art. 1', url: 'https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000036171732' } },
  { year: 2019, rule: A2019.plafondSecuriteSociale, source: { label: 'Arrêté du 11 décembre 2018 portant fixation du plafond de la sécurité sociale pour 2019, art. 1', url: 'https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000037814803' } },
  { year: 2020, rule: A2020.plafondSecuriteSociale, source: { label: 'Arrêté du 2 décembre 2019 portant fixation du plafond de la sécurité sociale pour 2020, art. 1', url: 'https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000039440180' } },
  { year: 2021, rule: A2021.plafondSecuriteSociale, source: { label: 'Arrêté du 22 décembre 2020 portant fixation du plafond de la sécurité sociale pour 2021, art. 1', url: 'https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000042748904' } },
  { year: 2022, rule: A2022.plafondSecuriteSociale, source: { label: 'Arrêté du 15 décembre 2021 portant fixation du plafond de la sécurité sociale pour 2022, art. 1', url: 'https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000044514684' } },
  { year: 2023, rule: A2023.plafondSecuriteSociale, source: { label: 'Arrêté du 9 décembre 2022 portant fixation du plafond de la sécurité sociale pour 2023, art. 1', url: 'https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000046745084' } },
  { year: 2024, rule: A2024.plafondSecuriteSociale, source: { label: 'Arrêté du 19 décembre 2023 portant fixation du plafond de la sécurité sociale pour 2024, art. 1', url: 'https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000048708693' } },
  { year: 2025, rule: A2025.plafondSecuriteSociale, source: { label: 'Arrêté du 19 décembre 2024 portant fixation du plafond de la sécurité sociale pour 2025, art. 1', url: 'https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000050854392' } },
  { year: 2026, rule: A2026.plafondSecuriteSociale, source: { label: 'Arrêté du 22 décembre 2025 portant fixation du plafond de la sécurité sociale pour 2026, art. 1', url: 'https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000053143451' } },
  { year: 2027, rule: A2027.plafondSecuriteSociale, source: art("Arrêté du 18 novembre 2026 portant fixation du plafond de la sécurité sociale pour l'année 2027, art. 1", 'LEGIARTI000055163642') },
]

const D242_19_SOURCE = art('CSS, art. D242-19', 'LEGIARTI000033516173')
const OPENFISCA_PSS: LawSource = { label: 'OpenFisca, prelevements_sociaux.pss', url: 'https://legislation.fr.openfisca.org/prelevements_sociaux.pss.plafond_securite_sociale_annuel' }

const noValue = (e: unknown) => e instanceof R.CatalaError && e.kind === 'NoValue'

/** The arrêté whose values apply on `asOf` (the latest one in effect), or null. */
function passOrder(asOf: R.CDate) {
  for (let i = PASS_ORDERS.length - 1; i >= 0; i--) {
    const o = PASS_ORDERS[i]
    const r = o.rule({ dateAppreciationIn: asOf })
    if (r.enVigueur) return { ...o, r }
  }
  return null
}

/**
 * Monthly PASS on `asOf`, cents: the arrêté of the year from 2014, OpenFisca
 * before (from 2002). Null when no value is held.
 */
export function monthlyCeilingOn(asOf: R.CDate): bigint | null {
  const o = passOrder(asOf)
  if (o) return o.r.valeurMensuelle
  try {
    return Pss.plafondSecuriteSocialeMensuel({ dateAppreciationIn: asOf }).valeur
  } catch (e) {
    if (noValue(e)) return null
    throw e
  }
}

/**
 * Plafond de la sécurité sociale in force on `asOf`, in cents.
 *
 * From 2014, the monthly and daily values of the yearly arrêté (each in
 * Catala); the yearly and hourly values from the monthly one by CSS art.
 * D242-19 (x 12, and x 12 / 1 607 hours rounded to the euro) from 2017; for
 * 2014 to 2016, before the version of D242-19 held, the yearly value is twelve
 * monthly values and the hourly one is OpenFisca's. Before 2014 (from 2002),
 * OpenFisca's values. The arrêtés from 2018 apply to the periods of activity
 * "courant à compter du 1er janvier" of their year and set no end: a year
 * after the last arrêté held carries its values, marked `provisional`. The
 * arrêtés of 2014 to 2017 apply to the pay paid from 1 January to 31
 * December of their year (`asOf` is then the day of payment).
 */
export function socialSecurityCeiling(input: { asOf: string }): Dated<{
  yearlyCents: number
  monthlyCents: number
  hourlyCents: number
  /** Daily value set by the arrêté (null before 2014, from OpenFisca). */
  dailyCents: number | null
  /** True for a year after the last arrêté held: the value is the last one known, not the year's own (set each December by arrêté). */
  provisional: boolean
}> {
  const asOf = day(input.asOf)
  const year = Number(input.asOf.slice(0, 4))
  const o = passOrder(asOf)
  if (o) {
    const monthly = o.r.valeurMensuelle
    const sources: LawSource[] = [o.source]
    let yearly = monthly * 12n
    let hourly: bigint
    const v = D242_19.valeursPlafond({ dateAppreciationIn: asOf, valeurMensuelleIn: monthly, heuresAnnuellesIn: 1607n })
    if (v.applicable) {
      yearly = v.valeurAnnuelle
      hourly = v.valeurHoraire
      sources.push(D242_19_SOURCE)
    } else {
      hourly = Pss.plafondSecuriteSocialeHoraire({ dateAppreciationIn: asOf }).valeur
      sources.push(OPENFISCA_PSS)
    }
    const provisional = year > o.year
    const version = provisional ? `PASS ${o.year}, celui de ${year} n'étant pas publié` : `PASS ${year}`
    return { applicable: true, asOf: input.asOf, version, sources, yearlyCents: cents(yearly), monthlyCents: cents(monthly), hourlyCents: cents(hourly), dailyCents: cents(o.r.valeurJournaliere), provisional }
  }
  try {
    const yearly = Pss.plafondSecuriteSocialeAnnuel({ dateAppreciationIn: asOf }).valeur
    const monthly = Pss.plafondSecuriteSocialeMensuel({ dateAppreciationIn: asOf }).valeur
    const hourly = Pss.plafondSecuriteSocialeHoraire({ dateAppreciationIn: asOf }).valeur
    return { applicable: true, asOf: input.asOf, version: `PASS ${year}`, sources: [OPENFISCA_PSS], yearlyCents: cents(yearly), monthlyCents: cents(monthly), hourlyCents: cents(hourly), dailyCents: null, provisional: false }
  } catch (e) {
    if (noValue(e)) return { applicable: false, asOf: input.asOf }
    throw e
  }
}
