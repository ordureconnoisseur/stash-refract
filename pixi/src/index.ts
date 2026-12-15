/* The one copy of pixi.js on the page.

   grid, grid-entities, grid-scenes and pages-front each used to compile
   their own copy of Pixi in, so every page load fetched, parsed and ran it
   four times (about 1.9 MB of the 4.4 MB Stash serves). They now take it
   from here: each of them lists `pixi.js` as external and reads it off
   `window.RefractPixi`, which this bundle sets. refract.yml lists this file
   before the first of them, and Stash serves the plugin's scripts as one
   file in that order, so it has run before any of them starts.

   Only the names the four use are exported. That is no smaller a Pixi than
   any one of them carried: Pixi's own init modules (renderers, the
   environment, the extensions they register) are side-effect imports that
   come in whatever is named, and a build that named everything was 250 KB
   bigger only by loaders, text and filters nobody here uses. A bundle that
   imports a name missing from this list fails its own build (see
   `external.ts`), so the list cannot silently fall behind. */
import { EventSystem } from 'pixi.js'

/* NO CANVAS HERE TAKES ITS INPUT FROM PIXI, so Pixi's pointer handling is
   switched off for every one of them, here, before the first is made.

   Every canvas the four bundles draw is `pointer-events: none` under a layer
   of DOM targets, and none of them sets an `eventMode` or listens to a Pixi
   event. But each Application still gets Pixi's EventSystem, which listens
   for `pointermove` on the whole document and, on every move anywhere on the
   page, measured its canvas (`getBoundingClientRect`, a forced layout
   whenever a hover had just changed a style) and hit-tested its whole stage,
   once per canvas: a home page with eight rows did that eight times a move.
   With the four features off its handlers return at their first line. The
   listeners themselves, and the `touch-action` Pixi writes on its canvas,
   are left exactly as they were. */
EventSystem.defaultEventFeatures = { move: false, globalMove: false, click: false, wheel: false }

export {
  Application,
  Container,
  Graphics,
  PerspectiveMesh,
  Rectangle,
  RenderTexture,
  Sprite,
  Texture,
} from 'pixi.js'
