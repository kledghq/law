/** Calendrier : jours fériés légaux, computation des délais. */

import { art, day, iso, type Dated, type LawSource } from '../commun/common.js'
import * as Feries from '../../generated/Travail_l3133_1.js'
import * as Delai from '../../generated/Procedure_civile_641.js'

const HOLIDAY_SOURCES: Record<Exclude<Feries.Texte['tag'], 'AucunTexte'>, LawSource[]> = {
  Travaill31331_2008_05_01: [art('C. trav., art. L3133-1 (version 2008-2016)', 'LEGIARTI000006902611')],
  Travaill31331_2016_08_10: [art('C. trav., art. L3133-1', 'LEGIARTI000033020901')],
}

/** The eleven public holidays of a year (C. trav. L3133-1), in the order of the article, with Easter Sunday. */
export function publicHolidays(year: number): Dated<{ easter: string; holidays: string[] }> {
  const asOf = `${String(year).padStart(4, '0')}-01-01`
  const at = day(asOf)
  const { texte } = Feries.texteApplicable({ dateAppreciationIn: at })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
  const r = Feries.joursFeries({ dateAppreciationIn: at })
  return { applicable: true, asOf, version: texte.tag, sources: HOLIDAY_SOURCES[texte.tag], easter: iso(r.paques), holidays: r.jours.map(iso) }
}

/**
 * The day a delay expires (Code de procédure civile art. 641), counted from
 * the day of the act, event, decision or notification that starts it
 * (`from`): years and months first, ending on the same day of the month or,
 * without one, on the last day of that month (31 January + 1 month: 28 or 29
 * February; 30 June + 6 months: 30 December); then days, the first day not
 * counted. The extension to the next working day (art. 642) is not applied.
 */
export function delayExpiry(input: { from: string; years?: number; months?: number; days?: number }): Dated<{ expiresOn: string }> {
  const count = (n: number | undefined, name: string): bigint => {
    const v = n ?? 0
    if (!Number.isInteger(v) || v < 0) throw new RangeError(`${name} must be a non-negative integer, got ${v}`)
    return BigInt(v)
  }
  const r = Delai.expirationDuDelai({ dateAppreciationIn: day(input.from), nombreAnneesIn: count(input.years, 'years'), nombreMoisIn: count(input.months, 'months'), nombreJoursIn: count(input.days, 'days') })
  if (!r.applicable) return { applicable: false, asOf: input.from }
  return { applicable: true, asOf: input.from, version: 'Procedurecivile641_1976_01_01', sources: [art('Code de procédure civile, art. 641', 'LEGIARTI000006411002')], expiresOn: iso(r.dateExpiration) }
}
