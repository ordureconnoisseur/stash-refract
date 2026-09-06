# refract-studio-dev

The development plugin for the owned studio page lane.

It is TWO plugins, and the reason is load order. Stash serves plugin
assets in descending id order, measured on the live server:
`refract-studio-dev`, `refract`, `performerSource`, `multiView`,
`library-sorter`, `advancedRating`. The theme's deploy directory also
carries a copy of this bundle, so both halves are loaded twice while a
lane is working:

- the SCRIPT must load before the theme, because the patch that
  registers first is the outer one, and the lane's build has to be the
  one that decides;
- the STYLESHEET must load after the theme, or the theme's copy wins
  every rule the lane has edited, at equal specificity, with nothing on
  screen or in the file to say so. That cost one wrong reading here: a
  type change measured as not applied when it had shipped correctly.

So `refract-studio-dev` carries the script and
`aaa-refract-studio-dev-css` carries the stylesheet, and the `aaa` is
load order rather than decoration.

`deploy-dev.sh` beside this folder writes both, verifies each copy by
hash and reloads plugins. A colon inside a `description:` breaks the
manifest silently and the plugin then does not appear in `{ plugins }`
at all; both files use a folded block scalar for that reason.

The theme's own deploy directory (`.stash\plugins\refract`) belongs to
another lane and is never written from here.
