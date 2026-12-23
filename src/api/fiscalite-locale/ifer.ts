/**
 * Imposition forfaitaire sur les entreprises de réseaux (IFER) of a year for
 * the installations a company operates on 1 January: wind turbines and tidal
 * turbines (CGI art. 1519 D), thermal power plants (1519 E), photovoltaic and
 * hydraulic power plants (1519 F), electrical transformers (1519 G) and radio
 * stations (1519 H). The tariffs are revalued each year (CGI art. 1635-0
 * quinquies, II) and each version published during a year holds that year's
 * tariff: the rules are read on 31 December of the year of imposition, and
 * `tariffYear` says which year's tariff the version applied holds. Declared
 * on the 1447-M by the second working day after 1 May (each article, IV or
 * V), paid with the CFE. Amounts in cents, rounded to the cent (the rounding
 * to the euro of direct taxes, CGI art. 1724, is left to the caller).
 *
 * Not covered: the IFER on gas, rail, network and telephone equipment (CGI
 * art. 1519 HA, 1519 HB, 1519 I, 1599 quater A, A bis and B).
 */

import * as R from '@kledg/catala-runtime'
import { art, cents, day, iso, type Dated, type LawSource } from '../commun/common.js'
import * as Components from '../../generated/Cgi_1635_0_quinquies.js'
import * as Wind from '../../generated/Cgi_1519_d.js'
import * as Thermal from '../../generated/Cgi_1519_e.js'
import * as Plant from '../../generated/Cgi_1519_f.js'
import * as Transformer from '../../generated/Cgi_1519_g.js'
import * as Station from '../../generated/Cgi_1519_h.js'

const unit: R.Unit = null

const IDS_1635 = { Cgi16350quinquies_2014_01_01: 'LEGIARTI000028448899', Cgi16350quinquies_2019_01_01: 'LEGIARTI000036364992', Cgi16350quinquies_2019_12_30: 'LEGIARTI000041471017' }
const IDS_D = { Cgi1519d_2017_05_05: 'LEGIARTI000034596661', Cgi1519d_2018_06_23: 'LEGIARTI000037100127', Cgi1519d_2019_06_08: 'LEGIARTI000038686776', Cgi1519d_2020_07_25: 'LEGIARTI000042160054', Cgi1519d_2021_06_12: 'LEGIARTI000043663084', Cgi1519d_2022_05_07: 'LEGIARTI000045765092', Cgi1519d_2023_06_03: 'LEGIARTI000047623305', Cgi1519d_2024_06_02: 'LEGIARTI000049641382', Cgi1519d_2025_06_19: 'LEGIARTI000051764719', Cgi1519d_2026_07_01: 'LEGIARTI000054373218' }
const IDS_E = { Cgi1519e_2017_05_05: 'LEGIARTI000034596651', Cgi1519e_2018_06_23: 'LEGIARTI000037100626', Cgi1519e_2019_06_08: 'LEGIARTI000038686769', Cgi1519e_2020_07_25: 'LEGIARTI000042956316', Cgi1519e_2021_06_12: 'LEGIARTI000043662790', Cgi1519e_2022_05_07: 'LEGIARTI000045765084', Cgi1519e_2023_06_03: 'LEGIARTI000047623296', Cgi1519e_2024_06_02: 'LEGIARTI000049641375', Cgi1519e_2025_06_19: 'LEGIARTI000051764712', Cgi1519e_2026_07_01: 'LEGIARTI000054373211' }
const IDS_F = { Cgi1519f_2017_05_05: 'LEGIARTI000034596639', Cgi1519f_2018_06_23: 'LEGIARTI000037100614', Cgi1519f_2019_06_08: 'LEGIARTI000038686760', Cgi1519f_2020_07_25: 'LEGIARTI000042160049', Cgi1519f_2021_06_12: 'LEGIARTI000043663075', Cgi1519f_2022_01_01: 'LEGIARTI000041470787', Cgi1519f_2022_05_07: 'LEGIARTI000045765078', Cgi1519f_2023_06_03: 'LEGIARTI000047623285', Cgi1519f_2024_06_02: 'LEGIARTI000049641366', Cgi1519f_2025_06_19: 'LEGIARTI000051764703', Cgi1519f_2026_02_21: 'LEGIARTI000053545331', Cgi1519f_2026_07_01: 'LEGIARTI000054374015', Cgi1519f_2026_09_01: 'LEGIARTI000054356142' }
const IDS_G = { Cgi1519g_2017_05_05: 'LEGIARTI000034596629', Cgi1519g_2018_06_23: 'LEGIARTI000037100604', Cgi1519g_2019_06_08: 'LEGIARTI000038686753', Cgi1519g_2020_07_25: 'LEGIARTI000042160041', Cgi1519g_2021_06_12: 'LEGIARTI000043663068', Cgi1519g_2022_05_07: 'LEGIARTI000045765070', Cgi1519g_2023_06_03: 'LEGIARTI000047623276', Cgi1519g_2024_06_02: 'LEGIARTI000049641359', Cgi1519g_2025_06_19: 'LEGIARTI000051764696', Cgi1519g_2026_07_01: 'LEGIARTI000054373204' }
const IDS_H = { Cgi1519h_2017_05_05: 'LEGIARTI000034596613', Cgi1519h_2018_06_23: 'LEGIARTI000037100584', Cgi1519h_2019_01_01: 'LEGIARTI000037992871', Cgi1519h_2019_06_08: 'LEGIARTI000038686733', Cgi1519h_2020_07_25: 'LEGIARTI000042160021', Cgi1519h_2021_06_12: 'LEGIARTI000043663049', Cgi1519h_2022_05_07: 'LEGIARTI000045765050', Cgi1519h_2023_06_03: 'LEGIARTI000047623255', Cgi1519h_2024_06_02: 'LEGIARTI000049641340', Cgi1519h_2025_06_19: 'LEGIARTI000051764677', Cgi1519h_2026_07_01: 'LEGIARTI000054373185' }

