# Layout

The law, laid out like its source, with the rules in Catala next to the text:

```
codes/          the 76 French codes and texts outside the codes, every article in force (law.py sync)
normes/         accounting standards of the ANC (normes.py)
formulaires/    tax and social forms, by millésime (formulaires.py); a part held in several
                millésimes with the same types, by millésime given, next to them
accords/        agreements of the social partners and other social texts (accords.py)
bofip/          doctrine of the tax administration in force (bofip.py), text only
eu/             EU texts, the VAT directive (eu.py), text only
```

The package and its build:

```
src/            the npm package: generated/ (from the Catala), modules/ and modules.ts (their public face, scripts/modules.mjs), valeurs.ts (conversions); api/ (deprecated hand-written API)
test/           interpreter results, API tests, manifest check; openfisca/: OpenFisca
                parameters as Catala, for comparison tests only (openfisca.py)
scripts/        build: generate.sh, run.sh, catala.sh, links.mjs (modules/),
                modules.mjs (src/modules), manifest.mjs, docs.mjs, changelog-section.sh; tools.sh runs a tool
.github/        CI, one watch per source (watch-<source>.yml, _watch.yml), npm publish
manifest.json   compiler commit, hash of every source and output
clerk.toml      Catala build: includes modules/ and test/openfisca/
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
