/**
 * Payroll and labour law.
 *
 * - securite-sociale.ts: plafond de la sécurité sociale (PASS), yearly,
 *   monthly, daily and hourly;
 * - salaire-minimum.ts: the SMIC by date, hourly and monthly;
 * - seuils-effectif.ts: the headcount thresholds of the employer's
 *   contributions (11, 50, 250) and whether an employer reaches them (CSS
 *   L130-1);
 * - cotisations.ts: contributions of the régime général on a payslip, CSG
 *   and CRDS, forfait social, versement mobilité, severance pay;
 * - reductions.ts: reductions of contributions (réduction générale,
 *   overtime, apprentices);
 * - autres.ts: unemployment insurance and AGS, AGIRC-ARRCO, training and
 *   apprenticeship contributions, taxe sur les salaires (CGI 231), the
 *   default withholding rate;
 * - avantages.ts: benefits in kind (arrêté du 25 février 2025);
 * - dirigeants.ts: pay of company managers and the contributions of the
 *   self-employed;
 * - dsn.ts: amounts the DSN reports and its deadline;
 * - imposable.ts: the taxable pay of an employee (CGI 80 duodecies, 83);
 * - obligations.ts: employer obligations outside the payslip lines (health
 *   cover, transport, sick pay, disabled workers, participation, value
 *   sharing, construction effort, foreign workers, risk exposure);
 * - travail.ts: pay rules of the Code du travail (working time, overtime,
 *   paid leave, indemnities, salary payment);
 * - conventions-collectives.ts: the pay clauses of collective agreements
 *   (IDCC 1486, 1979, 2216, from KALI);
 * - travail-vigilance.ts: the obligation of vigilance of the person who
 *   contracts (C. trav. L8222-1, R8222-1, D8222-5).
 *
 * @packageDocumentation
 * @module paie
 */

export * from './securite-sociale.js'
export * from './salaire-minimum.js'
export * from './seuils-effectif.js'
export * from './cotisations.js'
export * from './reductions.js'
export * from './autres.js'
export * from './avantages.js'
export * from './dirigeants.js'
export * from './dsn.js'
export * from './imposable.js'
export * from './obligations.js'
export * from './travail.js'
export * from './conventions-collectives.js'
export * from './travail-vigilance.js'
