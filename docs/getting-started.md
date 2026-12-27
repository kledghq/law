# Getting started

This page takes you from `npm install` to a rule you can trust in your app:
how to import a module, the values it takes and gives, what happens on a day
the law does not cover, which text applied, and the errors. Every example
runs as shown ([Examples are tests](development.md#examples-are-tests)).

## Install

```sh
npm install @kledg/law
```

Node 20 or later, or any bundler that reads the `exports` of a package. The
package is ESM only and has one dependency, the Catala runtime
[`@kledg/catala-runtime`](https://www.npmjs.com/package/@kledg/catala-runtime).

## Import a module

Each article written in Catala is a module of the package, at the subpath
named by its Catala file (`> Module Cgi_219` is `@kledg/law/Cgi_219`). It
exports its scopes as functions, its enumerations and structures, and either
`versions` (an article of a code or a text) or `formulaire` (a part of a tax
form). [Concepts](concepts.md#from-the-catala-to-typescript) gives the
naming rules; to find a module, search the
[reference site](https://law.kledg.com) by article number.

```ts
import { DureeExercice, impotSurLesSocietes } from '@kledg/law/Cgi_219'
import { cents, date, integer, money } from '@kledg/law/valeurs'

const is = impotSurLesSocietes({
  dateAppreciationIn: date('2026-12-31'),
  beneficeImposableIn: money(10_000_000),
  chiffreAffairesIn: money(200_000_000),
  dureeExerciceIn: DureeExercice.MoisEntiers(integer(12)),
  capitalEntierementLibereIn: true,
  detentionPersonnesPhysiquesIn: true,
})
cents(is.impot) // => 2_075_000
```

A scope takes one object: its inputs, each with the suffix `In`, the first
one almost always `dateAppreciationIn`, the day the law is read on (the
closing day of an exercice, the day of a payment, the end of a pay period:
the module's summary says which). It returns its results, without suffix.

## Values

`@kledg/law/valeurs` converts between the values of the rules and plain
JavaScript values. The types are those of the Catala runtime.

| Catala | TypeScript | From plain values | Back |
| --- | --- | --- | --- |
| `argent` | `Money`, a `bigint` of cents | `money(12_345)` | `cents(m)`: a number |
| `date` | `CDate` | `date('2026-12-31')` | `isoDate(d)`: `'2026-12-31'` |
| `décimal` | `Decimal`, an exact fraction | `decimal(0.25)`, `decimal('1/3')` | `percentOf(d)`: 25, `decimalOf(d)`: 0.25 |
| `entier` | `Integer`, a `bigint` | `integer(12)` | `int(i)`: a number |
| `booléen` | `boolean` | | |
| `optionnel` | `Option<T>` | `present(v)`, `absent`, `option(v ?? null)` | `optional(o)`: the value or `null` |
| `liste de` | `readonly T[]` | an array | |
| an enumeration | `{ tag, value }` | `Texte.Cgi219_2026(UNIT)` | `.tag`, `.value` |
| a structure | a readonly object | an object literal | |

```ts
import { UNIT, absent, cents, date, decimal, decimalOf, int, integer, isoDate, money, option, optional, percentOf, present } from '@kledg/law/valeurs'

cents(money(12_345)) // => 12_345
money(12_345) // => 12_345n
isoDate(date('2026-12-31')) // => '2026-12-31'
percentOf(decimal(0.055)) // => 5.5
decimalOf(decimal('0.055')) // => 0.055
int(integer(12)) // => 12
optional(present(money(100))) // => 100n
optional(absent) // => null
option(null) // => absent
UNIT // => null
```

Amounts are whole cents: `money(12.5)` throws a `RangeError`, and so does
`cents` of an amount beyond `Number.MAX_SAFE_INTEGER`. `date` refuses a day
that does not exist (`2026-02-30`). Compute in `bigint` or `Decimal` when a
result feeds another rule; convert to numbers for display.

### Enumerations

An enumeration is an object with `tag` (the case) and `value` (its data, or
`null`, written `UNIT`, for a case without data). Its constructors are
functions of the same name: `DureeExercice.MoisEntiers(integer(12))`,
`Activite.Generale(UNIT)`. Switch on `tag`; TypeScript checks that every
case is handled:

```ts
import { DureeExercice } from '@kledg/law/Cgi_219'
import { int, integer } from '@kledg/law/valeurs'

function describe(d: DureeExercice): string {
  switch (d.tag) {
    case 'MoisEntiers':
      return `${int(d.value)} months`
    case 'Jours':
      return `${int(d.value)} days`
  }
}
describe(DureeExercice.Jours(integer(400))) // => '400 days'
```

An enumeration or structure a scope takes from another module is imported
from that module: the franchise of ordonnance 2025-1247 takes the
`Activite` of `@kledg/law/Cibs_l233_3`
([cookbook](cookbook.md#vat-franchise-across-2026-and-2027)), the box codes
of the CA12 take the `LigneDuCadreIII` of `@kledg/law/Ca12_cadre_iii_types`.
The type of each input is in the module's `.d.ts`, so your editor shows
where it comes from.

## No text, no rule

The package never guesses. On a day before the first version of an article
(or after its repeal, or after the last arrêté of a rate), there is no rule,
and the module says so in one of three ways:

- `texteApplicable` answers `AucunTexte`, and `textInForce` gives `null`;
- a scope that picks among several texts (a rate fixed by arrêté, the SMIC,
  the plafond de la sécurité sociale) has a result `applicable` or
  `enVigueur`, false that day: its other results are then not a rule;
- the other scopes throw a `CatalaError` of kind `NoValue`: no definition
  applies.

```ts
import * as Cgi_219 from '@kledg/law/Cgi_219'
import { tauxDeLInteretLegal } from '@kledg/law/Monetaire_et_financier_l313_2'
import { date, textInForce } from '@kledg/law/valeurs'

Cgi_219.texteApplicable({ dateAppreciationIn: date('2022-12-31') }).texte.tag // => 'AucunTexte'
textInForce(Cgi_219, '2022-12-31') // => null
tauxDeLInteretLegal({ dateAppreciationIn: date('2014-12-31') }).enVigueur // => false
```

Ask first, then compute: call `textInForce` (or read `applicable`) before
you use the result, and show the user that no rule is held for that day
instead of a number. When a rule moves from one code to another, ask the
module that makes the move, which answers with the code applied
([Concepts](concepts.md#rules-that-move-from-one-code-to-another)).

## Which text applied

`textInForce(module, day)` gives the case of the `Texte` enumeration that
the module applies on the day and the version of the text, with its
identifier and its page on Légifrance. Keep it next to the result: it is the
answer to "under which text?".

```ts
import * as Cgi_219 from '@kledg/law/Cgi_219'
import { textInForce } from '@kledg/law/valeurs'

const t = textInForce(Cgi_219, '2026-12-31')
t?.version // => 'Cgi219_2026'
t?.text?.source // => 'LEGIARTI000053542939'
t?.text?.url // => 'https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000053542939'
t?.text?.from // => '2026-02-21'
textInForce(Cgi_219, '2025-12-31')?.version // => 'Cgi219_2023'
Object.keys(Cgi_219.versions) // => ['Cgi219_2023', 'Cgi219_2026']
Cgi_219.versions.Cgi219_2023.to // => '2026-02-21'
```

`to` is the first day the version no longer applies. A scope that picks
among texts names the one it used in a result of its own
(`texteDuSmic`, `texteDuPlafond`, `arrete`, `code`): see the
[cookbook](cookbook.md).

A part of a tax form has no versions: it exports `formulaire`, the form, its
millésime, its cerfa and notice numbers and the pages of the PDF it quotes
([Concepts](concepts.md#tax-forms-and-millésimes)).

## Errors

A rule throws a `CatalaError` when its input falls outside what the text
covers:

| `kind` | When |
| --- | --- |
| `NoValue` | no definition applies: a day before the first version, a case the text does not cover |
| `Conflict` | two definitions apply at once (a bug of the rule: report it) |
| `AssertionFailed` | an input breaks a condition the rule states (`assertion` in the Catala) |
| `Impossible` | a case the rule marks as impossible, such as a millésime of a form that is not held |
| `DivisionByZero`, `DateError`, ... | arithmetic on the inputs given |

`positions` points at the line of the Catala file, with the headings of the
law above it, so a message can say which article refused the input.

```ts
import { liquidation } from '@kledg/law/Cvae1329def_declaration'
import { CatalaError, integer, money } from '@kledg/law/valeurs'

const zero = money(0)
try {
  liquidation({
    millesimeIn: integer(2026), // the 1329-DEF is held for 2024 and 2025
    chiffreDAffairesA1In: zero,
    periodeDifferenteDeDouzeMoisIn: false,
    chiffreDAffairesReelA2In: zero,
    membreDUnGroupeIn: false,
    chiffreDAffairesGroupeA3In: zero,
    valeurAjouteeIn: zero,
    caseD0In: false,
    exonerationsIn: zero,
    reductionSupplementaireIn: zero,
    acomptesCvaeIn: zero,
    acomptesTaxeAdditionnelleIn: zero,
    acompteContributionComplementaireIn: zero,
    caseJ0In: false,
  })
} catch (e) {
  e instanceof CatalaError // => true
  ;(e as CatalaError).kind // => 'Impossible'
  ;(e as CatalaError).positions[0]?.filename // => 'formulaires/dgfip/1329_def/article_declaration.catala_fr'
}
```

Catch `CatalaError` where your app calls a rule, and tell the user that the
law held here does not answer for those inputs; let other errors (a
`RangeError` from `money` or `date`) reach your own validation.

## Bundling

Import each module from its subpath, `@kledg/law/Cgi_219`, never from the
root: `import { Cgi_219 } from '@kledg/law'` works in Node, but the root
re-exports every module of the package (over a thousand), which a browser
bundle should not carry. The package declares `"sideEffects": false`, so a
bundler drops what you do not import from a subpath; it cannot do much for
the root. `@kledg/law/valeurs` and `@kledg/law/plan-comptable` are small.

The modules are plain ESM with `bigint`: target ES2020 or later. They hold
no I/O and no global state, and run in Node, browsers, workers and edge
runtimes.

## Next

- [Cookbook](cookbook.md): recipes for the common rules.
- [Concepts](concepts.md): how an article becomes a module, versions,
  rules across codes, forms and millésimes.
- [Glossary](glossary.md): the French legal and Catala terms.
