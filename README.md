# Kledg law: French law as code, in Catala

[![ci](https://github.com/kledghq/law/actions/workflows/ci.yml/badge.svg)](https://github.com/kledghq/law/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/@kledg/law)](https://www.npmjs.com/package/@kledg/law)
[![licence](https://img.shields.io/badge/licence-AGPL--3.0-blue)](LICENSE)

French tax, accounting, commercial and payroll law, written in
[Catala](https://catala-lang.org) right under the text of each article, and
compiled to typed TypeScript: [`@kledg/law`](https://www.npmjs.com/package/@kledg/law).

- **The text, then the code.** Every article in force of the 76 French codes
  is here, laid out like the codes, from the official LEGI database. An
  article that apps need becomes a Catala module: the same file, each
  version of its text followed by its code, and tests on both sides of every
  date. Scripts check every quote and date against the official text.
- **Dated.** Every rule takes the day the law is read on and applies the
  version in force that day. Before the first version held there is no
  rule, never a guess.
- **Typed TypeScript.** Each module is a subpath of the package: functions
  taking amounts in cents and dates, and naming the text that applied, with
  its link to Légifrance.

## Install

```sh
npm install @kledg/law
```

## Example

The corporate tax of a PME for an exercice closed on 31 December 2026 (CGI
article 219):

```ts
import * as Cgi_219 from '@kledg/law/Cgi_219'
import { cents, date, integer, money, textInForce } from '@kledg/law/valeurs'

const closing = date('2026-12-31')
const is = Cgi_219.impotSurLesSocietes({
  dateAppreciationIn: closing,
  beneficeImposableIn: money(10_000_000), // 100 000 €, in cents
  chiffreAffairesIn: money(200_000_000),
  dureeExerciceIn: Cgi_219.DureeExercice.MoisEntiers(integer(12)),
  capitalEntierementLibereIn: true,
  detentionPersonnesPhysiquesIn: true,
})
cents(is.impot) // => 2_075_000 // 15 % up to 42 500 €, 25 % above
textInForce(Cgi_219, closing)?.text?.url // => 'https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000053542939'
```

## What is covered

1 201 modules (release 0.61.0), by source:

| Source | Modules | For example |
| --- | ---: | --- |
| Code général des impôts and its annexes II to IV | 274 | corporate tax, VAT until 2026, CVAE, CFE, deductible interest |
| Code des impositions sur les biens et services | 144 | VAT from 2027: rates, franchise, exigibility, deductions |
| Livre des procédures fiscales | 24 | tax audits, the FEC, document retention, limitation periods, claims |
| Code de commerce | 113 | payment terms and late penalties, bookkeeping, approval and filing of accounts, statutory auditors |
| Code du travail | 74 | SMIC, working time, paid leave, training and apprenticeship levies |
| Code de la sécurité sociale | 67 | contributions, social security ceiling, CSG and CRDS, reductions |
| Agreements of the social partners | 26 | AGIRC-ARRCO, unemployment insurance, AGS, collective agreements |
| Texts outside the codes | 136 | 63 arrêtés (legal interest rate, ceilings), 30 décrets, 31 avis, 10 lois, 2 ordonnances (the VAT recodification) |
| Other codes | 25 | code civil, code monétaire et financier, code des douanes... |
| Accounting standards of the ANC | 82 | plan comptable général: accounts, valuation, financial statements |
| Tax and social forms | 236 | 26 forms by millésime: CA3, CA12, liasse 2050 and 2033, 2065, 2571, CVAE, DAS2... |

The [reference site](https://law.kledg.com) has one page per module: the
law and the rules interleaved, its scopes and their TypeScript names, the
versions held with their links.

## Documentation

Start with [Getting started](docs/getting-started.md), then the
[Cookbook](docs/cookbook.md). Every guide is listed, in reading order, in
[docs/](docs/README.md):

- Using the package: [Getting started](docs/getting-started.md),
  [Cookbook](docs/cookbook.md), [Concepts](docs/concepts.md),
  [Glossary](docs/glossary.md), [The npm package](docs/package.md).
- Contributing: [Writing rules](docs/writing-rules.md) (adding an article
  end to end), [Layout](docs/layout.md), [Conventions](docs/conventions.md),
  [The texts and their sources](docs/sources.md),
  [OpenFisca comparisons](docs/openfisca.md), [Development](docs/development.md).

## Contributing

A wrong rate, a missed version, a new article: see
[CONTRIBUTING.md](CONTRIBUTING.md). Report a rule that does not match the
law with the [law error](https://github.com/kledghq/law/issues/new?template=law-error.yml)
template, and a security issue as [SECURITY.md](SECURITY.md) says.
[Kledg](https://github.com/kledghq/kledg), the open-source French accounting
app, uses this package.

## Licence

The Catala code, the scripts and the TypeScript are under the
[GNU AGPL 3.0](LICENSE). The texts come from the DILA (Licence Ouverte 2.0),
the ANC and the DGFiP, reused as their terms allow: see
[sources and licences](docs/sources.md#sources-and-licences).

**Not legal advice.** The rules are checked against the text but may hold
errors: report them in an issue.
