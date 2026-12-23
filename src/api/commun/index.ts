/**
 * Shared values of the API: the result shape of every rule and the
 * conversions between plain values and Catala values.
 *
 * - Amounts are integer cents (`number`), dates are calendar days
 *   (`yyyy-mm-dd` strings).
 * - Every rule is dated: `asOf` picks the version of the law in force, as the
 *   Catala rule decides it (its TexteApplicable scope). A result is a
 *   {@link Dated}: either the result with the version of the law that gave it
 *   and its {@link LawSource | sources}, or `{ applicable: false }` before the
 *   first version held: no guess.
 * - {@link CatalaError} is thrown by the compiled rules when an input falls
 *   outside what the law covers (a conflict or no applicable definition).
 *
 * @packageDocumentation
 * @module commun
 */

export { CatalaError } from '@kledg/catala-runtime'
export * from './common.js'
