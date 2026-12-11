#!/usr/bin/env python3
"""A bridge from OpenFisca to Catala: the parameters of openfisca-france
(rates, thresholds and scales, with their dates and references) written as
Catala modules in openfisca/, one module per OpenFisca folder.

  openfisca.py sync      write openfisca/ from the OpenFisca parameters
  openfisca.py check     check openfisca/ is what sync writes

The parameters come from a checkout of openfisca-france (OPENFISCA_DIR,
default ~/legal-data/openfisca/repo; only openfisca_france/parameters is
read), at the commit written in openfisca/README.md. Each parameter becomes a
scope named after it, with its values by date in a table and in Catala:

- a value (a rate, an amount): scope with input date_appréciation and
  result valeur, one definition per period; before the first date, or after
  OpenFisca ends the parameter (value null), there is no value and Catala
  stops with an error;
- a scale of marginal rates (barème): scope with inputs date_appréciation,
  assiette and, when thresholds are counted in ceilings of the social
  security (PSS), plafond_sécurité_sociale; result montant, the sum over the
  brackets of the rate times the part of the base in the bracket.

Only values in force from 2002-03-31 are written: before that date OpenFisca
keeps amounts in francs under the same unit. A parameter with another kind
of value (text, a list) is left out and counted.

The modules are data, not law: the law of an article stays in codes/, written
from LEGI. openfisca/openfisca_comparaisons.catala_fr (written by hand) checks articles
in Catala against these modules, so a difference between Kledg and OpenFisca
fails the tests.
"""
import argparse
import json
import os
import re
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from law import ascii_slug  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "openfisca")
REPO = os.environ.get("OPENFISCA_DIR", os.path.expanduser("~/legal-data/openfisca/repo"))
PARAMS = os.path.join(REPO, "openfisca_france", "parameters")
# OpenFisca changes amounts from francs to euros on 2002-03-31 (it cites
# regulation (EC) 974/98, article 14): earlier amounts are in francs.
SINCE = "2002-03-31"
HAND_WRITTEN = {"openfisca_comparaisons.catala_fr"}

# OpenFisca folder -> module. prelevements_sociaux: one module per subfolder.
GROUPS = [
    ("taxation_indirecte/tva", "Openfisca_tva", "TVA"),
    ("taxation_societes", "Openfisca_taxation_societes", "Taxation des sociétés"),
    ("prelevements_sociaux/*", "Openfisca_ps_{}", "Prélèvements sociaux : {}"),
]


def load_all(paths):
    """YAML files -> {path: data}, through Ruby's YAML (Psych, in Ruby's
    standard library): dates come back as ISO strings."""
    script = r'''
require "yaml"; require "json"; require "date"
out = {}
ARGV.each { |p| out[p] = YAML.safe_load(File.read(p), permitted_classes: [Date]) }
conv = ->(x) { x.is_a?(Hash) ? x.map { |k, v| [k.to_s, conv.(v)] }.to_h : x.is_a?(Array) ? x.map { |v| conv.(v) } : x.is_a?(Date) ? x.iso8601 : x }
print JSON.generate(conv.(out))
'''
    res = subprocess.run(["ruby", "-e", script, *paths], capture_output=True, text=True, check=True)
    return json.loads(res.stdout)


def camel(s):
    s = ascii_slug(s)
    c = "".join(w[:1].upper() + w[1:] for w in s.split("_") if w)
    return c if c[:1].isalpha() else "P" + c


def lit_dec(v):
    s = repr(float(v))
    if "e" in s:
        s = f"{float(v):.12f}".rstrip("0")
    a, b = s.split(".")
    return f"{a},{b or '0'}"


def lit_money(v):
    cents = round(float(v) * 100)
    neg = cents < 0
    cents = abs(cents)
    e, c = divmod(cents, 100)
    s = f"{e:,}".replace(",", " ")
    return ("-" if neg else "") + s + (f",{c:02d}" if c else "") + " €"


