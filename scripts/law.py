#!/usr/bin/env python3
"""Tools for the law tree, all reading the LEGI database of the DILA.

  law.py new CODE NUM [--from DAY]   write an article file, every version
                                     from DAY, at its place in codes/
  law.py where CODE NUM              print that place
  law.py check [--structure-only]    check the tree (see below)
  law.py coverage                    write COVERAGE.md

The tree follows the law. codes/<code>/ mirrors the plan of each code as
LEGI gives it (livre, partie, titre, chapitre, section...): an article file
lives at the place of the latest version it holds. regles/<domain>/<rule>/
holds a Catala module (declarations, version picker, "> Inclusion:" of its
articles) and its tests.

check, structure (no database needed):
- every folder of regles/ holding a module is listed in clerk.toml, and
  every listed folder holds one;
- a module file starts with "> Module Name", Name matching the file name,
  module names are unique;
- every article file of codes/ is included exactly once, by a module.

check, law text (needs LEGI):
- every article file sits at the place LEGI gives its latest version;
- every "### Version du A au B | LEGIARTI..." or "### Version à compter du A
  | LEGIARTI..." heading names an existing version with these dates (LEGI's
  end date is exclusive; 2999-01-01 means no end);
- every paragraph quoted under it appears word for word in that version
  (code blocks, Markdown tables, "[...]" and notes in parentheses skipped);
- no later version of the article exists that the file does not hold.

Run with python3 -I. LEGI database: ~/legal-data/legi/legi.sqlite or LEGI_DB.
"""

import argparse
import datetime
import os
import re
import sqlite3
import sys
import textwrap
import unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CODES = os.path.join(ROOT, "codes")
REGLES = os.path.join(ROOT, "regles")
DEFAULT_LEGI = os.path.expanduser("~/legal-data/legi/legi.sqlite")
OPEN_END = "2999-01-01"

# LEGI code -> (folder, name)
CODE_NAMES = {
    "CGI": ("code_general_des_impots", "Code général des impôts"),
    "CGIAN1": ("code_general_des_impots_annexe_1", "Code général des impôts, annexe I"),
    "CGIAN2": ("code_general_des_impots_annexe_2", "Code général des impôts, annexe II"),
    "CGIAN3": ("code_general_des_impots_annexe_3", "Code général des impôts, annexe III"),
    "CGIAN4": ("code_general_des_impots_annexe_4", "Code général des impôts, annexe IV"),
    "LPF": ("livre_des_procedures_fiscales", "Livre des procédures fiscales"),
    "CCOM": ("code_de_commerce", "Code de commerce"),
    "CIBS": ("code_des_impositions_sur_les_biens_et_services", "Code des impositions sur les biens et services"),
}
FOLDER_CODES = {folder: code for code, (folder, _) in CODE_NAMES.items()}

HEADING = re.compile(
    r"^###\s+Version\s+(?:du\s+(\d{4}-\d{2}-\d{2})\s+au\s+(\d{4}-\d{2}-\d{2})|à\s+compter\s+du\s+(\d{4}-\d{2}-\d{2}))\s*\|\s*(LEGIARTI\d{12})\s*$"
)

# ---------------------------------------------------------------- names

KINDS = ["sous-paragraphe", "sous-section", "paragraphe", "section", "chapitre", "titre", "partie", "livre", "annexe"]
ORDINALS = {
    "premier": 1, "première": 1, "premiere": 1, "ier": 1, "1er": 1, "unique": 1,
    "deuxième": 2, "second": 2, "seconde": 2, "troisième": 3, "quatrième": 4,
    "cinquième": 5, "sixième": 6, "septième": 7, "huitième": 8, "neuvième": 9, "dixième": 10,
}
SUFFIXES = {"bis", "ter", "quater", "quinquies", "sexies", "septies", "octies", "nonies", "decies", "a", "b", "c", "d", "e", "f", "g", "h"}
ROMAN = {"i": 1, "v": 5, "x": 10, "l": 50, "c": 100}


def ascii_slug(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "_", s.lower()).strip("_")


