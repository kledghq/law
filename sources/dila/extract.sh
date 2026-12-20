#!/bin/sh
# Extract every code in force from a DILA LEGI archive (full or daily) into
# ../codes (legi/global/code_et_TNC_en_vigueur/code_en_vigueur), and apply
# the deletions a daily archive lists.
# Usage: extract.sh <archive.tar.gz>
set -eu
ROOT="${LEGI_ROOT:-$HOME/legal-data/legi}"
DEST="$ROOT/codes"
mkdir -p "$DEST"
TMP="$(mktemp -d "$ROOT/tmp.XXXXXX")"
tar -xzf "$1" -C "$TMP" --include='*liste_suppression_legi.dat' --include='*/code_et_TNC_en_vigueur/code_en_vigueur/*' 2>/dev/null || true
if ! find "$TMP" -path "*/legi/global" -type d | grep -q .; then rm -rf "$TMP"; echo "no code content in $1" >&2; basename "$1" >> "$ROOT/applied.txt"; exit 0; fi
# Daily archives wrap content in a <timestamp>/ folder; normalise both layouts.
find "$TMP" -path '*/legi/global' -type d | while read -r g; do
  rsync -a "$g/" "$DEST/global/"
done
# Apply deletions listed by DILA (paths relative to the archive root, ending in the id).
find "$TMP" -name liste_suppression_legi.dat | while read -r list; do
  while read -r p; do
    case "$p" in legi/global/code_et_TNC_en_vigueur/code_en_vigueur/*)
      rm -rf "$DEST/global/${p#legi/global/}" "$DEST/global/${p#legi/global/}.xml";;
    esac
  done < "$list"
done
rm -rf "$TMP"
basename "$1" >> "$ROOT/applied.txt"