def periods(values):
    """{date: {value: v}} -> [(start, end or None, v)] from SINCE, nulls ending."""
    items = sorted((d, (x or {}).get("value") if isinstance(x, dict) else x) for d, x in values.items())
    out = []
    for i, (d, v) in enumerate(items):
        end = items[i + 1][0] if i + 1 < len(items) else None
        if v is None or (end is not None and end <= SINCE):
            continue
        out.append((max(d, SINCE), end, v))
    return out


def condition(start, end):
    c = f"date_appréciation >= |{start}|"
    if end:
        c += f" et date_appréciation < |{end}|"
    return c


def link(href):
    """A reference's URL, without a text fragment (#:~:text=...)."""
    return href.split("#:~:")[0].replace(" ", "%20")


def references(meta):
    """Markdown lines for the references of a parameter, by date."""
    ref = (meta or {}).get("reference") or {}
    out = []
    if isinstance(ref, dict):
        # From the reference of the value in force on SINCE.
        cutoff = max([k for k in ref if k <= SINCE], default=SINCE)
        for d in sorted(ref):
            if d < cutoff:
                continue
            rs = ref[d] if isinstance(ref[d], list) else [ref[d]]
            for r in rs:
                if isinstance(r, dict):
                    t = r.get("title", "").strip()
                    out.append(f"- {d} : " + (f"[{t}]({link(r['href'])})" if r.get("href") else t))
                elif r:
                    out.append(f"- {d} : {r}")
    elif isinstance(ref, list):
        for r in ref:
            if isinstance(r, dict):
                t = r.get("title", "").strip()
                out.append("- " + (f"[{t}]({link(r['href'])})" if r.get("href") else t))
    return out


def value_param(name, scope, data):
    """A parameter with values: (metadata, code, prose) or None if not numeric."""
    meta = data.get("metadata") or {}
    unit = meta.get("unit", "")
    ps = periods(data.get("values") or {})
    if not ps:
        return None
    vals = [v for _, _, v in ps]
    if all(isinstance(v, bool) for v in vals):
        typ, lit = "booléen", lambda v: "vrai" if v else "faux"
    elif all(isinstance(v, (int, float)) and not isinstance(v, bool) for v in vals):
        if unit == "currency":
            typ, lit = "argent", lit_money
        else:
            typ, lit = "décimal", lit_dec
    else:
        return None
    decl = [f"déclaration champ d'application {scope}:",
            f"  # {name}" + (f" (unité OpenFisca : {unit})" if unit else ""),
            "  entrée date_appréciation contenu date",
            f"  résultat valeur contenu {typ}"]
    code = [f"champ d'application {scope}:"]
    for s, e, v in ps:
        code += [f"  définition valeur sous condition {condition(s, e)}", f"  conséquence égal à {lit(v)}"]
    table = ["| Du | Au | Valeur |", "|---|---|---|"] + [f"| {s} | {e or ''} | {lit(v)} |" for s, e, v in ps]
    return decl, code, table


