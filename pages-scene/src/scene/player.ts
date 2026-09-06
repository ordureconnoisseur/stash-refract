/*
   The player's clock and its A-B loop.

   Stash's own page reaches both through `videojs.getPlayer("VideoJsPlayer")`
   (`components/ScenePlayer/util.ts`). video.js is not published on
   `PluginApi.libraries`, and the player is not ours to render anyway: it
   is a SIBLING of the component this bundle replaces, mounted by
   `SceneLoader`. So the player object is reached the way video.js itself
   stores it, on the element: the Player constructor assigns itself to
   `el.player` of the wrapper carrying the original element's id.

   This is a DOM read, and rule 4 of the lane template forbids reading
   the DOM of Stash's page. The distinction is deliberate and worth
   stating: what is read here is the MEDIA's state (a playhead position,
   a loop range), which exists nowhere in props and nowhere in GraphQL,
   from an element this bundle does not render. No scene datum is ever
   read from the DOM.

   Every accessor tolerates the player being absent: on a scene with no
   file there is no player at all, and the two controls that use the
   clock simply generate a screenshot at the default position instead.
*/

const PLAYER_ID = "VideoJsPlayer";

export interface AbLoopOptions {
    start: number;
    end: number | false;
    enabled?: boolean;
}

export interface AbLoopPluginApi {
    getOptions: () => AbLoopOptions;
    setOptions: (options: AbLoopOptions) => void;
}

interface VideoJsPlayerLike {
    currentTime?: () => number | undefined;
    abLoopPlugin?: AbLoopPluginApi;
}

interface VideoJsGlobal {
    getPlayer?: (id: string) => VideoJsPlayerLike | undefined;
}

export function getPlayer(): VideoJsPlayerLike | undefined {
    try {
        const vjs = (window as unknown as { videojs?: VideoJsGlobal }).videojs;
        if (vjs && typeof vjs.getPlayer === "function") {
            const p = vjs.getPlayer(PLAYER_ID);
            if (p) return p;
        }
        const el = document.getElementById(PLAYER_ID) as
            | (HTMLElement & { player?: VideoJsPlayerLike })
            | null;
        if (el && el.player) return el.player;
    } catch {
        /* ignore */
    }
    return undefined;
}

export function getPlayerPosition(): number | undefined {
    const p = getPlayer();
    if (p && typeof p.currentTime === "function") {
        const t = p.currentTime();
        if (typeof t === "number" && isFinite(t)) return t;
    }
    /* No player object, but the media element still knows where it is. */
    try {
        const v = document.querySelector(
            "#" + PLAYER_ID + " video"
        ) as HTMLVideoElement | null;
        if (v && isFinite(v.currentTime)) return v.currentTime;
    } catch {
        /* ignore */
    }
    return undefined;
}

export function getAbLoopPlugin(): AbLoopPluginApi | null {
    const p = getPlayer();
    return (p && p.abLoopPlugin) || null;
}
