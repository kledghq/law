# Writing rules

How to add an article in Catala, from the issue to the pull request, and how
to follow the law when it changes. Read [Concepts](concepts.md) first for
what a module holds, and [Conventions](conventions.md) for the rules of the
file. [Development](development.md#requirements) lists what to install: the
Catala fork and its Docker image, kledghq/law-tools next to this repository,
and the LEGI database.

## Adding an article, end to end

The walkthrough adds CGI article 289 (invoicing), which is in the tree as
text only (`article_289.md`).

### 1. Say you are writing it

Open an issue with the
[new article template](https://github.com/kledghq/law/issues/new?template=new-article.yml),
so that nobody writes it twice, and branch from `main`.

### 2. Find the article and start its module

```sh
scripts/tools.sh law.py where CGI 289
# codes/code_general_des_impots/livre_1/partie_1/titre_2/chapitre_1/section_7/i/c/article_289.md
scripts/tools.sh law.py implement CGI 289 --from 2024-01-01
```

`law.py where` prints the place of an article (its `.catala_fr` if it has
one). `law.py implement` turns `article_289.md` into `article_289.catala_fr`
at the same place: a module that already compiles, named `Cgi_289`, with
every version in force since `--from` (omit it for every version LEGI
holds), the `Texte` enumeration, the `TexteApplicable` scope that picks the
version on the date of appreciation, the text of each version under its
`### Version` header, and an empty `### Tests` section. It also writes the
link `modules/cgi_289.catala_fr` that Catala needs.

The code is the LEGI alias of the code: `CGI`, `CGIAN2` to `CGIAN4`, `LPF`,
`CCOM`, `CIBS`, and for the other codes the name of the LEGI index
(`TRAVAIL`, `SECURITE_SOCIALE`...). For the other texts:

- an ANC regulation: `scripts/tools.sh normes.py implement normes/anc/.../article_214_13.md`;
- a part of a form: `scripts/tools.sh formulaires.py implement formulaires/dgfip/.../article_cadre_b.md`;
- an agreement: `scripts/tools.sh accords.py implement accords/.../article_32.md`;
- a text of the European Union: `scripts/tools.sh eu.py implement eu/.../article_52.md`.

### 3. Write the summary, the scopes and the code

Open the file and fill, in this order ([Conventions](conventions.md), "Articles in Catala"):

1. `> Usage de <Module>` for each article it uses: implement those first.
2. Under the title, a summary in bold: what the article computes, which
   scope gives what, the date of appreciation, what is left to the caller.
   It is the first thing a caller reads, on the reference site too.
3. In the `catala-metadata` block: the enumerations and structures, then
   each scope, with `date_appréciation` as first input:

   ```catala
   déclaration champ d'application MentionsObligatoires:
     entrée date_appréciation contenu date
     entrée assujetti_en_franchise contenu booléen
     interne texte contenu Texte
     résultat mention_franchise contenu booléen
   ```

   and in the scope, the version in force:
   `définition texte égal à (résultat de TexteApplicable avec { -- date_appréciation: date_appréciation }).texte`.
4. Under each `### Version`, after its text quoted word for word, its code
   as definitions `sous condition texte sous forme <Version>`, so that each
   version holds its own rule. Comments quote the words they implement.
5. In `### Tests`, `#[test]` scopes: on both sides of every date where the
   law changes, before the first version (`AucunTexte`), at the limits
   ("n'excédant pas", "supérieur à"), and with an amount above 2^31 cents.

Names are French, like the law: scopes and enumerations in `PascalCase`,
variables in `snake_case`, accents kept (they are dropped in TypeScript).
A rule with no text never gets a value of its own: leave it undefined, so
the scope has no value, or give an `applicable` result.

### 4. Run its tests

```sh
scripts/run.sh codes/code_general_des_impots/livre_1/partie_1/titre_2/chapitre_1/section_7/i/c/article_289.catala_fr
```

runs every `#[test]` scope of the module with the Catala interpreter, in
Docker (it compiles the modules it uses first), and fails on the first
failed assertion. Without an argument it runs every module.

### 5. Check it against the text

```sh
scripts/tools.sh law.py sync
scripts/tools.sh law.py check
```

`law.py sync` rewrites the READMEs of the tree and `modules/`. `law.py
check` checks the structure of the file, its place, the dates and
identifiers of its versions, and that every quote is the text of LEGI word
for word; for the other texts, run `normes.py check`, `formulaires.py check`,
`accords.py check` or `eu.py check`.

### 6. Compile it to TypeScript

```sh
scripts/generate.sh
```

compiles every module with the TypeScript backend of the fork, in Docker,
to `src/generated/<Module>.ts`, with the results of the `#[test]` scopes as
assertions; then `scripts/modules.mjs` writes the public face of each
module, `src/modules/<Module>.ts` (without the test scopes, with `versions`
or `formulaire`), and `src/modules.ts`; and `scripts/manifest.mjs` records
the hash of every source and output in `manifest.json`. Never edit these
files by hand: the tests fail when they differ from the Catala.

### 7. Test it as a caller does

Add tests in `test/<domain>/` (`tva`, `paie`, `impot-societes`,
`comptabilite`, `formulaires`...), importing the module as the package
exports it:

```ts skip
import { describe, expect, it } from 'vitest'
import * as Cgi_289 from '../../src/modules/Cgi_289.js'
import { date, textInForce } from '../../src/valeurs.js'

describe('invoices (CGI art. 289)', () => {
  it('has no rule before its first version', () => {
    expect(textInForce(Cgi_289, '2023-12-31')).toBeNull()
  })
})
```

Then run the whole suite:

```sh
pnpm typecheck
pnpm test
```

`pnpm test` also runs the `#[test]` scopes of every module
(`test/package/law.test.ts`), checks `src/modules` and `manifest.json`, and
runs the examples of the documentation.

### 8. Record it and open the pull request

- Add an entry under `## Unreleased` in [CHANGELOG.md](../CHANGELOG.md):
  the module, its scopes, what they give.
- If the rule is one many callers need, add a recipe to the
  [cookbook](cookbook.md); its values are checked by the tests.
- Open the pull request: what changed, the source, how you checked it. The
  CI runs the TypeScript checks and the structure checks; the checks that
  need Docker or the databases (steps 4 to 6) stay local
  ([Development](development.md#ci)).

## When the law changes

The watch `watch-legi.yml` downloads LEGI twice a week, runs `law.py sync`
and `law.py check`, and opens a pull request with the changes. By itself,
`sync` keeps the `.md` files in step with the law: new articles, new
versions, repeals, moves. For an article in Catala, `law.py check` fails
when LEGI holds a version the file does not ("version LEGIARTI... from
2028-01-01 is not held"), and when the article moved in its code.

To follow a new version:

1. Close the current section: `### Version à compter du A` becomes
   `### Version du A au B`, B being the first day of the new version.
2. Add the new section with its text, quoted from LEGI, and its header
   `### Version à compter du B | LEGIARTI...`.
3. Add its case to `Texte` and its labelled exception to `TexteApplicable`.
4. Write the code of the new version, and tests on both sides of B.
5. Run steps 4 to 8 above. A new version is a minor release.

When an article is repealed, close its last section and add an exception
that gives `AucunTexte` from the day of the repeal. When it moves to another
code, its new article is a new module, and the choice between the two by
date is written where the law makes the move
([Concepts](concepts.md#rules-that-move-from-one-code-to-another)).
