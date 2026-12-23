# Changelog

All notable changes to `@kledg/law` are listed here. The package follows
[semantic versioning](https://semver.org): a new rule or a new version of an
article is a minor release, a fix a patch; before 1.0.0 a breaking change of
the API is a minor release, said so below. Each release is published to npm
and as a GitHub release from its section of this file.

## Unreleased

## 0.48.0 - 2026-12-23

### Added

- One subpath export per domain: `@kledg/law/tva`, `/impot-societes`,
  `/impot-revenu`, `/paie`, `/societes`, `/comptabilite`, `/formulaires`,
  `/fiscalite-locale`, `/taxes`, `/controle-fiscal`, `/calendrier` and
  `/commun` (the result shape and `CatalaError`). Every name is still
  exported from `@kledg/law`, unchanged.

### Changed

- The API (`src/api/`) and the tests (`test/`) are grouped by domain, and
  the documentation of the API no longer refers to a particular app.
- The scripts share a library (`scripts/lib/`), are linted with ruff and
  have unit tests; the macOS-only PDF extraction is in `scripts/macos/`.
- The README is a short introduction; the rest of the documentation is in
  `docs/`.

- The Kledg reports (inventory, support by profile, coverage, matrix, gaps)
  and their scripts moved to Kledg's own repository, in `compliance/`.
- The OpenFisca comparison modules moved from `openfisca/` to
  `test/openfisca/`: they are tests, not a source of the law.
- The form coverage report is `formulaires/COVERAGE.md`.
- The reference site builds from the tree of the law, without `modules/`.
- The CI runs on every pull request; the law watch and the publish workflow
  run only in kledghq/law, not in forks.

## 0.47.0 and earlier

Versions 0.1.0 (2026-12-12) to 0.47.0 (2026-12-21) were released without a
changelog: their changes are in the history between their tags, for example
`git log v0.46.1..v0.47.0`.
