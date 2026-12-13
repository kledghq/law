"""The articles Kledg applies, read from its source, against this repository.

    kledg.py matrix   write MATRIX.md: every article Kledg's code cites, where,
                      and whether it is in Catala here, a candidate, or not
                      suited; and the coverage of each text (codes and ANC
                      regulations): articles, cited by Kledg, in Catala
    kledg.py check    fail when MATRIX.md differs from what matrix writes
    kledg.py rules    write COVERAGE.md: every rule module of Kledg's lib/
                      (a file holding legal rates, thresholds, ceilings,
                      day counts or PCG account lists, or computing a tax,
                      a deadline or a form box from a cited text) and
                      whether it calls @kledg/law, is checked against it by
                      a parity test, or is still local
    kledg.py rules-check  fail when COVERAGE.md is not up to date

The status of a rule module can be set by hand in kledg-rules.json:
{"lib/x/y.ts": {"status": "not-suited" | "no-rule", "note": "why"}}:
"not-suited", a rule no text here can hold (a product choice, a value set
outside the texts); "no-rule", a file the scan picks that holds no rule.

Kledg is read from a checkout (KLEDG_REPO, default ../kledg next to this
repository): the .ts and .tsx files under lib/, app/ and components/,
tests left out. A citation is a reference to an article in a comment or a
string: "CGI art. 293 B", "CGI ann. II art. 206", "C. com. art. L. 441-10",
"PCG art. 214-13", "LPF L102 B", a LEGIARTI id. It resolves to the file of
the article here (codes/, normes/), else it is listed as not found.

The status of an article is in kledg-matrix.json, written by hand:
{"<text>|<article>": {"status": "candidate" | "not-suited" | ...,
"kledg": "the Kledg function", "note": "..."}}. An article with a module in
Catala here is "in Catala" whatever that file says.
"""

import json
import os
import re
import sqlite3
import sys
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KLEDG = os.environ.get("KLEDG_REPO", os.path.join(os.path.dirname(ROOT), "kledg"))
STATUS_FILE = os.path.join(ROOT, "kledg-matrix.json")
OUT = os.path.join(ROOT, "MATRIX.md")
LEGI = os.environ.get("LEGI_DB", os.path.expanduser("~/legal-data/legi/legi.sqlite"))
SOURCE_DIRS = ("lib", "app", "components")
STATUSES = {
    "catala": "In Catala",
    "candidate": "Candidate",
    "partial": "Partly computable",
    "not-suited": "Not suited",
    "review": "To review",
}

# Short names Kledg uses, to the text names of the article headings.
CGI = "Code général des impôts"
ANNEXES = {"I": "Code général des impôts, annexe I", "II": "Code général des impôts, annexe II", "III": "Code général des impôts, annexe III", "IV": "Code général des impôts, annexe IV"}
PCG = "PCG (règlement ANC n° 2014-03)"
TEXTS = [
    (r"CIBS|[Cc]ode des impositions sur les biens et services", "Code des impositions sur les biens et services"),
    (r"C\.\s?com\.|[Cc]ode de commerce", "Code de commerce"),
    (r"LPF|[Ll]ivre des procédures fiscales", "Livre des procédures fiscales"),
    (r"CSS|[Cc]ode de la sécurité sociale", "Code de la sécurité sociale"),
    (r"C\.\s?trav\.|[Cc]ode du travail", "Code du travail"),
    (r"C\.\s?civ\.|[Cc]ode civil", "Code civil"),
    (r"CMF|[Cc]ode monétaire et financier", "Code monétaire et financier"),
    (r"CGCT", "Code général des collectivités territoriales"),
]
LATIN = r"(?:bis|ter|quater|quinquies|sexies|septies|octies|nonies|decies|undecies|duodecies|terdecies)"
# Article numbers: "293 B", "235 ter C", "1679 quinquies", "L. 441-10", "L102 B", "A47 A-1", "214-13".
NUM = rf"(?:[LRDA]\.?\s?)?\d+(?:-\d+)*(?:\s{LATIN})?(?:\s[A-Z]{{1,2}}(?:\s{LATIN})?)?(?:-\d+)?"
ART = r"(?:,?\s(?:art\.|article)\s?|\s)"


