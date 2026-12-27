# Kledg law: French law as code, in Catala

[![ci](https://github.com/kledghq/law/actions/workflows/ci.yml/badge.svg)](https://github.com/kledghq/law/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/@kledg/law)](https://www.npmjs.com/package/@kledg/law)
[![licence](https://img.shields.io/badge/licence-AGPL--3.0-blue)](LICENSE)

Every article in force of every French code, laid out like the codes, with
the articles that apps need written in [Catala](https://catala-lang.org), the
programming language designed with lawyers for writing law as code, right
under the text they implement. They compile to typed TypeScript, published as
[`@kledg/law`](https://www.npmjs.com/package/@kledg/law).

- **The law, all of it.** `codes/` holds the 76 codes in force (code général
  des impôts, code de commerce, code civil, code du travail, code de la
  sécurité sociale...), one folder per heading and one Markdown file per
  article, with the text of its versions in force, from the LEGI database of
  the DILA. The same layout holds the accounting standards of the ANC, the
  tax forms, the agreements of the social partners, the BOFiP and the EU VAT
  directive.
- **One article, one Catala module.** When an article is needed, its file
  `article_<n>.md` becomes `article_<n>.catala_fr` at the same place: the
  same text, each version followed by its code, a scope that picks the
  version in force on a day, and tests. A script checks every quote and date
  against the official text, and a watch fails twice a week when the law
  changes.
- **Typed TypeScript.** The modules compile, with the TypeScript backend of
  our Catala fork ([kledghq/catala](https://github.com/kledghq/catala)), to
  functions taking amounts in cents and dates, and naming the version of the
  law that applied, with its link to Légifrance.

## Use it

```sh
npm install @kledg/law
```

Each article in Catala is a module of the package, with the names the
Catala gives it. Import its rules from its subpath, or the module as a
namespace from `@kledg/law`:

```ts
import { impotSurLesSocietes, DureeExercice } from '@kledg/law/Cgi_219'
import * as Cgi219 from '@kledg/law/Cgi_219'
import { cents, date, integer, money, textInForce } from '@kledg/law/valeurs'

const asOf = date('2026-12-31') // closing day of the exercice
textInForce(Cgi219, asOf)
// { version: 'Cgi219_2026',
//   text: { source: 'LEGIARTI000053542939', url: Légifrance, from: '2026-02-21' } }

const is = impotSurLesSocietes({
  dateAppreciationIn: asOf,
  beneficeImposableIn: money(10_000_000), // 100 000 €, in cents
  chiffreAffairesIn: money(50_000_000),
  dureeExerciceIn: DureeExercice.MoisEntiers(integer(12)),
  capitalEntierementLibereIn: true,
  detentionPersonnesPhysiquesIn: true,
})
cents(is.impotTauxReduit) // 637_500 (15 % up to 42 500 €)
cents(is.impotTauxNormal) // 1_437_500 (25 % above)
cents(is.impot)           // 2_075_000
```

A module with versions has a `Texte` enumeration: its `texteApplicable`
scope picks the version in force on a day, `AucunTexte` before the first
version it holds (never a guess), and its `versions` table names the text of
each one, read from the `### Version` headers of the Catala file.
`textInForce` gives both, or null. A part of a tax form
(`formulaires/`, one module per millésime and part, `@kledg/law/Acompte2571_2026_releve`)
has `formulaire` instead: the form, its millésime, cerfa and notice numbers,
and the PDF files of impots.gouv.fr the part quotes, with their links. A part
held in several millésimes also has a module without the year
(`@kledg/law/Ca12_cadre_iii`): its scopes take `millesimeIn` and answer with
the part of that millésime, `millesimesDisponibles` lists the millésimes it
holds, and `formulaires` gives the `formulaire` of each one. `@kledg/law/valeurs` converts the values:
amounts are bigints of cents (`money`, `cents`), dates are `CDate`
(`date`, `isoDate`), rates are `Decimal` (`decimal`, `percentOf`), optional
values are options (`present`, `absent`, `optional`). See
[the npm package](docs/package.md) and the reference site, one page per
Catala module with the law and the rules interleaved.

### From the Catala to the function

The names come from the Catala, mechanically. The article 219 of the CGI,
in
[`codes/code_general_des_impots/.../article_219.catala_fr`](codes/code_general_des_impots/livre_1/partie_1/titre_1/chapitre_2/section_5/article_219.catala_fr),
declares:

```catala
> Module Cgi_219

déclaration énumération Texte:
  -- AucunTexte
  -- Cgi219_2023
  -- Cgi219_2026

déclaration champ d'application ImpôtSurLesSociétés:
  entrée date_appréciation contenu date
  entrée bénéfice_imposable contenu argent
  ...
  résultat impôt_taux_réduit contenu argent
```

and compiles to:

| Catala | TypeScript |
| --- | --- |
| `> Module Cgi_219` | `@kledg/law/Cgi_219`, or `Cgi_219` in `@kledg/law` |
| scope `ImpôtSurLesSociétés` | function `impotSurLesSocietes(input)`: camelCase, accents dropped |
| `entrée bénéfice_imposable` | input field `beneficeImposableIn` (suffix `In`) |
| `résultat impôt_taux_réduit` | result field `impotTauxReduit` |
| enumeration `Texte`, case `Cgi219_2026` | `Texte`, a value with `tag: 'Cgi219_2026'`; `Texte.Cgi219_2026(UNIT)` builds it |
| `argent`, `date`, `décimal` | `Money` (a bigint of cents), `CDate`, `Decimal`, from `@kledg/law/valeurs` |
| `#[test]` scopes | not exported |

The compiler writes `src/generated/<Module>.ts`; `scripts/modules.mjs`
writes its public face, `src/modules/<Module>.ts`, without the test scopes,
and its `versions` table (or, for a part of a form, its `formulaire`).

The package exports only the compiled modules, `@kledg/law/valeurs` (the
conversions) and `@kledg/law/plan-comptable` (the PCG list of accounts): the
hand-written API of the earlier releases (`corporateTax`,
`@kledg/law/impot-societes`...) is gone.

## Documentation

- [Layout](docs/layout.md) and [conventions](docs/conventions.md)
- [Writing rules](docs/writing-rules.md): adding an article, following the law when it changes
- [The texts and their sources](docs/sources.md), and their licences
- [OpenFisca comparisons](docs/openfisca.md)
- [The npm package](docs/package.md) and [development](docs/development.md) (requirements, CI)
- The tools that read the official sources and check the Catala against them: [kledghq/law-tools](https://github.com/kledghq/law-tools)

## Contributing

Errors in the rules, new articles and fixes are welcome: see
[CONTRIBUTING.md](CONTRIBUTING.md). Report a rule that does not match the law
with the [law error](https://github.com/kledghq/law/issues/new?template=law-error.yml)
template, and a security issue as [SECURITY.md](SECURITY.md) says.
[Kledg](https://github.com/kledghq/kledg), the open-source French accounting
app, uses this package and measures what it covers in its own repository.

## Licence

The Catala code, the scripts and the TypeScript are under the
[GNU AGPL 3.0](LICENSE). The texts come from the DILA (Licence Ouverte 2.0),
the ANC and the DGFiP, reused as their terms allow:
see [sources and licences](docs/sources.md#sources-and-licences).

This repository is not legal advice. Rules are checked against the text but
may hold errors: report them in an issue.
