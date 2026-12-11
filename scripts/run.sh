#!/bin/sh
# Runs every #[test] scope of a module with the Catala interpreter, while
# writing a rule: scripts/run.sh regles/tva/periodicite_ca3/tva_periodicite_ca3.catala_fr
# (all modules without argument). Prints each result; fails on the first
# failed assertion.
set -eu
. "$(dirname "$0")/catala.sh"
in_catala '
  targets="'"${1:-}"'"; [ -n "$targets" ] || targets=$MODULES
  for f in $targets; do
    dir=$(dirname $f)
    for s in $(cat $dir/*.catala_fr | grep -A1 "^#\[test\]" | sed -n "s/^déclaration champ d.application \([^: ]*\).*/\1/p"); do
      echo "== $f $s"
      catala interpret --stdlib=_build/libcatala $INCS --scope $s $f
    done
  done
'
