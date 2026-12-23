/** Catala decimals as numbers, for the figures the API reads from the rules (internal: not exported by the package). */

import type * as R from '@kledg/catala-runtime'

/** A Catala rate (a fraction, 0.25 for 25 %) as a percent, to the billionth: 25, 0.825, 66.666666667 for two thirds. */
export function percentOf(d: R.Decimal): number {
  const scaled = (d.num * 100_000_000_000n * 2n + d.den) / (d.den * 2n)
  return Number(scaled) / 1_000_000_000
}

/** A Catala decimal as a number (rounded to the billionth). */
export function decimalOf(d: R.Decimal): number {
  return percentOf(d) / 100
}
