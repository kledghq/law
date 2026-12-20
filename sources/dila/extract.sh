#!/bin/sh
# Apply one DILA LEGI archive (full or daily) to LEGI_ROOT: the codes in force
# into codes/ (legi/global/code_et_TNC_en_vigueur/code_en_vigueur), with the
# deletions a daily archive lists, and the version file of every uncodified
# text (its title, nature and number) into textes/legi/global.
# Usage: extract.sh <archive.tar.gz>
set -eu
ROOT="${LEGI_ROOT:-$HOME/legal-data/legi}"
DEST="$ROOT/codes"
TEXTES="$ROOT/textes/legi/global"
CODES=code_et_TNC_en_vigueur/code_en_vigueur
mkdir -p "$DEST/global" "$TEXTES"
TMP="$(mktemp -d "$ROOT/tmp.XXXXXX")"
tar -xzf "$1" -C "$TMP" --include='*liste_suppression_legi.dat' --include="*/$CODES/*" --include='*/TNC_*/*/texte/version/*' 2>/dev/null || true
# Daily archives wrap content in a <timestamp>/ folder; normalise both layouts.
find "$TMP" -path '*/legi/global' -type d | while read -r g; do
  if [ -d "$g/$CODES" ] && [ ! -d "$DEST/global/$CODES" ]; then
    # The first archive (the full one): move, it is gigabytes.
    mkdir -p "$(dirname "$DEST/global/$CODES")"
    mv "$g/$CODES" "$DEST/global/$CODES"
  elif [ -d "$g/$CODES" ]; then
    rsync -a "$g/$CODES/" "$DEST/global/$CODES/"
    rm -rf "${g:?}/$CODES"
  fi
  rsync -a "$g/" "$TEXTES/"
done
# Apply deletions listed by DILA (paths relative to the archive root, ending in the id).
find "$TMP" -name liste_suppression_legi.dat | while read -r list; do
  while read -r p; do
    case "$p" in legi/global/$CODES/*)
      rm -rf "$DEST/global/${p#legi/global/}" "$DEST/global/${p#legi/global/}.xml";;
    esac
  done < "$list"
done
rm -rf "$TMP"
