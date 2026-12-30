# The texts and their sources

Beyond the codes, the same layout holds every other text French tax and
accounting law rests on:

| Folder | Texts | Source | Script |
|---|---|---|---|
| `codes/textes_non_codifies/` | Laws, ordinances, decrees and orders outside the codes that apps rely on, including orders published only in the Journal officiel | LEGI and JORF (DILA) | `law.py sync` |
| `normes/anc/` | Accounting standards of the ANC: the consolidated collections and every regulation since 2018 as published | ANC | `normes.py sync` |
| `bofip/` | The tax administration's doctrine in force (BOFiP-Impôts), 6 363 documents | data.economie.gouv.fr, bofip-vigueur | `bofip.py sync` |
| `eu/` | Texts of the European Union: the treaty on European Union, the VAT directive 2006/112/CE (with its versions to come, 2027 and 2030) and its implementing regulation n° 282/2011, the withdrawal agreement of the United Kingdom and its protocol on Ireland and Northern Ireland, the agreement on the European Economic Area; every consolidated version since 2019 | Publications Office (Cellar) | `eu.py sync` |
| `accords/` | Collective agreements and texts of the social partners that set payroll rates: the AGIRC-ARRCO agreement and the prévoyance des cadres agreement of 17 November 2017, the conventions d'assurance chômage of 2017 and 2024, the règlement annexed to décret n° 2019-797, the Agirc-Arrco circular 2019-1-DRJ and the circulars of the parameters of the year (APEC contribution), the decisions of the AGS on its rate | KALI and LEGI (DILA); PDF and pages of Unédic, Agirc-Arrco and AGS | `accords.py sync` |

Each script has a `check` that compares the folder with its source.

### Accounting standards (normes/)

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

`law-tools/sync/anc_lines.sh` extracts the PDF files (macOS, PDFKit), and
`scripts/tools.sh normes.py sync` writes `normes/`; `normes.py check`
fails when it differs, or when the words of an article are not those of its
lines in the PDF, in the same order. An article of `normes/` turns into
Catala with `normes.py implement` (see [Writing rules](writing-rules.md)); its `.catala_fr`
must quote the regulation's text word for word, which `normes.py check`
verifies. The modules are named `Pcg_214_13` for the PCG.

### Tax forms (formulaires/)

The forms of the DGFiP Kledg fills, laid out like the codes: one folder per
form and millésime (`formulaires/dgfip/3310_ca3_sd/2026/`), one file per part
of the form (a cadre, or a section of the notice that applies to the whole
form). Each file holds the lines printed on the form for that part (" | "
between the cells of a row, without the dotted fields), then the text of
its notice. A form's arithmetic is not law: its source is the form and its
notice, which the parts in Catala quote word for word.

The PDF files come from impots.gouv.fr (URLs in `law-tools/sync/formulaires.py`)
and live in `~/legal-data/impots/pdf` (`IMPOTS_DIR`);
`ANC_DIR=~/legal-data/impots law-tools/sync/anc_lines.sh` turns them into lines.
`scripts/tools.sh formulaires.py sync` writes `formulaires/`;
`formulaires.py check` fails when it differs, or when a part in Catala does
not quote its text; `formulaires.py implement` turns a part into Catala
(module `Ca3_2026_cadre_b`).

A part held in several millésimes also has files at the level of the form,
next to the millésime folders. `article_<part>_types.catala_fr` (module
`F2050_2059_e_types`) declares the enumerations and structures of the part
once: each millésime module uses it (`> Usage de`), so that the millésimes
share one type; an enumeration whose cases differ between millésimes holds
every case, each marked with the millésimes that print it, and the module of
a millésime gives only the cases of its form (a case its form lacks is
`impossible`, or not valid, where a scope matches on it). The generated
module of each millésime exports these types too (`scripts/generate.sh`,
`scripts/modules.mjs`), as if it declared them. `article_<part>.catala_fr`
(module `F2050_2059_b`) holds each scope of the part with a `millésime`
input, which computes the scope of that millésime only, and
`MillésimesDisponibles`, the millésimes held. A millésime not held is an
error: which millésime a period files on is not in the forms or their
notices. When the millésimes do not take or give the same boxes, the scope
takes and gives those of every millésime: an amount (or a number, a list) a
millésime does not take must be zero there, another input absent; a fact
(true or false) a millésime does not ask is not used there; a result a
millésime does not give is `optionnel`, absent there. A scope that takes a
box in one millésime and gives it in another (2053-SD `BénéficeOuPerte`, HD
and HH) has no such scope. Each part in
`src/modules` exports `formulaire`: the form, the millésime, the cerfa and
notice numbers, and the files and pages it quotes.

