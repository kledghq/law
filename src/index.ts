/**
 * French law as code: rules written in Catala next to the text of the law
 * (codes/, laid out like the codes; one module per article) and compiled to
 * TypeScript (src/generated) by the TypeScript backend of the Catala fork,
 * https://github.com/kledghq/catala (branch typescript-backend). Regenerate
 * with scripts/generate.sh; never edit generated/ by hand (the manifest test
 * fails). The whole workflow: docs/ and CONTRIBUTING.md.
 *
 * The typed API over the compiled rules:
 *
 * - amounts are integer cents (`number`), dates are calendar days
 *   (`yyyy-mm-dd` strings);
 * - every rule is dated: `asOf` picks the version of the law in force, as the
 *   Catala rule decides it (its TexteApplicable scope), and the result names
 *   that version and its sources. Before the first version held, the result
 *   is `{ applicable: false }`: no guess.
 *
 * Every function is exported here and from the subpath of its domain, e.g.
 * `import { franchiseEligibility } from '@kledg/law/tva'`:
 *
 * - `@kledg/law/commun`: the result shape (Dated, LawSource) and CatalaError;
 * - `@kledg/law/calendrier`: public holidays and delays;
 * - `@kledg/law/tva`: VAT, e-invoicing, cash register software;
 * - `@kledg/law/impot-societes`: corporate tax;
 * - `@kledg/law/impot-revenu`: personal income tax and withholdings;
 * - `@kledg/law/paie`: payroll and labour law;
 * - `@kledg/law/societes`: company and commercial law;
 * - `@kledg/law/comptabilite`: accounting (Code de commerce, PCG, FEC);
 * - `@kledg/law/formulaires`: the arithmetic of the DGFiP forms;
 * - `@kledg/law/fiscalite-locale`: CFE, CVAE, IFER, taxes foncières;
 * - `@kledg/law/taxes`: TGAP, registration duties and other taxes;
 * - `@kledg/law/controle-fiscal`: tax audits, penalties and regularisation.
 *
 * @packageDocumentation
 */

export * from './api/commun/index.js'
export * from './api/calendrier/index.js'
export * from './api/tva/index.js'
export * from './api/impot-societes/index.js'
export * from './api/impot-revenu/index.js'
export * from './api/paie/index.js'
export * from './api/societes/index.js'
export * from './api/comptabilite/index.js'
export * from './api/formulaires/index.js'
export * from './api/fiscalite-locale/index.js'
export * from './api/taxes/index.js'
export * from './api/controle-fiscal/index.js'

// The compiled Catala modules, each as a namespace (`Cgi_219.impotSurLesSocietes`),
// and the values they take and give.
export * from './valeurs.js'
export * from './modules.js'
