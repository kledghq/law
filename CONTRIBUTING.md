# Contributing

Thank you for helping write French law as code. Contributions of every size
are welcome: a wrong rate, a missed version of an article, a new article in
Catala, a fix to a script, a better test.

## Before you start

- **A rule does not match the law?** Open an issue with the
  [law error template](https://github.com/kledghq/law/issues/new?template=law-error.yml):
  the article, the date, what the package returns and what the text says,
  with a link to Légifrance or the official source.
- **You need an article that is not in Catala yet?** Open an issue with the
  [new article template](https://github.com/kledghq/law/issues/new?template=new-article.yml)
  before writing it, so that nobody writes it twice.
- **A security issue in the package?** Do not open an issue: see
  [SECURITY.md](SECURITY.md).

The rules are written from the official text only: the code, the decree,
the ANC regulation, the form and its notice. Other implementations (such as
OpenFisca, in `test/openfisca/`) are only compared with, never copied.

## Set up

See [Development](docs/development.md#requirements). In short: Node 20 or later and
pnpm, Python 3 (standard library only), Docker with the image of the
[Catala fork](https://github.com/kledghq/catala) to compile the Catala, and,
for the checks against the sources, the databases under `~/legal-data`.
Without Docker and the databases you can still change the tests and the
scripts: the CI runs what needs neither.

## Make a change

1. Branch from `main`.
2. For an article in Catala, follow [Writing rules](docs/writing-rules.md#adding-an-article-end-to-end):
   `law.py implement`, the code under each version, tests on both sides of
   every date, `scripts/run.sh`, `law.py check`, then `scripts/generate.sh`
   and tests in `test/<domain>/`. [Concepts](docs/concepts.md) explains
   what a module holds.
3. Run the checks that apply to your change:

   ```bash
   pnpm typecheck
   pnpm test
   scripts/tools.sh law.py check
   ```

   and `normes.py`, `formulaires.py` or `accords.py check` when you touch
   those texts (see [CI](docs/development.md#ci) for what the CI runs and what stays
   local).
4. Open a pull request: say what changed, the source, and how you checked it.
   Never edit `src/generated/`, `src/modules/`, `manifest.json` or a
   generated `.md` by hand: the scripts write them and the CI fails when they
   are stale.

## Conventions

- The law text is quoted as published: never reword it. Catala code and its
  comments are in French, like the law; scripts, TypeScript and the docs are
  in English.
- Every rule is dated: a new version of an article is a new section, never
  an edit of the old one ([Conventions](docs/conventions.md)).
- Amounts are integer cents, dates `yyyy-mm-dd`, rates as decimals.
- Commit messages are short and in the imperative: `CGI 219: rates from 2026`.
- Changes to the exported modules follow semantic versioning and go in
  [CHANGELOG.md](CHANGELOG.md), under Unreleased.
- Documentation is in English, without em dashes. A TypeScript example in
  the README or `docs/` is a test: write its results as `// => <value>`
  ([Examples are tests](docs/development.md#examples-are-tests)).

## Licence

By contributing you agree that your contribution is published under the
[GNU AGPL 3.0](LICENSE).
