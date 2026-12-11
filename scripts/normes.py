#!/usr/bin/env python3
"""The accounting standards (normes comptables) of the Autorité des normes
comptables (ANC), laid out like the codes: one folder per heading, one
Markdown file per article, with the text of the regulation in force.

  normes.py sync      write normes/ from the ANC texts
  normes.py check     check normes/ is what sync writes

The ANC regulations are not in LEGI: the source is the ANC's own consolidated
texts (www.anc.gouv.fr), as PDF files in ~/legal-data/anc/pdf (or ANC_DIR).
scripts/anc_lines.swift turns each PDF into lines tagged with their colour,
~/legal-data/anc/lines/<file>.tsv: in the ANC collections (recueils), black
text is the regulation, blue text is the ANC's commentary (doctrine, not
binding), grey is page furniture. Each article file holds the regulation
text, then the commentary that follows it in the collection, under its own
heading.
"""
import argparse
import os
import re
import sys
import textwrap

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from law import ascii_slug, folder_name, natural  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NORMES = os.path.join(ROOT, "normes")
ANC_DIR = os.environ.get("ANC_DIR", os.path.expanduser("~/legal-data/anc"))

# One entry per regulation. pages: the body (after the table of contents).
SOURCES = [
    {
        "folder": "reglement_2014_03",
        "title": "Règlement ANC n° 2014-03 du 5 juin 2014 relatif au plan comptable général",
        "short": "PCG (règlement ANC n° 2014-03)",
        "in_force": "2026-01-01",
        "file": "PCG--1er-janvier-2026",
        "url": "https://www.anc.gouv.fr/files/anc/files/1_Normes_fran%C3%A7aises/recueil/2026/PCG--1er-janvier-2026.pdf",
        "doctrine": "Recueil-PCG-Janvier-2026-2-",
        "doctrine_url": "https://www.anc.gouv.fr/files/anc/files/1_Normes_fran%C3%A7aises/recueil/2026/Recueil-PCG-Janvier-2026-2-.pdf",
        "first_page": 9,
        "footer": r"^Version 1er janvier 2026 Page \d+ sur \d+$|^AU 1ER JANVIER 2026$",
        "doctrine_footer": r"^RECUEIL DES NORMES COMPTABLES FRAN[ÇC]AISES$|^Version du 1er janvier 2026 \d+$",
        "pending": ["règlement ANC n° 2026-01 (crypto-actifs)", "règlement ANC n° 2026-03", "règlement ANC n° 2026-04 (impôt sur les bénéfices, article 515-1)"],
    },
    {
        "folder": "reglement_2014_07",
        "title": "Règlement ANC n° 2014-07 du 26 novembre 2014 relatif aux comptes des entreprises du secteur bancaire",
        "short": "Règlement ANC n° 2014-07 (secteur bancaire)",
        "in_force": "2025-01-01",
        "file": "RECUEIL_BANQUE-2025",
        "url": "https://www.anc.gouv.fr/files/anc/files/1_Normes_fran%C3%A7aises/Reglements/Recueils/Recueils%20bancaires/2025/RECUEIL_BANQUE-2025.pdf",
        "inline_doctrine": True,
        "first_page": 9,
        "footer": r"^Version 1er janvier 2025 Page \d+ sur \d+$",
        "pending": ["règlement ANC n° 2026-02 (crypto-actifs)"],
    },
    {
        "folder": "reglement_2015_11",
        "title": "Règlement ANC n° 2015-11 du 26 novembre 2015 relatif aux comptes annuels des entreprises d'assurance",
        "short": "Règlement ANC n° 2015-11 (assurance)",
        "in_force": "2025-01-01",
        "file": "Assurance-Recueil-2025",
        "url": "https://www.anc.gouv.fr/files/anc/files/1_Normes_fran%C3%A7aises/recueil/Assurance-Recueil-2025.pdf",
        "inline_doctrine": True,
        "first_page": 9,
        "footer": r"^RECUEIL DES NORMES COMPTABLES / ASSURANCE$",
        "pending": ["règlement ANC n° 2026-05 (en cours d'homologation)"],
    },
    {
        "folder": "reglement_2020_01",
        "title": "Règlement ANC n° 2020-01 du 9 octobre 2020 relatif aux comptes consolidés",
        "short": "Règlement ANC n° 2020-01 (comptes consolidés)",
        "in_force": "2026-01-01",
        "file": "REGLT-2020_01-VERSION-RECUEIL2026",
        "url": "https://www.anc.gouv.fr/files/anc/files/1_Normes_fran%C3%A7aises/recueil/REGLT-2020_01-VERSION-RECUEIL2026.pdf",
        "inline_doctrine": True,
        "first_page": 7,
        "footer": r"^Règlement ANC n°2020-01 (consolidé )?au 1er janvier 2026 page n°\d+/\d+$",
    },
    {
        "folder": "recueil_gestion_actifs",
        "title": "Recueil des normes comptables du secteur de la gestion d'actifs (règlements ANC n° 2020-07, 2021-09, 2016-02, 2016-03 et 2024-06)",
        "short": "Gestion d'actifs",
        "in_force": "2026-01-01",
        "file": "RECUEIL_GESTION-ACTIFS-2026",
        "several_regulations": True,
        "kinds": ["partie", "livre", "tome", "titre", "chapitre", "section", "sous-section", "paragraphe", "sous-paragraphe"],
        "url": "https://www.anc.gouv.fr/files/anc/files/1_Normes_fran%C3%A7aises/Plans%20comptables/2026/RECUEIL_GESTION-ACTIFS-2026.pdf",
        "inline_doctrine": True,
        "first_page": 8,
        "footer": r"^RECUEIL DES NORMES COMPTABLES / SECTEUR DE LA GESTION D’ACTIFS$|^Version du 1er janvier 2026 \d+$",
    },
    {
        "folder": "recueil_secteur_non_lucratif",
        "title": "Recueil des normes comptables du secteur non lucratif (règlement ANC n° 2018-06 et règlements applicables aux entités du secteur)",
        "short": "Secteur non lucratif",
        "in_force": "2026-01-01",
        "file": "Recueil-non-lucratif-2026",
        "several_regulations": True,
        "url": "https://www.anc.gouv.fr/files/anc/files/1_Normes_fran%C3%A7aises/Reglements/Recueils/Recueil_Secteur-non-lucratif/2026/Recueil-non-lucratif-2026.pdf",
        "inline_doctrine": True,
        "first_page": 9,
        "footer": r"^RECUEIL DES NORMES COMPTABLES / SECTEUR NON LUCRATIF$|^Version du 1er janvier 2026 \d+$",
    },
    {
        "folder": "reglement_2026_01",
        "title": "Règlement ANC n° 2026-01 du 9 janvier 2026 relatif aux crypto-actifs et assimilés, modifiant les règlements ANC n° 2014-03 et 2018-06",
        "short": "Règlement ANC n° 2026-01",
        "in_force": "homologué par arrêté du 12 août 2026",
        "file": "REGLT_2026_01_JO-site",
        "url": "https://www.anc.gouv.fr/files/anc/files/1_Normes_fran%C3%A7aises/Reglements/2026/2026%20homologu%C3%A9/REGLT_2026_01_JO-site.pdf",
        "plain_articles": True,
        "first_page": 1,
        "footer": r"^page n°\d+/\d+$|^AUTORITÉ$|^DES NORMES COMPTABLES$",
    },
    {
        "folder": "reglement_2026_02",
        "title": "Règlement ANC n° 2026-02 du 9 janvier 2026 modifiant le règlement ANC n° 2014-07 relatif aux comptes des entreprises du secteur bancaire",
        "short": "Règlement ANC n° 2026-02",
        "in_force": "homologué par arrêté du 12 août 2026",
        "file": "REGLT_2026_02_JO-site",
        "url": "https://www.anc.gouv.fr/files/anc/files/1_Normes_fran%C3%A7aises/Reglements/2026/2026%20homologu%C3%A9/REGLT_2026_02_JO-site.pdf",
        "plain_articles": True,
        "first_page": 1,
        "footer": r"^page n°\d+/\d+$|^AUTORITÉ$|^DES NORMES COMPTABLES$",
    },
    {
        "folder": "reglement_2026_03",
        "title": "Règlement ANC n° 2026-03 du 6 mars 2026 modifiant divers règlements de l'ANC",
        "short": "Règlement ANC n° 2026-03",
        "in_force": "homologué par arrêté du 12 août 2026",
        "file": "2026_03-JO",
        "url": "https://www.anc.gouv.fr/files/anc/files/1_Normes_fran%C3%A7aises/Reglements/2026/2026%20homologu%C3%A9/2026_03-JO.pdf",
        "plain_articles": True,
        "first_page": 1,
        "footer": r"^page n°\d+/\d+$|^AUTORITÉ$|^DES NORMES COMPTABLES$",
    },
    {
        "folder": "reglement_2026_04",
        "title": "Règlement ANC n° 2026-04 du 4 mai 2026 modifiant le règlement ANC n° 2014-03 relatif au plan comptable général",
        "short": "Règlement ANC n° 2026-04",
        "in_force": "homologué par arrêté du 12 août 2026",
        "file": "REGLT_2026_04_JO-SITE",
        "url": "https://www.anc.gouv.fr/files/anc/files/1_Normes_fran%C3%A7aises/Reglements/2026/2026%20homologu%C3%A9/REGLT_2026_04_JO-SITE.pdf",
        "plain_articles": True,
        "first_page": 1,
        "footer": r"^page n°\d+/\d+$|^AUTORITÉ$|^DES NORMES COMPTABLES$",
    },
    {
        "folder": "reglement_2026_05",
        "title": "Règlement ANC n° 2026-05 du 19 novembre 2026 modifiant le règlement ANC n° 2015-11 relatif aux comptes annuels des entreprises d'assurance",
        "short": "Règlement ANC n° 2026-05",
        "in_force": "en cours d'homologation",
        "file": "REGLT_2026_05_-JO-SITE",
        "url": "https://www.anc.gouv.fr/files/anc/files/1_Normes_fran%C3%A7aises/Reglements/2026/REGLT_2026_05_-JO-SITE.pdf",
        "plain_articles": True,
        "first_page": 1,
        "footer": r"^page n°\d+/\d+$|^AUTORITÉ$|^DES NORMES COMPTABLES$",
    },
]