def roman(tok):
    if not re.fullmatch(r"[ivxlc]+", tok):
        return None
    total, prev = 0, 0
    for ch in reversed(tok):
        v = ROMAN[ch]
        total = total - v if v < prev else total + v
        prev = max(prev, v)
    return total


def number(tok):
    tok = tok.lower().strip(".°")
    if tok in ORDINALS:
        return str(ORDINALS[tok])
    if tok.isdigit():
        return tok
    r = roman(tok)
    return str(r) if r else ascii_slug(tok)


def folder_name(segment):
    """'Section VII : Obligations des redevables' -> 'section_7';
    'I : Obligations générales' -> 'i'; 'Première Partie : ...' -> 'partie_1'."""
    label = segment.split(" : ", 1)[0].strip() if " : " in segment else segment.strip()
    words = label.replace(" ", " ").split()
    low = [w.lower() for w in words]
    for i, w in enumerate(low[:2]):
        if w in KINDS and (i == 0 or low[0] in ORDINALS):
            kind = w.replace("-", "_")
            if i == 1:  # "Première Partie"
                return f"{kind}_{ORDINALS[low[0]]}"
            rest = low[1:]
            if not rest or not (rest[0] in ORDINALS or re.fullmatch(r"[0-9]+[a-z]*|[ivxlc]+|[a-z]", rest[0].strip(".°"))):
                return short_slug(label)  # "PARTIE LÉGISLATIVE"
            parts = [number(rest[0])] + [ascii_slug(t) for t in rest[1:3] if t in SUFFIXES]
            return kind + "_" + "_".join(parts)
    # No kind: "I", "B", "C bis", "8-0 quinquies", "3° Prescriptions", "3. Actifs"
    if re.fullmatch(r"[0-9]+(-[0-9]+)?[°.]?|[IVXLC]+|[A-Za-z]", words[0]) and (len(words) == 1 or " : " in segment or words[0][-1] in "°." or low[1] in SUFFIXES or words[1][:1].isupper()):
        return "_".join([ascii_slug(low[0])] + [t for t in low[1:3] if t in SUFFIXES])
    return short_slug(label)


def short_slug(label):
    return "_".join(ascii_slug(label).split("_")[:6])


def article_file(num):
    return f"article_{ascii_slug(num)}.catala_fr"


def place(code, path, num):
    """Folder and file of an article, from its LEGI path."""
    folders = [CODE_NAMES[code][0]] + [folder_name(s) for s in path.split(" > ") if s.strip()]
    return os.path.join(CODES, *folders), article_file(num)


# ---------------------------------------------------------------- helpers

def rel(p):
    return os.path.relpath(p, ROOT)


def norm(s):
    s = s.replace("’", "'").replace(" ", " ").replace(" ", " ")
    return re.sub(r"\s+", " ", s).strip()


def files(top, ext=".catala_fr"):
    out = []
    for d, _, fs in os.walk(top):
        out += [os.path.join(d, f) for f in fs if f.endswith(ext)]
    return sorted(out)


def db_open(path):
    if not os.path.exists(path):
        sys.exit(f"LEGI database not found at {path} (use --legi or LEGI_DB)")
    return sqlite3.connect(path)


def latest(db, code, num, since="0000-00-00"):
    return db.execute(
        "SELECT id, debut, fin, path, body FROM art WHERE code=? AND num=? AND fin>? ORDER BY debut",
        (code, num, since),
    ).fetchall()


# ---------------------------------------------------------------- new, where

def cmd_where(args):
    db = db_open(args.legi)
    code, num = args.code.upper(), " ".join(args.num)
    rows = latest(db, code, num)
    if not rows:
        sys.exit(f"{code} {num} not in LEGI")
    d, f = place(code, rows[-1][3], num)
    print(rel(os.path.join(d, f)))


