#!/bin/sh
# Build the LEGI database the scripts read (law.py, kledg.py...) from the DILA
# open data only: https://echanges.dila.gouv.fr/OPENDATA, no Légifrance site,
# no account. Run by .github/workflows/law-watch.yml every week, and by hand.
#
#   LEGI_ROOT=/data/legi JORF_ROOT=/data/jorf sources/dila/fetch.sh
#
# It downloads the latest full archive of LEGI and of JORF (Freemium_*_global)
# and every daily archive published after it, keeps the archives it already
# has, then rebuilds LEGI_ROOT from scratch: the codes in force (codes/), the
# titles of the uncodified texts, the texts listed in tracked.tsv (textes/)
# and LEGI_ROOT/legi.sqlite. The rebuild deletes LEGI_ROOT/codes, textes and
# legi.sqlite: point LEGI_ROOT at a folder of its own.
#
# The archives are read with bsdtar (tar on macOS, libarchive-tools on Linux):
# the scripts use its --include option.
set -eu
HERE="$(cd "$(dirname "$0")" && pwd)"
LEGI_ROOT="${LEGI_ROOT:-$HOME/legal-data/legi}"
JORF_ROOT="${JORF_ROOT:-$HOME/legal-data/jorf}"
export LEGI_ROOT JORF_ROOT
BASE=https://echanges.dila.gouv.fr/OPENDATA
PY="${PYTHON:-python3}"

# fetch <LEGI|JORF> <folder>: the latest full archive into <folder>/full and
# the daily archives after it into <folder>/daily; older ones are removed.
fetch() {
  set_="$1" dir="$2" lower="$(echo "$1" | tr 'A-Z' 'a-z')"
  mkdir -p "$dir/full" "$dir/daily"
  listing="$(curl -sSf --retry 5 --retry-delay 30 -m 120 "$BASE/$set_/")"
  full="$(echo "$listing" | grep -o "Freemium_${lower}_global_[0-9-]*\.tar\.gz" | sort -u | tail -1)"
  [ -n "$full" ] || { echo "no full archive in $BASE/$set_/" >&2; exit 1; }
  stamp="${full#Freemium_${lower}_global_}"; stamp="${stamp%.tar.gz}"
  for f in "$dir"/full/*.tar.gz; do [ -e "$f" ] && [ "$(basename "$f")" != "$full" ] && rm -f "$f"; done
  if [ ! -s "$dir/full/$full" ]; then
    echo "download $full"
    curl -sSf --retry 5 --retry-delay 30 -o "$dir/full/$full.part" "$BASE/$set_/$full"
    mv "$dir/full/$full.part" "$dir/full/$full"
  fi
  for f in "$dir"/daily/*.tar.gz; do
    [ -e "$f" ] || continue
    b="$(basename "$f" .tar.gz)"; [ "${b#${set_}_}" \> "$stamp" ] || rm -f "$f"
  done
  echo "$listing" | grep -o "${set_}_[0-9-]*\.tar\.gz" | sort -u | while read -r f; do
    b="${f%.tar.gz}"; [ "${b#${set_}_}" \> "$stamp" ] || continue
    [ -s "$dir/daily/$f" ] && continue
    curl -sSf --retry 5 --retry-delay 30 -o "$dir/daily/$f.part" "$BASE/$set_/$f"
    gzip -t "$dir/daily/$f.part" && mv "$dir/daily/$f.part" "$dir/daily/$f"
  done
  echo "$set_: $full and $(ls "$dir/daily" | wc -l | tr -d ' ') daily archives"
}

fetch LEGI "$LEGI_ROOT"
fetch JORF "$JORF_ROOT"

# Rebuild from scratch, archives in order.
rm -rf "$LEGI_ROOT/codes" "$LEGI_ROOT/textes" "$LEGI_ROOT/legi.sqlite" "$LEGI_ROOT/applied.txt"
mkdir -p "$LEGI_ROOT/textes/legi/global"
for a in "$LEGI_ROOT"/full/*.tar.gz "$LEGI_ROOT"/daily/*.tar.gz; do
  [ -e "$a" ] || continue
  "$HERE/extract.sh" "$a"
  # The version file of every uncodified text: its title, nature and number.
  tmp="$(mktemp -d "$LEGI_ROOT/tmp.XXXXXX")"
  tar -xzf "$a" -C "$tmp" --include='*/TNC_*/*/texte/version/*' 2>/dev/null || true
  find "$tmp" -path '*/legi/global' -type d | while read -r g; do rsync -a "$g/" "$LEGI_ROOT/textes/legi/global/"; done
  rm -rf "$tmp"
done
"$PY" -I "$HERE/legi.py" index
jorf_ids="$(awk -F'\t' '$1 == "jorf" { print $2 }' "$HERE/tracked.tsv")"
legi_ids="$(awk -F'\t' '$1 == "legi" { print $2 }' "$HERE/tracked.tsv")"
# shellcheck disable=SC2086
[ -z "$jorf_ids" ] || "$PY" -I "$HERE/textes.py" jorf $jorf_ids >/dev/null
"$PY" -I "$HERE/textes.py" titles
# shellcheck disable=SC2086
[ -z "$legi_ids" ] || "$PY" -I "$HERE/textes.py" extract $legi_ids >/dev/null
echo "legi.sqlite: $(sqlite3 "$LEGI_ROOT/legi.sqlite" "SELECT count(*) FROM code") codes and texts, last archive $(ls "$LEGI_ROOT/daily" | tail -1)"
