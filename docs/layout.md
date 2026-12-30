# Layout

The law, laid out like its source, with the rules in Catala next to the text:

```
codes/          the 76 French codes and texts outside the codes, every article in force (law.py sync)
normes/         accounting standards of the ANC (normes.py)
formulaires/    tax and social forms, by millésime (formulaires.py); a part held in several
                millésimes: its types (article_<part>_types) and its scopes by millésime
                given (article_<part>), next to them
accords/        agreements of the social partners and other social texts (accords.py)
bofip/          doctrine of the tax administration in force (bofip.py), text only
eu/             texts of the European Union (eu.py): the treaty on European Union, the VAT
                directive and its implementing regulation, the withdrawal agreement of the
                United Kingdom (its protocol on Ireland and Northern Ireland in a folder of
                its own), the EEA agreement; one folder per text, the countries they
                name (article_pays_types, module Eu_pays_types) next to them
```

The package, its build and its documentation:

```
src/            the npm package: generated/ (compiled from the Catala, scripts/generate.sh),
                modules/ and modules.ts (their public face, scripts/modules.mjs), index.ts (the root),
                valeurs.ts (the values and conversions), plan-comptable.ts (the PCG list of accounts, data)
test/           tests of the modules by domain (tva/, paie/, impot-societes/...); package/: the
                #[test] scopes of every module, the subpaths, the manifest; docs/: the examples of
                the documentation; openfisca/: OpenFisca parameters as Catala, for comparison only
docs/           the guides (docs/README.md lists them in reading order)
scripts/        generate.sh, run.sh, catala.sh (the Catala build, in Docker), links.mjs (modules/),
                modules.mjs (src/modules), manifest.mjs, docs.mjs (reference site; site/: its
                style sheet, script and the examples of its API pages),
                vercel-ignore.sh (when Vercel rebuilds the site), changelog-section.sh (release notes),
                tools.sh (runs a script of kledghq/law-tools)
.github/        CI, one watch per source (watch-<source>.yml, _watch.yml), npm publish, issue templates
manifest.json   compiler commit, runtime version, hash of every source and output
clerk.toml      Catala build: includes modules/ and test/openfisca/
vercel.json     the reference site, law.kledg.com
.gitattributes  the files written by a tool, folded by GitHub in pull requests
.editorconfig   whitespace rules
```

Derived, not in git: `modules/` (one link per article in Catala,
`scripts/links.mjs`), `_build/` (Catala), `dist/` (npm build), `_site/` (`pnpm
reference`).

The tools that read the official sources (download, `sync`, `check`,
`implement`) are in [kledghq/law-tools](https://github.com/kledghq/law-tools),
with the JO facsimiles and openfisca-france: check it out next to this
repository, and `scripts/tools.sh <script> ...` runs one of its scripts on
this checkout.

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

A rule that picks among several texts, or chains several articles, is a
scope of the article that takes the last step, or of the article that sends
to the texts when no article takes one: it uses the modules of the others
(`> Usage de`), and its text stays that of the article. CSS D242-19
`PlafondDuJour` picks the décret or arrêté of the plafond of the year and
completes it; C. trav. L3242-1 `SalaireMinimumDuJour` picks the décret or
arrêté of the SMIC and gives the monthly amount; C. trav. D1226-5
`MaintienDeSalaire` feeds the guarantee of D1226-1 into its top-up. The
scope returns which text applied (an enumeration or the version), never a
value of its own when no text applies.

The choice between two codes, by date: when a rule moves from one code to
another, one scope answers with the text in force on the day and calls each
text's scopes. It sits in the article of the text that makes the move: the
VAT rules that pass from the code général des impôts to the code des
impositions sur les biens et services on 1 January 2027 are in the article of
ordonnance n° 2025-1247 that sets that date (its entry into force), each scope
with a `code` result naming the text applied:

```
codes/textes_non_codifies/ordonnances/ordonnance_2025_1247/chapitre_4/
  article_49.catala_fr                   > Module Ordonnance_2025_1247_49: entry into force; NiveauxDeTaux, Franchise, Exigibilité...
```

When an article refers to another text for its rule (a CGI annex article that
sends to the CIBS), the composition is in the referring article, under its
version that makes the reference (Cgian4_39, Cgian2_242_sexies).