KINDS = ["partie", "tome", "livre", "titre", "chapitre", "section", "sous-section", "paragraphe", "sous-paragraphe"]
HEADING = re.compile(
    r"^(PARTIE|Partie|TOME|Tome|LIVRE|Livre|TITRE|Titre|CHAPITRE|Chapitre|SECTION|Section|SOUS-SECTION|Sous-section|Paragraphe|PARAGRAPHE|Sous-paragraphe)"
    r"\s+([IVXLC]+|\d+|premier|unique|préliminaire)\b(\s+bis)?\s*(?:[:–—-]\s*(.*))?$"
)
# "Article 1er", "Art. 2": regulations numbered plainly (amending ones).
PLAIN_ARTICLE = re.compile(r"^Art(?:icle|\.)?\s*(\d{1,2})(?:er)?\b\.?\s*(?:[:–-]\s*)?(.*)$")
ARTICLE = re.compile(r"^Art(?:icle|\.)?\s*(\d{3,4}\s*-\s*\d+(?:\s*-\s*\d+)?(?:\s+(?:bis|ter|quater))?)\b\.?\s*(.*)$")
TOC = re.compile(r"\.{4,}\s*\d+\s*$")
BULLET = re.compile(r"^(?:[•▪◦·o]\s|[-–—]\s|\(?[0-9a-z]{1,3}[)°.]\s|[IVX]+\s?[-–.]\s)")
# A line of the chart of accounts ("101 Capital", "CLASSE 1 : ...") is its own paragraph.
ACCOUNT = re.compile(r"^(?:\d{2,8}\s+[A-ZÉÈÀÂÎÔ«(]|CLASSE \d)")


