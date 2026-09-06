#!/usr/bin/env bash
# Copy this lane's committed dist into its OWN development plugin and ask
# Stash to reload plugins. The theme's deploy directory
# (.stash/plugins/refract) belongs to another lane and is never touched
# from here.
#
# REFRACT_GROUP_DEV points the copy somewhere else, which is how the
# fixture Stash this lane measures against is fed: its plugin directory
# is under the lane's scratch, not under .stash.
# STASH_GQL is the endpoint told to reload (the fixture, or the auth
# proxy on 9998 in front of the real one).
set -eu
SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/dist"
DST="${REFRACT_GROUP_DEV:-C:/Users/ethork/.stash/plugins/refract-group-dev}"
GQL="${STASH_GQL:-http://127.0.0.1:9998/graphql}"
[ -d "$SRC" ] || { echo "no dist at $SRC, run the build first" >&2; exit 2; }
[ -d "$DST" ] || { echo "no dev plugin dir at $DST" >&2; exit 2; }

cp "$SRC/refract-group.js" "$DST/refract-group.js"
cp "$SRC/refract-group.css" "$DST/refract-group.css"

for f in refract-group.js refract-group.css; do
  a=$(sha256sum < "$SRC/$f" | cut -d' ' -f1)
  b=$(sha256sum < "$DST/$f" | cut -d' ' -f1)
  [ "$a" = "$b" ] || { echo "copy mismatch: $f" >&2; exit 1; }
  echo "  $f  ${a:0:12}"
done

curl -s -m 15 -X POST "$GQL" \
  -H "Content-Type: application/json" \
  -d '{"query":"mutation { reloadPlugins }"}'
echo
