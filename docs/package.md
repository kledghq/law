# The npm package

The compiled Catala modules are published as
[`@kledg/law`](https://www.npmjs.com/package/@kledg/law), built to `dist/` by
`scripts/build.mjs` (`pnpm build`): `tsc -p tsconfig.build.json`, leaving out
the test scopes of the compiled modules (the build fails if anything left
uses one), writing each file name and law heading of the source positions
once per module, and without comments or indentation in the JavaScript (the
`.d.ts` files keep their doc comments). `test/package/pack.test.ts` packs it
and checks its size against a budget.
It depends only on
[`@kledg/catala-runtime`](https://www.npmjs.com/package/@kledg/catala-runtime),
pinned in `package.json`; `manifest.json` records the version the code was
generated for, and the tests check that the installed one matches.

## What it exports

| Subpath | Holds |
| --- | --- |
| `@kledg/law/<Module>` | one Catala module: its scopes as functions, its enumerations and structures, and `versions` (an article with a `Texte` enumeration), `formulaire` (a part of a form of one millésime) or `formulaires` and `millesimesDisponibles` (a part held in several millésimes) |
| `@kledg/law/valeurs` | the values of the rules and their conversions: `money`, `cents`, `date`, `isoDate`, `integer`, `int`, `decimal`, `decimalOf`, `percentOf`, `option`, `optional`, `present`, `absent`, `UNIT`, `CatalaError`, `textInForce`, and the types `Money`, `CDate`, `Decimal`, `Integer`, `Option` |
| `@kledg/law/plan-comptable` | the PCG list of accounts, as data: `PCG_CLASSES`, `PCG_ACCOUNT_LIST`, `PCG_OPTIONAL_ACCOUNTS`, `PCG_CLASS_8_NAME`, `PCG_CLASS_8_ACCOUNTS`, `PCG_2019_ACCOUNT_LIST` |
| `@kledg/law` | each module as a namespace (`Cgi_219`), and everything of `@kledg/law/valeurs` (not the PCG list); for Node, not for a browser bundle |

The test scopes of the modules, the Catala standard library and the
OpenFisca comparison modules are not exported. Nothing else is: the package
has no hand-written API on top of the modules (the `corporateTax`,
`@kledg/law/tva`... of releases before 0.56 are gone). How to call a module:
[Getting started](getting-started.md).

`scripts/modules.mjs` writes the public files, `src/modules/<Module>.ts`
(re-exporting `src/generated/<Module>.ts` with the extra tables) and
`src/modules.ts` (the namespaces); `scripts/generate.sh` runs it, and
`test/package/modules.test.ts` fails when they are out of date. Never edit
them by hand.

The PCG list is written from the text by `law-tools/sync/pcg_comptes.py`
(règlement ANC n° 2014-03, article 1121-1, and article 932-1 as it read
before règlement ANC n° 2022-06; class 8 from articles 1111-1, 1231-80,
1231-88 and 1231-89), next to the Catala module `Pcg_1121_1` that holds the
same numbers.

## Tests

The tests are grouped by domain in `test/<domain>/` (`tva`, `paie`,
`impot-societes`, `comptabilite`, `formulaires`...) and call the modules as a
caller of the package does. `test/package/` holds the package-wide tests:
the `#[test]` scopes of every module (`law.test.ts`), the subpaths and the
public files (`modules.test.ts`), the manifest (`manifest.test.ts`), and
the package as npm packs it (`pack.test.ts`: its files and size, every
subpath loaded by the package name, no private module resolving).
`test/transverse/` holds those that span several domains, and
`test/docs/examples.test.ts` runs the examples of the documentation
([Examples are tests](development.md#examples-are-tests)).

## Releasing

1. Move the Unreleased entries of [CHANGELOG.md](../CHANGELOG.md) under a
   new `## X.Y.Z - yyyy-mm-dd` heading. A new rule or a new version of an
   article is a minor release, a fix a patch; before 1.0.0 a breaking change
   is a minor release, said so in the entry.
2. Bump `version` in `package.json` and commit.
3. Push a tag `vX.Y.Z`: the `publish` workflow runs the CI, checks that the
   tag matches `package.json` and that CHANGELOG.md has the section,
   publishes to npm with provenance, and creates the GitHub release with that
   section as its notes.

## Reference site

[law.kledg.com](https://law.kledg.com) documents the published package.
`node scripts/docs.mjs` (`pnpm reference`) writes it to `_site/`, not
committed:

- one page per Catala module, the law text and the rules interleaved as in
  the source, its scopes with their inputs and results, the versions held
  (linked to Légifrance), its tests, and the TypeScript functions it
  compiles to, with its import;
- an index of the modules, searchable;
- under `/api/`, how the package is laid out (its subpaths, what a module
  exports, why a browser imports by subpath) and the reference of
  `@kledg/law/valeurs` and `@kledg/law/plan-comptable`: every export with
  its TypeScript declaration and doc comment, read from `src/valeurs.ts` and
  `src/plan-comptable.ts` with the TypeScript compiler, and the examples of
  `scripts/site/api-examples.md`, which the test suite runs. An export
  without a doc comment fails the build, as does one missing from the
  groups of `API_PAGES` in `scripts/docs.mjs`.

Vercel builds and deploys it from `main` (`vercel.json`). Its ignore step,
`scripts/vercel-ignore.sh`, builds only on a release (when the version of
`package.json` differs from the last deployment) or when the build of the
site changed (`vercel.json`, that script, `scripts/docs.mjs`, `scripts/site/`), so the site
always matches the version on npm.
