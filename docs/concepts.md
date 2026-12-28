# Concepts

How the law becomes the functions of the package. Read this to understand
what a module holds and why it is shaped that way; [Getting
started](getting-started.md) shows how to call one, and [Writing
rules](writing-rules.md) how to write one.

## One article, one module

The repository holds the text of the law laid out like the codes
([Layout](layout.md)): one folder per heading, one file per article. An
article that apps need is written in [Catala](https://catala-lang.org): its
file `article_<n>.md` becomes `article_<n>.catala_fr` at the same place,
with the same text, each version followed by the code that implements it.
That file is one Catala module, and one module of the package.

The same holds outside the codes: a décret, an arrêté, a loi or an
ordonnance (`codes/textes_non_codifies/`), an ANC regulation (`normes/`), an
agreement of the social partners (`accords/`), a text of the European Union
(`eu/`), and a part of a tax form (`formulaires/`), where the "text" is the
form and its notice.

## From the Catala to TypeScript

The names come from the Catala, mechanically. CGI article 219 declares:

```catala
> Module Cgi_219

> Usage de Cgi_1657

déclaration énumération Texte:
  -- AucunTexte
  -- Cgi219_2023
  -- Cgi219_2026

déclaration énumération DuréeExercice:
  -- MoisEntiers contenu entier
  -- Jours contenu entier

déclaration champ d'application ImpôtSurLesSociétés:
  entrée date_appréciation contenu date
  entrée bénéfice_imposable contenu argent
  entrée durée_exercice contenu DuréeExercice
  ...
  résultat impôt_taux_réduit contenu argent
  résultat impôt contenu argent
```

and compiles, with the TypeScript backend of the Catala fork
([kledghq/catala](https://github.com/kledghq/catala)), to:

| Catala | TypeScript |
| --- | --- |
| `> Module Cgi_219` | the subpath `@kledg/law/Cgi_219`, and the namespace `Cgi_219` of `@kledg/law` |
| `> Usage de Cgi_1657` | an import of the module `Cgi_1657`: the article uses that one |
| `champ d'application ImpôtSurLesSociétés` (a scope) | the function `impotSurLesSocietes(input)`: camelCase, accents dropped |
| `entrée bénéfice_imposable` (an input) | the field `beneficeImposableIn` of the input, suffix `In` |
| `résultat impôt_taux_réduit` (a result) | the field `impotTauxReduit` of the result |
| `interne ...` (an internal variable) | not exported |
| `déclaration énumération DuréeExercice` | the type and constructors `DureeExercice`; a case is `{ tag: 'MoisEntiers', value: 12n }` |
| `déclaration structure ...` | a TypeScript interface, its fields in camelCase |
| `argent`, `date`, `décimal`, `entier`, `booléen` | `Money` (bigint of cents), `CDate`, `Decimal`, `Integer` (bigint), `boolean` |
| `optionnel de T`, `liste de T` | `Option<T>`, `readonly T[]` |
| `#[test]` scopes | not exported |

The types of a scope are exported too: `ImpotSurLesSocietesIn` (its input)
and `ImpotSurLesSocietes` (its result).

### Module names

Catala module names are global, so a module is named after its text and its
number:

| Text | Module | Example |
| --- | --- | --- |
| Code général des impôts | `Cgi_<n>` | `Cgi_219`, `Cgi_293_b` |
| CGI, annexes II to IV | `Cgian<annex>_<n>` | `Cgian2_242_sexies`, `Cgian4_39` |
| Livre des procédures fiscales | `Lpf_<n>` | `Lpf_l102_b` |
| Code des impositions sur les biens et services | `Cibs_<n>` | `Cibs_l233_3` |
| Code de commerce | `Ccom_<n>` | `Ccom_l441_10`, `Ccom_a441_2` |
| Other codes | the code's name without "Code de la", "Code du"... | `Securite_sociale_d242_19`, `Travail_l3242_1`, `Monetaire_et_financier_l313_2`, `Civil_1852` |
| Décrets, arrêtés, lois, ordonnances | kind, date or number, article | `Decret_2024_951_1`, `Arrete_2026_06_26_341315_1`, `Ordonnance_2025_1247_49` |
| ANC regulations | `Pcg_<n>` (PCG), `Pcg2019_<n>` (the PCG as it read before règlement 2022-06) | `Pcg_1121_1`, `Pcg2019_932_1` |
| Agreements | the agreement and the article | `Agirc_arrco_32`, `Unedic_2024_reglement_49` |
| Texts of the European Union | the text and the article; the countries they name: `Eu_pays_types` | `Tue_52`, `Directive_2006_112_369_octies`, `Reglement_2011_282_61`, `Accord_retrait_127`, `Eee_2` |
| Parts of tax forms | form, millésime, part | `Ca3_2026_cadre_b`, `F2033_2026_2033_b`, `Acompte2571_2026_releve` |

The number keeps the letter of the part of the code (`l` législative, `r`
and `d` réglementaire, `a` arrêtés) and the suffixes (`bis`, `ter`,
`quinquies`) in lower case, with `_` for `-`. The first line of every
`.catala_fr` file gives the name; `src/modules/` lists them all.

## Scopes and the date of appreciation

A scope (`champ d'application`) is one computation the article states: the
corporate tax of an exercice, the band of a late payment, the code of a box.
Nearly every scope takes `date_appréciation`, the day the law is read on:
it picks the version of the text, so a scope gives the law of 2023 for an
exercice closed in 2023, whatever the day you call it. The module's summary
(the bold paragraph under its title, and its page on the reference site)
says which day that is: the closing day of the exercice for CGI 219, the day
of the operation for VAT, the end of the pay period for payroll.

## Versions and TexteApplicable

An article changes over time; the file keeps every version in force since
the first day it covers, each under its own heading with its dates and its
LEGI identifier:

```text
### Version du 2023-01-01 au 2026-02-21 | LEGIARTI000046868562
### Version à compter du 2026-02-21 | LEGIARTI000053542939
```

The end date is the first day the version no longer applies. The `Texte`
enumeration has one case per version, plus `AucunTexte`; the
`TexteApplicable` scope picks the case on the date of appreciation, with one
labelled exception per version:

```catala
champ d'application TexteApplicable:
  étiquette avant_premiere_version
  définition texte égal à AucunTexte

  étiquette cgi_219_2023
  exception avant_premiere_version
  définition texte sous condition date_appréciation >= |2023-01-01|
  conséquence égal à Cgi219_2023

  exception cgi_219_2023
  définition texte sous condition date_appréciation >= |2026-02-21|
  conséquence égal à Cgi219_2026
```

and the code of each version is written under it, as definitions
`sous condition texte sous forme Cgi219_2026`. Before the first version, no
definition applies: the scope has no value, and the TypeScript function
throws a `CatalaError` of kind `NoValue` rather than guess
([No text, no rule](getting-started.md#no-text-no-rule)).

`scripts/modules.mjs` reads the `### Version` headers and writes the
`versions` table of the module: for each case, the source, its Légifrance
URL, `from` and `to`. `textInForce(module, day)` of `@kledg/law/valeurs`
joins the two. A version that only renumbers or rewords the text without
changing the rule still gets its own case: the text applied is part of the
answer.

## Rules that move from one code to another

When the law moves from one code to another, each article keeps its own
module and its own dates. On 1 January 2027 French VAT moves from the code
général des impôts to the code des impositions sur les biens et services
(ordonnance n° 2025-1247): the franchise en base is CGI 293 B until 31
December 2026 (`Cgi_293_b`), then CIBS L233-3 and following (`Cibs_l233_3`).
Each module answers only for its own period.

The choice between the two is written once, in the text that makes the
move: article 49 of the ordonnance, which sets its entry into force. Its
module `Ordonnance_2025_1247_49` has one scope per rule that moves (rates,
franchise, exigibility, deductions, invoices...); each asks both modules,
calls the one in force on the day, and says which in a result `code`
(`CodeGeneralDesImpots`, `CodeDesImpositionsSurLesBiensEtServices`, or
`AucunCode` before either); `RecodificationAppliquee` says whether the CIBS
applies on a day:

```ts
import { niveauxDeTaux, recodificationAppliquee, TerritoireDesTaux } from '@kledg/law/Ordonnance_2025_1247_49'
import { UNIT, date } from '@kledg/law/valeurs'

recodificationAppliquee({ dateAppreciationIn: date('2026-12-31') }).appliquee // => false
recodificationAppliquee({ dateAppreciationIn: date('2027-01-01') }).appliquee // => true
const metropole = TerritoireDesTaux.Metropole(UNIT)
niveauxDeTaux({ dateAppreciationIn: date('2026-12-31'), territoireIn: metropole }).code.tag // => 'CodeGeneralDesImpots'
niveauxDeTaux({ dateAppreciationIn: date('2027-01-01'), territoireIn: metropole }).code.tag // => 'CodeDesImpositionsSurLesBiensEtServices'
```

An app that works across the date calls the scope of article 49, not the
two codes. The inputs take the types of the CIBS module (the franchise takes
`Cibs_l233_3.Activite`); article 49 converts them for the CGI.

Likewise, an article that refers to another text for its rule holds the
composition, under the version that makes the reference: CGI annex IV
article 39 and CGI annex II article 242 sexies send to the CIBS from 2027.

## Compositions across articles

Write the code where the law puts the rule, and import what it refers to
(`> Usage de`): CGI 219 rounds the tax as CGI 1657 says; CIBS L233-3 compares
the turnover with the ceilings of L233-9, and of L233-10 for avocats,
authors and performers. A file is never included in another.

A rule that picks among several texts, or chains several articles, is a
scope of the article that takes the last step:

- CSS D242-19 `PlafondDuJour` picks the décret or arrêté of the plafond de
  la sécurité sociale of the year and completes it (daily and hourly
  values);
- C. trav. L3242-1 `SalaireMinimumDuJour` picks the décret or arrêté of the
  SMIC and gives the monthly amount;
- CMF L313-2 `TauxDeLInteretLegal` picks the arrêté of the semester;
- C. trav. D1226-5 `MaintienDeSalaire` feeds the guarantee of D1226-1 into
  its top-up.

Such a scope returns which text applied (an enumeration such as
`texteDuSmic` or `arrete`, or the version), and `applicable` or
`enVigueur`, never a value of its own when no text applies. A computation
that combines articles is always a Catala scope, never TypeScript: the
package has no hand-written code on top of the modules.

## Tax forms and millésimes

A tax form is laid out like a code: `formulaires/dgfip/<form>/<millésime>/`,
one file per part (a cadre, an annex, or a section of the notice that
applies to the whole form). The millésime is the year of the form as
impots.gouv.fr publishes it. A form's
arithmetic is not law: its source is the form and its notice, which the
Catala quotes word for word. Each part is a module named after the form, the
millésime and the part, `Ca12_2026_cadre_iii`, and exports `formulaire`: the
form, the millésime, the cerfa and notice numbers, the PDF of impots.gouv.fr
and the pages the part quotes.

A part held in several millésimes has two more modules, next to the
millésime folders:

- `article_<part>_types.catala_fr`, the module `Ca12_cadre_iii_types`:
  the enumerations and structures of the part, declared once, so that every
  millésime takes the same types. An enumeration whose cases differ between
  millésimes holds every case; each millésime module re-exports these
  types as if it declared them.
- `article_<part>.catala_fr`, the module without the year,
  `Ca12_cadre_iii`: each scope of the part with an input `millésime`
  (`millesimeIn`), which computes the scope of that millésime only;
  `MillésimesDisponibles` lists the millésimes held. The module exports
  `formulaires`, the `formulaire` of each millésime.

A millésime not held is an error (a `CatalaError`): which millésime a period
files on is not in the forms, so the caller says it. When millésimes take
different boxes, the scope takes those of every millésime: an amount a
millésime does not take must be zero there, a result it does not give is
absent there.

```ts
import { codeDeCase, formulaires, millesimesDisponibles } from '@kledg/law/Ca12_cadre_iii'
import { LigneDuCadreIII } from '@kledg/law/Ca12_cadre_iii_types'
import * as Ca12_2026 from '@kledg/law/Ca12_2026_cadre_iii'
import { UNIT, int, integer } from '@kledg/law/valeurs'

millesimesDisponibles({}).millesimes.map(int) // => [2025, 2026]
formulaires['2026'].cerfa // => '11417*27'
Ca12_2026.formulaire.form // => '3517-S-SD'
const line = LigneDuCadreIII.Ligne28(UNIT)
int(codeDeCase({ millesimeIn: integer(2026), ligneIn: line }).code) // => 8900
int(Ca12_2026.codeDeCase({ ligneIn: line }).code) // => 8900
```

`formulaires/COVERAGE.md` lists, for every form, millésime and part, the
boxes printed and whether the Catala computes or describes them.

## PCG data

The plan comptable général (règlement ANC n° 2014-03) is in `normes/anc/`,
and its articles in Catala are modules like any other (`Pcg_214_13`). The
list of accounts of article 1121-1 is also data, at
`@kledg/law/plan-comptable`: `PCG_CLASSES`, `PCG_ACCOUNT_LIST` (number and
label, as the text gives them), `PCG_OPTIONAL_ACCOUNTS`, class 8
(`PCG_CLASS_8_NAME`, `PCG_CLASS_8_ACCOUNTS`) and the list as it read before
règlement ANC n° 2022-06 (`PCG_2019_ACCOUNT_LIST`). A script of the tools
writes it from the text, next to the module `Pcg_1121_1` that holds the same
numbers ([cookbook](cookbook.md#pcg-accounts)).

## OpenFisca

`test/openfisca/` holds OpenFisca's parameters as Catala, for comparison
tests only: never a source, never used by a module of the package
([OpenFisca comparisons](openfisca.md)).
