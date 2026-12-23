#!/bin/sh
# Runs every #[test] scope of an article module with the Catala interpreter
# (clerk run, which first compiles the modules it uses), while
# writing an article: scripts/run.sh codes/.../article_287.catala_fr (or a
# module of test/openfisca/)
# (all modules without argument). Prints each result; fails on the first
# failed assertion.
set -eu
. "$(dirname "$0")/catala.sh"
in_catala '
  targets=$MODULES
  if [ -n "'"${1:-}"'" ]; then
    m=$(head -1 "'"${1:-}"'" | sed -E "s/^> Module ([A-Za-z0-9_]+).*/\1/" | tr A-Z a-z)
    targets=modules/$m.catala_fr
    [ -e "$targets" ] || targets=test/openfisca/$m.catala_fr
  fi
  for f in $targets; do
    echo "== $f"
    clerk run $f
  done
'