const idOf = (ids: Readonly<Record<string, string>>, tag: string): string => {
  const id = ids[tag] ?? ids[tag.replace(/([a-z])(\d{4}_\d{2}_\d{2})$/, '$1_$2')]
  if (!id) throw new Error(`No LEGIARTI id for version ${tag}`)
  return id
}
const lastOfYear = (year: number): string => {
  if (!Number.isSafeInteger(year) || year < 1 || year > 9999) throw new RangeError(`year must be a calendar year, got ${year}`)
  return `${String(year).padStart(4, '0')}-12-31`
}
const decimal = (x: number, name: string): R.Decimal => {
  if (!Number.isFinite(x) || x < 0) throw new RangeError(`${name} must be a number at least 0, got ${x}`)
  return R.Decimal.of(String(x))
}
const whole = (n: number, name: string): R.Integer => {
  if (!Number.isSafeInteger(n) || n < 1) throw new RangeError(`${name} must be a whole number at least 1, got ${n}`)
  return BigInt(n)
}
const number = (d: R.Decimal): number => Number(d.num) / Number(d.den)
/** Euros per unit with cents (a tariff), as cents. */
const tariffCents = (d: R.Decimal): number => Math.round(number(d) * 100)

export type IferInstallation =
  /** Onshore wind turbines and tidal turbines (CGI art. 1519 D): installed power on 1 January, in kW. */
  | { kind: 'wind'; powerKw: number }
  /** Thermal power plant (CGI art. 1519 E): electrical power on 1 January, in MW; selfConsumption, electricity used by the producer itself. */
  | { kind: 'thermal'; powerMw: number; selfConsumption?: boolean }
  /** Photovoltaic or hydraulic power plant (CGI art. 1519 F). */
  | { kind: 'photovoltaic' | 'hydraulic'; powerKw: number; commissionedOn: string; selfConsumption?: boolean; concessionTerminatedLastYear?: boolean }
  /** Electrical transformer (CGI art. 1519 G): upstream voltage on 1 January, in kV. */
  | { kind: 'transformer'; publicNetwork: boolean; upstreamVoltageKv: number }
  /** Radio station (CGI art. 1519 H). */
  | {
      kind: 'radio-station'
      category: 'station' | 'emitter-without-agreement' | 'audiovisual'
      /** Station first subject after 1 January 2010 (75 % reduction the first three years). */
      newStation?: boolean
      /** Rank of the year of imposition since the station became subject (1 the first year). */
      taxYearRank?: number
      whiteZone?: boolean
      noHighSpeedZone?: boolean
      /** Mountain station subject from 2017 to 2020 (1519 H, version of 2017). */
      mountain2017To2020?: boolean
      /** Station deployed under the digital planning programme (from the version of 1 January 2019). */
      digitalPlanning?: boolean
      localRadio?: boolean
      /** Number of operators sharing the station (the amount is divided among them). */
      users?: number
    }