def scale_param(name, scope, data):
    """A scale of marginal rates (brackets of threshold and rate)."""
    meta = data.get("metadata") or {}
    brackets = data.get("brackets") or []
    if not brackets or any("rate" not in b or "threshold" not in b for b in brackets):
        return None
    tunit = meta.get("threshold_unit", "currency")
    if tunit not in ("PSS", "currency"):
        return None
    dates = sorted({d for b in brackets for k in ("threshold", "rate") for d in b[k]})

    def at(series, d):
        ks = [k for k in series if k <= d]
        if not ks:
            return None
        x = series[max(ks)]
        return x.get("value") if isinstance(x, dict) else x

    pieces = []
    for i, d in enumerate(dates):
        end = dates[i + 1] if i + 1 < len(dates) else None
        if end is not None and end <= SINCE:
            continue
        bs = sorted((at(b["threshold"], d), at(b["rate"], d)) for b in brackets
                    if at(b["threshold"], d) is not None and at(b["rate"], d) is not None)
        if not bs:
            continue
        if pieces and pieces[-1][2] == bs:
            pieces[-1] = (pieces[-1][0], end, bs)
        else:
            pieces.append((max(d, SINCE), end, bs))
    if not pieces:
        return None
    pss = tunit == "PSS"
    decl = [f"déclaration champ d'application {scope}:",
            f"  # {name} : barème à taux marginaux"
            + (", seuils en plafonds de la sécurité sociale" if pss else ""),
            "  entrée date_appréciation contenu date",
            "  entrée assiette contenu argent"]
    if pss:
        decl.append("  entrée plafond_sécurité_sociale contenu argent")
    decl.append("  résultat montant contenu argent")

    def seuil(t):
        return f"plafond_sécurité_sociale * {lit_dec(t)}" if pss else lit_money(t)

    code = [f"champ d'application {scope}:"]
    table = ["| Du | Au | Seuil" + (" (en PSS)" if pss else "") + " | Taux |", "|---|---|---|---|"]
    for s, e, bs in pieces:
        terms = []
        for k, (t, r) in enumerate(bs):
            lo = seuil(t)
            if k + 1 < len(bs):
                hi = seuil(bs[k + 1][0])
                part = (f"(si assiette <= {lo} alors 0 €\n       sinon si assiette >= {hi} alors {hi} - ({lo})\n"
                        f"       sinon assiette - ({lo}))")
            else:
                part = f"(si assiette <= {lo} alors 0 € sinon assiette - ({lo}))"
            terms.append(f"{part} * {lit_dec(r)}")
            table.append(f"| {s} | {e or ''} | {lit_dec(t) if pss else lit_money(t)} | {lit_dec(r)} |")
        code += [f"  définition montant sous condition {condition(s, e)}", "  conséquence égal à",
                 "    " + "\n    + ".join(terms)]
    return decl, code, table


def params(folder, data_of):
    """[(name, file, data)] of a folder, walking nested parameters."""
    out = []

    def walk(name, data, path):
        if not isinstance(data, dict):
            return
        if "values" in data or "brackets" in data:
            out.append((name, path, data))
            return
        for k, v in data.items():
            if k not in ("description", "metadata", "documentation"):
                walk(f"{name}.{k}", v, path)

    for p in sorted(data_of):
        rel = os.path.relpath(p, PARAMS)
        if not rel.startswith(folder + "/") or os.path.basename(p) == "index.yaml":
            continue
        walk(rel[:-5].replace("/", "."), data_of[p], rel)
    return out


def module(name, title, folder, data_of, commit):
    lines = [f"> Module {name}", "", f"## OpenFisca : {title}", "",
             f"Paramètres d'openfisca-france, dossier `{folder}`, commit {commit[:10]}, "
             f"écrits par `python3 -I scripts/openfisca.py sync` : ne pas modifier.",
             f"Valeurs en vigueur à compter du {SINCE}. Ce sont des données d'OpenFisca, pas le texte",
             "de la loi : chaque paramètre cite ses sources."]
    skipped, scopes = [], set()
    n = 0
    for pname, path, data in params(folder, data_of):
        rel = pname[len(folder.replace("/", ".")) + 1:]
        scope = camel(rel)
        while scope in scopes:
            scope += "Bis"
        scopes.add(scope)
        r = (scale_param if "brackets" in data else value_param)(pname, scope, data)
        if r is None:
            skipped.append(pname)
            continue
        decl, code, table = r
        n += 1
        desc = (data.get("description") or "").strip()
        meta = data.get("metadata") or {}
        lines += ["", f"### {desc or rel} | {pname}", "",
                  f"Champ d'application `{scope}`, fichier `openfisca_france/parameters/{path}`."]
        if meta.get("last_value_still_valid_on"):
            lines.append(f"Dernière valeur vérifiée par OpenFisca le {meta['last_value_still_valid_on']}.")
        lines += [""] + table
        refs = references(meta)
        if refs:
            lines += ["", "Références :", ""] + refs
        lines += ["", "```catala-metadata"] + decl + ["```", "", "```catala"] + code + ["```"]
    if skipped:
        lines += ["", "### Paramètres non repris", "",
                  "Sans valeur numérique à compter de " + SINCE + ", ou barème d'un autre type :", ""]
        lines += [f"- {s}" for s in skipped]
    return "\n".join(lines) + "\n", n, len(skipped)