def norm(num):
    """'L. 441-10' -> 'L441-10', '293  B' -> '293 B'."""
    num = re.sub(r"^([LRDA])\.?\s?(?=\d)", r"\1", num.strip())
    return re.sub(r"\s+", " ", num)


def index():
    """{(text, article): path} and {LEGIARTI id: (text, article)} of every article file here."""
    by_num, by_id = {}, {}
    FILES.clear()
    for top in ("codes", "normes"):
        for d, _, fs in os.walk(os.path.join(ROOT, top)):
            for f in fs:
                if not f.endswith(".md") or f == "README.md":
                    continue
                p = os.path.join(d, f)
                with open(p, encoding="utf-8") as h:
                    head = h.read(4000)
                m = re.match(r"## (.+), article ([^:\n]+?)(?:\s:\s.*)?\n", head)
                if not m:
                    continue
                key = (m.group(1), norm(m.group(2)))
                FILES[text_of(os.path.relpath(p, ROOT))] += 1
                catala = p[:-3] + ".catala_fr"
                by_num[key] = os.path.relpath(catala if os.path.exists(catala) else p, ROOT)
                for i in re.findall(r"LEGIARTI\d{12}", head):
                    by_id.setdefault(i, key)
    # Articles already in Catala (the .md is replaced by the .catala_fr), codes and ANC regulations.
    for d, _, fs in (w for top in ("codes", "normes") for w in os.walk(os.path.join(ROOT, top))):
        for f in fs:
            if f.endswith(".catala_fr"):
                p = os.path.join(d, f)
                with open(p, encoding="utf-8") as h:
                    head = h.read(4000)
                m = re.search(r"## (.+), article ([^:\n]+?)(?:\s:\s.*)?\n", head)
                if m:
                    FILES[text_of(os.path.relpath(p, ROOT))] += 1
                    by_num[(m.group(1), norm(m.group(2)))] = os.path.relpath(p, ROOT)
                for i in re.findall(r"LEGIARTI\d{12}", head):
                    if m:
                        by_id.setdefault(i, (m.group(1), norm(m.group(2))))
    return by_num, by_id


FILES = defaultdict(int)


def resolve(text, num, by_num):
    """The key of the article cited, trying shorter numbers ('219 I' is article 219, paragraph I)."""
    num = norm(num)
    # "283-1 du CGI" is article 283, 1 (CGI numbers have no hyphen, coded articles do: L441-10).
    tries = [num] + ([num.split("-")[0]] if re.match(r"^\d+-\d+$", num) and text != PCG and not text.startswith("Règlement") else [])
    for t in tries:
        parts = t.split(" ")
        while parts:
            key = (text, " ".join(parts))
            if key in by_num:
                return key
            parts.pop()
    return None


def citations(src, by_num, by_id):
    """[(key or None, raw)] of one source file."""
    out = []
    for m in re.finditer(rf"CGI,?\s(?:ann\.|annexe)\s(I{{1,3}}|IV),?\s(?:art\.|article)\s?({NUM})", src):
        out.append((resolve(ANNEXES[m.group(1)], m.group(2), by_num), m.group(0)))
    for m in re.finditer(rf"CGI(?!,?\s(?:ann\.|annexe)){ART}({NUM})", src):
        out.append((resolve(CGI, m.group(1), by_num), m.group(0)))
    for m in re.finditer(rf"(?:article|art\.)\s({NUM})\sdu\s(?:CGI|code général des impôts)", src):
        out.append((resolve(CGI, m.group(1), by_num), m.group(0)))
    for pattern, text in TEXTS:
        for m in re.finditer(rf"(?:{pattern}){ART}({NUM})", src):
            out.append((resolve(text, m.group(1), by_num), m.group(0)))
    for m in re.finditer(r"PCG,?\s(?:art\.|article)?\s?(\d{3}-\d+(?:-\d+)?)", src):
        out.append((resolve(PCG, m.group(1), by_num), m.group(0)))
    for m in re.finditer(r"LEGIARTI\d{12}", src):
        i = m.group(0)
        key = by_id.get(i)
        if key is None and i in LEGI_IDS:
            title, num, _ = LEGI_IDS[i]
            key = resolve(title, num, by_num)
        out.append((key, i))
    return out


LEGI_IDS = {}