export interface IferLine {
  kind: IferInstallation['kind']
  subject: boolean
  /** The year whose tariff the version applied holds. */
  tariffYear: number
  /** Tariff in cents per kW (wind, photovoltaic, hydraulic) or per MW (thermal); for a transformer or a station, its amount for one unit. */
  tariffCents: number
  /** Photovoltaic: the reduced tariff of plants commissioned after 1 January 2021 (1519 F, from 2022). */
  reducedTariff: boolean
  amountCents: number
  version: string
  sources: LawSource[]
}

export interface IferResult {
  lines: IferLine[]
  totalCents: number
  /** 1447-M: second working day after 1 May of the year. */
  declarationDueOn: string
  /** Paid with the CFE: on the same avis (CGI art. 1635-0 quinquies, revaluation of the tariffs). */
  revalued: boolean
}

function station(year: string, i: Extract<IferInstallation, { kind: 'radio-station' }>): Station.ImpositionStation {
  const categorie = { station: Station.Categorie.Station(unit), 'emitter-without-agreement': Station.Categorie.EmetteurSansAccord(unit), audiovisual: Station.Categorie.StationAudiovisuelle(unit) }[i.category]
  return Station.impositionStation({
    dateAppreciationIn: day(year), categorieIn: categorie, nouvelleIn: i.newStation ?? false, rangAnneeImpositionIn: whole(i.taxYearRank ?? 1, 'taxYearRank'),
    zoneBlancheIn: i.whiteZone ?? false, zoneSansHautDebitIn: i.noHighSpeedZone ?? false, montagne2017_2020In: i.mountain2017To2020 ?? false,
    amenagementNumeriqueIn: i.digitalPlanning ?? false, radioLocaleIn: i.localRadio ?? false, nombreUtilisateursIn: whole(i.users ?? 1, 'users'),
  })
}

/**
 * The IFER of `year` for the installations operated on 1 January: per
 * installation whether it is subject, the tariff and the amount; the total
 * and the declaration day. { applicable: false } when no version of an
 * article an installation needs holds on 31 December of the year (before
 * the versions of 5 May 2017).
 */
