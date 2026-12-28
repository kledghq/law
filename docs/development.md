# Development

## Requirements

- The Catala fork, [kledghq/catala](https://github.com/kledghq/catala) branch
  `typescript-backend`, next to this repository (or `CATALA_REPO`), built in
  its dev image `kledg-catala-dev` (see `kledg/README.md` there).
  `scripts/run.sh` and `scripts/generate.sh` run it in Docker.
- [kledghq/law-tools](https://github.com/kledghq/law-tools) next to this
  repository (or `LAW_TOOLS`), for everything that reads the sources:
  `scripts/tools.sh law.py check` runs its `law.py` on this checkout.
- The LEGI database at `~/legal-data/legi/legi.sqlite` (or `LEGI_DB`), for
  `law.py`, built by `sources/legi/fetch.sh` of the tools. Every code the database holds is synced (its index, built by
  `legi.py index`, holds every code in force).
- Node 20+ and pnpm, for the TypeScript package. The generated code imports
  the runtime from npm, [`@kledg/catala-runtime`](https://www.npmjs.com/package/@kledg/catala-runtime),
  pinned in `package.json`; `manifest.json` records the version it was
  generated for, and the tests check that the installed one matches.

## CI

Every pull request and every push to `main` runs `.github/workflows/ci.yml`:

- **TypeScript**: `pnpm typecheck`, `pnpm test` (which checks that
  `src/generated`, `src/modules` and `manifest.json` match the Catala
  sources, and runs the examples of the documentation), the build of the
  package and `npm pack`.
- **Law tree**: the checks that need neither Docker nor the source
  databases, with the tools of kledghq/law-tools (its `main`):
  `law.py check --structure-only` and `openfisca.py check` against the
  openfisca-france the tools pin. The tools test and lint themselves in
  their own repository, which also runs these checks on this `main`.
- **Workflows**: actionlint on `.github/workflows`.

The `ci` job is green only when all of them are: it is the check to require
on `main`. The other workflows:

- One watch per source, `watch-<source>.yml`, each on its own schedule,
  all through `_watch.yml`: it checks out the tools, downloads the source,
  runs its `sync` and `check`, and opens a pull request on `watch/<source>`
  with the changes and a report (or comments the issue "Watch: <source>"
  when only the check has something to say). `watch-legi.yml`, Monday and
  Thursday, follows the codes and the texts outside the codes (LEGI and
  JORF). A watch is changed, added or removed without touching the others.
- `publish.yml`, on a tag `vX.Y.Z`: runs the CI, checks that CHANGELOG.md
  has a section for the version, publishes `@kledg/law` to npm and creates
  the GitHub release from that section.

Some checks stay local, because they need more than the repository: the
Catala build (`scripts/generate.sh`, in Docker), `normes.py`, `formulaires.py`,
`accords.py` and `eu.py check` (the source PDFs, KALI and the EU texts, under
`~/legal-data`).
Run them before pushing a change to the Catala or a form.

Dependabot keeps the actions of the workflows up to date
(`.github/dependabot.yml`); npm dependencies are bumped by hand.

## Commands

| Command | Does |
| --- | --- |
| `pnpm typecheck` | `tsc --noEmit` on `src/` and `test/` |
| `pnpm test` | `vitest run --dir test`: every test, a few minutes |
| `pnpm exec vitest run test/tva` | the tests of one folder |
| `pnpm build` | `scripts/build.mjs`: the package, to `dist/` |
| `pnpm reference` | `scripts/docs.mjs`: the reference site, to `_site/` (`--check-examples` also type checks its example calls) |
| `pnpm modules` | `scripts/modules.mjs`: rewrites `src/modules` (`--check` to compare) |
| `scripts/run.sh [file]` | the `#[test]` scopes of one module, or of all, in the Catala interpreter (Docker) |
| `scripts/generate.sh` | compiles every module to `src/generated`, then `modules.mjs` and `manifest.json` (Docker) |
| `scripts/tools.sh law.py check` | a script of kledghq/law-tools on this checkout |

## Examples are tests

Every ```` ```ts ```` block of README.md, CONTRIBUTING.md, `docs/*.md` and
`scripts/site/api-examples.md` (the examples of the API pages of the
reference site) is a test (`test/docs/examples.test.ts`, part of `pnpm test`): it must
type-check against the package, run, and give the values it announces. A
documentation example cannot rot: a renamed scope or a new rate fails the
suite.

- A block is a whole module: it imports what it uses from
  `@kledg/law/<Module>`, `@kledg/law/valeurs` or `@kledg/law/plan-comptable`
  (the test points them at `src/`), as a caller of the package would.
- A line `<expression> // => <value>` asserts that the expression equals the
  value, a JavaScript literal: `2_075_000`, `'Cgi219_2026'`, `null`, `true`,
  `[2025, 2026]`, `12n`. An object literal is a partial match: the fields
  shown must match, the others are free. The line holds only the
  expression; `const x = <expression> // => <value>` checks `x`. A note may
  follow a second ` // `: `cents(is.impot) // => 2_075_000 // 15 % then 25 %`.
- Every such line must run: a check inside a `catch` that is never reached
  fails.
- A block whose fence reads ```` ```ts skip ```` is not checked: for a
  fragment that cannot stand alone, such as a test file of this repository.

Run them alone with `pnpm exec vitest run test/docs`. When a value changes
because the law changed, update the example with the new value.
