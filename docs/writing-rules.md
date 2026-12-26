# Writing rules

## Adding an article

1. `scripts/tools.sh law.py implement CGI 289 --from 2024-01-01` turns
   `article_289.md` into `article_289.catala_fr`: a module that already compiles,
   with every version in force since that day, the version picker and a
   first test (`law.py where CODE NUM` prints the place of an article).
   For an ANC regulation, `scripts/tools.sh normes.py implement
   normes/.../article_214_13.md` does the same, with the one version held.
2. Declare the article's scopes, write the code under each version and the
   tests. Add `> Usage de` for the articles it uses (implement them first).
3. `scripts/run.sh codes/.../article_289.catala_fr` runs the tests with the
   interpreter.
4. `scripts/tools.sh law.py sync` (READMEs, modules/), then
   `scripts/tools.sh law.py check`: structure, places, dates and quotes
   against LEGI (`normes.py check` for the ANC regulations).
5. `scripts/generate.sh`, then the tests of the module in `test/<domain>/`.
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
