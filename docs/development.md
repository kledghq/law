# Development

## Requirements

- The Catala fork, [kledghq/catala](https://github.com/kledghq/catala) branch
  `typescript-backend`, next to this repository (or `CATALA_REPO`), built in
  its dev image `kledg-catala-dev` (see `kledg/README.md` there).
  `scripts/run.sh` and `scripts/generate.sh` run it in Docker.
- The LEGI database at `~/legal-data/legi/legi.sqlite` (or `LEGI_DB`), for
  `law.py`. Every code the database holds is synced (its index, built by
  `legi.py index`, holds every code in force).
- Node 20+ and pnpm, for the TypeScript package. The generated code imports
  the runtime from npm, [`@kledg/catala-runtime`](https://www.npmjs.com/package/@kledg/catala-runtime),
  pinned in `package.json`; `manifest.json` records the version it was
  generated for, and the tests check that the installed one matches.

## CI

Every pull request and every push to `main` runs `.github/workflows/ci.yml`:

- **TypeScript**: `pnpm typecheck`, `pnpm test` (which checks that
  `src/generated` and `manifest.json` match the Catala sources), the build of
  the package and `npm pack`.
- **Law tree**: the checks that need neither Docker nor the source databases:
  the scripts compile, `law.py check --structure-only`
  and `openfisca.py check` against the pinned openfisca-france.
- **Workflows**: actionlint on `.github/workflows`.

The `ci` job is green only when all of them are: it is the check to require
on `main`. Two other workflows:

- `law-watch.yml`, every Monday and Thursday: downloads the new LEGI and JORF
  archives of the DILA, runs `law.py sync` and the full `law.py check`, and
  opens a pull request on `law/watch` with the changes (or the issue "Law
  watch" when an article in Catala no longer matches the law).
- `publish.yml`, on a tag `vX.Y.Z`: runs the CI, checks that CHANGELOG.md
  has a section for the version, publishes `@kledg/law` to npm and creates
  the GitHub release from that section.

Some checks stay local, because they need more than the repository: the
Catala build (`scripts/generate.sh`, in Docker), `normes.py`, `formulaires.py`
and `accords.py check` (the source PDFs and KALI, under `~/legal-data`).
Run them before pushing a change to the Catala or a form.

Dependabot keeps the actions of the workflows up to date
(`.github/dependabot.yml`); npm dependencies are bumped by hand.
