#!/usr/bin/env python3
"""Prints the sections of an article, every version, ready to paste into a
.catala_fr file: the "## Code, article NUM" heading, then one "### Version
... | LEGIARTI..." heading per version with its text wrapped at 78
columns. Write the code of each version under its text.

Usage:
  python3 -I scripts/new_article.py CODE NUM [--from YYYY-MM-DD]
  python3 -I scripts/new_article.py CGI "293 B" --from 2025-03-01 > droit/.../cgi_293_b.catala_fr

CODE is one of CGI, CGIAN1-4, LPF, CCOM (Code de commerce), CIBS. --from
skips versions that ended before that day.
"""

import argparse
import os
import sqlite3
import sys
import textwrap

DEFAULT_LEGI = os.path.expanduser("~/legal-data/legi/legi.sqlite")
OPEN_END = "2999-01-01"
NAMES = {
    "CGI": "Code général des impôts",
    "CGIAN1": "Code général des impôts, annexe I",
    "CGIAN2": "Code général des impôts, annexe II",
    "CGIAN3": "Code général des impôts, annexe III",
    "CGIAN4": "Code général des impôts, annexe IV",
    "LPF": "Livre des procédures fiscales",
    "CCOM": "Code de commerce",
    "CIBS": "Code des impositions sur les biens et services",
}


def main():
    a = argparse.ArgumentParser()
    a.add_argument("code")
    a.add_argument("num", nargs="+")
    a.add_argument("--from", dest="since", default="0000-00-00")
    a.add_argument("--legi", default=os.environ.get("LEGI_DB", DEFAULT_LEGI))
    args = a.parse_args()
    code = args.code.upper()
    num = " ".join(args.num)
    db = sqlite3.connect(args.legi)
    rows = db.execute(
        "SELECT id, debut, fin, body FROM art WHERE code=? AND num=? AND fin>? ORDER BY debut",
        (code, num, args.since),
    ).fetchall()
    if not rows:
        sys.exit(f"no version of {code} {num} after {args.since}")
    print(f"## {NAMES.get(code, code)}, article {num}")
    for art_id, debut, fin, body in rows:
        dates = f"à compter du {debut}" if fin == OPEN_END else f"du {debut} au {fin}"
        print(f"\n### Version {dates} | {art_id}\n")
        paras = [p.strip() for p in body.split("\n") if p.strip()]
        print("\n\n".join(textwrap.fill(p, 78, break_long_words=False, break_on_hyphens=False) for p in paras))
    print()


if __name__ == "__main__":
    main()
