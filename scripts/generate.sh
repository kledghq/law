#!/bin/sh
# Regenerates src/generated from the articles in Catala
# (modules/ links each one), with the TypeScript
# backend of the Catala fork (https://github.com/kledghq/catala, branch
# typescript-backend), and writes manifest.json.
#
# Needs a checkout of the fork (CATALA_REPO, default ../catala next to this
# repository) built in its dev image (kledg/README.md there). Modules are
# compiled with --autotest: the Catala interpreter runs each #[test] scope and
# its results become assertions in the generated code (test/package/law.test.ts).
set -eu
. "$(dirname "$0")/catala.sh"
out=$root/src/generated

# The structure of the articles in Catala, with kledghq/law-tools when it is
# checked out (the CI runs it on every pull request in any case).
if LAW_TOOLS_QUIET=1 "$root/scripts/tools.sh" --found; then
  "$root/scripts/tools.sh" law.py check --structure-only >/dev/null
else
  echo "kledghq/law-tools not found: the structure check is left to the CI" >&2
fi
rm -rf "$out"
mkdir -p "$out"

in_catala '
  opts="--runtime @kledg/catala-runtime --import-ext=.js"
  # --autotest runs the interpreter, which needs the modules an article uses
  # compiled: clerk run compiles them.
  for f in $MODULES; do clerk run $f >/dev/null; done
  for f in $MODULES; do
    m=$(head -1 "$f" | sed -E "s/> Module ([A-Za-z0-9_]+).*/\1/")
    catala typescript $opts --stdlib=_build/libcatala $INCS --autotest "$f" -o src/generated/$m.ts
  done
  cd /src/stdlib
  for f in *_fr.catala_fr; do
    m=$(grep -m1 "^> Module" "$f" | sed -E "s/> Module ([A-Za-z0-9_]+).*/\1/")
    catala typescript $opts --no-stdlib -I . "$f" -o /law/src/generated/$m.ts
  done
'

# Source positions: the link modules/cgi_287.catala_fr -> the article file.
# One sed script holds every link, applied once to each file (one sed per
# link and file took hours).
subst=$(mktemp)
for l in "$root"/modules/*.catala_fr; do
  target=$(readlink "$l" | sed 's#^\.\./##')
  printf 's#"modules/%s"#"%s"#g\n' "$(basename "$l")" "$target" >> "$subst"
done
for f in "$out"/*.ts; do
  sed -f "$subst" "$f" > "$f.tmp" && mv "$f.tmp" "$f"
done
rm -f "$subst"

# A part of a form held in several millésimes takes its enumerations and
# structures from the module of the types of the part
# (formulaires/<service>/<form>/article_<part>_types.catala_fr): the module of
# each millésime exports them too, as if it declared them.
for f in $(grep -rlE '^> Usage de [A-Za-z0-9_]+_types$' "$root/formulaires" --include='*.catala_fr'); do
  case "$f" in */[0-9][0-9][0-9][0-9]/article_*) ;; *) continue ;; esac
  m=$(head -1 "$f" | sed -E 's/> Module ([A-Za-z0-9_]+).*/\1/')
  for t in $(sed -nE 's/^> Usage de ([A-Za-z0-9_]+_types)$/\1/p' "$f"); do
    printf "export * from './%s.js'\n" "$t" >> "$out/$m.ts"
  done
done

# Hand-written parts of the stdlib, importing the published runtime
# (@kledg/catala-runtime, a dependency of this package).
# (stdlib/typescript/date_internal.ts is the module Date_internal.)
for f in "$catala_repo"/stdlib/typescript/*.ts; do
  b=$(basename "$f")
  m=$(printf %s "$b" | cut -c1 | tr a-z A-Z)$(printf %s "$b" | cut -c2-)
  sed "s#from '@catala-lang/catala-runtime'#from '@kledg/catala-runtime'#" "$f" > "$out/$m"
done

# The public face of each module (src/modules), without its test scopes.
node "$root/scripts/modules.mjs"

commit=$(git -C "$catala_repo" rev-parse --short HEAD)
node "$root/scripts/manifest.mjs" write "$commit"
echo "Generated with kledghq/catala@$commit"