def read_lines(name):
    path = os.path.join(ANC_DIR, "lines", name + ".tsv")
    if not os.path.exists(path):
        sys.exit(f"{path} missing: run scripts/anc_lines.sh first (PDF files from www.anc.gouv.fr in ANC_DIR/pdf)")
    out = []
    for raw in open(path, encoding="utf-8"):
        page, cls, bold, size, text = raw.rstrip("\n").split("\t", 4)
        out.append((int(page), cls, bold == "1", float(size), text.replace(" ", " ").strip()))
    return out


def article_num(s):
    return re.sub(r"\s+", " ", re.sub(r"\s*-\s*", "-", s)).strip()


def parse(lines, src, footer, keep_doctrine=False):
    """[(headings, num, title, text lines, doctrine lines, page)] in order."""
    foot = re.compile(footer)
    stack = []  # [(kind index, label)]
    arts = []
    cur = None
    heading = None  # (kind index, label, style) while a heading may continue
    article_re = PLAIN_ARTICLE if src.get("plain_articles") else ARTICLE
    for page, cls, bold, size, text in lines:
        if page < src["first_page"] or page > src.get("last_page", 10**6) or not text or foot.search(text) or TOC.search(text) \
                or text == "￼" or (cls == "G" and re.fullmatch(r"\d+", text)):
            continue
        h = HEADING.match(text)
        a = article_re.match(text)
        # A heading's next line, in the same style (colour, weight, size):
        # its title goes on. Body text is smaller than headings.
        dangling = heading and re.search(r"\b(de|des|du|et|à|aux|au|la|le|les|en|sur|pour|par|d’|l’|d'|l')$", heading[1])
        if heading and not h and not a and (dangling or (cls, bold, size) == heading[2] and (bold or size > 10.5 or cls != "N")):
            k, label = heading[0], heading[1] + " " + text
            stack[-1] = (k, label)
            heading = (k, label, heading[2])
            continue
        heading = None
        if h and not src.get("plain_articles") and (size > 10.5 or bold or cls != "D"):
            kinds = src.get("kinds", KINDS)
            k = kinds.index(h.group(1).lower()) if h.group(1).lower() in kinds else KINDS.index(h.group(1).lower())
            stack = [s for s in stack if s[0] < k]
            label = text
            stack.append((k, label))
            heading = (k, label, (cls, bold, size))
            cur = None
            continue
        if a and cls == "N":
            num = article_num(a.group(1))
            rest = a.group(2).strip()
            cur = {"headings": [l for _, l in stack], "num": num, "title": rest if bold else "",
                   "text": [] if bold or not rest else [rest], "doctrine": [], "page": page}
            arts.append(cur)
            continue
        if cur is None:
            continue
        if cls == "D":
            if keep_doctrine:
                cur["doctrine"].append((bold, text))
        elif cls == "N":
            cur["text"].append(text)
    return arts


