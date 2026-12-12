/** Calendrier : jours fériés légaux. */

import { art, day, iso, type Dated, type LawSource } from './common.js'
import * as Feries from '../generated/Travail_l3133_1.js'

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
