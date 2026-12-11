# Kledg law: French law as code, in Catala

Every article in force of every French code, laid out like the codes, with
the rules that apps need written in [Catala](https://catala-lang.org), the
programming language designed with lawyers for writing law as code, right
under the text they implement. The rules compile to typed TypeScript, used by
[Kledg](https://github.com/kledghq/kledg), the open-source French accounting
app.

- **The law, all of it.** `codes/` holds every code in force (code général
  des impôts, code de commerce, code civil, code du travail, code de la
  sécurité sociale...), one folder per heading (partie, livre, titre,
  chapitre, section) and one Markdown file per article, with the text of its
  versions in force. Each folder has a README with its title, contents and
  coverage. Text from the LEGI database of the DILA, updated with
  `law.py sync`.
- **Code next to the text.** When an app needs an article, it becomes a
  `.catala_fr` file: the same text, each version followed by its Catala code.
  A script checks every quote and date against LEGI and fails when the law
  changes.
- **Typed TypeScript.** `regles/` gathers articles into rules (VAT
  franchise, CA3 periodicity, corporate tax rates, payment terms), compiled by
  the TypeScript backend of our Catala fork
  ([kledghq/catala](https://github.com/kledghq/catala), branch
  `typescript-backend`) into functions taking amounts in cents and dates, with
  the version of the law that applies.

[COVERAGE.md](COVERAGE.md) shows how much of each code is in Catala.

## Layout

The repository holds the law itself, laid out like the law. Each code has a
folder, nested as the code is (partie, livre, titre, chapitre, section...),
and every article in force is a file at its place:

- `article_<n>.md`: the text of its versions in force, written from LEGI by
  `law.py sync`. Every article of every code we track is there, so the whole
  law can be read and searched here.
- `article_<n>.catala_fr`: an article Kledg computes. Same text, with the
  Catala code of each version under it. `law.py implement` turns a `.md`
  into a `.catala_fr` when a rule needs the article.

Each folder has a `README.md` with the heading's title, its subdivisions and
articles, and how many are in Catala. [COVERAGE.md](COVERAGE.md) sums it up
per code.

```
codes/                                   the law, as LEGI lays it out
  code_general_des_impots/
    livre_1/partie_1/titre_2/chapitre_1/
      README.md                          title, subdivisions, articles (generated)
      section_7/i/b/
        article_286.md                   text only, every version in force (generated)
        article_287.catala_fr            text and Catala code, one section per version
      section_8_bis/
        article_293_b.catala_fr
    livre_1/partie_1/titre_1/chapitre_2/section_5/
      article_219.catala_fr
  code_des_impositions_sur_les_biens_et_services/
    partie_legislative/livre_2/titre_3/chapitre_3/section_1/...
  code_de_commerce/
    partie_legislative/livre_4/titre_4/chapitre_1/section_3/sous_section_2/
      article_l441_10.catala_fr
regles/                                  what Kledg computes, one folder per rule
  tva/periodicite_ca3/
    tva_periodicite_ca3.catala_fr        the module: declarations, versions, includes
    tests.catala_fr                      #[test] scopes
  tva/franchise_en_base/                 uses CGI 293 B and CIBS L233-3, 9, 10
  impot_societes/taux/
  commerce/delais_paiement/
src/
  index.ts                               the API: typed functions, cents and yyyy-mm-dd
  api/                                   one file per area (tva, impot-societes, commerce)
  generated/                             compiled modules and Catala stdlib (generated)
  runtime/                               @kledg/catala-runtime (copied)
test/                                    interpreter results, API tests, manifest check
scripts/
  law.py                                 sync, implement, where, check
  run.sh                                 run the #[test] scopes with the interpreter
  generate.sh                            regles/ + codes/ -> src/generated, manifest.json
COVERAGE.md                              written by law.py sync
manifest.json                            compiler commit, hash of every source and output
clerk.toml                               every module folder of regles/
```

## Conventions

**Articles (`codes/`).** The path of an article file is computed from LEGI:
the code's folder, then one folder per heading above the article, then
`article_<number>.md` or `.catala_fr`. Folder names keep the kind and the
number of the heading, numbers in Arabic digits: "Section VII" is
`section_7`, "Chapitre premier" is `chapitre_1`, "Première Partie" is
`partie_1`, "Section VIII bis" is `section_8_bis`; a bare number or letter is
kept ("I" is `i`, "B" is `b`); a heading without a number becomes its first
words. Never place or edit a `.md` file by hand: `law.py sync` writes them
(and the READMEs), removes repealed articles and moves those whose code was
reorganised; `law.py check` fails when they differ from LEGI. sync never
touches a `.catala_fr` file: `check` fails when one is not where LEGI puts
its latest version, or when LEGI holds a version it does not.

An article file starts with `## <Code>, article <number>` and the headings
above it, then one section per version:

```
### Version du 2025-01-01 au 2027-01-01 | LEGIARTI000048826856
### Version à compter du 2027-01-01 | LEGIARTI000051190827
```

The dates are LEGI's: the end date is the first day the version no longer
applies. Under each heading, quote the text of that version word for word,
then the code it makes, as labelled exceptions under `sous condition texte
sous forme <Version>`. Editorial notes go in parentheses; `[...]` marks an
omitted part; Markdown tables may reshape a table of the text.

**Rules (`regles/`).** A rule is what Kledg computes, and it often reads
several articles, of several codes (the VAT franchise reads CGI 293 B until
2026, then CIBS L233-3, L233-9 and L233-10). A rule folder holds one module
and its tests. The module file is named after the folder (`regles/tva/
periodicite_ca3/tva_periodicite_ca3.catala_fr`, `> Module
Tva_periodicite_ca3`, generated as `src/generated/Tva_periodicite_ca3.ts`)
and holds:

1. a `# Title` and a short summary listing the versions held;
2. the `catala-metadata` declarations: a `Texte` enumeration (`AucunTexte`
   plus one constructor per version), the `TexteApplicable` scope, the main
   scope with `date_appréciation` as its first input;
3. `## Texte applicable`: one labelled exception per version, on the date of
   appreciation;
4. the code shared by every version, if any;
5. `> Inclusion: ../../../codes/.../article_<n>.catala_fr` for each article,
   then `> Inclusion: tests.catala_fr`.

An article is included by exactly one module: its code defines the variables
of that module's scope. When two rules need the same provision, make it a
rule of its own and use it with `> Usage de <Module>`.

**Tests.** `tests.catala_fr` holds `#[test]` scopes: both sides of every date
where the law changes, a date before the first version (`AucunTexte`), limits
("n'excédant pas", "supérieur à"), and amounts above 2^31 cents.

**API.** In `src/api/<area>.ts`, one function per rule. It takes Kledg values
and `asOf`, asks `TexteApplicable`, returns `{ applicable: false, asOf }` on
`AucunTexte` (never a guess), else calls the main scope and returns the
result with `version` and its `sources`, keyed by the generated `Texte` tags
(TypeScript refuses a version without its link).

## Adding or changing a rule

1. Turn each article into Catala, with every version from the first one
   you implement: `python3 -I scripts/law.py implement CCOM L441-10 --from
   2019-04-26` replaces `codes/code_de_commerce/.../article_l441_10.md` with
   `article_l441_10.catala_fr`, holding the headings and the text
   (`law.py where CODE NUM` prints the place of an article).
2. Write the code under each version, the module and its tests in
   `regles/<domain>/<rule>/`. Add the folder to `clerk.toml`.
3. While writing: `scripts/run.sh regles/<domain>/<rule>/<module>.catala_fr`
   runs the test scopes with the interpreter.
4. `python3 -I scripts/law.py sync` updates the READMEs and COVERAGE.md;
   `python3 -I scripts/law.py check`: structure, places, dates and quotes
   against LEGI.
5. `scripts/generate.sh`, then the API function and its tests.
6. `pnpm typecheck && pnpm test`.

## When the law changes

After each update of the LEGI database, run `law.py sync`: the `.md` files
follow the law by themselves (new articles, new versions, repeals, moves).
For the `.catala_fr` files, `law.py check` fails when LEGI holds a version
that the file does not ("version LEGIARTI... from 2028-01-01 is not held"), and when an
article moved in its code. To
follow a new version: close the current section (`### Version du A au B`),
add the new one with its text, add a `Texte` constructor and its exception
in `TexteApplicable`, write the code of the new version, add tests on both
sides of the date.

## Requirements

- The Catala fork, [kledghq/catala](https://github.com/kledghq/catala) branch
  `typescript-backend`, next to this repository (or `CATALA_REPO`), built in
  its dev image `kledg-catala-dev` (see `kledg/README.md` there). clerk
  cannot follow an inclusion from another folder: use `scripts/run.sh` and
  `scripts/generate.sh`, which call `catala` directly.
- The LEGI database at `~/legal-data/legi/legi.sqlite` (or `LEGI_DB`), for
  `law.py`. Every code the database holds is synced (its index, built by
  `legi.py index`, holds every code in force).
- Node 20+ and pnpm, for the TypeScript package.

CI can run `pnpm typecheck`, `pnpm test` (which checks the manifest) and
`law.py check --structure-only` without Docker or LEGI.

## Sources and licences

- The text of the law under `codes/` comes from the LEGI database of the
  Direction de l'information légale et administrative (DILA), published at
  [echanges.dila.gouv.fr/OPENDATA/LEGI](https://echanges.dila.gouv.fr/OPENDATA/LEGI/)
  under the [Licence Ouverte 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/).
  The official text is the one published on
  [Légifrance](https://www.legifrance.gouv.fr); each version heading gives its
  LEGIARTI id (`https://www.legifrance.gouv.fr/codes/article_lc/<id>`).
- Everything else (Catala code, scripts, TypeScript) is under the
  [GNU AGPL 3.0](LICENSE), like Kledg.
- This repository is not legal advice. Rules are checked against the text
  but may hold errors: report them in an issue.
