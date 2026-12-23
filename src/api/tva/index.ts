/**
 * Taxe sur la valeur ajoutée, in the CGI until 2026 and in the CIBS from
 * 2027-01-01.
 *
 * - tva.ts: franchise en base (CGI 293 B; CIBS L233-3, L233-9, L233-10), the
 *   franchise ceilings of the first year (CGI 293 D, III; CIBS L233-13), the
 *   CA3 periodicity (CGI 287), the deduction coefficient and the deductible
 *   VAT (CGI ann. II 205 and 206), VAT on fuel (CGI 298, 4; CIBS L221-38),
 *   the general rates on a day and the day the CA3 is due (`vatFilingDay`);
 * - regimes.ts: thresholds of the régime simplifié, refund of a VAT credit;
 * - exigibilite.ts: when VAT is due and deductible (CGI 269, 271, 272; CIBS
 *   L214-2 to L214-14, L216-7, L224-2), simplified invoices;
 * - echeances.ts: due dates of the returns and acomptes;
 * - redevable.ts: who owes VAT and where (reverse charge, import VAT, distance
 *   sales, place of supply of services, one-stop shop);
 * - intracommunautaire.ts: the états récapitulatifs and the registers of
 *   intra-EU trade;
 * - regularisations.ts: adjustments of deducted VAT (CGI ann. II 207; CIBS
 *   L221-17, L224-8, L211-45);
 * - biens-investissement.ts: residual VAT of an investment good on a
 *   reallocation or a change of use (CIBS L223-27 to L223-42);
 * - facturation-electronique.ts: the e-invoicing and e-reporting reform
 *   (loi n° 2022-1157 art. 26, décret n° 2022-1299, CGI ann. II 242 nonies A,
 *   CGI ann. IV 41 septies C to P): categories, calendar, mentions, formats,
 *   statuses and data;
 * - logiciels-de-caisse.ts: certified cash register software (CGI 286, I,
 *   3° bis; CIBS L216-40; CGI 1770 duodecies).
 *
 * @packageDocumentation
 * @module tva
 */

export * from './tva.js'
export * from './regimes.js'
export * from './exigibilite.js'
export * from './echeances.js'
export * from './redevable.js'
export * from './intracommunautaire.js'
export * from './regularisations.js'
export * from './biens-investissement.js'
export * from './facturation-electronique.js'
export * from './logiciels-de-caisse.js'