`formulaires.py coverage` writes [formulaires/COVERAGE.md](../formulaires/COVERAGE.md): for every
form, millésime and part, the boxes printed on the form (their codes) and
whether the Catala computes or describes them, with totals per form; the
rule is in [formulaires/README.md](../formulaires/README.md#coverage), and
`formulaires.py check` fails when the file is stale.

Held in Catala: 26 forms, in 236 modules. VAT: 3310-CA3-SD and its annex
3310-A-SD, 3517-S-SD (CA12), 3519-SD, 3514-SD. Corporate tax: the liasse
2050 to 2059, the 2033-SD, 2065-SD, 2571-SD, 2572-SD, 2573-SD, 2039-SD,
2069-A-SD and 2069-RCI-SD. CVAE and CFE: 1329-AC-SD, 1329-DEF, 1330-CVAE-SD,
1447-C-SD, 1447-M-SD. Others: DAS2-T-SD, 2561, 2777-SD, 2067-SD, 2494-SD,
2502-SD, and the bilan pédagogique et financier of training bodies (cerfa
10443, DGEFP).

### Agreements and texts of the social partners (accords/)

Rates of payroll contributions set outside the codes: unemployment
insurance, AGS, AGIRC-ARRCO, APEC, prévoyance des cadres. `law-tools/sync/accords.py`
lists each text and the articles held. Texts in KALI (the agreements, the
convention d'assurance chômage of 2024) or LEGI (the règlement of 2019) are
read from the DILA dumps (`~/legal-data/kali`, `~/legal-data/legi`); the
others (the convention of 2017, the Agirc-Arrco circulars, the communiqués of
the AGS) from the documents of their issuer under
`~/legal-data/accords/{raw,text}`, PDF turned into text by
`law-tools/sync/macos/pdf_text.swift`. `scripts/tools.sh accords.py sync` writes
`accords/` (one `.md` per article, its versions with their dates);
`accords.py check` fails when it differs from the source or when an article
in Catala does not quote its text; `accords.py implement accords/.../article_N.md`
starts the article in Catala, as `law.py implement` does. `law.py check`
also checks that no module outside `test/openfisca/` uses an `Openfisca_*`
module, and that no file of the package (`src/`, `src/generated/` aside)
imports one.

### Texts of the European Union (eu/)

`law-tools/sync/eu.py` lists the texts held, each under its CELEX number:

| Folder | Text | CELEX |
|---|---|---|
| `traite_sur_l_union_europeenne` | Treaty on European Union (consolidated version), its articles without the protocols | 12016M/TXT |
| `directive_2006_112_tva` | Council directive 2006/112/CE on the common system of VAT | 32006L0112 |
| `reglement_execution_2011_282_tva` | Council implementing regulation (UE) n° 282/2011 | 32011R0282 |
| `accord_de_retrait_du_royaume_uni` | Agreement on the withdrawal of the United Kingdom, its articles without the protocols, from 2020-02-01 (the notice of its entry into force follows article 185) | 12020W/TXT |
| `accord_de_retrait_du_royaume_uni/protocole_irlande_irlande_du_nord` | Its protocol on Ireland and Northern Ireland, articles and annexes (numbered from 1), from 2020-02-01, read from the versions of the agreement (the Windsor Framework, decision No 1/2023 of the Joint Committee, from 2023-03-25) | 12020W/TXT |
| `accord_sur_l_espace_economique_europeen` | Agreement on the European Economic Area | 21994A0103(01) |

`eu.py fetch` downloads, from the Cellar of the Publications Office, the
French XHTML of each consolidated version (`0<CELEX>-<date>`) to
`~/legal-data/eu/raw`: those in force since 2019-01-01, and for the
withdrawal agreement the act as published in the Official Journal.
`scripts/tools.sh eu.py sync` writes `eu/`: one folder per title, chapter
and section, one `article_<n>.md` per article (`article_369_octies.md`),
each version headed `### Version consolidée du <date> au <date> | CELEX
<celex>` (`### Version du ...` for the act as published), an article that a
later version no longer holds marked deleted that day. `eu.py implement
eu/.../article_N.md` starts the article in Catala, as `law.py implement`
does; `eu.py check` fails when `eu/` differs from the source, or when an
article in Catala does not quote its versions word for word or does not hold
one of them. A consolidated version is the Publications Office's
documentation, not the text in the Official Journal; EUR-Lex gives each one
(`https://eur-lex.europa.eu/legal-content/FR/TXT/?uri=CELEX:<celex>`).

### Sources and licences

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
- The texts of the European Union under `eu/` come from EUR-Lex and the
  Cellar of the Publications Office of the European Union, reused as the
  Commission's decision 2011/833/UE allows: source named (CELEX number of each version),
  text not altered.
- Everything else (Catala code, scripts, TypeScript) is under the
  [GNU AGPL 3.0](../LICENSE).
- This repository is not legal advice. Rules are checked against the text
  but may hold errors: report them in an issue.