def paragraphs(lines):
    """Join PDF lines into paragraphs: a line starts a paragraph after one
    ending a sentence, or when it is a list item."""
    out = []
    for t in lines:
        if out and not BULLET.match(t) and not ACCOUNT.match(t) and not ACCOUNT.match(out[-1]) and not re.search(r"[.:;!?»]$", out[-1]):
            out[-1] = out[-1] + " " + t if not out[-1].endswith("-") or out[-1].endswith(" -") else out[-1] + t
        else:
            out.append(t)
    return out


def doctrine_text(lines):
    """Commentary: its titles ("IR 3 - ...", in bold in the PDF) in bold."""
    blocks, run = [], []
    for bold, t in lines + [(None, None)]:
        if bold is not None and not bold:
            run.append(t)
            continue
        if run:
            blocks.append(wrap(paragraphs(run)))
            run = []
        if bold:
            if blocks and blocks[-1].startswith("**") and not blocks[-1].endswith(":**"):
                blocks[-1] = blocks[-1][:-2] + " " + t + "**"
            else:
                blocks.append(f"**{t}**")
    return "\n\n".join(blocks)


def wrap(paras):
    return "\n\n".join(textwrap.fill(p, 78, break_long_words=False, break_on_hyphens=False) for p in paras)


def heading_folder(label):
    """'Titre I – Objet et principes' -> folder_name('Titre I : Objet et principes')."""
    m = HEADING.match(label)
    if m:
        kind = m.group(1).capitalize() if m.group(1).isupper() else m.group(1)
        return folder_name(f"{kind} {m.group(2)}{m.group(3) or ''} : {m.group(4) or ''}".strip(" :"))
    return folder_name(label)


