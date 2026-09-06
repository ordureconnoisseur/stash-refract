#!/usr/bin/env bash
# Copy this lane's committed dist into its OWN development plugin and ask
# Stash to reload plugins. The theme's deploy directory
# (.stash/plugins/refract) belongs to another lane and is never touched
# from here.
set -eu
SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/dist"
DST="${REFRACT_TAG_DEV:-C:/Users/ethork/.stash/plugins/refract-tag-dev}"
[ -d "$SRC" ] || { echo "no dist at $SRC, run the build first" >&2; exit 2; }
[ -d "$DST" ] || { echo "no dev plugin dir at $DST" >&2; exit 2; }

cp "$SRC/refract-tag.js" "$DST/refract-tag.js"
cp "$SRC/refract-tag.css" "$DST/refract-tag.css"

for f in refract-tag.js refract-tag.css; do
  a=$(sha256sum < "$SRC/$f" | cut -d' ' -f1)
  b=$(sha256sum < "$DST/$f" | cut -d' ' -f1)
  [ "$a" = "$b" ] || { echo "copy mismatch: $f" >&2; exit 1; }
  echo "  $f  ${a:0:12}"
done

curl -s -m 15 -X POST http://127.0.0.1:9998/graphql \
  -H "Content-Type: application/json" \
  -d '{"query":"mutation { reloadPlugins }"}'
echo
