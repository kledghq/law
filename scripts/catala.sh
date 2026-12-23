# Sourced by run.sh and generate.sh: runs a shell script in the Catala dev
# image, with this repository at /law, the fork at /src, the Catala stdlib
# built in /law/_build/libcatala, MODULES and INCS.
#
# An article in Catala is its own file, article_287.catala_fr, starting with
# "> Module Cgi_287". Catala reads only .catala_fr files named after their
# module: modules/ holds one link per article (cgi_287.catala_fr ->
# ../codes/.../article_287.catala_fr); the folder is not in git, law.py links
# writes it before each run. MODULES lists the
# links, INCS is "-I modules", and clerk.toml includes modules/. The
# modules of test/openfisca/ (OpenFisca parameters, scripts/openfisca.py) are
# included the same way.
root=$(cd "$(dirname "$0")/.." && pwd)
catala_repo=${CATALA_REPO:-$(cd "$root/.." && pwd)/catala}
image=${CATALA_IMAGE:-kledg-catala-dev}

in_catala() {
  python3 -I "$root/scripts/law.py" links
  docker run --rm -v "$catala_repo":/src -v "$root":/law "$image" sh -ec '
    export PATH=/src/_install/bin:$PATH
    cd /law
    MODULES=$(ls modules/*.catala_fr test/openfisca/*.catala_fr | sort)
    INCS="-I modules -I test/openfisca"
    [ -d _build/libcatala ] || clerk start >/dev/null
    '"$1"
}