def load_legi(ids):
    """{LEGIARTI id: (code title, article, state)} from the LEGI database, for the ids Kledg links to."""
    if not os.path.exists(LEGI) or not ids:
        return
    db = sqlite3.connect(LEGI)
    q = "SELECT a.id, c.title, a.num, a.etat FROM art a JOIN code c ON c.alias = a.code WHERE a.id IN (%s)" % ",".join("?" * len(ids))
    for i, title, num, etat in db.execute(q, sorted(ids)):
        LEGI_IDS[i] = (title, num, etat)


def kledg_files():
    for top in SOURCE_DIRS:
        for d, dirs, fs in os.walk(os.path.join(KLEDG, top)):
            dirs[:] = [x for x in dirs if x not in ("__tests__", "node_modules")]
            for f in fs:
                if f.endswith((".ts", ".tsx")) and not re.search(r"\.(test|spec)\.tsx?$", f):
                    yield os.path.join(d, f)


def scan():
    by_num, by_id = index()
    cited, unresolved = defaultdict(set), defaultdict(set)
    sources = {}
    for p in kledg_files():
        with open(p, encoding="utf-8") as h:
            sources[os.path.relpath(p, KLEDG)] = h.read()
    load_legi({i for src in sources.values() for i in re.findall(r"LEGIARTI\d{12}", src)})
    for rel, src in sorted(sources.items()):
        for key, raw in citations(src, by_num, by_id):
            (cited[key] if key else unresolved[re.sub(r"\s+", " ", raw)]).add(rel)
            if raw in LEGI_IDS and LEGI_IDS[raw][2] in ("MODIFIE", "ABROGE"):
                PAST_VERSIONS[raw].add(rel)
    return by_num, cited, unresolved


PAST_VERSIONS = defaultdict(set)


def text_of(path):
    """The text an article file belongs to: the code, or the ANC regulation."""
    parts = path.split("/")
    return "/".join(parts[:3]) if parts[0] == "normes" else "/".join(parts[:2])


def readme_title(folder):
    path = os.path.join(ROOT, folder, "README.md")
    if not os.path.exists(path):  # textes non codifiés: no README of its own
        return os.path.basename(folder).replace("_", " ").capitalize()
    with open(path, encoding="utf-8") as h:
        return h.readline().lstrip("# ").strip()


