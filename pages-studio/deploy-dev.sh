#!/usr/bin/env bash
# Copy this lane's built dist into its OWN development plugin and ask
# Stash to reload plugins. The theme's deploy directory
# (.stash/plugins/refract) belongs to another lane and is never touched
# from here.
set -eu
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SRC="$HERE/dist"
DST="${REFRACT_STUDIO_DEV:-C:/Users/ethork/.stash/plugins/refract-studio-dev}"
[ -d "$SRC" ] || { echo "no dist at $SRC, run the build first" >&2; exit 2; }
mkdir -p "$DST"
cp "$HERE/dev-plugin/refract-studio-dev.yml" "$DST/refract-studio-dev.yml"
cp "$HERE/dev-plugin/dev-seed.js" "$DST/dev-seed.js"
cp "$SRC/refract-studio.js" "$DST/refract-studio.js"
cp "$SRC/refract-studio.css" "$DST/refract-studio.css"

for f in refract-studio.js refract-studio.css; do
  a=$(sha256sum < "$SRC/$f" | cut -d' ' -f1)
  b=$(sha256sum < "$DST/$f" | cut -d' ' -f1)
  [ "$a" = "$b" ] || { echo "copy mismatch: $f" >&2; exit 1; }
  echo "  $f  ${a:0:12}"
done

curl -s -m 15 -X POST http://127.0.0.1:9998/graphql \
  -H "Content-Type: application/json" \
  -d '{"query":"mutation { reloadPlugins }"}'
echo
