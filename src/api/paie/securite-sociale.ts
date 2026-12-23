/** Social security parameters: plafond de la sécurité sociale (PASS). */

import * as R from '@kledg/catala-runtime'
import { art, cents, day, type Dated, type LawSource } from '../commun/common.js'
import * as D242_19 from '../../generated/Securite_sociale_d242_19.js'
import * as A2002 from '../../generated/Decret_2001_1069_1.js'
import * as A2003 from '../../generated/Decret_2002_1374_2.js'
import * as A2004 from '../../generated/Decret_2003_1159_1.js'
import * as A2005 from '../../generated/Decret_2004_1292_1.js'
import * as A2006 from '../../generated/Arrete_2005_12_02_636240_1.js'
import * as A2007 from '../../generated/Arrete_2006_11_15_616003_1.js'
import * as A2008 from '../../generated/Arrete_2007_10_30_651144_1.js'
import * as A2009 from '../../generated/Decret_2008_1394_1.js'
import * as A2010 from '../../generated/Arrete_2009_11_18_334833_1.js'
import * as A2011 from '../../generated/Arrete_2010_11_26_140577_1.js'
import * as A2012 from '../../generated/Arrete_2011_12_30_060928_1.js'
import * as A2012Bis from '../../generated/Arrete_2011_12_30_060928_2.js'
import * as A2013 from '../../generated/Arrete_2012_12_12_805244_1.js'
import * as A2014 from '../../generated/Arrete_2013_11_07_214098_1.js'
import * as A2015 from '../../generated/Arrete_2014_11_26_862934_1.js'
import * as A2016 from '../../generated/Arrete_2015_12_17_680291_1.js'
import * as A2017 from '../../generated/Arrete_2016_12_05_578230_1.js'
import * as A2018 from '../../generated/Arrete_2017_12_05_171732_1.js'
import * as A2019 from '../../generated/Arrete_2018_12_11_814803_1.js'
import * as A2020 from '../../generated/Arrete_2019_12_02_440180_1.js'
import * as A2021 from '../../generated/Arrete_2020_12_22_748904_1.js'
import * as A2022 from '../../generated/Arrete_2021_12_15_514684_1.js'
import * as A2023 from '../../generated/Arrete_2022_12_09_745084_1.js'
import * as A2024 from '../../generated/Arrete_2023_12_19_708693_1.js'
import * as A2025 from '../../generated/Arrete_2024_12_19_854392_1.js'
import * as A2026 from '../../generated/Arrete_2025_12_22_143451_1.js'
import * as A2027 from '../../generated/Arrete_2026_11_18_159295_1.js'

interface PassRule {
  (input: { dateAppreciationIn: R.CDate }): { enVigueur: boolean; valeurMensuelle: R.Money; valeurJournaliere: R.Money; valeurHoraire?: R.Money; valeurAnnuelle?: R.Money }
}

interface MoreRule {
  (input: { dateAppreciationIn: R.CDate }): { valeurHoraire?: R.Money; valeurAnnuelle?: R.Money }
}

const jorf = (label: string, id: string): LawSource => ({ label, url: `https://www.legifrance.gouv.fr/jorf/id/${id}` })

/**
 * Décrets (2002 to 2005, 2009) and arrêtés setting the values of the PASS of
 * a year (CSS art. L241-3 and D242-17), each in Catala under the article
 * that sets them, oldest first. Until 2011 the text sets every value
 * (quarterly, monthly, by fortnight, weekly, daily, hourly for less than five
 * hours of work, and from 2008 yearly); for 2012 article 2 sets the hourly and
 * yearly values; from 2013 only the monthly and daily values, the others
 * following from CSS art. D242-19. Texts consolidated in LEGI are cited by
 * LEGIARTI id, the others by their JORFTEXT.
 */
