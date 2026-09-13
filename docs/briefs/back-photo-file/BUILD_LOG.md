# back-photo-file

The lane for the 1.24.1 forum report on the back photo picker (Discourse
topic 7183, post 206, nathanstreetx): "The Rear Image button is still
having issues. While it now opens File Explorer to select an image,
nothing is selected, and it can't be saved."

Worktree `C:\Users\ethork\Projects\stash-refract-backphoto`, branch
`back-photo-file` off `entity-pages` at `572d918`. Probe port 9250,
`PROBE_LANE=back-photo-file`, the write guard on every run.

The half the reporter says is fixed was fixed in `86ae33c` (1.22.x): the
"From file…" entry sits inside the `<label>` that owns the file input and
a label forwards its activation only when the click did NOT land on an
interactive descendant, so the entry used to do nothing at all. The menu
opens the dialog now. Everything after that still failed.

## The rig

This lane has no bundle. Its whole surface is `refract.js` and one
stylesheet, which are files the shared deploy directory holds and that
directory belongs to the overseer, so the candidate reached the browser
through the `settings-fixes-2` swap proxy the way `polish-3` and
`polish-4` did: pass everything through to the authproxy on `:9998`, and
on the two concatenated endpoints (`/plugin/refract/javascript`,
`/plugin/refract/css`) replace each changed file's deployed bytes with
this worktree's. A match count that is not 1 fails the request with a 500
rather than serving a bundle that is quietly half this build. This lane's
copy runs on `:9355` and overrides two files: `refract.js` and
`css/16_playing_card.css`.

**The deploy directory was never written to.** Both files were byte
identical to this tree's base with carriage returns stripped, checked
before the first run (`refract.js` `5a6eb72f…`, `16_playing_card.css`
`bc9ebf86…`). So "before" and "after" are the same server, the same
session and the same performer, with one file swapped in between.

The proxy serves from a mirror directory, so **every edit needs a re-sync
before the next run** (`bpf/sync.sh`). The runner's "build measured" line
fingerprints the DEPLOY dir, not the mirror, so after an edit and no sync
it prints the same hash while the browser runs the old bytes.

### Three additions to this lane's probe copy

All three are in the private copy only; the shared `tools/measure/probe.js`
is untouched.

**A `setFile` action.** Choosing a file is the one input step a synthetic
event cannot make: a `FileList` is not constructible from page script and
a dispatched `change` carries no files, so the whole reported path was
unreachable from the harness. `DOM.setFileInputFiles` is the browser doing
what the OS picker does, and the input's own change handler then runs
against a real `File`.

```js
      } else if (st.setFile) {
        // {"setFile":{"sel":"input[type=file]","nth":0,"files":["C:/.../a.png"]}}
        const q = await send(ws, 'Runtime.evaluate', {
          expression: '(document.querySelectorAll(' + JSON.stringify(st.setFile.sel) + ')['
            + (st.setFile.nth || 0) + '] || null)', returnByValue: false });
        const oid = q.result && q.result.objectId;
        if (!oid) {
          await push('setFile', st.setFile.sel + ' NOT FOUND');
        } else {
          await send(ws, 'DOM.enable');
          await send(ws, 'DOM.getDocument', { depth: 0 });
          await send(ws, 'DOM.setFileInputFiles', { files: st.setFile.files, objectId: oid });
          await push('setFile', st.setFile.sel + ' <- ' + st.setFile.files.join(','));
        }
      }
```

**A `key` action**, one real key press mid-script. `PROBE_KEYS` runs only
after the whole action list, and the toolbar this lane measures does not
exist until Stash's edit form is open. (In the end the run clicks Stash's
own Edit button, which is steadier than the `e` keybind: `e` dispatched
into a settled page did not open the form in three attempts.)

**`bpf/pre-oplen.js`**, which records the FULL length of every GraphQL
body before the write guard truncates its copy at 4000 chars. The guard's
record is what proves what reached the wire; this one is what says how big
it was.

### The one fixture, and why

`bpf/pre-bpfake.js` answers `RefractBackOverride` with the two shapes a
real gqlgen server returns and forwards nothing upstream:

```
success  {"data":{"performerUpdate":{"id":"257"}}}
failure  {"data":{"performerUpdate":null},"errors":[{"message":"..."}]}
```

