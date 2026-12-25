/**
 * Conversions between plain values (cents as numbers, days as yyyy-mm-dd)
 * and Catala values (bigint, CDate), and the result shape of every rule:
 * Dated<T>, either the result with the version of the law that gave it, or
 * { applicable: false } before the first version held.
 */

import * as R from '@kledg/catala-runtime'
import { cents } from '../../valeurs.js'

// The same conversions as the package exports for the modules.
export { cents, money } from '../../valeurs.js'

export const LEGIFRANCE = 'https://www.legifrance.gouv.fr/codes/article_lc/'

export interface LawSource {
  label: string
  url: string
}

/** No version of the law held applies on `asOf`. */
export interface NoRule {
  applicable: false
  asOf: string
}

/** The version of the law that gave the result, and its articles. */
export interface Applicable {
  applicable: true
  asOf: string
  /** Version id, as the Catala rule names it (Texte enumeration). */
  version: string
  sources: LawSource[]
}

export type Dated<T> = NoRule | (Applicable & T)

export function day(asOf: string): R.CDate {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(asOf)
  if (m) {
    const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
    if (mo >= 1 && mo <= 12 && d >= 1 && d <= new Date(Date.UTC(y, mo, 0)).getUTCDate()) return R.date(y, mo, d)
  }
  throw new RangeError(`asOf must be a calendar day yyyy-mm-dd, got ${asOf}`)
}

/** A Catala date as yyyy-mm-dd. */
export function iso(d: R.CDate): string {
  return `${String(d.year).padStart(4, '0')}-${String(d.month).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`
}

export function count(n: number, name: string): R.Integer {
  if (!Number.isSafeInteger(n) || n <= 0) throw new RangeError(`${name} must be a positive whole number, got ${n}`)
  return BigInt(n)
}

export function optionalCents(o: R.Option<R.Money>): number | null {
  return o.tag === 'Present' ? cents(o.value) : null
}

export const art = (label: string, id: string): LawSource => ({ label, url: `${LEGIFRANCE}${id}` })

export interface CeilingPair {
  previousYearCents: number
  currentYearCents: number
}
