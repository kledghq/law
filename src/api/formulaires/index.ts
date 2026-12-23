/**
 * Tax forms of the DGFiP: the arithmetic printed on each form and in its
 * notice, per millésime (the form of a year applies to the returns filed
 * with it). Inputs in integer cents, outputs in whole euros, as the forms
 * take them.
 *
 * - formulaires.ts: the VAT return 3310-CA3-SD (`ca3Totals`), the bilan
 *   pédagogique et financier (cadres E to G) and what the forms share;
 * - tva-is.ts: VAT, corporate tax, CVAE, CFE and payroll tax forms (CA12,
 *   1329-DEF, 1329-AC, ...);
 * - liasse.ts: the liasse fiscale (2065-SD, 2033-A-SD to 2033-G-SD, 2050-SD
 *   to 2059-G-SD), with the labels of its boxes;
 * - is-annexes.ts: forms filed beside the IS return (2067-SD, 2573-SD,
 *   2069-RCI-SD, 2069-A-SD);
 * - das2.ts: the état DAS2-T-SD of fees paid in a year (CGI 240 and 241).
 *
 * @packageDocumentation
 * @module formulaires
 */

export * from './formulaires.js'
export * from './tva-is.js'
export * from './liasse.js'
export * from './is-annexes.js'
export * from './das2.js'
