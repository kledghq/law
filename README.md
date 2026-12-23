# Kledg law: French law as code, in Catala

Every article in force of every French code, laid out like the codes, with
the articles that apps need written in [Catala](https://catala-lang.org), the
programming language designed with lawyers for writing law as code, right
under the text they implement. They compile to typed TypeScript, used by
[Kledg](https://github.com/kledghq/kledg), the open-source French accounting
app.

- **The law, all of it.** `codes/` holds the 76 codes in force (code général
  des impôts, code de commerce, code civil, code du travail, code de la
  sécurité sociale...), one folder per heading (partie, livre, titre,
  chapitre, section) and one Markdown file per article, with the text of its
  versions in force. Each folder has a README with its title, contents and
  coverage. Text from the LEGI database of the DILA, updated with
  `law.py sync`.
- **One article, one Catala module.** When an app needs an article, its
  file `article_<n>.md` becomes `article_<n>.catala_fr` at the same place,
  a Catala module: the same text,
  each version followed by its code, a scope that picks the version in force
  on a day, and tests. Articles that use other articles import them, as the
  law refers to them. A script checks every quote and date against LEGI and
  fails when the law changes.
- **Typed TypeScript.** The modules compile, with the TypeScript backend of
  our Catala fork ([kledghq/catala](https://github.com/kledghq/catala),
  branch `typescript-backend`), to functions taking amounts in cents and
  dates, and naming the version of the law that applied.


Beyond the codes, the same layout holds every other text French tax and
accounting law rests on:

| Folder | Texts | Source | Script |
|---|---|---|---|
| `codes/textes_non_codifies/` | Laws, ordinances, decrees and orders outside the codes that apps rely on, including orders published only in the Journal officiel | LEGI and JORF (DILA) | `law.py sync` |
| `normes/anc/` | Accounting standards of the ANC: the consolidated collections and every regulation since 2018 as published | ANC | `normes.py sync` |
| `bofip/` | The tax administration's doctrine in force (BOFiP-Impôts), 6 363 documents | data.economie.gouv.fr, bofip-vigueur | `bofip.py sync` |
| `eu/` | EU VAT directive 2006/112/CE, consolidated, with its versions to come (2027, 2030) | Publications Office (Cellar) | `eu.py sync` |
| `accords/` | Collective agreements and texts of the social partners that set payroll rates: the AGIRC-ARRCO agreement and the prévoyance des cadres agreement of 17 November 2017, the conventions d'assurance chômage of 2017 and 2024, the règlement annexed to décret n° 2019-797, the Agirc-Arrco circular 2019-1-DRJ and the circulars of the parameters of the year (APEC contribution), the decisions of the AGS on its rate | KALI and LEGI (DILA); PDF and pages of Unédic, Agirc-Arrco and AGS | `accords.py sync` |

Each script has a `check` that compares the folder with its source.

## Accounting standards (normes/)

The accounting standards of the Autorité des normes comptables (ANC) are not
in LEGI. `normes/anc/` holds them, laid out the same way: one folder per
heading (Livre, Titre, Chapitre, Section...), one `article_<n>.md` per
article in force, from the ANC's consolidated versions:

| Folder | Text | In force on |
|---|---|---|
| `reglement_2014_03` | Plan comptable général (PCG), with the ANC's commentary | 2026-01-01 |
| `reglement_2014_07` | Banking sector | 2025-01-01 |
| `reglement_2015_11` | Insurance | 2025-01-01 |
| `reglement_2020_01` | Consolidated accounts | 2026-01-01 |
| `recueil_gestion_actifs` | Asset management (2020-07, 2021-09, 2016-02, 2016-03, 2024-06) | 2026-01-01 |
| `recueil_secteur_non_lucratif` | Nonprofit sector (2018-06 and the regulations for specific entities) | 2026-01-01 |
| `reglement_2026_01` to `_05` | Regulations of 2026 amending the texts above, as published | |

Each article file gives the ANC file and page it comes from. The ANC's
commentary (doctrine, not binding: blue in its collections) follows the
article under its own heading, "Commentaires de l'ANC". Tables become
Markdown tables, rebuilt from the position of each cell on the page; a table
whose headers span several lines (some models of financial statements) is
best read on the page cited. The 2026
regulations are not yet folded into the consolidated texts; each README
lists those that amend it.

`scripts/anc_lines.sh` extracts the PDF files (macOS, PDFKit), and
`python3 -I scripts/normes.py sync` writes `normes/`; `normes.py check`
fails when it differs, or when the words of an article are not those of its
lines in the PDF, in the same order. An article of `normes/` turns into
Catala with `normes.py implement` (see Adding an article); its `.catala_fr`
must quote the regulation's text word for word, which `normes.py check`
verifies. The modules are named `Pcg_214_13` for the PCG.

## Tax forms (formulaires/)

The forms of the DGFiP Kledg fills, laid out like the codes: one folder per
form and millésime (`formulaires/dgfip/3310_ca3_sd/2026/`), one file per part
of the form (a cadre, or a section of the notice that applies to the whole
form). Each file holds the lines printed on the form for that part (" | "
between the cells of a row, without the dotted fields), then the text of
its notice. A form's arithmetic is not law: its source is the form and its
notice, which the parts in Catala quote word for word.

The PDF files come from impots.gouv.fr (URLs in `scripts/formulaires.py`)
and live in `~/legal-data/impots/pdf` (`IMPOTS_DIR`);
`ANC_DIR=~/legal-data/impots scripts/anc_lines.sh` turns them into lines.
`python3 -I scripts/formulaires.py sync` writes `formulaires/`;
`formulaires.py check` fails when it differs, or when a part in Catala does
not quote its text; `formulaires.py implement` turns a part into Catala
(module `Ca3_2026_cadre_b`).

`formulaires.py coverage` writes [FORMULAIRES.md](reports/FORMULAIRES.md): for every
form, millésime and part, the boxes printed on the form (their codes) and
whether the Catala computes or describes them, with totals per form; the
rule is in [formulaires/README.md](formulaires/README.md#coverage), and
`formulaires.py check` fails when the file is stale.

Held: 3310-CA3-SD 2026 (cerfa n° 10963*31, notice n° 50449#29), cadre B and
the rounding rule in Catala (`ca3Totals`).

## Agreements and texts of the social partners (accords/)

Rates of payroll contributions set outside the codes: unemployment
insurance, AGS, AGIRC-ARRCO, APEC, prévoyance des cadres. `scripts/accords.py`
lists each text and the articles held. Texts in KALI (the agreements, the
convention d'assurance chômage of 2024) or LEGI (the règlement of 2019) are
read from the DILA dumps (`~/legal-data/kali`, `~/legal-data/legi`); the
others (the convention of 2017, the Agirc-Arrco circulars, the communiqués of
the AGS) from the documents of their issuer under
`~/legal-data/accords/{raw,text}`, PDF turned into text by
`scripts/pdf_text.swift`. `python3 -I scripts/accords.py sync` writes
`accords/` (one `.md` per article, its versions with their dates);
`accords.py check` fails when it differs from the source or when an article
in Catala does not quote its text; `accords.py implement accords/.../article_N.md`
starts the article in Catala, as `law.py implement` does. `law.py check`
also checks that no module outside `test/openfisca/` uses an `Openfisca_*`
module, and that no file of `src/api` imports one.

## OpenFisca parameters (test/openfisca/)

A bridge from [OpenFisca](https://github.com/openfisca/openfisca-france)
(AGPL-3.0): its parameters (rates, thresholds, scales of marginal rates, by
date, with their references) as Catala modules, one per OpenFisca folder,
one scope per parameter. Imported so far: VAT (`taxation_indirecte/tva`),
corporate taxes (`taxation_societes`) and social contributions
(`prelevements_sociaux`, one module per subfolder); `test/openfisca/README.md`
lists the modules and the OpenFisca commit.

They are OpenFisca's data, not the law: an article in Catala in `codes/` is
still written from its LEGI text; no law module and no API function reads them.
`test/openfisca/openfisca_comparaisons.catala_fr`, written by hand, checks
articles against them in `#[test]` scopes; a difference fails the tests, or
is written there as a known difference with its source (OpenFisca still has
7 630 000 € as the turnover ceiling of the reduced corporate tax rate, CGI
219 says 10 million euros since 2023).

`python3 -I scripts/openfisca.py sync` writes `test/openfisca/` from
openfisca-france, the git submodule `vendor/openfisca-france`, pinned to the
commit the modules were written from; `openfisca.py check` fails when they
differ. `scripts/openfisca-checkout.sh` checks it out with only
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

## Layout

The law, laid out like its source, with the rules in Catala next to the text:

```
codes/          the 76 French codes and texts outside the codes, every article in force (law.py sync)
normes/         accounting standards of the ANC (normes.py)
formulaires/    tax and social forms, by millésime (formulaires.py)
accords/        agreements of the social partners and other social texts (accords.py)
bofip/          doctrine of the tax administration in force (bofip.py), text only
eu/             EU texts, the VAT directive (eu.py), text only
sources/        where each source comes from, and the JO facsimiles
```

The package, the tooling and what Kledg covers:

```
src/            the npm package: api/ (typed functions) and generated/ (from the Catala, do not edit)
test/           interpreter results, API tests, manifest check; openfisca/: OpenFisca
                parameters as Catala, for comparison tests only (openfisca.py)
scripts/        sync, check and generate: one script per source, generate.sh, run.sh
support/        company profiles, dimensions and obligations (input of support.py)
reports/        what Kledg covers: inventory, matrix, support by profile (reports/README.md)
vendor/         openfisca-france, as a git submodule
.github/        CI, law watch, npm publish
manifest.json   compiler commit, hash of every source and output
clerk.toml      Catala build: includes modules/ and test/openfisca/
```

Derived, not in git: `modules/` (one link per article in Catala, `law.py
links`), `_build/` (Catala), `dist/` (npm build), `docs/site/` (`pnpm
reference`).

An article in Catala, in the tree of its code:

```
codes/
  README.md                              the 76 codes (generated)
  code_general_des_impots/
    README.md                            title, subdivisions, articles (generated)
    livre_1/partie_1/titre_2/chapitre_1/
      section_7/i/b/
        README.md
        article_286.md                   text only, every version in force (generated)
        article_287.catala_fr            > Module Cgi_287: text, code, tests
      section_8_bis/
        article_293_b.catala_fr          VAT franchise until 2026
    livre_1/partie_1/titre_1/chapitre_2/section_5/
      article_219.catala_fr              IS rates, > Usage de Cgi_1657
    livre_2/chapitre_1/section_1/i/1/
      article_1657.catala_fr             rounding of direct taxes
  code_des_impositions_sur_les_biens_et_services/
    partie_legislative/livre_2/titre_3/chapitre_3/section_1/
      sous_section_1/article_l233_3.catala_fr       VAT franchise from 2027
      sous_section_2/paragraphe_1/article_l233_9.catala_fr
      sous_section_2/paragraphe_1/article_l233_10.catala_fr
  code_de_commerce/
    partie_legislative/livre_4/titre_4/chapitre_1/section_3/sous_section_2/
      article_l441_10.catala_fr          payment terms
```

## Conventions

**Places.** The path of an article is computed from LEGI: the code's
folder, then one folder per heading above the article. Folder names keep the
kind and the number of the heading, numbers in Arabic digits: "Section VII"
is `section_7`, "Chapitre premier" is `chapitre_1`, "Première Partie" is
`partie_1`, "Section VIII bis" is `section_8_bis`; a bare number or letter is
kept ("I" is `i`, "B" is `b`); a heading without a number becomes its first
words.

**Articles in Markdown.** `article_<n>.md` holds the text of every version
in force today or later. Never place or edit one by hand: `law.py sync`
writes them and the READMEs, removes repealed articles and moves those whose
code was reorganised; `law.py check` fails when they differ from LEGI.

**Articles in Catala.** An article Kledg computes is
`article_<number>.catala_fr`, in place of its `.md`: the same file, now with
code. Its module is named after the code and the number (`> Module
Cgi_287`, `Cibs_l233_9`), since Catala module names are global. Catala also
wants a module's file named after the module, so `modules/` holds one link
per article, `cgi_287.catala_fr -> ../codes/.../article_287.catala_fr`.
The folder is derived and not in git: `law.py links` writes it, and the
scripts run it before compiling. The file holds, in
this order:

1. `> Module Cgi_287`, then `> Usage de <Module>` for each article it uses;
2. `## <Code>, article <number>`, the headings above it, a short summary in
   bold of what it computes and the versions held;
3. the `catala-metadata` declarations: a `Texte` enumeration (`AucunTexte`
   plus one constructor per version), the `TexteApplicable` scope, the
   article's own scopes with `date_appréciation` as first input;
4. `### Texte applicable`: one labelled exception per version, on the date
   of appreciation, and `AucunTexte` again once the article is repealed;
5. one section per version, its text quoted word for word, then its code as
   definitions `sous condition texte sous forme <Version>`:

   ```
   ### Version du 2025-01-01 au 2027-01-01 | LEGIARTI000048826856
   ### Version à compter du 2027-01-01 | LEGIARTI000051190827
   ```

   The dates are LEGI's: the end date is the first day the version no
   longer applies. Editorial notes go in parentheses; `[...]` marks an
   omitted part; Markdown tables may reshape a table of the text;
6. `### Tests`: `#[test]` scopes on both sides of every date where the law
   changes, before the first version (`AucunTexte`), at the limits ("n'excédant
   pas", "supérieur à"), and with amounts above 2^31 cents.

**Articles that use others.** Write the code where the law puts the rule,
and import what it refers to: CGI 219 rounds the tax as CGI 1657 says (`>
Usage de Cgi_1657`); CIBS L233-3 compares turnover with the ceilings of
L233-9 and of L233-10, which derogates from L233-9 for avocats, authors and
performers. Never include a file (`> Inclusion:` is refused by `check`).

**Rules across codes.** When the law moves from one code to another, each
article keeps its own module and its own dates: the VAT franchise is CGI
293 B until 31 December 2026, then CIBS L233-3. The TypeScript API asks each
module whether it applies on the day (`TexteApplicable`) and calls the one
that does.

**API.** In `src/api/<area>.ts`, one function per computation. It takes
Kledg values and `asOf`, returns `{ applicable: false, asOf }` when no
article applies (never a guess), else the result with `version` and its
`sources` (TypeScript refuses a version without its link).

## Adding an article

1. `python3 -I scripts/law.py implement CGI 289 --from 2024-01-01` turns
   `article_289.md` into `article_289.catala_fr`: a module that already compiles,
   with every version in force since that day, the version picker and a
   first test (`law.py where CODE NUM` prints the place of an article).
   For an ANC regulation, `python3 -I scripts/normes.py implement
   normes/.../article_214_13.md` does the same, with the one version held.
2. Declare the article's scopes, write the code under each version and the
   tests. Add `> Usage de` for the articles it uses (implement them first).
3. `scripts/run.sh codes/.../article_289.catala_fr` runs the tests with the
   interpreter.
4. `python3 -I scripts/law.py sync` (READMEs, modules/), then
   `python3 -I scripts/law.py check`: structure, places, dates and quotes
   against LEGI (`normes.py check` for the ANC regulations).
5. `scripts/generate.sh`, then the API function and its tests.
6. `pnpm typecheck && pnpm test`.

## When the law changes

After each update of the LEGI database, run `law.py sync`: the `.md` files
follow the law by themselves (new articles, new versions, repeals, moves).
For the `.catala_fr` files, `law.py check` fails when LEGI holds a version
that the file does not ("version LEGIARTI... from 2028-01-01 is not held"),
and when an article moved in its code. To follow a new version: close the
current section (`### Version du A au B`), add the new one with its text, a
`Texte` constructor and its exception in `TexteApplicable`, write the code of
the new version, add tests on both sides of the date.

## Reference

`pnpm reference` writes a static reference site to `docs/site` (not committed): one page per Catala module, with the law text and the rules interleaved, its scopes and their types, the versions held (linked to Légifrance), its tests, the TypeScript function it compiles to and the API functions that call it; and the TypeScript API by TypeDoc.

## Gaps found in Kledg

[GAPS.md](reports/GAPS.md) lists the differences between Kledg's code and the texts
found while writing them in Catala: what, where in Kledg, the source and the
severity.

## Kledg compatibility matrix

[MATRIX.md](reports/MATRIX.md) lists every article Kledg's code cites (codes and ANC
regulations, the PCG included), where Kledg cites it, and whether it is in
Catala here, a candidate (it computes a threshold, a rate, a date, an amount
or a yes or no from facts), partly computable, or not suited (a definition, a
procedure, a form). It also gives the coverage of each text, and lists
Kledg's citations that point to a former PCG number, to a version no longer
in force, or to no article. `python3 -I scripts/kledg.py matrix` writes it
from a Kledg checkout (`KLEDG_REPO`, default `../kledg`) and the
classification in `reports/kledg-matrix.json`, the one file to edit by hand.

## Inventory of Kledg's rules

[INVENTORY.md](reports/INVENTORY.md) lists every rule Kledg applies from a text, an
ANC/PCG norm or a DGFiP form, cited or not (a hard-coded threshold, rate,
account, date, deadline or form box counts), where it is decided in Kledg
(`lib/`, `app/`, `components/`, the MCP tools), its source, and whether
Kledg calls `@kledg/law` for it. `reports/inventory.json` is the file to edit;
`python3 -I scripts/kledg.py inventory` writes INVENTORY.md from it, and
`kledg.py inventory-check` fails when a row marked `calls` no longer
imports the function it names from `@kledg/law`.

## Support by company profile

[SUPPORT.md](reports/SUPPORT.md) answers "does Kledg cover this company?". A
profile (`support/profiles.json`) fixes some facts about a company, such
as its legal form and the tax on its profit, among the dimensions of
`support/dimensions.json`. A row of `reports/inventory.json` may say which
profiles it concerns with `applies`, e.g. `{"form": ["@sarl-plural"]}`
for a majority rule of the SARL; a row without it concerns every profile.
For each profile and domain, SUPPORT.md counts the rules that apply and
how many are settled. `python3 -I scripts/support.py build` writes
SUPPORT.md and `reports/support.json` (the same matrix, for Kledg to read);
`support.py check` fails when a tag is unknown or either file is stale.
Domains are tagged one at a time; `support/profiles.json` lists the
domains done, and SUPPORT.md marks the others with *.

The first target is the simplest case, "SASU at IS, simple"
(`sasu-is-simple`): one associé who is the président (paid or not), no
employees, a micro or small company, French customers and suppliers, no
real estate owned. Every obligation of `support/obligations/` that applies
to SASU at IS names in `cases` the situations it needs beyond that base
(`employees`, `real-estate-owned`, `eu-trade`, `large-company`...), from
the small vocabulary `cases` of `support/dimensions.json`; `[]` means every
such company has it. A profile that lists `cases` gets only the obligations
whose cases are all among its own: the simple SASU has `president-paid`,
`dividends`, `loans`, `freelancers`, `vehicles`, `office-or-domiciliation`
and `common-events`. The obligations it leaves out, when Kledg does not
support them yet, carry `issue`: the draft in `support/issues/<slug>.md`
(title, labels, text in French), to replace with the GitHub issue number
once posted. `support.py check` fails when an obligation of SASU at IS has
no `cases`, names an unknown case or a missing draft.

## The npm package

The typed API and the generated code are published as
[`@kledg/law`](https://www.npmjs.com/package/@kledg/law) (built to `dist/`,
without the OpenFisca modules, which only the audit uses). It depends on
[`@kledg/catala-runtime`](https://www.npmjs.com/package/@kledg/catala-runtime).
To release: bump `version` in `package.json`, commit, and push a tag
`vX.Y.Z`; the `publish` workflow runs the CI, checks that the tag matches and
publishes.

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
  the scripts compile, `law.py check --structure-only`, `support.py check`,
  and `openfisca.py check` against the pinned openfisca-france.
- **Workflows**: actionlint on `.github/workflows`.

The `ci` job is green only when all of them are: it is the check to require
on `main`. Two other workflows:

- `law-watch.yml`, every Monday and Thursday: downloads the new LEGI and JORF
  archives of the DILA, runs `law.py sync` and the full `law.py check`, and
  opens a pull request on `law/watch` with the changes (or the issue "Law
  watch" when an article in Catala no longer matches the law).
- `publish.yml`, on a tag `vX.Y.Z`: runs the CI, then publishes
  `@kledg/law` to npm.

Some checks stay local, because they need more than the repository: the
Catala build (`scripts/generate.sh`, in Docker), `normes.py`, `formulaires.py`
and `accords.py check` (the source PDFs and KALI, under `~/legal-data`) and
`kledg.py check` (a checkout of Kledg, `KLEDG_REPO`). Run them before pushing
a change to the Catala, a form or the reports.

Dependabot keeps the actions of the workflows up to date
(`.github/dependabot.yml`); npm dependencies are bumped by hand.

## Sources and licences

The accounting standards in `normes/` are reproduced from the Autorité des
normes comptables (www.anc.gouv.fr), as its legal notice allows: source,
title and date named in every file, text not altered, and the ANC's
commentary kept apart from the regulation.

- The text of the law under `codes/` comes from the LEGI database of the
  Direction de l'information légale et administrative (DILA), published at
  [echanges.dila.gouv.fr/OPENDATA/LEGI](https://echanges.dila.gouv.fr/OPENDATA/LEGI/)
  under the [Licence Ouverte 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/).
  The official text is the one published on
  [Légifrance](https://www.legifrance.gouv.fr); each version heading gives its
  LEGIARTI id (`https://www.legifrance.gouv.fr/codes/article_lc/<id>`).
- The tax forms under `formulaires/` and their notices are public
  information of the DGFiP, reused as the Code des relations entre le public
  et l'administration allows (art. L321-1 and L322-1): text not altered,
  source (impots.gouv.fr, form and notice numbers) and date named in every
  file.
- Everything else (Catala code, scripts, TypeScript) is under the
  [GNU AGPL 3.0](LICENSE), like Kledg.
- This repository is not legal advice. Rules are checked against the text
  but may hold errors: report them in an issue.
