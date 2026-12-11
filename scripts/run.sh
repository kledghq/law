#!/bin/sh
# Runs every #[test] scope of an article module with the Catala interpreter
# (clerk run, which first compiles the modules it uses), while
# writing an article: scripts/run.sh codes/.../cgi_287.catala_fr
# (all modules without argument). Prints each result; fails on the first
# failed assertion.
set -eu
. "$(dirname "$0")/catala.sh"
in_catala '
  targets="'"${1:-}"'"; [ -n "$targets" ] || targets=$MODULES
  for f in $targets; do
    echo "== $f"
    clerk run $f
  done
'
