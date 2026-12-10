#!/usr/bin/env python3
"""Checks the law tree (droit/) against its conventions and against LEGI.

Structure (no database needed):
- every folder of a module is listed in clerk.toml, and every listed folder
  holds a module;
- a module file starts with "> Module Name", Name matching the file name,
  and module names are unique;
- every other .catala_fr file is included ("> Inclusion: f") exactly once,
  by the module of its folder.

Law text (needs the LEGI database, see README.md):
- every "### Version du A au B | LEGIARTI..." or "### Version à compter du A
  | LEGIARTI..." heading names an article version that exists, with these
  dates (LEGI's end date is exclusive; 2999-01-01 means no end);
- every paragraph quoted under it appears word for word in that version.
  Skipped: code blocks, Markdown tables, "[...]" and editorial notes in
  parentheses;
- no later version of the article exists that the tree does not hold: the
  law changed and the rule must be updated.

Usage: python3 -I scripts/check_law.py [--structure-only] [--legi PATH]
"""

import argparse
import os
import re
import sqlite3
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DROIT = os.path.join(ROOT, "droit")
DEFAULT_LEGI = os.path.expanduser("~/legal-data/legi/legi.sqlite")
OPEN_END = "2999-01-01"

HEADING = re.compile(
    r"^###\s+Version\s+(?:du\s+(\d{4}-\d{2}-\d{2})\s+au\s+(\d{4}-\d{2}-\d{2})|à\s+compter\s+du\s+(\d{4}-\d{2}-\d{2}))\s*\|\s*(LEGIARTI\d{12})\s*$"
)


def rel(p):
    return os.path.relpath(p, ROOT)


def norm(s):
    s = s.replace("’", "'").replace(" ", " ").replace(" ", " ")
    return re.sub(r"\s+", " ", s).strip()


def catala_files():
    for d, _, files in os.walk(DROIT):
        for f in sorted(files):
            if f.endswith(".catala_fr"):
                yield os.path.join(d, f)


def check_structure(errors):
    listed = set(re.findall(r'"([^"]+)"', open(os.path.join(ROOT, "clerk.toml")).read().split("include_dirs", 1)[1]))
    modules, included = {}, {}
    files = list(catala_files())
    for f in files:
        first = open(f).readline().strip()
        m = re.match(r"^> Module (\S+)$", first)
        if not m:
            continue
        name = m.group(1)
        if name.lower() != os.path.basename(f)[: -len(".catala_fr")]:
            errors.append(f"{rel(f)}: module {name} must be in {name.lower()}.catala_fr")
        if name in modules:
            errors.append(f"{rel(f)}: module {name} already defined in {rel(modules[name])}")
        modules[name] = f
        if rel(os.path.dirname(f)) not in listed:
            errors.append(f"{rel(f)}: folder missing from clerk.toml include_dirs")
        for inc in re.findall(r"^> Inclusion:\s*(\S+)\s*$", open(f).read(), re.M):
            p = os.path.normpath(os.path.join(os.path.dirname(f), inc))
            if os.path.dirname(p) != os.path.dirname(f):
                errors.append(f"{rel(f)}: includes {inc} from another folder; share code through a module (> Usage de)")
            included.setdefault(p, []).append(f)
    for d in listed:
        if not any(os.path.dirname(f) == os.path.join(ROOT, d) for f in modules.values()):
            errors.append(f"clerk.toml: {d} holds no module")
    for f in files:
        if f in modules.values():
            continue
        by = included.get(f, [])
        if len(by) != 1:
            errors.append(f"{rel(f)}: included {len(by)} times, must be exactly once by the module of its folder")
    for p in included:
        if not os.path.exists(p):
            errors.append(f"{rel(p)}: included but missing")
    return modules


def sections(path):
    """(heading match, quoted paragraphs) for each version heading of a file."""
    text = re.sub(r"```.*?```", "\n\n", open(path).read(), flags=re.S)
    out, cur, paras = [], None, []
    for block in re.split(r"\n\s*\n", text):
        lines = [l for l in block.strip().split("\n") if l.strip()]
        if not lines:
            continue
        if lines[0].startswith("#"):
            if cur:
                out.append((cur, paras))
            cur, paras = None, []
            m = HEADING.match(lines[0].strip())
            if lines[0].startswith("###") and "LEGIARTI" in lines[0] and not m:
                out.append((lines[0], None))
            cur = m
            lines = lines[1:]
            if not lines:
                continue
        if cur is None:
            continue
        p = " ".join(lines)
        if p.startswith("|") or p.startswith("(") or p.strip() == "[...]" or p.startswith(">"):
            continue
        paras.append(p)
    if cur:
        out.append((cur, paras))
    return out


def check_law(db, errors, warnings):
    held = {}  # (code, num) -> latest start date held
    for f in catala_files():
        for m, paras in sections(f):
            if paras is None:
                errors.append(f"{rel(f)}: malformed version heading: {m}")
                continue
            start, end, open_start, art_id = m.groups()
            start = start or open_start
            end = end or OPEN_END
            row = db.execute("SELECT code, num, debut, fin, body FROM art WHERE id=?", (art_id,)).fetchone()
            if not row:
                errors.append(f"{rel(f)}: {art_id} not found in LEGI")
                continue
            code, num, debut, fin, body = row
            where = f"{rel(f)}: {code} {num} {art_id}"
            if (debut, fin) != (start, end):
                errors.append(f"{where}: LEGI says {debut} -> {fin}, the heading says {start} -> {end}")
            nbody = norm(body)
            for p in paras:
                if norm(p) not in nbody:
                    errors.append(f"{where}: not in the text of this version: {p[:90]}...")
            k = (code, num)
            held[k] = max(held.get(k, ""), debut)
    for (code, num), latest in sorted(held.items()):
        for art_id, debut, fin in db.execute("SELECT id, debut, fin FROM art WHERE code=? AND num=? AND debut>? ORDER BY debut", (code, num, latest)):
            errors.append(f"{code} {num}: version {art_id} from {debut} is not held (the law changed: add it to the rule)")
    return held


def main():
    a = argparse.ArgumentParser()
    a.add_argument("--structure-only", action="store_true")
    a.add_argument("--legi", default=os.environ.get("LEGI_DB", DEFAULT_LEGI))
    args = a.parse_args()
    errors, warnings = [], []
    modules = check_structure(errors)
    print(f"structure: {len(modules)} modules")
    if not args.structure_only:
        if not os.path.exists(args.legi):
            sys.exit(f"LEGI database not found at {args.legi} (use --legi or LEGI_DB, or --structure-only)")
        held = check_law(sqlite3.connect(args.legi), errors, warnings)
        print(f"law text: {len(held)} articles checked against LEGI")
    for w in warnings:
        print("warning:", w)
    for e in errors:
        print("error:", e)
    sys.exit(1 if errors else 0)


if __name__ == "__main__":
    main()
