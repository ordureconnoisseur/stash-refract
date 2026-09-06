#!/usr/bin/env bash
# Build the three grid bundles and copy them into THIS lane's dev plugin with
# their setting keys rewritten, so they can run beside the deployed theme
# (which already ships all three) without either fighting for the patch point.
#
# The theme's own deploy directory is a shared resource and this lane never
# touches it. With the theme's keys off and this plugin's keys on, the
# deployed bundle's gate delegates through `next` to ours.
#
#   bash docs/briefs/scenegrid-fixes/deploy-dev.sh
set -eu

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
DEST="${REFRACT_SGFIX_DEV_DIR:-C:/Users/ethork/.stash/plugins/refract-sgfix-dev}"
mkdir -p "$DEST"

build() {
  ( cd "$HERE/$1" && npx tsc --noEmit && npx vite build >/dev/null )
}

copy() { # <src js> <src css> <name> <old key> <new key>
  sed "s/$4/$5/g" "$1" > "$DEST/$3.js"
  cp "$2" "$DEST/$3.css"
  if grep -q "$4" "$DEST/$3.js"; then echo "key rewrite FAILED for $3" >&2; exit 1; fi
  if ! grep -q "$5" "$DEST/$3.js"; then echo "new key missing in $3" >&2; exit 1; fi
}

build grid-scenes
build grid
build grid-entities

copy "$HERE/grid-scenes/dist/refract-scenegrid.js" "$HERE/grid-scenes/dist/refract-scenegrid.css" \
     refract-scenegrid refract.webglSceneGrid refract.sgfixScene
copy "$HERE/grid/dist/refract-grid.js" "$HERE/grid/dist/refract-grid.css" \
     refract-grid refract.webglPerformerGrid refract.sgfixPerf
copy "$HERE/grid-entities/dist/refract-entitygrids.js" "$HERE/grid-entities/dist/refract-entitygrids.css" \
     refract-entitygrids refract.webglEntityGrids refract.sgfixEnt

cat > "$DEST/refract-sgfix-dev.yml" <<'YML'
name: Refract scene grid fixes (dev)
version: 0.1.0
description: Development-only plugin for the scenegrid-fixes lane. Loads the three grid bundles with their setting keys rewritten so they never collide with the deployed theme's copies.
ui:
  javascript:
    - refract-scenegrid.js
    - refract-grid.js
    - refract-entitygrids.js
  css:
    - refract-scenegrid.css
    - refract-grid.css
    - refract-entitygrids.css
YML

echo "deployed to $DEST:"
for f in refract-scenegrid.js refract-grid.js refract-entitygrids.js; do
  printf '  %s  %s\n' "$(sha256sum < "$DEST/$f" | cut -c1-12)" "$f"
done
curl -s -m 15 "${STASH_ORIGIN:-http://localhost:9998}/graphql" \
  -H 'Content-Type: application/json' -d '{"query":"mutation { reloadPlugins }"}'
echo
