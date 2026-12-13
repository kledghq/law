"""List of accounts of the PCG (règlement ANC n° 2014-03, article 1121-1),
read from the text of the article: the numbers go to the Catala module
Pcg_1121_1 (its code block "Comptes de la liste"), the numbers and their
labels to src/api/pcg-plan-de-comptes.ts. Neither is written by hand.

  python3 -I scripts/pcg_comptes.py sync    writes both from the text
  python3 -I scripts/pcg_comptes.py check   fails when they differ from it

How the text is read (normes/ holds the list as the ANC's PDF lays it out:
tables rebuilt from the cells, or lines): each line or table row is cut
into cells; a cell "512" waits for its label in the next cell; a cell
"5121 Comptes en euros" is a number and its label; a cell without a number
continues the label of the account before it (a label cut by the page
layout); "CLASSE n : ..." names a class; "471 à 473 Comptes d'attente"
gives one account per number of the range; "61/62 Autres charges externes"
is a heading over two accounts, not an account. The italics of the PDF
(accounts whose use is optional) are not in the text: the list does not
tell the minimal plan from the optional accounts.
"""

import argparse
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARTICLE = os.path.join(ROOT, "normes/anc/reglement_2014_03/livre_4/titre_11/chapitre_2/article_1121_1.catala_fr")
TS = os.path.join(ROOT, "src/api/pcg-plan-de-comptes.ts")
BEGIN = "```catala\n# Comptes de la liste"
PER_LINE = 12


def text_of(source):
    """The article's text: its version section, code blocks left out."""
    version = source.split("\n### Version en vigueur", 1)[1].split("\n### Tests", 1)[0]
    return re.sub(r"```.*?```", "", version, flags=re.S)


def parse(text):
    lines = text.split("\n")
    start = next(i for i, line in enumerate(lines) if line.startswith("CLASSE 1"))
    classes, accounts, pending, last = {}, [], None, None
    for line in lines[start:]:
        s = line.strip()
        if not s or re.fullmatch(r"\|?[-| ]+\|?", s):
            continue
        cells = [c.strip() for c in s.strip("|").split("|")] if s.startswith("|") else [s]
        for cell in (c for c in cells if c):
            m = re.fullmatch(r"CLASSE (\d) : (.+)", cell)
            if m:
                classes[m.group(1)] = m.group(2)
                last = None
                continue
            m = re.fullmatch(r"(\d{2,}) à (\d{2,})", cell)
            if m:
                pending = [str(n) for n in range(int(m.group(1)), int(m.group(2)) + 1)]
                continue
            if re.fullmatch(r"\d{2,}", cell):
                pending = [cell]
                continue
            if re.match(r"\d{2,}/\d{2,} ", cell):
                last = None
                continue
            m = re.match(r"(\d{2,}) à (\d{2,}) (.+)", cell)
            if m:
                last = [[str(n), m.group(3)] for n in range(int(m.group(1)), int(m.group(2)) + 1)]
                accounts += last
                pending = None
                continue
            m = re.match(r"(\d{2,})\s+(.+)", cell)
            if m:
                last = [[m.group(1), m.group(2)]]
                accounts += last
                pending = None
                continue
            if pending:
                last = [[n, cell] for n in pending]
                accounts += last
                pending = None
                continue
            if last is None:
                sys.exit(f"pcg_comptes: text without an account: {cell!r}")
            for a in last:
                a[1] += " " + cell
    numbers = [a[0] for a in accounts]
    if len(set(numbers)) != len(numbers):
        sys.exit("pcg_comptes: an account number appears twice")
    for n in numbers:
        if n[0] not in classes:
            sys.exit(f"pcg_comptes: account {n} outside the classes of the list")
        if len(n) > 2 and not any(n[:k] in set(numbers) for k in range(2, len(n))):
            sys.exit(f"pcg_comptes: account {n} has no upper account in the list")
    return classes, accounts


def catala_block(accounts):
    numbers = [a[0] for a in accounts]
    rows = ["; ".join(numbers[i:i + PER_LINE]) for i in range(0, len(numbers), PER_LINE)]
    body = ";\n    ".join(rows)
    return (
        f"{BEGIN} (écrits par scripts/pcg_comptes.py à partir du\n# texte ci-dessus : ne pas modifier à la main), dans l'ordre du texte.\n"
        "champ d'application PlanDeComptes:\n"
        "  définition comptes sous condition texte sous forme Consolidation2026\n"
        "  conséquence égal à [\n"
        f"    {body}\n"
        "  ]\n"
        "```\n"
    )


def ts_module(classes, accounts):
    q = lambda s: "'" + s.replace("\\", "\\\\").replace("'", "\\'") + "'"
    cls = "\n".join(f"  [{c}, {q(label)}]," for c, label in sorted(classes.items()))
    rows = "\n".join(f"  [{q(n)}, {q(label)}]," for n, label in accounts)
    return f"""/**
 * The list of accounts of the PCG (règlement ANC n° 2014-03, article
 * 1121-1), ANC consolidation of 1 January 2026: each number with its label
 * as the text gives it, in the order of the text. Written by
 * `python3 -I scripts/pcg_comptes.py sync` from the article in Catala
 * (normes/.../article_1121_1.catala_fr), whose module Pcg_1121_1 holds the
 * same numbers: do not edit.
 */

/** The classes the list names (CLASSE n : ...). */
export const PCG_CLASSES: ReadonlyMap<number, string> = new Map<number, string>([
{cls}
])

/** Number and label of each account of the list. */
export const PCG_ACCOUNT_LIST: ReadonlyArray<readonly [string, string]> = [
{rows}
]
"""


def wanted():
    source = open(ARTICLE).read()
    classes, accounts = parse(text_of(source))
    block = catala_block(accounts)
    start = source.find(BEGIN)
    if start >= 0:
        end = source.index("```\n", source.index("\n", start + len(BEGIN))) + 4
        article = source[:start] + block + source[end:]
    else:
        tests = source.index("\n### Tests")
        article = source[:tests].rstrip("\n") + "\n\n" + block + source[tests:]
    return article, ts_module(classes, accounts), len(accounts)


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument("cmd", choices=["sync", "check"])
    cmd = a.parse_args().cmd
    article, ts, n = wanted()
    stale = [(p, c) for p, c in [(ARTICLE, article), (TS, ts)] if not os.path.exists(p) or open(p).read() != c]
    if cmd == "sync":
        for p, c in stale:
            open(p, "w").write(c)
        print(f"pcg_comptes: {n} accounts, {len(stale)} files written")
        return
    for p, _ in stale:
        print("error:", os.path.relpath(p, ROOT), "is not what pcg_comptes.py sync writes from the text of article 1121-1")
    print(f"pcg_comptes: {n} accounts read from article 1121-1")
    sys.exit(1 if stale else 0)


if __name__ == "__main__":
    main()
