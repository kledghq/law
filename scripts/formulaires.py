#!/usr/bin/env python3
"""Tax forms (formulaires) of the DGFiP, laid out like the codes: one folder
per form and year (millésime), one file per part of the form (a cadre, or a
section of the notice that applies to the whole form). Each file holds the
lines printed on the form for that part, then the text of its notice.

The PDF files come from impots.gouv.fr (URLs below) and live in
$IMPOTS_DIR/pdf (default ~/legal-data/impots); scripts/anc_lines.sh turns
them into lines of text with their position (IMPOTS_DIR as ANC_DIR):

    ANC_DIR=~/legal-data/impots scripts/anc_lines.sh

  formulaires.py sync       write formulaires/ from the PDF lines
  formulaires.py check      check formulaires/ is what sync writes, and that
                            every part in Catala quotes its text
  formulaires.py implement formulaires/.../article_cadre_b.md
                            turn a part into a part in Catala (Ca3_2026_cadre_b)

A part in Catala (article_<part>.catala_fr) replaces its .md, as for the
codes and the ANC regulations: law.py links writes its link in modules/.
"""

import argparse
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import normes  # noqa: E402  (blocks, wrap, right_margin, Line, unquoted)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FORMS = os.path.join(ROOT, "formulaires")
IMPOTS_DIR = os.environ.get("IMPOTS_DIR", os.path.expanduser("~/legal-data/impots"))

SOURCES = [
    {
        "dir": "dgfip/3310_ca3_sd/2026",
        "module": "Ca3_2026",
        "name": "3310-CA3-SD",
        "title": "Taxe sur la valeur ajoutée et taxes assimilées, régime du réel normal et mini réel",
        "year": 2026,
        "cerfa": "10963*31",
        # Day the PDF files were taken from impots.gouv.fr (CRPA art. L322-1: source and date named).
        "retrieved": "2026-12-12",
        "notice_no": "50449#29",
        "form": "3310-ca3-sd_5377",
        "form_url": "https://www.impots.gouv.fr/sites/default/files/formulaires/3310-ca3-sd/2026/3310-ca3-sd_5377.pdf",
        "notice": "3310-ca3-sd_5426",
        "notice_url": "https://www.impots.gouv.fr/sites/default/files/formulaires/3310-ca3-sd/2026/3310-ca3-sd_5426.pdf",
        # Each part: the first line of its text and the first line after it, on the form and in the notice.
        "parts": [
            {"num": "arrondis", "label": "arrondis", "title": "Les arrondis fiscaux",
             "notice": ("LES ARRONDIS FISCAUX", "II. CADRE RÉSERVÉ À LA CORRESPONDANCE")},
            {"num": "cadre_a", "label": "cadre A", "title": "Montant des opérations réalisées",
             "form": ("MONTANT DES OPÉRATIONS RÉALISÉES", "DÉCOMPTE DE LA TVA À PAYER"),
             "notice": ("CADRE A : MONTANT DES OPÉRATIONS RÉALISÉES", "CADRE B : DÉCOMPTE DE LA TVA À PAYER")},
            {"num": "cadre_b", "label": "cadre B", "title": "Décompte de la TVA à payer",
             "form": ("DÉCOMPTE DE LA TVA À PAYER", None),
             "notice": ("CADRE B : DÉCOMPTE DE LA TVA À PAYER", "VI. ANNEXE N° 3310 A À LA DÉCLARATION N°3310-CA3")},
        ],
    },
]

FILL = re.compile(r"^[….·\s]*$")
PAGE_NUMBER = re.compile(r"^\d+/\d+$")


def read_lines(name):
    path = os.path.join(IMPOTS_DIR, "lines", name + ".tsv")
    if not os.path.exists(path):
        sys.exit(f"{path} missing: put the PDF in {IMPOTS_DIR}/pdf and run ANC_DIR={IMPOTS_DIR} scripts/anc_lines.sh")
    out = []
    for raw in open(path, encoding="utf-8"):
        f = raw.rstrip("\n").split("\t", 8)
        page, cls, bold, size, x0, top, x1, bottom, text = f
        text = re.sub(r"[  ]", " ", text).strip()
        out.append(normes.Line(int(page), cls, bold == "1", float(size), float(x0), float(top), float(x1), float(bottom), text))
    return out


