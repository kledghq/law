/**
 * Personal income tax and the withholdings a company makes for it.
 *
 * - ir-regimes.ts: tax regimes of small businesses (micro, régime simplifié),
 *   pay of majority managers, deductible CSG, contributions on high incomes,
 *   the amounts of the fees return (CGI 240);
 * - revenus-capitaux.ts: dividends and interest paid to natural persons:
 *   withholding (CGI 117 quater, 125 A) and its exemption (CGI 242 quater),
 *   social levies (CSS L136-7), the forms 2777-SD and 2561 (IFU), the 2067
 *   statement (CGI ann. IV 4 J);
 * - retenues-non-residents.ts: withholdings on payments to non-residents
 *   (CGI 182 B, 182 A bis, 182 A, 182 A ter, 197 A, 1671 A, 119 bis with 187),
 *   statements of equity gains and the return n° 2494-SD.
 *
 * @packageDocumentation
 * @module impot-revenu
 */

export * from './ir-regimes.js'
export * from './revenus-capitaux.js'
export * from './retenues-non-residents.js'
