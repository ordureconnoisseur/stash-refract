# The development plugin

The tag bundle is not in `refract.yml` yet. Until it is, it loads from a
plugin of its own so this lane never writes to the theme's deploy
directory, which another lane owns.

Copy these two files plus the built `dist/` output into
`C:\Users\ethork\.stash\plugins\refract-tag-dev\`:

```
refract-tag-dev.yml
dev-seed.js
refract-tag.js      (from pages-tag/dist)
refract-tag.css     (from pages-tag/dist)
```

Then `bash pages-tag/deploy-dev.sh` after every build: it copies the
dist, verifies both files by hash, and asks Stash to reload plugins.

`dev-seed.js` sets two keys. `refract.ownTagPage` is the real switch,
which lives in `refract.js` and so has no UI here. `refract.tagPageDevMount`
is not a setting: Stash v0.31.1 has no `TagPage` override point, so
without it the page cannot appear on the Stash running here at all. See
`../src/tag/DevMount.tsx` and the lane's build log. Neither key is
overwritten when it already has a value, so setting either to "0" from
the console sticks.

At release time the two dist files move into the theme's own manifest,
the development mount is deleted, and this directory goes away.
