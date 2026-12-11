# Sourced by run.sh and generate.sh: runs a shell script in the Catala dev
# image, with this repository at /law, the fork at /src, the Catala stdlib
# built in /law/_build/libcatala, MODULES (the module files of regles/) and
# INCS (their -I flags).
root=$(cd "$(dirname "$0")/.." && pwd)
catala_repo=${CATALA_REPO:-$(cd "$root/.." && pwd)/catala}
image=${CATALA_IMAGE:-kledg-catala-dev}

in_catala() {
  docker run --rm -v "$catala_repo":/src -v "$root":/law "$image" sh -ec '
    export PATH=/src/_install/bin:$PATH
    cd /law
    MODULES=$(grep -rl --include="*.catala_fr" -m1 "^> Module " regles | sort)
    INCS=""
    for d in $(for m in $MODULES; do dirname $m; done | sort -u); do INCS="$INCS -I $d"; done
    [ -d _build/libcatala ] || clerk start >/dev/null
    '"$1"
}