def cmd_new(args):
    db = db_open(args.legi)
    code, num = args.code.upper(), " ".join(args.num)
    rows = latest(db, code, num, args.since)
    if not rows:
        sys.exit(f"no version of {code} {num} after {args.since}")
    d, f = place(code, rows[-1][3], num)
    out = os.path.join(d, f)
    if os.path.exists(out) and not args.force:
        sys.exit(f"{rel(out)} exists (--force to overwrite)")
    lines = [f"## {CODE_NAMES[code][1]}, article {num}", "", "_" + rows[-1][3].replace(" > ", " ; ") + "_"]
    for art_id, debut, fin, _, body in rows:
        dates = f"à compter du {debut}" if fin == OPEN_END else f"du {debut} au {fin}"
        lines += ["", f"### Version {dates} | {art_id}", ""]
        paras = [p.strip() for p in body.split("\n") if p.strip()]
        lines.append("\n\n".join(textwrap.fill(p, 78, break_long_words=False, break_on_hyphens=False) for p in paras))
    os.makedirs(d, exist_ok=True)
    open(out, "w").write("\n".join(lines) + "\n")
    print(rel(out))


# ---------------------------------------------------------------- check

def modules():
    found = {}
    for f in files(REGLES):
        m = re.match(r"^> Module (\S+)$", open(f).readline().strip())
        if m:
            found[f] = m.group(1)
    return found


def inclusions(module_file):
    d = os.path.dirname(module_file)
    return [os.path.normpath(os.path.join(d, i)) for i in re.findall(r"^> Inclusion:\s*(\S+)\s*$", open(module_file).read(), re.M)]


def check_structure(errors):
    listed = set(re.findall(r'"([^"]+)"', open(os.path.join(ROOT, "clerk.toml")).read().split("include_dirs", 1)[1]))
    mods = modules()
    names = {}
    included = {}
    for f, name in mods.items():
        if name.lower() != os.path.basename(f)[: -len(".catala_fr")]:
            errors.append(f"{rel(f)}: module {name} must be in {name.lower()}.catala_fr")
        if name in names:
            errors.append(f"{rel(f)}: module {name} already defined in {rel(names[name])}")
        names[name] = f
        if rel(os.path.dirname(f)) not in listed:
            errors.append(f"{rel(f)}: folder missing from clerk.toml include_dirs")
        for p in inclusions(f):
            included.setdefault(p, []).append(f)
            if not os.path.exists(p):
                errors.append(f"{rel(f)}: includes {rel(p)}, which does not exist")
    for d in listed:
        if not any(os.path.dirname(f) == os.path.join(ROOT, d) for f in mods):
            errors.append(f"clerk.toml: {d} holds no module")
    for f in files(REGLES):
        if f not in mods and len(included.get(f, [])) != 1:
            errors.append(f"{rel(f)}: included {len(included.get(f, []))} times, must be once")
    for f in files(CODES):
        by = included.get(f, [])
        if len(by) != 1:
            errors.append(f"{rel(f)}: included by {len(by)} modules, must be exactly one")
    return mods, included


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


def held_articles(db, errors):
    """{article file: (code, num, [version rows held])}, checking each version."""
    held = {}
    for f in files(CODES):
        versions = []
        for m, paras in sections(f):
            if paras is None:
                errors.append(f"{rel(f)}: malformed version heading: {m}")
                continue
            start, end, open_start, art_id = m.groups()
            start, end = start or open_start, end or OPEN_END
            row = db.execute("SELECT code, num, debut, fin, path, body FROM art WHERE id=?", (art_id,)).fetchone()
            if not row:
                errors.append(f"{rel(f)}: {art_id} not found in LEGI")
                continue
            code, num, debut, fin, path, body = row
            where = f"{rel(f)}: {art_id}"
            if (debut, fin) != (start, end):
                errors.append(f"{where}: LEGI says {debut} -> {fin}, the heading says {start} -> {end}")
            nbody = norm(body)
            for p in paras:
                if norm(p) not in nbody:
                    errors.append(f"{where}: not in the text of this version: {p[:90]}...")
            versions.append(row)
        if not versions:
            errors.append(f"{rel(f)}: no version heading")
            continue
        if len({(v[0], v[1]) for v in versions}) > 1:
            errors.append(f"{rel(f)}: versions of different articles in one file")
        code, num = versions[0][0], versions[0][1]
        last = max(versions, key=lambda v: v[2])
        d, name = place(code, last[4], num)
        if os.path.join(d, name) != f:
            errors.append(f"{rel(f)}: {code} {num} belongs at {rel(os.path.join(d, name))}")
        for art_id, debut in db.execute("SELECT id, debut FROM art WHERE code=? AND num=? AND debut>? ORDER BY debut", (code, num, last[2])):
            errors.append(f"{rel(f)}: version {art_id} from {debut} is not held (the law changed: add it to the rule)")
        held[f] = (code, num, versions)
    return held