def matrix():
    by_num, cited, unresolved = scan()
    try:
        with open(STATUS_FILE, encoding="utf-8") as h:
            status = json.load(h)
    except FileNotFoundError:
        status = {}

    def state(key):
        if by_num[key].endswith(".catala_fr"):
            return "catala"
        return status.get(f"{key[0]}|{key[1]}", {}).get("status", "review")

    lines = [
        "# Kledg and this repository",
        "",
        "The articles Kledg's code cites, and where each stands here. Written by",
        "`python3 -I scripts/kledg.py matrix` from a Kledg checkout and",
        "`kledg-matrix.json`: do not edit.",
        "",
        "- **In Catala**: written here, Kledg can take it from `@kledg/law`.",
        "- **Candidate**: a rule that computes (a threshold, a rate, a date, an amount, a yes or no from facts): it can be written in Catala.",
        "- **Partly computable**: some of it computes, the rest asks for a judgment or a document.",
        "- **Not suited**: a definition, a procedure or a form, nothing to compute.",
        "- **To review**: not classified yet.",
        "",
        "## Coverage by text",
        "",
        "Articles: files of the text held here. The other columns count the articles Kledg cites.",
        "",
        "| Text | Articles | Cited by Kledg | In Catala | Candidates | Partly computable |",
        "|---|---:|---:|---:|---:|---:|",
    ]
    totals = defaultdict(lambda: [0, 0, 0, 0, 0])
    for folder, n in FILES.items():
        totals[folder][0] = n
    for key, path in by_num.items():
        t = totals[text_of(path)]
        s = state(key)
        if s == "catala":
            t[2] += 1
        if key in cited:
            t[1] += 1
            t[3] += s == "candidate"
            t[4] += s == "partial"
    for folder in sorted(totals, key=lambda f: (-totals[f][1], f)):
        n, c, d, k, q = totals[folder]
        if c or d or folder.startswith("normes/"):
            lines.append(f"| [{readme_title(folder)}]({folder}{'/README.md' if os.path.exists(os.path.join(ROOT, folder, 'README.md')) else ''}) | {n} | {c} | {d} | {k} | {q} |")
    rest = sum(1 for f in totals if not totals[f][1] and not totals[f][2] and not f.startswith("normes/"))
    lines += ["", f"Every ANC regulation held here is listed; {rest} other codes hold articles Kledg", "does not cite.", ""]

    counts = defaultdict(int)
    for key in cited:
        counts[state(key)] += 1
    lines += ["## By status", "", "| Status | Articles |", "|---|---:|"]
    lines += [f"| {STATUSES[s]} | {counts[s]} |" for s in STATUSES if counts[s]]
    lines += [""]

    lines += ["## Articles", "", "| Text | Article | Status | Kledg function | Cited in | Note |", "|---|---|---|---|---|---|"]
    for key in sorted(cited, key=lambda k: (text_of(by_num[k]), natural(k[1]))):
        s = state(key)
        info = status.get(f"{key[0]}|{key[1]}", {})
        files = sorted(cited[key])
        where = ", ".join(f"`{f}`" for f in files[:3]) + (f" and {len(files) - 3} more" if len(files) > 3 else "")
        lines.append(f"| {short(key[0])} | [{key[1]}]({by_num[key]}) | {STATUSES[s]} | {info.get('kledg', '')} | {where} | {info.get('note', '')} |")
    def where(files):
        return ", ".join(f"`{f}`" for f in sorted(files)[:3]) + (f" and {len(files) - 3} more" if len(files) > 3 else "")

    old_pcg = {r: f for r, f in unresolved.items() if re.match(r"PCG,? art\. 9\d\d-", r)}
    if old_pcg:
        lines += ["", "## PCG articles cited with their number before 2025", "",
                  "In the PCG in force (ANC consolidation of 1 January 2026), the articles on the",
                  "chart of accounts and the functioning of the accounts are numbered 1011-1 and",
                  "after (book IV, titles X to XII): 931-1 to 947-xx no longer exist. Kledg cites",
                  "the former numbers here.", ""]
        lines += [f"- `{r}`: {where(f)}" for r, f in sorted(old_pcg.items())]
    if PAST_VERSIONS:
        lines += ["", "## Links to a version no longer in force", "",
                  "LEGIARTI ids Kledg links to that LEGI gives as modified or repealed (versions",
                  "in force later, or until a later date, are not listed): unless the rule is",
                  "about that past period, the link should go to the version in force.", ""]
        for i in sorted(PAST_VERSIONS):
            title, num, etat = LEGI_IDS[i]
            lines.append(f"- `{i}` ({short(title)} art. {num}, {etat.lower()}): {where(PAST_VERSIONS[i])}")
    rest = {r: f for r, f in unresolved.items() if r not in old_pcg}
    if rest:
        lines += ["", "## Citations not found here", "", "Citations Kledg makes that match no article file: an article cited without its", "full number, a repealed article, or a text not held here.", ""]
        for raw in sorted(rest):
            note = f" (LEGI: {short(LEGI_IDS[raw][0])} art. {LEGI_IDS[raw][1]})" if raw in LEGI_IDS else ""
            lines.append(f"- `{raw}`{note}: {where(rest[raw])}")
    return "\n".join(lines) + "\n"


RULES_FILE = os.path.join(ROOT, "kledg-rules.json")
COVERAGE = os.path.join(ROOT, "COVERAGE.md")
# Names of constants that hold a legal value: a rate, a threshold, a ceiling, a day count, a scale.
RULE_NAME = re.compile(r"(RATE|_BP\b|BP_|THRESHOLD|CEILING|CAP\b|_CAP_|MINIMUM|MAXIMUM|PERCENT|_DAYS?\b|DAYS_|MONTHS?\b|PLAFOND|SEUIL|SMIC|PASS\b|PASS_|LIMIT|ABATEMENT|ALLOWANCE|SCALE|BRACKET|TARIFF|DEADLINE|COEFFICIENT|_CENTS\b|FRANCHISE|DECOTE|QUOTA|SHARE)")
# Names that hold a legal value whatever the file: a weaker name (a day count, a limit) counts only in a file that cites a text.
LEGAL_NAME = re.compile(r"(RATE|_BP\b|BP_|THRESHOLD|CEILING|PLAFOND|SEUIL|SMIC|PASS\b|PASS_|ABATEMENT|ALLOWANCE|SCALE|BRACKET|TARIFF|COEFFICIENT|FRANCHISE|DECOTE|QUOTE_PART|MINIMUM_BASE)")
CONST = re.compile(r"^(?:export\s+)?const\s+([A-Z][A-Z0-9_]{2,})\b[^=\n]*=\s*(.*)$", re.M)
# Arithmetic on amounts or dates in a file that cites a text: a computed rule.
COMPUTES = re.compile(r"(Cents\s*[*/]|[*/]\s*\w*(?:Bp|Rate|Percent)\b|Math\.(?:round|floor|ceil)\(|addDays|addMonths|addYears|roundEuros|roundToEuro|prorat)")
NUMERIC = re.compile(r"(?<![\w.])\d[\d_]*(?:\.\d+)?(?![\w])")
RULE_STATUSES = {
    "law": "Calls @kledg/law",
    "parity": "Parity-tested (reaches the browser)",
    "not-suited": "Not suited",
    "no-rule": "No rule",
    "parity-server": "Local, parity-tested (server code: should call @kledg/law)",
    "local": "Local",
}
NOT_COVERED = ("local", "parity-server")


