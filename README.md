# Kledg law

French law as code. Each rule is written in [Catala](https://catala-lang.org)
next to the text of the law it implements, checked against the official text
(LEGI database of the DILA), and compiled to typed TypeScript that Kledg
calls. Any branch of law fits: tax, commercial, social, accounting.

```
droit/                         the law, as Catala modules (French)
  fiscal/
    tva/
      franchise_en_base/       one folder = one module = one rule
        tva_franchise_en_base.catala_fr   the module: declarations, versions, shared code
        cgi_293_b.catala_fr               one file per article, one section per version
        cibs_l233_3.catala_fr
        cibs_l233_9.catala_fr
        cibs_l233_10.catala_fr
        tests.catala_fr                   #[test] scopes
      periodicite_ca3/
    impot_societes/
      taux/
  commercial/
    delais_paiement/
src/
  index.ts                     the API: typed functions, cents and yyyy-mm-dd
  api/                         one file per area (tva, impot-societes, commerce)
  generated/                   compiled modules and Catala stdlib (generated)
  runtime/                     @kledg/catala-runtime (copied)
test/                          interpreter results, API tests, manifest check
scripts/
  generate.sh                  droit/ -> src/generated, src/runtime, manifest.json
  check_law.py                 structure and law text against LEGI
  new_article.py               an article's versions, ready to paste
manifest.json                  compiler commit, hash of every source and output
clerk.toml                     every module folder
```

## Conventions

**Folders.** `droit/<branch>/<area>/<rule>/`. Branches: `fiscal`,
`commercial`, `social`, `comptable`... A rule folder holds exactly one
module.

**Module.** The module file is named after its folder path without the
branch, and its first line names it: `tva_franchise_en_base.catala_fr` starts
with `> Module Tva_franchise_en_base`. Module names are global and unique:
the generated file is `src/generated/Tva_franchise_en_base.ts`. The module
file holds:

1. a `# Title` and a short summary listing the versions held;
2. the `catala-metadata` declarations: a `Texte` enumeration (`AucunTexte`
   plus one constructor per version), the `TexteApplicable` scope, the main
   scope with `date_appréciation` as its first input;
3. `## Texte applicable`: one labelled exception per version, on the date of
   appreciation;
4. the code shared by every version, if any;
5. `> Inclusion: <article>.catala_fr` for each article, then
   `> Inclusion: tests.catala_fr`.

**Articles.** One file per article, named `<code>_<number>.catala_fr`
(`cgi_293_b`, `cibs_l233_9`, `ccom_l441_10`), included once by the module of
its folder. It starts with `## <Code>, article <number>`, then one section per
version:

```
### Version du 2025-03-01 au 2027-01-01 | LEGIARTI000052488142
### Version à compter du 2027-01-01 | LEGIARTI000054524584
```

The dates are LEGI's: the end date is the first day the version no longer
applies. Under each heading, quote the text of that version, word for word,
then the code it makes, as labelled exceptions under `sous condition texte
sous forme <Version>`. Editorial notes go in parentheses; `[...]` marks an
omitted part; Markdown tables may reshape a table of the text.

**Shared law.** An article included by a module belongs to it. When two rules
need the same provision (a definition of turnover, a rate), make it a module
of its own and use it with `> Usage de <Module>`: never include a file from
another folder.

**Tests.** `tests.catala_fr` holds `#[test]` scopes: both sides of every date
where the law changes, a date before the first version (`AucunTexte`), limits
("n'excédant pas", "supérieur à"), and amounts above 2^31 cents.

**API.** In `src/api/<area>.ts`, one function per rule. It takes Kledg values
and `asOf`, asks `TexteApplicable`, returns `{ applicable: false, asOf }` on
`AucunTexte` (never a guess), else calls the main scope and returns the
result with `version` and its `sources`, keyed by the generated `Texte` tags
(TypeScript refuses a version without its link).

## Adding or changing a rule

1. Read every version: `python3 -I scripts/new_article.py CCOM L441-10
   --from 2019-04-26 > droit/commercial/delais_paiement/ccom_l441_10.catala_fr`
   writes the headings and the text.
2. Write the code under each version, the module file, the tests. Add the
   folder to `clerk.toml`.
3. Run it while writing:
   `docker run --rm -v ~/code/catala:/src -v "$PWD":/law kledg-catala-dev sh -c 'export PATH=/src/_install/bin:$PATH; cd /law && clerk run droit/.../module.catala_fr'`.
4. `python3 -I scripts/check_law.py`: structure, dates and quotes against
   LEGI.
5. `scripts/generate.sh`, then the API function and its tests.
6. `pnpm typecheck && pnpm test`.

## When the law changes

`scripts/check_law.py` fails when LEGI holds a version of an article that
`droit/` does not: "version LEGIARTI... from 2028-01-01 is not held". Run it
after each update of the LEGI database. To follow the change: close the
current section (`### Version du A au B`), add the new one with
`new_article.py`, add a `Texte` constructor and its exception in
`TexteApplicable`, write the code of the new version, add tests on both
sides of the date.

## Requirements

- The Catala fork, [kledghq/catala](https://github.com/kledghq/catala) branch
  `typescript-backend`, next to this repository (or `CATALA_REPO`), built in
  its dev image `kledg-catala-dev` (see `kledg/README.md` there).
- The LEGI database at `~/legal-data/legi/legi.sqlite` (or `LEGI_DB`), for
  `check_law.py` and `new_article.py`.
- Node 20+ and pnpm, for the TypeScript package.

CI can run `pnpm typecheck`, `pnpm test` (which checks the manifest) and
`check_law.py --structure-only` without Docker or LEGI.
