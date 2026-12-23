# Changelog

All notable changes to `@kledg/law` are listed here. The package follows
[semantic versioning](https://semver.org): a new rule or a new version of an
article is a minor release, a fix a patch; before 1.0.0 a breaking change of
the API is a minor release, said so below. Each release is published to npm
and as a GitHub release from its section of this file.

## Unreleased

### Changed

- The Kledg reports (inventory, support by profile, coverage, matrix, gaps)
  and their scripts moved to Kledg's own repository, in `compliance/`.
- The OpenFisca comparison modules moved from `openfisca/` to
  `test/openfisca/`: they are tests, not a source of the law.
- The form coverage report is `formulaires/COVERAGE.md`.
- The CI runs on every pull request; the law watch and the publish workflow
  run only in kledghq/law, not in forks.

## 0.47.0 and earlier

Versions 0.1.0 (2026-12-12) to 0.47.0 (2026-12-21) were released without a
changelog: their changes are in the history between their tags, for example
`git log v0.46.1..v0.47.0`.