export function ifer(input: { year: number; installations: IferInstallation[] }): Dated<IferResult> {
  const asOf = lastOfYear(input.year)
  const d = day(asOf)
  const lines: IferLine[] = []
  let due: R.CDate | null = null
  for (const i of input.installations) {
    switch (i.kind) {
      case 'wind': {
        const { texte } = Wind.texteApplicable({ dateAppreciationIn: d })
        if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
        const r = Wind.impositionEolienne({ dateAppreciationIn: d, puissanceKwIn: decimal(i.powerKw, 'powerKw') })
        due = r.dateLimiteDeclaration
        lines.push({ kind: i.kind, subject: r.assujetti, tariffYear: Number(r.anneeDuTarif), tariffCents: tariffCents(r.tarif), reducedTariff: false, amountCents: cents(r.montant), version: texte.tag, sources: [art('CGI, art. 1519 D', idOf(IDS_D, texte.tag))] })
        break
      }
      case 'thermal': {
        const { texte } = Thermal.texteApplicable({ dateAppreciationIn: d })
        if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
        const r = Thermal.impositionThermique({ dateAppreciationIn: d, puissanceMwIn: decimal(i.powerMw, 'powerMw'), autoconsommationIn: i.selfConsumption ?? false })
        due = r.dateLimiteDeclaration
        lines.push({ kind: i.kind, subject: r.assujetti, tariffYear: Number(r.anneeDuTarif), tariffCents: cents(r.tarif), reducedTariff: false, amountCents: cents(r.montant), version: texte.tag, sources: [art('CGI, art. 1519 E', idOf(IDS_E, texte.tag))] })
        break
      }
      case 'photovoltaic':
      case 'hydraulic': {
        const { texte } = Plant.texteApplicable({ dateAppreciationIn: d })
        if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
        const r = Plant.impositionCentrale({
          dateAppreciationIn: d, origineIn: i.kind === 'photovoltaic' ? Plant.Origine.Photovoltaique(unit) : Plant.Origine.Hydraulique(unit),
          puissanceKwIn: decimal(i.powerKw, 'powerKw'), dateMiseEnServiceIn: day(i.commissionedOn), autoconsommationIn: i.selfConsumption ?? false,
          concessionResilieeAnneePrecedenteIn: i.concessionTerminatedLastYear ?? false,
        })
        due = r.dateLimiteDeclaration
        lines.push({ kind: i.kind, subject: r.assujetti, tariffYear: Number(r.anneeDuTarif), tariffCents: tariffCents(r.tarif), reducedTariff: r.tarifReduit, amountCents: cents(r.montant), version: texte.tag, sources: [art('CGI, art. 1519 F', idOf(IDS_F, texte.tag))] })
        break
      }
      case 'transformer': {
        const { texte } = Transformer.texteApplicable({ dateAppreciationIn: d })
        if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
        const r = Transformer.impositionTransformateur({ dateAppreciationIn: d, reseauPublicIn: i.publicNetwork, tensionAmontKvIn: decimal(i.upstreamVoltageKv, 'upstreamVoltageKv') })
        due = r.dateLimiteDeclaration
        lines.push({ kind: i.kind, subject: r.assujetti, tariffYear: Number(r.anneeDuTarif), tariffCents: cents(r.montant), reducedTariff: false, amountCents: cents(r.montant), version: texte.tag, sources: [art('CGI, art. 1519 G', idOf(IDS_G, texte.tag))] })
        break
      }
      case 'radio-station': {
        const { texte } = Station.texteApplicable({ dateAppreciationIn: d })
        if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
        const r = station(asOf, i)
        due = r.dateLimiteDeclaration
        lines.push({ kind: i.kind, subject: r.assujetti, tariffYear: Number(r.anneeDuTarif), tariffCents: cents(r.tarifStation), reducedTariff: false, amountCents: cents(r.montant), version: texte.tag, sources: [art('CGI, art. 1519 H', idOf(IDS_H, texte.tag))] })
        break
      }
    }
  }
  const { texte } = Components.texteApplicable({ dateAppreciationIn: d })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
  if (due === null) {
    // No installation: the day still comes from an IFER article.
    const w = Wind.texteApplicable({ dateAppreciationIn: d })
    if (w.texte.tag === 'AucunTexte') return { applicable: false, asOf }
    due = Wind.impositionEolienne({ dateAppreciationIn: d, puissanceKwIn: decimal(0, 'powerKw') }).dateLimiteDeclaration
  }
  const c = Components.composante({ dateAppreciationIn: d, articleIn: Components.Article.Article1519D(unit) })
  const totalCents = lines.reduce((s, l) => s + l.amountCents, 0)
  if (!Number.isSafeInteger(totalCents)) throw new RangeError('IFER total out of the safe integer range')
  const versions = [...new Set(lines.map((l) => l.version))]
  return {
    applicable: true, asOf, version: [texte.tag, ...versions].join(' '),
    sources: [art('CGI, art. 1635-0 quinquies', idOf(IDS_1635, texte.tag)), ...lines.flatMap((l) => l.sources).filter((s, k, a) => a.findIndex((x) => x.url === s.url) === k)],
    lines, totalCents, declarationDueOn: iso(due), revalued: c.revalorisee,
  }
}