def cmd_check(args):
    errors = []
    mods, _ = check_structure(errors)
    print(f"structure: {len(mods)} modules, {len(files(CODES))} articles")
    if not args.structure_only:
        held = held_articles(db_open(args.legi), errors)
        print(f"law text: {sum(len(v[2]) for v in held.values())} versions of {len(held)} articles checked against LEGI")
    for e in errors:
        print("error:", e)
    sys.exit(1 if errors else 0)


# ---------------------------------------------------------------- coverage

def cmd_coverage(args):
    db = db_open(args.legi)
    errors = []
    mods, included = check_structure(errors)
    held = held_articles(db, errors)
    today = args.date or datetime.date.today().isoformat()
    by_code = {}
    for f, (code, num, versions) in held.items():
        rule = mods[included[f][0]] if included.get(f) else "?"
        by_code.setdefault(code, {})[num] = (f, rule)
    out = [
        "# Coverage",
        "",
        f"Articles in force on {today} or later, per code, in the sections where",
        "the repository holds at least one article. Written by",
        "`python3 -I scripts/law.py coverage`: do not edit.",
    ]
    for code in sorted(by_code):
        rows = db.execute("SELECT num, path FROM art WHERE code=? AND fin>? GROUP BY num ORDER BY MAX(debut)", (code, today)).fetchall()
        section_of = {}
        for num, path in rows:
            section_of[num] = path
        total = len(section_of)
        mine = by_code[code]
        out += ["", f"## {CODE_NAMES[code][1]}", "", f"{len(mine)} of {total} articles in force."]
        sections_held = sorted({section_of[n] for n in mine if n in section_of}, key=lambda sec: [natural(x) for x in place(code, sec, "x")[0].split(os.sep)])
        for sec in sections_held:
            nums = sorted([n for n, p in section_of.items() if p == sec], key=natural)
            out += ["", "### " + sec.replace(" > ", " › "), ""]
            for n in nums:
                if n in mine:
                    f, rule = mine[n]
                    out.append(f"- [x] [{n}]({rel(f)}) ({rule})")
                else:
                    out.append(f"- [ ] {n}")
        stale = [n for n in mine if n not in section_of]
        for n in stale:
            out.append(f"- [x] {n}: no longer in force on {today}")
    open(os.path.join(ROOT, "COVERAGE.md"), "w").write("\n".join(out) + "\n")
    print("COVERAGE.md written")
    for e in errors:
        print("error:", e)
    sys.exit(1 if errors else 0)


def natural(s):
    return [int(t) if t.isdigit() else t for t in re.split(r"(\d+)", s)]


# ---------------------------------------------------------------- main

def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument("--legi", default=os.environ.get("LEGI_DB", DEFAULT_LEGI))
    sub = a.add_subparsers(dest="cmd", required=True)
    n = sub.add_parser("new")
    n.add_argument("code")
    n.add_argument("num", nargs="+")
    n.add_argument("--from", dest="since", default="0000-00-00")
    n.add_argument("--force", action="store_true")
    w = sub.add_parser("where")
    w.add_argument("code")
    w.add_argument("num", nargs="+")
    c = sub.add_parser("check")
    c.add_argument("--structure-only", action="store_true")
    v = sub.add_parser("coverage")
    v.add_argument("--date")
    args = a.parse_args()
    {"new": cmd_new, "where": cmd_where, "check": cmd_check, "coverage": cmd_coverage}[args.cmd](args)


if __name__ == "__main__":
    main()