def between(lines, start, end, what):
    """The lines from the one that reads `start` to the one before `end` (the end of the file when None)."""
    texts = [ln.text for ln in lines]
    if texts.count(start) != 1:
        sys.exit(f"{what}: {start!r} found {texts.count(start)} times")
    i = texts.index(start)
    j = len(lines)
    if end is not None:
        if texts.count(end) != 1:
            sys.exit(f"{what}: {end!r} found {texts.count(end)} times")
        j = texts.index(end)
    if j <= i:
        sys.exit(f"{what}: {end!r} comes before {start!r}")
    return lines[i:j]


def form_rows(lines):
    """The form as printed: one row per line of the page (cells left to right,
    " | " between them), without the dotted fields to fill."""
    rows = []
    for ln in sorted(lines, key=lambda ln: (ln.page, ln.top, ln.x0)):
        if FILL.match(ln.text):
            continue
        if rows and rows[-1][0].page == ln.page and abs(rows[-1][0].top - ln.top) < 3:
            rows[-1].append(ln)
        else:
            rows.append([ln])
    out = []
    for r in rows:
        cells = []
        for ln in sorted(r, key=lambda ln: ln.x0):
            # A line number set apart from its label ("08", "Taux normal 20 %") belongs with it.
            if cells and re.fullmatch(r"[0-9A-Z]{1,3}", cells[-1][1]) and ln.x0 - cells[-1][0] < 40:
                cells[-1] = (cells[-1][0], cells[-1][1] + " " + ln.text)
            else:
                cells.append((ln.x1, ln.text))
        out.append(" | ".join(c for _, c in cells))
    return "\n\n".join(out)


def notice_text(lines, right):
    """The notice: its titles (bold in the PDF) in bold, then its paragraphs."""
    out, run = [], []
    lines = [ln for ln in lines if not PAGE_NUMBER.match(ln.text)]
    for ln in lines + [None]:
        if ln is not None and not ln.bold:
            run.append(ln)
            continue
        if run:
            out.append(normes.wrap(normes.blocks(run, right)))
            run = []
        if ln is not None:
            out.append(f"**{ln.text}**")
    return "\n\n".join(out)


def pages(lines):
    ps = sorted({ln.page for ln in lines})
    return f"page {ps[0]}" if len(ps) == 1 else f"pages {ps[0]} à {ps[-1]}"


def plan():
    """{path: text} of every file sync writes, and {.catala_fr path: text it must quote}."""
    out, quotes = {}, {}
    top = ["# Formulaires", "", "Tax forms of the DGFiP, one folder per form and millésime, one file per",
           "part (cadre). Written by `python3 -I scripts/formulaires.py sync`: do not edit.", ""]
    for src in SOURCES:
        form = read_lines(src["form"])
        notice = read_lines(src["notice"])
        right = normes.right_margin(notice)
        d = os.path.join(FORMS, src["dir"])
        listing = [f"# Formulaire n° {src['name']}, millésime {src['year']}", "", src["title"] + ".", "",
                   f"- [Formulaire (cerfa n° {src['cerfa']})]({src['form_url']})",
                   f"- [Notice (n° {src['notice_no']})]({src['notice_url']})", ""]
        for part in src["parts"]:
            sections, where = [], []
            if "form" in part:
                fl = between(form, *part["form"], f"{src['form']} {part['num']}")
                sections.append(("Formulaire", form_rows(fl)))
                where.append(f"{src['form']}.pdf, {pages(fl)}")
            nl = between(notice, *part["notice"], f"{src['notice']} {part['num']}")
            sections.append(("Notice", notice_text(nl, right)))
            where.append(f"{src['notice']}.pdf, {pages(nl)}")
            base = os.path.join(d, f"article_{part['num']}")
            head = [f"## Formulaire n° {src['name']} {src['year']}, {part['label']} : {part['title']}", "",
                    f"_Cerfa n° {src['cerfa']}, notice n° {src['notice_no']}, impots.gouv.fr, retrieved {src['retrieved']}: {'; '.join(where)}._", ""]
            body = "\n\n".join(f"### {name}\n\n{text}" for name, text in sections)
            if os.path.exists(base + ".catala_fr"):
                # The source line (form, notice, date) and the text of each section.
                quotes[base + ".catala_fr"] = "\n\n".join([head[2]] + [text for _, text in sections])
                m = re.match(r"^> Module (\S+)", open(base + ".catala_fr").readline())
                listing.append(f"- [{part['title']}](article_{part['num']}.catala_fr): in Catala, module {m.group(1) if m else '?'}")
            else:
                out[base + ".md"] = "\n".join(head) + "\n" + body + "\n"
                listing.append(f"- [{part['title']}](article_{part['num']}.md)")
        out[os.path.join(d, "README.md")] = "\n".join(listing) + "\n"
        top.append(f"- [Formulaire n° {src['name']}, millésime {src['year']}]({src['dir']}/README.md)")
    out[os.path.join(FORMS, "README.md")] = "\n".join(top) + "\n"
    return out, quotes


