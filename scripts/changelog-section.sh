#!/bin/sh
# Prints the section of CHANGELOG.md for a version (scripts/changelog-section.sh
# 0.48.0), without its heading: the notes of the GitHub release. Fails when
# CHANGELOG.md has no "## 0.48.0" section or when it is empty.
set -eu
v=${1:?usage: changelog-section.sh VERSION}
root=$(cd "$(dirname "$0")/.." && pwd)
notes=$(awk -v v="$v" '
  /^## / { if (found) exit; if ($2 == v) { found = 1; next } }
  found { print }
' "$root/CHANGELOG.md" | sed -e '/./,$!d')
[ -n "$(printf '%s' "$notes" | tr -d '[:space:]')" ] || { echo "CHANGELOG.md has no section for $v" >&2; exit 1; }
printf '%s\n' "$notes"