def clean_heading(label):
    m = HEADING.match(label)
    if not m:
        return label
    kind = m.group(1).capitalize() if m.group(1).isupper() else m.group(1)
    rest = (m.group(4) or "").strip()
    return f"{kind} {m.group(2)}{m.group(3) or ''}" + (f" : {rest}" if rest else "")


def plan(srcs):
    out = {}
    folders = {}

    def folder(p):
        return folders.setdefault(p, {"title": None, "dirs": set(), "articles": []})

    summary = []
    order = [0]  # articles and folders follow the order of the documents
    for src in srcs:
        arts = parse(read_lines(src["file"]), src, src["footer"], keep_doctrine=src.get("inline_doctrine", False))
        doctrine = {}
        if src.get("doctrine"):
            dsrc = dict(src, first_page=1)
            for d in parse(read_lines(src["doctrine"]), dsrc, src["doctrine_footer"], keep_doctrine=True):
                doctrine.setdefault(d["num"], []).extend(d["doctrine"])
        root = os.path.join(NORMES, "anc", src["folder"])
        folder(os.path.join(NORMES, "anc"))["title"] = "Autorité des normes comptables"
        folder(os.path.join(NORMES, "anc"))["dirs"].add(root)
        folder(root)["title"] = src["title"]
        seen, repealed = set(), 0
        if not src.get("several_regulations"):
            # One regulation: a number is one article. A summary table that
            # lists article numbers (PCG, page 94) is not: keep the longest.
            best = {}
            for a in arts:
                if len(" ".join(a["text"])) > len(" ".join(best[a["num"]]["text"])) if a["num"] in best else True:
                    best[a["num"]] = a
            arts = [a for a in arts if best[a["num"]] is a]
        for a in arts:
            body = paragraphs(a["text"])
            if not body or re.fullmatch(r"\(?abrogé\)?\.?", " ".join(body).strip(), re.I) or a["title"].lower().startswith("abrogé"):
                repealed += 1
                continue
            d = root
            for h in a["headings"]:
                child = os.path.join(d, heading_folder(h))
                folder(d)["dirs"].add(child)
                folder(child)["title"] = clean_heading(h)
                d = child
            if (d, a["num"]) in seen:
                continue
            seen.add((d, a["num"]))
            f = os.path.join(d, f"article_{ascii_slug(a['num'])}.md")
            crumbs = " ; ".join(clean_heading(h) for h in a["headings"])
            title = f"## {src['short']}, article {a['num']}" + (f" : {a['title']}" if a["title"] else "")
            text = [title, ""]
            if crumbs:
                text += [f"_{crumbs}_", ""]
            version = f"Version en vigueur au {src['in_force']}" if re.fullmatch(r"\d{4}-\d\d-\d\d", src["in_force"]) else f"Version publiée, {src['in_force']}"
            text += [f"### {version} | Autorité des normes comptables, www.anc.gouv.fr, {src['file']}.pdf, page {a['page']}", "", wrap(body)]
            com = a["doctrine"] if src.get("inline_doctrine") else doctrine.get(a["num"], [])
            if com:
                text += ["", "### Commentaires de l'ANC (doctrine, non réglementaire)", "",
                         f"_Recueil des normes comptables, {src.get('doctrine') or src['file']}.pdf._", "", doctrine_text(com)]
            out[f] = "\n".join(text) + "\n"
            order[0] += 1
            folder(d)["articles"].append((order[0], a["num"], f))
        summary.append((src, len(seen), repealed, sum(1 for a in arts if a["doctrine"]) if src.get("inline_doctrine") else sum(1 for _, n in seen if doctrine.get(n))))

    counts = {}

    def count(p):
        if p not in counts:
            counts[p] = len(folders[p]["articles"]) + sum(count(c) for c in folders[p]["dirs"])
        return counts[p]

    first = {}

    def key(p):
        if p not in first:
            ks = [k for k, _, _ in folders[p]["articles"]] + [key(c) for c in folders[p]["dirs"]]
            first[p] = min(ks) if ks else [10**9]
        return first[p]

    for p, fo in folders.items():
        lines = [f"# {fo['title']}", "", f"{count(p)} article{'s' if count(p) > 1 else ''}. Written by `python3 -I scripts/normes.py sync`: do not edit."]
        if p == os.path.join(NORMES, "anc"):
            lines += ["", "Regulations of the Autorité des normes comptables, consolidated by the ANC.", "Their text is not in LEGI: the source is the ANC's own consolidated version."]
        for src, n, rep, com in summary:
            if p == os.path.join(NORMES, "anc", src["folder"]):
                lines += ["", (f"Consolidated version in force on {src['in_force']}" if src['in_force'][:1].isdigit() else f"Text as published ({src['in_force']})") + f", from the ANC: [{src['file']}.pdf]({src['url']})."
                          + (f" Commentary (doctrine, not binding) from [{src['doctrine']}.pdf]({src['doctrine_url']})." if src.get("doctrine") else ""),
                          f"{n} articles in force, {rep} repealed articles left out, {com} with commentary."]
                if src.get("pending"):
                    lines += ["", "Amended later, not yet in this version: " + ", ".join(src["pending"]) + "."]
        if fo["dirs"]:
            lines += ["", "## Subdivisions", ""]
            for c in sorted(fo["dirs"], key=lambda c: (key(c), c)):
                lines.append(f"- [{folders[c]['title']}]({os.path.basename(c)}/README.md): {count(c)} articles")
        if fo["articles"]:
            lines += ["", "## Articles", ""]
            for _, num, f in sorted(fo["articles"]):
                lines.append(f"- [Article {num}]({os.path.basename(f)})")
        out[os.path.join(p, "README.md")] = "\n".join(lines) + "\n"
    top = ["# Normes", "", "Standards that are not in the codes, laid out like them: one folder per", "heading, one file per article. Written by `python3 -I scripts/normes.py sync`: do not edit.", "",
           "- [Autorité des normes comptables](anc/README.md): accounting standards, " + f"{count(os.path.join(NORMES, 'anc'))} articles"]
    out[os.path.join(NORMES, "README.md")] = "\n".join(top) + "\n"
    return out, summary


