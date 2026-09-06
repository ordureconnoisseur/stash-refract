#!/usr/bin/env bash
# Copy this lane's built dist into its OWN development plugin and ask
# Stash to reload plugins. The theme's deploy directory
# (.stash/plugins/refract) belongs to another lane and is never touched
# from here.
set -eu
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SRC="$HERE/dist"
DST="${REFRACT_STUDIO_DEV:-C:/Users/ethork/.stash/plugins/refract-studio-dev}"
# The stylesheet ships as its own plugin so it loads AFTER the theme.
# Stash loads plugin assets in DESCENDING id order, measured on the live
# server: refract-studio-dev, refract, performerSource, multiView,
# library-sorter, advancedRating. So the script half loads before the
# theme, which is what makes its patch the outer one, and the stylesheet
# half needs an id that sorts BEFORE "refract" to load after it. Without
# this the theme's deployed copy of this same stylesheet beat every rule
# the lane edited, at equal specificity, with nothing to say so.
DSTC="${REFRACT_STUDIO_DEV_CSS:-C:/Users/ethork/.stash/plugins/aaa-refract-studio-dev-css}"
[ -d "$SRC" ] || { echo "no dist at $SRC, run the build first" >&2; exit 2; }
mkdir -p "$DST"
cp "$HERE/dev-plugin/refract-studio-dev.yml" "$DST/refract-studio-dev.yml"
cp "$HERE/dev-plugin/dev-seed.js" "$DST/dev-seed.js"
cp "$SRC/refract-studio.js" "$DST/refract-studio.js"
mkdir -p "$DSTC"
cp "$HERE/dev-plugin/aaa-refract-studio-dev-css.yml" "$DSTC/aaa-refract-studio-dev-css.yml"
cp "$SRC/refract-studio.css" "$DSTC/refract-studio.css"

for f in refract-studio.js refract-studio.css; do
  d="$DST"; [ "$f" = "refract-studio.css" ] && d="$DSTC"
  a=$(sha256sum < "$SRC/$f" | cut -d' ' -f1)
  b=$(sha256sum < "$d/$f" | cut -d' ' -f1)
  [ "$a" = "$b" ] || { echo "copy mismatch: $f" >&2; exit 1; }
  echo "  $f  ${a:0:12}"
done

curl -s -m 15 -X POST http://127.0.0.1:9998/graphql \
  -H "Content-Type: application/json" \
  -d '{"query":"mutation { reloadPlugins }"}'
echo
