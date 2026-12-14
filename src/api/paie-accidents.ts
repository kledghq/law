/**
 * Payroll: deadline of the employer's declaration of a work accident to the
 * CPAM (CSS art. L441-2, R441-3).
 */

import { art, day, iso, type Dated, type LawSource } from './common.js'
import * as R441_3 from '../generated/Securite_sociale_r441_3.js'

const R441_3_IDS: Record<Exclude<R441_3.Texte['tag'], 'AucunTexte'>, string> = { Securitesocialer4413_2019_12_01: 'LEGIARTI000038423383' }

export interface WorkAccidentDeclarationInput {
  /**
   * When the employer (or one of its préposés) learned of the accident:
   * yyyy-mm-ddThh:mm, local time, or yyyy-mm-dd alone, then read as 00:00
   * (the earliest deadline).
   */
  knownAt: string
  /** Commuting accident (CSS art. L411-2): same deadline; only adds the source. */
  commuting?: boolean
}

/**
 * Deadline of the declaration of a work accident by the employer: 48 hours,
 * counted in hours, the hours of Sundays and of the public holidays of
 * C. trav. L3133-1 not counted (CSS art. R441-3, from 2019-12-01), from when
 * the employer learned of the accident (L441-2). Learned on a counted day at
 * hh:mm, it ends at hh:mm on the second counted day after; learned on a
 * Sunday or a holiday, at the end of the second counted day after.
 * Local holidays (Alsace-Moselle) are not computed.
 */
export function workAccidentDeclarationDeadline(input: WorkAccidentDeclarationInput): Dated<{
  /** End of the delay, yyyy-mm-ddThh:mm local time (an end of day is the next day at 00:00). */
  deadline: string
  /** Last day of the delay (the day the 48 hours end, or end with its last minute). */
  deadlineDay: string
  /** True when knownAt gave no hour and 00:00 was used. */
  hourAssumed: boolean
}> {
  const m = /^(\d{4}-\d{2}-\d{2})(?:T(\d{2}):(\d{2}))?$/.exec(input.knownAt)
  if (!m || (m[2] !== undefined && (Number(m[2]) > 23 || Number(m[3]) > 59))) throw new RangeError(`knownAt must be yyyy-mm-dd or yyyy-mm-ddThh:mm, got ${input.knownAt}`)
  const d = day(m[1])
  const minute = m[2] === undefined ? 0 : Number(m[2]) * 60 + Number(m[3])
  const { texte } = R441_3.texteApplicable({ dateAppreciationIn: d })
  const r = R441_3.delaiDeclarationAccident({ dateConnaissanceIn: d, minuteConnaissanceIn: BigInt(minute) })
  if (texte.tag === 'AucunTexte' || !r.applicable || r.jourLimite.tag !== 'Present') return { applicable: false, asOf: input.knownAt }
  const lastDay = iso(r.jourLimite.value)
  const end = Number(r.minuteLimite)
  let deadline: string
  if (end >= 1440) {
    const next = new Date(`${lastDay}T00:00:00Z`)
    next.setUTCDate(next.getUTCDate() + 1)
    deadline = `${next.toISOString().slice(0, 10)}T00:00`
  } else {
    deadline = `${lastDay}T${String(Math.floor(end / 60)).padStart(2, '0')}:${String(end % 60).padStart(2, '0')}`
  }
  const sources: LawSource[] = [
    art('CSS, art. L441-2', 'LEGIARTI000006743085'),
    art('CSS, art. R441-3', R441_3_IDS[texte.tag]),
    art('C. trav., art. L3133-1', 'LEGIARTI000033020901'),
  ]
  if (input.commuting) sources.push(art('CSS, art. L411-2', 'LEGIARTI000006743008'))
  return { applicable: true, asOf: input.knownAt, version: texte.tag, sources, deadline, deadlineDay: lastDay, hourAssumed: m[2] === undefined }
}
