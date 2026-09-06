/*
   Asking Stash for the chunks the tab strip needs.

   The seven lists this page renders are lazy, and react-bootstrap's
   `mountOnEnter` means six of them have never been imported when a tag
   page first paints. `PluginApi.loadableComponents` exists for exactly
   this: each entry is the dynamic import for a chunk, and
   `utils.loadComponents` awaits a set of them. The names below are the
   chunks that define our seven lists, and they are the same names on
   v0.31.1 and on develop.

   This is asked for once per page load, not once per bundle load, so a
   Stash that adds or renames a chunk simply loads fewer of them and the
   strip fills in as far as it can rather than failing.
*/
import { pluginApi, warnOnce } from "../plugin-api";

const CHUNKS = [
    "Scenes",        /* FilteredSceneList */
    "SceneMarkerList", /* FilteredSceneMarkerList */
    "Images",        /* FilteredImageList */
    "Galleries",     /* FilteredGalleryList */
    "Groups",        /* FilteredGroupList */
    "Performers",    /* FilteredPerformerList */
    "Studios",       /* FilteredStudioList */
];

let asked = false;

export function loadListChunks(): void {
    if (asked) return;
    asked = true;
    const api = pluginApi();
    const loadable = api && api.loadableComponents;
    const load = api && api.utils && api.utils.loadComponents;
    if (!loadable || typeof load !== "function") return;
    const want = CHUNKS.map((n) => loadable[n]).filter(
        (f): f is () => Promise<unknown> => typeof f === "function"
    );
    if (!want.length) return;
    try {
        const p = load(want) as Promise<unknown> | undefined;
        if (p && typeof p.catch === "function") {
            p.catch((e) => warnOnce("could not load a list chunk", e));
        }
    } catch (e) {
        warnOnce("could not load the list chunks", e);
    }
}
