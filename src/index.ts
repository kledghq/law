/**
 * French law as code: rules written in Catala next to the text of the law
 * (codes/, laid out like the codes; one module per article) and compiled to
 * TypeScript (src/generated) by the TypeScript backend of the Catala fork,
 * https://github.com/kledghq/catala (branch typescript-backend). Regenerate
 * with scripts/generate.sh; never edit generated/ by hand (the manifest test
 * fails). The whole workflow: docs/ and CONTRIBUTING.md.
 *
 * The package is the compiled Catala modules, nothing written by hand on top
 * of them:
 *
 * - every public module of src/generated, as a namespace named after it
 *   (`import { Cgi_219 } from '@kledg/law'`, then
 *   `Cgi_219.impotSurLesSocietes({ ... })`), or alone from its subpath
 *   (`import * as Cgi_219 from '@kledg/law/Cgi_219'`). A module gives its
 *   scopes as functions, its enumerations and structures, and `versions`,
 *   the versions of its text with their sources on Légifrance;
 * - the values the rules take and give and the conversions to and from plain
 *   values (`money`, `cents`, `date`, `isoDate`, `decimal`, `percentOf`,
 *   `textInForce`, ...), also from `@kledg/law/valeurs`.
 *
 * The PCG list of accounts, as data, is at `@kledg/law/plan-comptable`.
 *
 * @packageDocumentation
 */

export * from './valeurs.js'
export * from './modules.js'
