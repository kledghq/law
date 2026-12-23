# The npm package

The typed API and the generated code are published as
[`@kledg/law`](https://www.npmjs.com/package/@kledg/law) (built to `dist/`,
without the OpenFisca modules, which only the audit uses). It depends on
[`@kledg/catala-runtime`](https://www.npmjs.com/package/@kledg/catala-runtime).
Amounts are integer cents, dates `yyyy-mm-dd` strings; every rule takes the
day it applies on (`asOf`) and returns the version of the law that gave the
result, or `{ applicable: false }` before the first version held.

The API is grouped by domain in `src/api/<domain>/`, each with its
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

`pnpm reference` writes a static reference site to `docs/site` (not committed): one page per Catala module, with the law text and the rules interleaved, its scopes and their types, the versions held (linked to Légifrance), its tests, the TypeScript function it compiles to and the API functions that call it; and the TypeScript API by TypeDoc.