def existing():
    out = []
    for d, _, fs in os.walk(FORMS):
        out += [os.path.join(d, f) for f in fs if f.endswith(".md")]
    return out


def cmd_sync(args):
    want, _ = plan()
    n = 0
    for p, text in want.items():
        if not os.path.exists(p) or open(p, encoding="utf-8").read() != text:
            os.makedirs(os.path.dirname(p), exist_ok=True)
            with open(p, "w", encoding="utf-8") as h:
                h.write(text)
            n += 1
    gone = [p for p in existing() if p not in want]
    for p in gone:
        os.remove(p)
    print(f"{n} files written, {len(gone)} removed")


def cmd_check(args):
    want, quotes = plan()
    bad = [p for p, t in want.items() if not os.path.exists(p) or open(p, encoding="utf-8").read() != t]
    bad += [p for p in existing() if p not in want]
    for p in bad[:20]:
        print("error:", os.path.relpath(p, ROOT), "is not what sync writes")
    for p, body in sorted(quotes.items()):
        for para in normes.unquoted(p, body):
            bad.append(p)
            print("error:", os.path.relpath(p, ROOT), "does not quote:", para[:80])
    print(f"formulaires: {len(want)} files compared with the PDF lines; {len(quotes)} parts in Catala quote their text")
    if bad:
        sys.exit(1)


def cmd_implement(args):
    """Turns a part of a form into a part in Catala: its text, a module
    heading, empty declarations and a Tests section to fill in."""
    md = os.path.abspath(args.part)
    if not (md.startswith(FORMS + os.sep) and os.path.basename(md).startswith("article_") and md.endswith(".md")):
        sys.exit("give the article_<part>.md of a form under formulaires/")
    out = md[:-3] + ".catala_fr"
    if os.path.exists(out):
        sys.exit(f"{os.path.relpath(out, ROOT)} exists")
    rel = os.path.relpath(os.path.dirname(md), FORMS)
    src = next((s for s in SOURCES if s["dir"] == rel), None)
    if src is None:
        sys.exit(f"{rel} is no form of SOURCES")
    num = os.path.basename(md)[len("article_"):-3]
    text = open(md).read().rstrip()
    head, _, rest = text.partition("\n### ")
    body = f"""> Module {src['module']}_{num}

{head.rstrip()}

**What this part computes.** (Say what the scopes give, from what, and what
the form leaves to the declarant.)

```catala-metadata
déclaration champ d'application À_écrire:
  résultat fait contenu booléen
```

```catala
champ d'application À_écrire:
  définition fait égal à faux
```

### {rest.rstrip()}

### Tests
"""
    open(out, "w").write(body)
    os.remove(md)
    print(os.path.relpath(out, ROOT))
    print("Next: declare the scopes, write the code and the #[test] scopes; then formulaires.py sync and law.py sync (modules/ links).")


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = p.add_subparsers(dest="cmd", required=True)
    sub.add_parser("sync").set_defaults(fn=cmd_sync)
    sub.add_parser("check").set_defaults(fn=cmd_check)
    i = sub.add_parser("implement")
    i.add_argument("part")
    i.set_defaults(fn=cmd_implement)
    args = p.parse_args()
    args.fn(args)


if __name__ == "__main__":
    main()