The write guard answers `{"data":{}}`, which is not a shape any Stash
returns, so neither branch of the fix could be measured against it. The
fixture records every body it answers into the guard's own
`__swallowedOps`, so the proof the guard exists to produce is not lost.
`window.__bpFail` and `window.__bpFailMsg` pick the failure.

**Nothing reached the database.** Asked afterwards, directly:

```
findPerformers(custom_fields: [{field:"refract_back", modifier:NOT_NULL}]) -> count 0
findPerformer(257).custom_fields -> hotornot_stats, performer_record
```

Zero performers in the library carry `refract_back`, and 257 still carries
only the two keys another plugin wrote. The server UI config holds neither
`refract.ownPerformerPage` nor any `webgl*` key.

## The reproduction

Performer 257, 1600 x 1000, dark, on the base build, both modes. The
owned performer page hands over to Stash's page for edit
(`owning = mounted && mode === "view"`), so the body class comes off and
refract.js's own toolbar runs. The picker is therefore the same code in
both modes and behaved identically in both.

| | owned page on (default) | switch "0", the 1.24 page |
|---|---|---|
| "Set image (back)…" in the edit toolbar | 2 (full header and compact twin) | 2 |
| the menu's entries | media, filebtn, file, url, default | same |
| choosing a file: the menu | closes instantly | closes instantly |
| what reaches the wire | **one `performerUpdate`, 93,610 bytes** | **the same** |
| the photo on the page | unchanged | unchanged |
| turning the photo over | the OLD back (`/scene/61939/screenshot`) | the same |
| after the edit form closes, "Show back photo" | the OLD back | n/a |
| any message | "Saving…" on the button, gone inside 200 ms | the same |
| console errors | 0 | 0 |

The swallowed body, which is the thing the report says cannot be saved:

```
{"query":"mutation RefractBackOverride($id: ID!, $cf: CustomFieldsInput!) {
  performerUpdate(input: { id: $id, custom_fields: $cf }) { id }}",
 "variables":{"id":"257","cf":{"partial":{"refract_back":
   "{\"kind\":\"file\",\"name\":\"real.jpg\",\"path\":\"data:image/jpeg;base64,/9j/4AAQSkZJRgABAQ…\"}"}}}}
```

So the write goes out, correctly formed, every time. What does not happen
is any of the rest of it.

## The cause

Three faults, and the report is the sum of them.

**1. The page reads a snapshot that `chooseBack` never updated.** The back
photo comes from `refractBackImageUrl(portrait, d)`, the one rule both
faces and every card share, and it answers out of
`d.findPerformer.custom_fields` - the response of the
`RefractPerformerBack` query the stage issued when it mounted.
`chooseBack` set its own closure variable `over` and left that snapshot
holding the old value. So the picture on the page, and the card this page
draws, went on showing the photo that had just been replaced, until a
reload. Turning the photo over proved it: `is-back` with
`scene/61939/screenshot` after a file had been chosen.

**2. Stash's Apollo cache is stale for the same reason.** The write goes
out on refract.js's plain XHR, which Apollo knows nothing about, so the
normalised `Performer:257` kept the custom fields it was fetched with. On
the owned performer page that is the whole source: `useBackPhoto` reads
`performer.custom_fields` from the props Stash computed. Measured: choose
a file, close the edit form, click "Show back photo", and the card paints
`http://…/scene/61939/screenshot` rather than the chosen picture.

**3. Nothing said anything.** The only report was a text swap on the
toolbar button, "Saving…" and back, which the fixture timed at under 200
ms and which on this machine is over before a person's eye reaches it. The
menu vanished at the same moment. And a save that genuinely failed said
the same nothing: `gqlXhr` rejects only when the server sent NO data at
all, and gqlgen answers a failed resolver on a nullable field with
`{"data":{"performerUpdate":null},"errors":[…]}`, which has data, so it
resolved and the menu reported a save that had not happened.

Two smaller ones found on the way:

- `accept=".jpg,.jpeg,.png,.webp,.gif"` was the whole file dialog filter,
  so a `.avif`, a `.bmp` or a Windows `.jfif` was greyed out and the
  dialog itself told the reader they had no image to choose. That is the
  literal reading of "nothing is selected" and it costs one attribute.
- The file input was never cleared. A file input fires `change` only when
  its value CHANGES, so picking the SAME file twice in a row, which is
  exactly what a person does after something appears not to have worked,
  produced no event at all.

