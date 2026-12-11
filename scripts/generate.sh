#!/bin/sh
# Regenerates src/generated and src/runtime from the Catala modules of
# regles/ (and the articles of codes/ they include), with the TypeScript
# backend of the Catala fork (https://github.com/kledghq/catala, branch
# typescript-backend), and writes manifest.json.
#
# Needs a checkout of the fork (CATALA_REPO, default ../catala next to this
# repository) built in its dev image (kledg/README.md there). Modules are
# compiled with --autotest: the Catala interpreter runs each #[test] scope and
# its results become assertions in the generated code (test/law.test.ts).
set -eu
. "$(dirname "$0")/catala.sh"
out=$root/src/generated
rt=$root/src/runtime

python3 -I "$root/scripts/law.py" check --structure-only >/dev/null
rm -rf "$out" "$rt"
mkdir -p "$out" "$rt"

in_catala '
  opts="--plugin-dir=/src/_build/default/compiler/plugins --runtime ../runtime --import-ext="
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

# Source positions: "regles/x/../../codes/..." -> "codes/..."
for f in "$out"/*.ts; do
  sed -E 's#"regles/[^"]*/\.\./\.\./\.\./(codes/[^"]*)"#"\1"#g' "$f" > "$f.tmp" && mv "$f.tmp" "$f"
done
# Hand-written parts of the stdlib and the runtime, extensionless imports.
for f in "$catala_repo"/stdlib/typescript/*.ts; do
  sed "s#from '@kledg/catala-runtime'#from '../runtime'#" "$f" > "$out/$(basename "$f")"
done
for f in dates.ts runtime.ts index.ts; do
  sed "s#from './\([a-z]*\)\.js'#from './\1'#g" "$catala_repo/runtimes/typescript/src/$f" > "$rt/$f"
done

commit=$(git -C "$catala_repo" rev-parse --short HEAD)
node "$root/scripts/manifest.mjs" write "$commit"
echo "Generated with kledghq/catala@$commit"
