/**
 * Accounting: the Code de commerce and the plan comptable général
 * (règlement ANC n° 2014-03).
 *
 * - comptabilite.ts: size categories of a company (C. com. L123-16,
 *   L123-16-1, D123-200), the annex the accounts carry (PCG 811-7 to 811-9),
 *   depreciation (PCG 214-3, 214-4, 214-13);
 * - pcg.ts: valuation of assets, impairment, components, provisions;
 * - pcg-plan-de-comptes.ts: the list of accounts (PCG 1121-1), as the text
 *   gives it;
 * - pcg-comptes.ts: accounts and their subdivisions, posting schemes;
 * - pcg-etats.ts: the models of the annual accounts, where the balance of an
 *   account goes;
 * - tenue-comptable.ts: the bookkeeping checks (C. com. L123-12, L123-19,
 *   L123-20, R123-173 to R123-179; PCG 112-2, 1031-1, 1031-3, 1131-1,
 *   1211-12);
 * - fec.ts: the fichier des écritures comptables (LPF A47 A-1).
 *
 * @packageDocumentation
 * @module comptabilite
 */

export * from './comptabilite.js'
export * from './pcg.js'
export * from './pcg-plan-de-comptes.js'
export * from './pcg-comptes.js'
export * from './pcg-etats.js'
export * from './tenue-comptable.js'
export * from './fec.js'