def existing():
    found = set()
    for d, _, fs in os.walk(NORMES):
        found |= {os.path.join(d, f) for f in fs if f.endswith(".md")}
    return found


def cmd_sync(args):
    want, summary = plan(SOURCES)
    written = 0
    for p, c in want.items():
        if not os.path.exists(p) or open(p).read() != c:
            os.makedirs(os.path.dirname(p), exist_ok=True)
            open(p, "w").write(c)
            written += 1
    removed = existing() - set(want)
    for p in removed:
        os.remove(p)
    for d, _, _ in sorted(os.walk(NORMES), key=lambda x: -len(x[0])):
        if not os.listdir(d):
            os.rmdir(d)
    for src, n, rep, com in summary:
        print(f"{src['folder']}: {n} articles, {rep} repealed left out, {com} with commentary")
    print(f"{written} files written, {len(removed)} removed")


def cmd_check(args):
    want, _ = plan(SOURCES)
    stale = [p for p, c in want.items() if not os.path.exists(p) or open(p).read() != c] + sorted(existing() - set(want))
    for p in stale[:20]:
        print("error:", os.path.relpath(p, ROOT), "is not what sync writes")
    print(f"normes: {len(want)} files compared with the ANC texts")
    sys.exit(1 if stale else 0)


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = a.add_subparsers(dest="cmd", required=True)
    sub.add_parser("sync").set_defaults(fn=cmd_sync)
    sub.add_parser("check").set_defaults(fn=cmd_check)
    args = a.parse_args()
    args.fn(args)


if __name__ == "__main__":
    main()
