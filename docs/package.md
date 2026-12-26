# The npm package

The compiled Catala modules are published as
[`@kledg/law`](https://www.npmjs.com/package/@kledg/law) (built to `dist/`,
without the OpenFisca modules, which only the audit uses). It depends on
[`@kledg/catala-runtime`](https://www.npmjs.com/package/@kledg/catala-runtime).

Each module is a subpath, named as its Catala file declares it
(`> Module Cgi_219` is `@kledg/law/Cgi_219`), and a namespace of
`@kledg/law`. It exports its scopes as functions, its enumerations and its
structures, without its `#[test]` scopes; a module with a `Texte`
enumeration also exports `versions`, the text each case stands for.
`scripts/modules.mjs` writes these public files (`src/modules/<Module>.ts`,
re-exporting `src/generated/<Module>.ts`) and `src/modules.ts`, the
namespaces; scripts/generate.sh runs it, and `test/package/modules.test.ts`
fails when they are out of date. Never edit them by hand.

`@kledg/law/valeurs` holds the values of the rules and their conversions:
`money` and `cents` (amounts, bigints of cents), `date` and `isoDate`
(`CDate`), `integer` and `int`, `decimal`, `percentOf` and `decimalOf`
(`Decimal`), `option`, `optional`, `present` and `absent` (options), `UNIT`
for the enumeration cases without data, `CatalaError`, and
`textInForce(module, day)`, the version of the text a module applies that
day, or null before its first version.

```ts
import { impotSurLesSocietes } from '@kledg/law/Cgi_219'
import { date, money } from '@kledg/law/valeurs'
```

`@kledg/law/plan-comptable` holds the list of accounts of the PCG as the
text gives it (règlement ANC n° 2014-03, article 1121-1, and article 932-1
as it read before règlement ANC n° 2022-06): `PCG_CLASSES`, `PCG_ACCOUNT_LIST`,
`PCG_OPTIONAL_ACCOUNTS` and `PCG_2019_ACCOUNT_LIST`, each number with its
label. `law-tools/sync/pcg_comptes.py` writes it from the text, next to the
Catala module `Pcg_1121_1` that holds the same numbers.

The hand-written API of the earlier releases is still exported and
deprecated: new code calls the modules.

The deprecated API is grouped by domain in `src/api/<domain>/`, each with its
`index.ts`. Everything is exported from `@kledg/law`, and each domain from its
own subpath:

| Subpath | Domain |
| --- | --- |
| `@kledg/law/commun` | result shape (`Dated`, `LawSource`), `CatalaError` |
| `@kledg/law/calendrier` | public holidays, delays |
| `@kledg/law/tva` | VAT, e-invoicing, cash register software |
| `@kledg/law/impot-societes` | corporate tax |
| `@kledg/law/impot-revenu` | personal income tax, withholdings |
| `@kledg/law/paie` | payroll and labour law |
| `@kledg/law/societes` | company and commercial law |
| `@kledg/law/comptabilite` | accounting: Code de commerce, PCG, FEC |
| `@kledg/law/formulaires` | arithmetic of the DGFiP forms |
| `@kledg/law/fiscalite-locale` | CFE, CVAE, IFER, taxes foncières |
| `@kledg/law/taxes` | TGAP, registration duties, other taxes |
| `@kledg/law/controle-fiscal` | tax audits, penalties, regularisation |

```ts
import { franchiseEligibility } from '@kledg/law/tva'
```

The tests mirror the layout in `test/<domain>/`; `test/package/` holds the
package-wide tests and `test/transverse/` those that span several domains.

## Releasing

1. Move the Unreleased entries of [CHANGELOG.md](../CHANGELOG.md) under a
   new `## X.Y.Z` heading.
2. Bump `version` in `package.json` and commit.
3. Push a tag `vX.Y.Z`: the `publish` workflow runs the CI, checks that the
   tag matches `package.json` and that CHANGELOG.md has the section,
   publishes to npm with provenance, and creates the GitHub release with that
   section as its notes.

## Reference site

`pnpm reference` writes a static reference site to `_site` (not committed): one page per Catala module, with the law text and the rules interleaved, its scopes and their types, the versions held (linked to Légifrance), its tests, the TypeScript function it compiles to and the API functions that call it; and the TypeScript API by TypeDoc.
