# OpenFisca comparisons

A bridge from [OpenFisca](https://github.com/openfisca/openfisca-france)
(AGPL-3.0): its parameters (rates, thresholds, scales of marginal rates, by
date, with their references) as Catala modules, one per OpenFisca folder,
one scope per parameter. Imported so far: VAT (`taxation_indirecte/tva`),
corporate taxes (`taxation_societes`) and social contributions
(`prelevements_sociaux`, one module per subfolder); `test/openfisca/README.md`
lists the modules and the OpenFisca commit.

They are OpenFisca's data, not the law: an article in Catala in `codes/` is
still written from its LEGI text; no module of the package uses them, and they are not published.
`test/openfisca/openfisca_comparaisons.catala_fr`, written by hand, checks
articles against them in `#[test]` scopes; a difference fails the tests, or
is written there as a known difference with its source (OpenFisca still has
7 630 000 € as the turnover ceiling of the reduced corporate tax rate, CGI
219 says 10 million euros since 2023).

`scripts/tools.sh openfisca.py sync` writes `test/openfisca/` from
openfisca-france, the git submodule `vendor/openfisca-france`, pinned to the
commit the modules were written from; `openfisca.py check` fails when they
differ. `law-tools/sync/openfisca-checkout.sh` checks it out with only
`openfisca_france/parameters` (what the script reads) instead of the whole
repository. To move to a newer OpenFisca: update the submodule, run `sync`,
read the diff and `audit`.
Values start on 2002-03-31: before that date OpenFisca keeps amounts in
francs.

`openfisca.py audit` reads LEGI (`~/legal-data/legi/legi.sqlite`): for each
parameter whose references cite a code article, it looks for the value in
force in the current version of that article, and writes
`test/openfisca/AUDIT.md`. A value missing from the article is a candidate gap;
once the article is read, the conclusion goes in `REVIEWED` in the script and
shows in the report. Two gaps are confirmed so far: the basic pension rate of
the liberal professions (D642-3, 8,73 % since 2024) and the employer
contribution on free shares (L137-13, 30 % since 2025). The audit cannot see
a parameter that cites no article, such as the corporate tax turnover
ceiling, which `openfisca_comparaisons.catala_fr` covers instead.