def test_imports():
    """Test files of Kledg that import @kledg/law, and the Kledg modules they import."""
    checked = set()
    for top in SOURCE_DIRS:
        for d, _, fs in os.walk(os.path.join(KLEDG, top)):
            if "node_modules" in d:
                continue
            for f in fs:
                if not re.search(r"\.(test|spec)\.tsx?$", f):
                    continue
                with open(os.path.join(d, f), encoding="utf-8") as h:
                    src = h.read()
                if "@kledg/law" not in src:
                    continue
                for m in re.finditer(r"from\s+'([^']+)'", src):
                    target = m.group(1)
                    if target.startswith("@/"):
                        base = target[2:]
                    elif target.startswith("."):
                        base = os.path.relpath(os.path.normpath(os.path.join(d, target)), KLEDG)
                    else:
                        continue
                    checked.add(re.sub(r"\.(tsx?|js)$", "", base))
    return checked


def resolve_import(target, here):
    """The Kledg file an import points to, without extension, or None for a package."""
    if target.startswith("@/"):
        base = target[2:]
    elif target.startswith("."):
        base = os.path.relpath(os.path.normpath(os.path.join(os.path.dirname(here), target)), KLEDG)
    else:
        return None
    for ext in (".ts", ".tsx", "/index.ts", "/index.tsx"):
        if os.path.exists(os.path.join(KLEDG, base + ext)):
            return base + ext
    return None


def client_modules():
    """Kledg files that end up in the browser: "use client" files and everything they import, transitively."""
    imports, roots = {}, []
    for p in kledg_files():
        rel = os.path.relpath(p, KLEDG)
        with open(p, encoding="utf-8") as h:
            src = h.read()
        imports[rel] = [r for t in re.findall(r"(?:from|import)\s+'([^']+)'", src) if not re.search(r"^import\s+type\b", t) for r in [resolve_import(t, p)] if r]
        if re.match(r"\s*['\"]use client['\"]", src):
            roots.append(rel)
    # Type-only imports do not reach the bundle.
    for p in kledg_files():
        rel = os.path.relpath(p, KLEDG)
        with open(p, encoding="utf-8") as h:
            src = h.read()
        typed = {resolve_import(t, p) for t in re.findall(r"import\s+type\s+[^;]*?from\s+'([^']+)'", src)}
        imports[rel] = [r for r in imports[rel] if r not in typed]
    seen, todo = set(), list(roots)
    while todo:
        f = todo.pop()
        if f in seen:
            continue
        seen.add(f)
        todo.extend(imports.get(f, []))
    return seen


def rule_modules():
    by_num, by_id = index()
    checked = test_imports()
    client = client_modules()
    with open(RULES_FILE, encoding="utf-8") as h:
        manual = json.load(h)
    rows = []
    for p in kledg_files():
        rel = os.path.relpath(p, KLEDG)
        if not rel.startswith("lib/"):
            continue
        with open(p, encoding="utf-8") as h:
            src = h.read()
        cites = any(True for _ in citations(src, by_num, by_id))
        consts = [n for n, v in CONST.findall(src) if NUMERIC.search(v) and (LEGAL_NAME.search(n) or (cites and RULE_NAME.search(n)))]
        computes = bool(cites and COMPUTES.search(src))
        if not consts and not computes:
            continue
        calls = re.search(r"from\s+'@kledg/law(?:/[^']*)?'", src) is not None
        if rel in manual:
            status = manual[rel]["status"]
        elif calls:
            status = "law"
        elif re.sub(r"\.tsx?$", "", rel) in checked:
            # A parity test stands in for a call only where the call cannot be made: in code that reaches the browser.
            status = "parity" if rel in client else "parity-server"
        else:
            status = "local"
        rows.append((rel, status, consts, manual.get(rel, {}).get("note", "")))
    return sorted(rows, key=lambda r: natural(r[0]))


