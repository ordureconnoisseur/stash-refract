# The development plugin

The pages bundle is not in `refract.yml` yet. Until it is, it loads from a
plugin of its own so this lane never writes to the theme's deploy
directory, which another lane owns.

Copy these two files plus the built `dist/` output into
`C:\Users\ethork\.stash\plugins\refract-pages-dev\`:

```
refract-pages-dev.yml
dev-seed.js
refract-pages.js      (from pages/dist)
refract-pages.css     (from pages/dist)
```

Then `bash pages/deploy-dev.sh` after every build: it copies the dist,
verifies both files by hash, and asks Stash to reload plugins.

`dev-seed.js` exists because the theme's own switch for this page lives in
`refract.js`, which this lane does not deploy. It sets
`refract.ownPerformerPage` to "1" once, and never overwrites a value that
is already there, so setting the key to "0" from the console sticks. It
ships with the development plugin only and is not part of the bundle.

At release time the two dist files move into the theme's own manifest and
this directory goes away.