const PASS_ORDERS: readonly { year: number; rule: PassRule; source: LawSource; more?: { rule: MoreRule; source: LawSource } }[] = [
  { year: 2002, rule: A2002.plafondSecuriteSociale, source: art('Décret n° 2001-1069 du 16 novembre 2001 portant fixation du plafond de la sécurité sociale pour 2002, art. 1', 'LEGIARTI000006780234') },
  { year: 2003, rule: A2003.plafondSecuriteSociale, source: art('Décret n° 2002-1374 du 20 novembre 2002 portant fixation du plafond de la sécurité sociale pour 2003, art. 2', 'LEGIARTI000006215199') },
  { year: 2004, rule: A2004.plafondSecuriteSociale, source: art('Décret n° 2003-1159 du 3 décembre 2003 portant fixation du plafond de la sécurité sociale pour 2004, art. 1', 'LEGIARTI000006225940') },
  { year: 2005, rule: A2005.plafondSecuriteSociale, source: art('Décret n° 2004-1292 du 26 novembre 2004 portant fixation du plafond de la sécurité sociale pour 2005, art. 1', 'LEGIARTI000006236260') },
  { year: 2006, rule: A2006.plafondSecuriteSociale, source: jorf('Arrêté du 2 décembre 2005 portant fixation du plafond de la sécurité sociale pour 2006, art. 1', 'JORFTEXT000000636240') },
  { year: 2007, rule: A2007.plafondSecuriteSociale, source: jorf('Arrêté du 15 novembre 2006 portant fixation du plafond de la sécurité sociale pour 2007, art. 1', 'JORFTEXT000000616003') },
  { year: 2008, rule: A2008.plafondSecuriteSociale, source: art('Arrêté du 30 octobre 2007 portant fixation du plafond de la sécurité sociale pour 2008, art. 1', 'LEGIARTI000006269521') },
  { year: 2009, rule: A2009.plafondSecuriteSociale, source: art('Décret n° 2008-1394 du 19 décembre 2008 portant fixation du plafond de la sécurité sociale pour 2009, art. 1', 'LEGIARTI000019987948') },
  { year: 2010, rule: A2010.plafondSecuriteSociale, source: art('Arrêté du 18 novembre 2009 portant fixation du plafond de la sécurité sociale pour 2010, art. 1', 'LEGIARTI000021336227') },
  { year: 2011, rule: A2011.plafondSecuriteSociale, source: art('Arrêté du 26 novembre 2010 portant fixation du plafond de la sécurité sociale pour 2011, art. 1', 'LEGIARTI000023141526') },
  {
    year: 2012,
    rule: A2012.plafondSecuriteSociale,
    source: art('Arrêté du 30 décembre 2011 portant fixation du plafond de la sécurité sociale pour 2012, art. 1', 'LEGIARTI000025097569'),
    more: { rule: A2012Bis.plafondSecuriteSociale, source: art('Arrêté du 30 décembre 2011 portant fixation du plafond de la sécurité sociale pour 2012, art. 2', 'LEGIARTI000025097571') },
  },
  { year: 2013, rule: A2013.plafondSecuriteSociale, source: jorf("Arrêté du 12 décembre 2012 portant fixation du plafond de la sécurité sociale pour l'année 2013, art. 1", 'JORFTEXT000026805244') },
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

const D242_19_SOURCES: Record<Exclude<D242_19.Texte['tag'], 'AucunTexte'>, LawSource> = {
  Securitesocialed24219_2012_01_01: art('CSS, art. D242-19', 'LEGIARTI000025103320'),
  Securitesocialed24219_2017_01_01: art('CSS, art. D242-19', 'LEGIARTI000033516173'),
}

/** The text whose values apply on `asOf` (the latest one in effect), or null. */
function passOrder(asOf: R.CDate) {
  for (let i = PASS_ORDERS.length - 1; i >= 0; i--) {
    const o = PASS_ORDERS[i]
    const r = o.rule({ dateAppreciationIn: asOf })
    if (r.enVigueur) return { ...o, r }
  }
  return null
}

/**
 * Monthly PASS on `asOf`, cents: the décret or arrêté of the year, from 2002.
 * Null when no value is held.
 */
export function monthlyCeilingOn(asOf: R.CDate): bigint | null {
  const o = passOrder(asOf)
  return o ? o.r.valeurMensuelle : null
}

/**
 * Plafond de la sécurité sociale in force on `asOf`, in cents.
 *
 * The monthly and daily values of the décret or arrêté of the year (each in
 * Catala), from 2002. The yearly and hourly values: those the text sets
 * (hourly until 2012, for pay by the hour for less than five hours of work;
 * yearly from 2008 to 2012); otherwise from the monthly value by CSS art.
 * D242-19 (x 12, and x 12 / 1 607 hours rounded to the euro), in force from
 * 2012; from 2002 to 2007, where no text sets a yearly value, twelve monthly
 * values. The texts apply to the pay paid from 1 January to 31 December of
 * their year until 2017 (`asOf` is then the day of payment); the arrêtés from
 * 2018 apply to the periods of activity "courant à compter du 1er janvier" of
 * their year and set no end: a year after the last arrêté held carries its
 * values, marked `provisional`.
 */
export function socialSecurityCeiling(input: { asOf: string }): Dated<{
  yearlyCents: number
  monthlyCents: number
  hourlyCents: number
  /** Daily value set by the décret or arrêté. */
  dailyCents: number | null
  /** True for a year after the last arrêté held: the value is the last one known, not the year's own (set each December by arrêté). */
  provisional: boolean
}> {
  const asOf = day(input.asOf)
  const year = Number(input.asOf.slice(0, 4))
  const o = passOrder(asOf)
  if (!o) return { applicable: false, asOf: input.asOf }
  const monthly = o.r.valeurMensuelle
  const sources: LawSource[] = [o.source]
  const more = o.more ? o.more.rule({ dateAppreciationIn: asOf }) : null
  if (o.more) sources.push(o.more.source)
  let yearly = more?.valeurAnnuelle ?? o.r.valeurAnnuelle
  let hourly = more?.valeurHoraire ?? o.r.valeurHoraire
  if (yearly === undefined || hourly === undefined) {
    const v = D242_19.valeursPlafond({ dateAppreciationIn: asOf, valeurMensuelleIn: monthly, heuresAnnuellesIn: 1607n })
    if (v.applicable) {
      yearly ??= v.valeurAnnuelle
      hourly ??= v.valeurHoraire
      const { texte } = D242_19.texteApplicable({ dateAppreciationIn: asOf })
      if (texte.tag !== 'AucunTexte') sources.push(D242_19_SOURCES[texte.tag])
    }
  }
  // 2002 to 2007: no text sets a yearly value; twelve monthly values.
  yearly ??= monthly * 12n
  if (hourly === undefined) return { applicable: false, asOf: input.asOf }
  const provisional = year > o.year
  const version = provisional ? `PASS ${o.year}, celui de ${year} n'étant pas publié` : `PASS ${year}`
  return { applicable: true, asOf: input.asOf, version, sources, yearlyCents: cents(yearly), monthlyCents: cents(monthly), hourlyCents: cents(hourly), dailyCents: cents(o.r.valeurJournaliere), provisional }
}
