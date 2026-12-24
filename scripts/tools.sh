#!/bin/sh
# Runs a script of kledghq/law-tools on this checkout of the law:
#   scripts/tools.sh law.py check
#   scripts/tools.sh sources/legi/fetch.sh
#   scripts/tools.sh --found   (exit 0 when the tools are checked out)
# The tools are found in LAW_TOOLS, else in a folder law-tools or
# kledg-law-tools next to this repository.
set -eu
root=$(cd "$(dirname "$0")/.." && pwd)
tools=${LAW_TOOLS:-}
if [ -z "$tools" ]; then
  for d in "$root/../law-tools" "$root/../kledg-law-tools"; do
    if [ -f "$d/sync/law.py" ]; then tools=$(cd "$d" && pwd); break; fi
  done
fi
if [ -z "$tools" ] || [ ! -f "$tools/sync/law.py" ]; then
  [ -n "${LAW_TOOLS_QUIET:-}" ] || echo "kledghq/law-tools not found: clone it next to this repository or set LAW_TOOLS" >&2
  exit 1
fi
# scripts/tools.sh --found: is law-tools checked out?
[ "${1:-}" != --found ] || exit 0
export LAW_REPO="$root"
script=$1
shift
case "$script" in
  *.py) case "$script" in */*) exec python3 -I "$tools/$script" "$@";; *) exec python3 -I "$tools/sync/$script" "$@";; esac;;
  *) exec "$tools/$script" "$@";;
esac
