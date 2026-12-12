#!/bin/sh
# Regenerates src/generated and src/runtime from the articles in Catala
# (modules/ links each one), with the TypeScript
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
  opts="--runtime ../runtime --import-ext="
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
for l in "$root"/modules/*.catala_fr; do
  target=$(readlink "$l" | sed 's#^\.\./##')
  for f in "$out"/*.ts; do
    sed "s#\"modules/$(basename "$l")\"#\"$target\"#g" "$f" > "$f.tmp" && mv "$f.tmp" "$f"
  done
done

# Hand-written parts of the stdlib and the runtime, extensionless imports.
# (stdlib/typescript/date_internal.ts is the module Date_internal.)
for f in "$catala_repo"/stdlib/typescript/*.ts; do
  b=$(basename "$f")
  m=$(printf %s "$b" | cut -c1 | tr a-z A-Z)$(printf %s "$b" | cut -c2-)
  sed "s#from '@catala-lang/catala-runtime'#from '../runtime'#" "$f" > "$out/$m"
done
for f in dates.ts runtime.ts index.ts; do
  sed "s#from './\([a-z]*\)\.js'#from './\1'#g" "$catala_repo/runtimes/typescript/src/$f" > "$rt/$f"
done

commit=$(git -C "$catala_repo" rev-parse --short HEAD)
node "$root/scripts/manifest.mjs" write "$commit"
echo "Generated with kledghq/catala@$commit"
