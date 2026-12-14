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

`dev-seed.js` sets `refract.ownTagPage`, the real switch, which lives in
`refract.js` and so has no UI here. It is not overwritten when it
already has a value, so setting it to "0" from the console sticks. The
page needs Stash v0.32.0 or later, the first release with the `TagPage`
override point; the development mount that stood in for it on v0.31.x
went in 1.26.1.

At release time the two dist files move into the theme's own manifest,
the development mount is deleted, and this directory goes away.
