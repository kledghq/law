#!/bin/sh
# Vercel "Ignored Build Step" for law.kledg.com: exit 1 builds, exit 0 skips.
# The reference documents the published package, so it is rebuilt only for
# a release: when package.json's version differs from the one of the last
# deployment (VERCEL_GIT_PREVIOUS_SHA), on main; or when the site's own build
# changed (vercel.json, this script, scripts/docs.mjs,
# scripts/site/). A redeploy from the Vercel
# dashboard still builds. When the previous commit is unknown or outside
# the shallow clone, build (safe default).
[ "${VERCEL_GIT_COMMIT_REF:-main}" = "main" ] || exit 0
prev=${VERCEL_GIT_PREVIOUS_SHA:-}
[ -n "$prev" ] && git cat-file -e "$prev^{commit}" 2>/dev/null || exit 1
git diff --quiet "$prev" HEAD -- vercel.json scripts/vercel-ignore.sh scripts/docs.mjs scripts/site || { echo "reference: build files changed"; exit 1; }
old=$(git show "$prev:package.json" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s).version))')
new=$(node -p 'require("./package.json").version')
echo "reference: deployed $old, now $new"
[ "$old" != "$new" ] && exit 1
exit 0
