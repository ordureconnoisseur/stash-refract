#!/usr/bin/env bash
# Copy the committed dist into this lane's DEV plugin directory and reload plugins.
#
# The theme's own deploy directory (.stash/plugins/refract) is a shared
# resource owned by whichever lane has taken it; this lane never touches it.
# refract-scenegrid-dev is a separate plugin that loads nothing but this
# bundle, so the scene grid can be tested against whatever refract.js happens
# to be live.
#
#   bash grid-scenes/deploy.sh
set -eu

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DEST="${REFRACT_SCENEGRID_DEV_DIR:-C:/Users/ethork/.stash/plugins/refract-scenegrid-dev}"

[ -f "$HERE/dist/refract-scenegrid.js" ] || { echo "no dist; run the build first" >&2; exit 1; }
mkdir -p "$DEST"
# The bundle reads Pixi off window.RefractPixi (../pixi), so the shared copy
# goes along and the dev plugin's yml lists refract-pixi.js first.
cp "$HERE/../pixi/dist/refract-pixi.js" "$HERE/dist/refract-scenegrid.js" "$HERE/dist/refract-scenegrid.css" "$DEST/"
cp "$HERE/refract-scenegrid-dev.yml" "$DEST/refract-scenegrid-dev.yml"

echo "deployed:"
for f in refract-pixi.js refract-scenegrid.js refract-scenegrid.css; do
  printf '  %s  %s\n' "$(sha256sum < "$DEST/$f" | cut -c1-12)" "$f"
done

curl -s -m 10 "${STASH_ORIGIN:-http://localhost:9998}/graphql" \
  -H 'Content-Type: application/json' \
  -d '{"query":"mutation { reloadPlugins }"}'
echo