def coverage():
    rows = rule_modules()
    counts = defaultdict(int)
    for _, status, _, _ in rows:
        counts[status] += 1
    total = len(rows)
    done = total - sum(counts[k] for k in NOT_COVERED)
    leftover = sum(len(c) for _, st, c, _ in rows if st == "law")
    out = ["# Coverage of Kledg's rules by @kledg/law", ""]
    out += [
        "Written by `python3 -I scripts/kledg.py rules` from Kledg's `lib/` (tests left",
        "out). A rule module is a file that holds a constant named like a legal value",
        "(rate, threshold, ceiling, day count, scale) with a number in it, or that cites",
        "a text and computes on amounts or dates. Its status: it imports `@kledg/law`;",
        "a test compares it with `@kledg/law` (allowed for modules a client component",
        "imports); it is set by hand in `kledg-rules.json` (not suited, no rule); or it",
        "is local. A parity test counts only for a module that reaches the browser (a",
        "\"use client\" file imports it, directly or not), where `@kledg/law` must not",
        "go; elsewhere the module should call `@kledg/law` and counts as local. The goal",
        "is no local module. A module that imports `@kledg/law` may still hold local",
        "constants: they are listed under it, and counted below.",
        "",
        f"**{done} of {total} rule modules covered ({(100 * done // total) if total else 100} %).** "
        f"{leftover} constants named like legal values remain in modules that call `@kledg/law`.",
        "",
        "| Status | Modules |",
        "|---|---|",
    ]
    out += [f"| {RULE_STATUSES[k]} | {counts[k]} |" for k in RULE_STATUSES if counts[k]]
    for key in ("local", "parity-server", "law", "parity", "not-suited", "no-rule"):
        part = [r for r in rows if r[1] == key]
        if not part:
            continue
        out += ["", f"## {RULE_STATUSES[key]}", ""]
        for rel, _, consts, note in part:
            line = f"- `{rel}`"
            if consts:
                line += ": " + ", ".join(f"`{c}`" for c in consts[:12]) + (f" and {len(consts) - 12} more" if len(consts) > 12 else "")
            if note:
                line += f" ({note})"
            out.append(line)
    return "\n".join(out) + "\n"


def short(text):
    return {CGI: "CGI", PCG: "PCG", "Livre des procédures fiscales": "LPF", "Code des impositions sur les biens et services": "CIBS"}.get(text, text.replace("Code général des impôts, annexe", "CGI ann."))


def natural(s):
    return [int(x) if x.isdigit() else x for x in re.split(r"(\d+)", s)]


def main():
    cmd = sys.argv[1] if len(sys.argv) > 1 else ""
    if not os.path.isdir(os.path.join(KLEDG, "lib")):
        sys.exit(f"{KLEDG} is not a Kledg checkout (KLEDG_REPO)")
    if cmd == "matrix":
        with open(OUT, "w", encoding="utf-8") as h:
            h.write(matrix())
        print(f"MATRIX.md written from {KLEDG}")
    elif cmd == "check":
        with open(OUT, encoding="utf-8") as h:
            if h.read() != matrix():
                sys.exit("MATRIX.md is not up to date: python3 -I scripts/kledg.py matrix")
        print("MATRIX.md up to date")
    elif cmd == "rules":
        with open(COVERAGE, "w", encoding="utf-8") as h:
            h.write(coverage())
        print(f"COVERAGE.md written from {KLEDG}")
    elif cmd == "rules-check":
        with open(COVERAGE, encoding="utf-8") as h:
            if h.read() != coverage():
                sys.exit("COVERAGE.md is not up to date: python3 -I scripts/kledg.py rules")
        print("COVERAGE.md up to date")
    else:
        sys.exit(__doc__)


if __name__ == "__main__":
    main()