def plan():
    if not os.path.isdir(PARAMS):
        sys.exit(f"{PARAMS} missing: a checkout of openfisca-france (OPENFISCA_DIR)")
    commit = subprocess.run(["git", "-C", REPO, "rev-parse", "HEAD"], capture_output=True, text=True).stdout.strip() or "unknown"
    folders = []
    for pattern, mod, title in GROUPS:
        if pattern.endswith("/*"):
            base = pattern[:-2]
            for sub in sorted(os.listdir(os.path.join(PARAMS, base))):
                if os.path.isdir(os.path.join(PARAMS, base, sub)):
                    folders.append((f"{base}/{sub}", mod.format(ascii_slug(sub)), title.format(sub.replace("_", " "))))
        else:
            folders.append((pattern, mod, title))
    paths = []
    for f, _, _ in folders:
        for d, _, fs in os.walk(os.path.join(PARAMS, f)):
            paths += [os.path.join(d, x) for x in fs if x.endswith(".yaml")]
    data_of = load_all(sorted(paths))
    out, summary = {}, []
    for folder, mod, title in folders:
        text, n, skipped = module(mod, title, folder, data_of, commit)
        out[os.path.join(OUT, mod.lower() + ".catala_fr")] = text
        summary.append((mod, folder, n, skipped))
    readme = ["# OpenFisca", "",
              "Parameters of [openfisca-france](https://github.com/openfisca/openfisca-france)",
              f"(AGPL-3.0), commit {commit}, as Catala modules: one module per folder,",
              "one scope per parameter. Written by `python3 -I scripts/openfisca.py sync`",
              "(except openfisca_comparaisons.catala_fr, written by hand): do not edit.", "",
              f"Values in force from {SINCE}. These are OpenFisca's data, not the text of the",
              "law: an article in Catala (codes/) may use them as a starting point, and",
              "`openfisca_comparaisons.catala_fr` checks articles against them.", "",
              "| Module | OpenFisca folder | Parameters | Left out |", "|---|---|---|---|"]
    readme += [f"| [{m}]({m.lower()}.catala_fr) | `{f}` | {n} | {s} |" for m, f, n, s in summary]
    out[os.path.join(OUT, "README.md")] = "\n".join(readme) + "\n"
    return out, summary


def existing():
    if not os.path.isdir(OUT):
        return set()
    return {os.path.join(OUT, f) for f in os.listdir(OUT) if f not in HAND_WRITTEN}


def cmd_sync(args):
    want, summary = plan()
    os.makedirs(OUT, exist_ok=True)
    written = 0
    for p, c in want.items():
        if not os.path.exists(p) or open(p).read() != c:
            open(p, "w").write(c)
            written += 1
    removed = existing() - set(want)
    for p in removed:
        os.remove(p)
    for m, f, n, s in summary:
        print(f"{m}: {n} parameters, {s} left out")
    print(f"{written} files written, {len(removed)} removed")


def cmd_check(args):
    want, _ = plan()
    stale = [p for p, c in want.items() if not os.path.exists(p) or open(p).read() != c] + sorted(existing() - set(want))
    for p in stale[:20]:
        print("error:", os.path.relpath(p, ROOT), "is not what sync writes")
    print(f"openfisca: {len(want)} files compared with the OpenFisca parameters")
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