### What Stash's custom field actually accepts

The theme stores a file pick as a data URL in the field, so the size
question had to be answered rather than assumed.

- `pkg/sqlite/custom_fields.go` validates custom field NAMES only
  (non-empty, no surrounding whitespace, under `maxCustomFieldNameLength`).
  There is no length check on a value, and the column is SQLite TEXT.
  Objects and arrays are rejected by `getSQLValueFromCustomFieldInput`;
  this field is a JSON **string**, which is the `default` branch.
- `MaxUploadSize` (default 1024 MB) is passed to the
  `gqlTransport.MultipartForm` transport only. The JSON `POST` transport
  the theme uses carries no limit.
- Measured against the live server, read-only: a `findPerformers` custom
  field `EQUALS` query carrying a 93,610-, a 1,048,576- and a
  5,242,880-character value each parsed, validated and answered
  `{"data":{"findPerformers":{"count":0}}}`. Five megabytes round trips.

A 1600 x 1480 source photo shrinks to 900 px on the long edge at JPEG
q0.82 and lands at a 93,394-character data URL, 93,610 bytes on the wire.
That is comfortably inside what the transport and the store accept, so the
size is not why this looked unsaved. It is still 93 KB carried by every
`findPerformers` query that asks for `custom_fields`, which is a reason to
prefer "From their scenes and photos…" (291 bytes) or "From URL…" (257
bytes) where either will do, not a reason the file path is broken.

## The fix

`refract.js`, and one block in `css/16_playing_card.css`.

- `chooseBack` writes the new value into the snapshot the resolver reads,
  and rolls it back if the write fails. One rule still answers the
  question; it now answers with what the server holds.
- `refractSetBackOverride` requires `performerUpdate` to come back with an
  id, and throws the server's own first error message otherwise.
- `refractSyncBackOverrideCache` updates Stash's cached `Performer` through
  `PluginApi.utils.StashService.getClient()`, merging into the existing
  map rather than replacing it, because other plugins keep their own keys
  in there. No client, no sync, and the picture appears on the next load,
  which is what happened before.
- Choosing a picture turns the photo over to it. `flip` takes a `done`
  callback so the menu does not say "set" over a picture still mid-turn.
- The menu carries the state (6.22): resolving, done, failed, and absent
  as an empty line that takes no room. A failure holds the menu open, with
  the server's words in it, beside the control that caused it.
- The file input is cleared as soon as the file is in hand.
- `accept` is the browser's own image list plus the extensions a filter
  that only understands extensions needs.
- The menu places itself below the button when there is no room above. Its
  height varies now, and the toolbar it hangs off sits near the top of the
  page.

Copy, in the theme's voice (6.21): "Fitting the picture…", "Saving the
back photo…", "Back photo set.", "Clearing the back photo…", "The back
uses the default again.", "Could not save the back photo: <reason>", "That
is not an image address. Use one starting with http, https or a slash.",
"No address was given, so nothing changed.", and from the shrinker, "that
file is not a picture this browser can open" and "that file could not be
read".

## After, measured

257, 1600 x 1000 unless stated, the guard on, the fixture answering.

| | before | after |
|---|---|---|
| choosing a file: the menu | closes at once | holds, `is-work` "Saving the back photo…", all 5 entries disabled |
| the photo on the page | unchanged | turns to the chosen picture, `refract-pp-stage is-back`, `refract-pp-backimg` at `[46, 92, 320, 296]` carrying the data URL (93,358 chars of CSS value) |
| the answer | none | `is-done` "Back photo set.", menu closes 1.6 s later |
| turning the photo over afterwards | the OLD back | the chosen picture |
| owned page, "Show back photo" after the form closes | `scene/61939/screenshot` | **the chosen picture**, `img[src]` 93,351 chars |
| Apollo's `Performer:257.custom_fields.refract_back` | absent | present, 93,394 chars |
| a save that fails | menu gone, no message, page looks saved | menu open, `is-fail` "Could not save the back photo: …", photo unchanged, "Use default" back to disabled |
| the same file again after a failure | no `change` event, nothing | fires, and the retry succeeds |
| console errors | 0 | 0 |
| horizontal overflow | 0 | 0 |

The other three menu entries, once each:

| entry | wire | page | menu |
|---|---|---|---|
| From their scenes and photos… | `{"kind":"scene","id":"61942","path":"/scene/61942/screenshot?t=1781947884"}`, 291 bytes | turns to `/scene/61942/screenshot` | "Back photo set." |
| From URL… | `{"kind":"url","path":"/performer/1732/image"}`, 257 bytes | turns to `/performer/1732/image` | "Back photo set." |
| Use default | `{"cf":{"remove":["refract_back"]}}`, 200 bytes | back to the global rule, `scene/61939/screenshot` | "The back uses the default again." |

The picker dialog needed one fix of its own to survive this: the menu's
document `mousedown` listener treated a click inside
`.refract-pb-backdrop` as a click away from the menu, so opening the
picker and touching it tore the menu down and its answer went with it.
Both that listener and the Escape handler now stand aside while the picker
is open. Measured: `picker: true, popStillThere: true, cells: 12`.

### Widths, modes, motion

A deliberately long server error (154 characters) at five widths, dark:

| width | placement | menu box | say box | off screen | overflow |
|---|---|---|---|---|---|
| 1600 | **bottom** | `[1243, 259, 280, 232]` | `[1254, 418, 257, 65]` | no | 0 |
| 968 | top | `[249, 44, 280, 232]` | `[260, 203, 257, 65]` | no | 0 |
| 807 | top | `[443, 33, 280, 232]` | `[454, 192, 257, 65]` | no | 0 |
| 600 | top | `[209, 251, 280, 232]` | `[220, 410, 257, 65]` | no | 0 |
| 390 | top | `[8, 331, 280, 232]` | `[20, 490, 257, 65]` | no | 0 |

280 px at every width. Without the `max-width` ceiling on the menu the
shrink-to-fit box around that sentence measured 393 px on a 390 px phone;
without the placement rule the menu at 1600 ran off the top of the window.

Contrast, sampled from the rendered pixels (darkest and lightest 2 % of
the strip's interior, which are the ink and its ground):

| | ink | ground | ratio |
|---|---|---|---|
| failed, dark | `(225, 219, 219)` | `(68, 31, 34)` | **10.48** |
| done, dark | `(212, 215, 214)` | `(26, 43, 39)` | **10.21** |
| failed, light | `(75, 64, 64)` | `(250, 213, 214)` | **7.38** |
| done, light | `(74, 80, 78)` | `(208, 225, 219)` | **6.07** |

The tints are 6.9's: success `rgba(46,125,91,.22)` on
`rgba(46,125,91,.45)`, danger `rgba(var(--danger-rgb),.22)` on
`rgba(var(--danger-rgb),.5)`, layered onto the popover's glass rather than
replacing it. Ink is `--text`, which is `rgba(255,255,255,.92)` in dark and
`rgba(0,0,0,.88)` in light.

`PROBE_MEDIA="prefers-reduced-motion:reduce"`, same real pick: the stage
goes straight to `refract-pp-stage is-back`, computed `transform` is
`none`, the picture lands and the strip says "Back photo set.". The snap,
not the turn.

## Shots

- `shots/after-1-front.png` - the page before anything is chosen.
- `shots/after-2-menu.png` - the menu at rest, four entries, no strip.
- `shots/after-3-set.png` - a file chosen: the page is showing it and the
  menu says "Back photo set.".
- `shots/fix-fail.png` - a failed save: the menu is still there and says
  why, and the photo has not moved.
- `shots/place-long-1600x1000.png` - a long server message at 1600, the
  menu below the button.
- `shots/place-long-390x844.png` - the same message at 390.
- `shots/fix-picker.png` - "From their scenes and photos…" with the menu
  still standing behind the dialog.
- `shots/fix-owned-back.png` - the owned performer page's "Show back
  photo" tab after the edit form closed.

## Commits

| hash | what |
|---|---|
| `263c178` | the fix: the snapshot, the confirmation, the cache, the preview, the three states, the input reset, `accept`, the placement |

## What this lane did not do

- Nothing in `pages/`. The owned page's reader was already correct; what
  it was reading was wrong, and that is fixed on the writer's side.
- The 93 KB data URL per file pick is accepted everywhere it goes and is
  left as it is. If it is ever to shrink, the question is whether the
  theme should write the picture to Stash as an image and store a path,
  which is a design decision and not this report.
- `window.__APOLLO_CLIENT__` stays as the fallback behind
  `StashService.getClient()`. It is a private global and it is second.
