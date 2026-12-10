#!/bin/sh
# Regenerates src/generated and src/runtime from the Catala modules of
# droit/, with the TypeScript backend of the Catala fork
# (https://github.com/kledghq/catala, branch typescript-backend), and writes
# manifest.json.
#
# Needs a checkout of the fork (CATALA_REPO, default ../catala next to this
# repository) built in its dev image (kledg/README.md there). Modules are
# compiled with --autotest: the Catala interpreter runs each #[test] scope and
# its results become assertions in the generated code (test/autotest.test.ts).
set -eu
root=$(cd "$(dirname "$0")/.." && pwd)
catala_repo=${CATALA_REPO:-$(cd "$root/.." && pwd)/catala}
image=${CATALA_IMAGE:-kledg-catala-dev}
out=$root/src/generated
rt=$root/src/runtime

python3 -I "$root/scripts/check_law.py" --structure-only >/dev/null
rm -rf "$out" "$rt"
mkdir -p "$out" "$rt"

docker run --rm -v "$catala_repo":/src -v "$root":/law "$image" sh -ec '
  export PATH=/src/_install/bin:$PATH
  plugins=/src/_build/default/compiler/plugins
  opts="--plugin-dir=$plugins --runtime ../runtime --import-ext="
  cd /law
  modules=$(grep -rl --include="*.catala_fr" -m1 "^> Module " droit | sort)
  incs=""
  for d in $(for m in $modules; do dirname $m; done | sort -u); do incs="$incs -I $d"; done
  # The interpreter (--autotest) needs the stdlib compiled for OCaml: any
  # clerk run builds it into _build.
  rm -rf _build && clerk run $(echo $modules | cut -d" " -f1) >/dev/null
  for f in $modules; do
    m=$(head -1 "$f" | sed -E "s/> Module ([A-Za-z0-9_]+).*/\1/")
    catala typescript $opts --stdlib=_build/libcatala $incs --autotest "$f" -o /law/src/generated/$m.ts
  done
  rm -rf _build _targets
  cd /src/stdlib
  for f in *_fr.catala_fr; do
    m=$(grep -m1 "^> Module" "$f" | sed -E "s/> Module ([A-Za-z0-9_]+).*/\1/")
    catala typescript $opts --no-stdlib -I . "$f" -o /law/src/generated/$m.ts
  done
'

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
