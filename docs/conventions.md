# Conventions

**Places.** The path of an article is computed from LEGI: the code's
folder, then one folder per heading above the article. Folder names keep the
kind and the number of the heading, numbers in Arabic digits: "Section VII"
is `section_7`, "Chapitre premier" is `chapitre_1`, "Première Partie" is
`partie_1`, "Section VIII bis" is `section_8_bis`; a bare number or letter is
kept ("I" is `i`, "B" is `b`); a heading without a number becomes its first
words.

**Articles in Markdown.** `article_<n>.md` holds the text of every version
in force today or later. Never place or edit one by hand: `law.py sync`
writes them and the READMEs, removes repealed articles and moves those whose
code was reorganised; `law.py check` fails when they differ from LEGI.

**Articles in Catala.** An article in Catala is
`article_<number>.catala_fr`, in place of its `.md`: the same file, now with
code. Its module is named after the code and the number (`> Module
Cgi_287`, `Cibs_l233_9`), since Catala module names are global. Catala also
wants a module's file named after the module, so `modules/` holds one link
per article, `cgi_287.catala_fr -> ../codes/.../article_287.catala_fr`.
The folder is derived and not in git: `scripts/links.mjs` writes it before
each Catala build (`law.py links` and `law.py sync` write the same links).
[Concepts](concepts.md#module-names) gives the names of the modules of every
kind of text. The file holds, in
this order:

1. `> Module Cgi_287`, then `> Usage de <Module>` for each article it uses;
2. `## <Code>, article <number>`, the headings above it, a short summary in
   bold of what it computes and the versions held;
3. the `catala-metadata` declarations: a `Texte` enumeration (`AucunTexte`
   plus one constructor per version), the `TexteApplicable` scope, the
   article's own scopes with `date_appréciation` as first input;
4. `### Texte applicable`: one labelled exception per version, on the date
   of appreciation, and `AucunTexte` again once the article is repealed;
5. one section per version, its text quoted word for word, then its code as
   definitions `sous condition texte sous forme <Version>`:

   ```
   ### Version du 2025-01-01 au 2027-01-01 | LEGIARTI000048826856
   ### Version à compter du 2027-01-01 | LEGIARTI000051190827
   ```

   The dates are LEGI's: the end date is the first day the version no
   longer applies. Editorial notes go in parentheses; `[...]` marks an
   omitted part; Markdown tables may reshape a table of the text;
6. `### Tests`: `#[test]` scopes on both sides of every date where the law
   changes, before the first version (`AucunTexte`), at the limits ("n'excédant
   pas", "supérieur à"), and with amounts above 2^31 cents.

**Articles that use others.** Write the code where the law puts the rule,
and import what it refers to: CGI 219 rounds the tax as CGI 1657 says (`>
Usage de Cgi_1657`); CIBS L233-3 compares turnover with the ceilings of
L233-9 and of L233-10, which derogates from L233-9 for avocats, authors and
performers. Never include a file (`> Inclusion:` is refused by `check`).

**Rules across codes.** When the law moves from one code to another, each
article keeps its own module and its own dates: the VAT franchise is CGI
293 B until 31 December 2026, then CIBS L233-3. A caller asks each module
whether it applies on the day (its `TexteApplicable` scope, or
`textInForce(module, day)` of `@kledg/law/valeurs`) and calls the one that
does; when none applies there is no rule that day, never a guess.

**Package.** The package exports the compiled modules and nothing written by
hand on top of them ([The npm package](package.md)). A computation that
combines several articles is a Catala scope that uses them, not TypeScript.

**Documentation.** The guides are in `docs/`, in English, without em dashes.
Every TypeScript example is a test ([Examples are
tests](development.md#examples-are-tests)): its names must exist and its
values must be what the code returns.
