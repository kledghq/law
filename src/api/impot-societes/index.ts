/**
 * Impôt sur les sociétés.
 *
 * - impot-societes.ts: the IS at the rates of CGI 219, I, deficits carried
 *   forward (CGI 209, I), the contribution sociale of 3,3 % (CGI 235 ter ZC)
 *   and its versements anticipés (CGI ann. III 366 L), carry-back of a
 *   deficit, use and refund of the claim (CGI 220 quinquies), dividends
 *   within a tax group (CGI 223 B), the acomptes (CGI 1668, ann. III 359) and
 *   the due date of the return (CGI 223, 1);
 * - resultat.ts: taxable profit, capped charges, group and participation
 *   regimes, tax bases rounded to the euro (CGI 1649 undecies), the
 *   non-professional assets tax (CGI 235 ter C);
 * - complements.ts: contributions of large companies, research and
 *   innovation credits, taxation on cessation, transfer pricing (CGI 223
 *   quinquies B; LPF L13 AA, L13 AB; CGI 1735 ter), controlled foreign
 *   companies (CGI 209 B), the family tax credit (CGI 244 quater F);
 * - derniers.ts: assets open to declining depreciation (CGI ann. II 22),
 *   payment and filing of the taxe sur les salaires (CGI ann. III 369), the
 *   floor of the CSG on unemployment allowances (CSS L136-1-2) and the rates
 *   of long-term capital gains (CGI 219, I, a to a sexies).
 *
 * @packageDocumentation
 * @module impot-societes
 */

export * from './impot-societes.js'
export * from './resultat.js'
export * from './complements.js'
export * from './derniers.js'
