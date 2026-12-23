/**
 * Local taxes of a company.
 *
 * - impots-locaux.ts: CFE, CVAE (its settlement, CGI 1679 septies), the
 *   plafonnement de la CET, the yearly taxes on company vehicles, the
 *   rounding of the sums due (CGI 1724; CIBS L171-3);
 * - ifer.ts: the IFER of energy plants, transformers and radio stations
 *   (CGI 1519 D to 1519 H, 1635-0 quinquies);
 * - immobilier.ts: duties of a company that owns real estate (taxes
 *   foncières, CGI 1400, 1415, 1730; declaration of occupation).
 *
 * @packageDocumentation
 * @module fiscalite-locale
 */

export * from './impots-locaux.js'
export * from './ifer.js'
export * from './immobilier.js'
