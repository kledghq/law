/**
 * The values of the compiled rules, and the conversions to and from plain
 * values, for the callers of the modules (`import { Cgi_219 } from
 * '@kledg/law'`, or `@kledg/law/Cgi_219`):
 *
 * - an amount is a Catala `money`, a bigint of cents: {@link money} from a
 *   number of cents, {@link cents} back;
 * - a date is a {@link CDate}: {@link date} from `yyyy-mm-dd`, {@link isoDate}
 *   back;
 * - a rate or a quantity is a {@link Decimal}: {@link decimal} from a number
 *   or a string, {@link decimalOf} and {@link percentOf} back;
 * - an optional value is an `Option`: {@link present} and {@link absent},
 *   {@link optional} back;
 * - an enumeration case without data takes {@link UNIT}:
 *   `Cgi_219.DureeExercice.MoisEntiers(12n)`, `Texte.Cgi219_2026(UNIT)`.
 *
 * {@link textInForce} gives the version of the text a module applies on a
 * day, with its source on Légifrance, or null before the first version held.
 * {@link CatalaError} is thrown by the rules when an input falls outside what
 * the law covers (a conflict, or no definition applies).
 *
 * @packageDocumentation
 * @module valeurs
 */

import * as R from '@kledg/catala-runtime'

export { CatalaError, CDate, Decimal, Duration, UNIT, absent, present } from '@kledg/catala-runtime'
export type { Integer, Money, Option, Unit } from '@kledg/catala-runtime'

/** A calendar day `yyyy-mm-dd` as a Catala date. */
export function date(day: string): R.CDate {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day)
  if (m) {
    const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
    if (mo >= 1 && mo <= 12 && d >= 1 && d <= new Date(Date.UTC(y, mo, 0)).getUTCDate()) return R.date(y, mo, d)
  }
  throw new RangeError(`A date must be a calendar day yyyy-mm-dd, got ${day}`)
}

/** A Catala date as `yyyy-mm-dd`. */
export function isoDate(d: R.CDate): string {
  return `${String(d.year).padStart(4, '0')}-${String(d.month).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`
}

/** A whole number of cents as a Catala amount. */
export function money(cents: number, name = 'amount'): R.Money {
  if (!Number.isSafeInteger(cents)) throw new RangeError(`${name} must be a whole number of cents, got ${cents}`)
  return BigInt(cents)
}

/** A Catala amount as a number of cents. */
export function cents(m: R.Money): number {
  const n = Number(m)
  if (!Number.isSafeInteger(n)) throw new RangeError(`Amount out of the safe integer range: ${m.toString()} cents`)
  return n
}

/** A whole number as a Catala integer. */
export function integer(n: number, name = 'value'): R.Integer {
  if (!Number.isSafeInteger(n)) throw new RangeError(`${name} must be a whole number, got ${n}`)
  return BigInt(n)
}

/** A Catala integer as a number. */
export function int(i: R.Integer): number {
  const n = Number(i)
  if (!Number.isSafeInteger(n)) throw new RangeError(`Integer out of the safe integer range: ${i.toString()}`)
  return n
}

/**
 * A number or a decimal string (`"0.25"`, `"1/3"`) as a Catala decimal. A
 * number is read through its shortest decimal form (0.1 is 1/10).
 */
export function decimal(x: number | string): R.Decimal {
  if (typeof x === 'number') {
    if (!Number.isFinite(x)) throw new RangeError(`A decimal must be finite, got ${x}`)
    const s = String(x)
    if (/e/i.test(s)) {
      const [mant, exp] = s.toLowerCase().split('e')
      const d = R.Decimal.of(mant)
      const e = Number(exp)
      return e >= 0 ? new R.Decimal(d.num * 10n ** BigInt(e), d.den) : new R.Decimal(d.num, d.den * 10n ** BigInt(-e))
    }
    return R.Decimal.of(s)
  }
  return R.Decimal.of(x)
}

/** A Catala rate (a fraction, 0.25 for 25 %) as a percent, to the billionth: 25, 0.825, 66.666666667. */
export function percentOf(d: R.Decimal): number {
  const scaled = (d.num * 100_000_000_000n * 2n + d.den) / (d.den * 2n)
  return Number(scaled) / 1_000_000_000
}

/** A Catala decimal as a number, to the billionth. */
export function decimalOf(d: R.Decimal): number {
  return percentOf(d) / 100
}

/** A value or null as a Catala option. */
export function option<T>(v: T | null | undefined): R.Option<T> {
  return v === null || v === undefined ? R.absent : R.present(v)
}

/** A Catala option as its value, or null. */
export function optional<T>(o: R.Option<T>): T | null {
  return o.tag === 'Present' ? o.value : null
}

/** A version of a text, as the `### Version` header of the Catala file gives it. */
export interface Version {
  /** The text in Légifrance (LEGIARTI, JORFARTI, KALIARTI) or its other source. */
  readonly source: string
  /** Its page on Légifrance, when the source is an article there. */
  readonly url: string | null
  /** First day in force. */
  readonly from?: string
  /** Day it stops being in force (excluded). */
  readonly to?: string
  /** For a text known as in force on one day (the PCG). */
  readonly inForceOn?: string
}

/** A module with versions: its TexteApplicable scope and its `versions` table. */
export interface Versioned<Tag extends string> {
  texteApplicable(input: { dateAppreciationIn: R.CDate }): { texte: R.Enum<Tag, R.Unit> }
  readonly versions: { readonly [K in Exclude<Tag, 'AucunTexte'>]?: Version }
}

/** The text in force on `day` and its version, or null before the first version held. */
export interface TextInForce<Tag extends string> {
  /** The case of the Texte enumeration, e.g. `Cgi219_2026`. */
  readonly version: Exclude<Tag, 'AucunTexte'>
  /** The version of the text, from its Catala file (null when it has no `### Version` header). */
  readonly text: Version | null
}

/**
 * The version of the text a module applies on `day`, as its TexteApplicable
 * scope decides it, or null when no version holds that day:
 * `textInForce(Cgi_219, '2026-06-30')`.
 */
export function textInForce<Tag extends string>(module: Versioned<Tag>, day: string | R.CDate): TextInForce<Tag> | null {
  const d = typeof day === 'string' ? date(day) : day
  const tag = module.texteApplicable({ dateAppreciationIn: d }).texte.tag
  if (tag === 'AucunTexte') return null
  const version = tag as Exclude<Tag, 'AucunTexte'>
  return { version, text: module.versions[version] ?? null }
}
