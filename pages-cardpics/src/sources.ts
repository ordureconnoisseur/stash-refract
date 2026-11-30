import type { PerformerPics } from "./api";

/*
   "Your default": the picture a card back uses when this performer has no
   pick of their own. Same order as refract.js's refractBackImageUrl (and
   the pages bundle's backPhoto.ts), so the sheet shows the picture the
   card shows: the reader's `refract.cbSrc` (top-rated scene, top-rated
   photo, or the performer image), falling back to the performer image
   when the asked-for kind has nothing to give.
*/

const BACK_SRC_KEY = "refract.cbSrc";

export type BackSource = "scene" | "photo" | "portrait";

export function backSourcePref(): BackSource {
    try {
        const v = window.localStorage.getItem(BACK_SRC_KEY);
        return v === "portrait" || v === "photo" ? v : "scene";
    } catch {
        return "scene";
    }
}

const NAMES: Record<BackSource, string> = {
    scene: "Top-rated scene",
    photo: "Top-rated photo",
    portrait: "Performer image",
};

export interface DefaultBack {
    /* What the reader asked for in Settings. */
    pref: BackSource;
    /* What this performer actually gets, which differs when they have no
       scene or photo to give. */
    actual: BackSource;
    url: string | null;
    /* "Top-rated scene" and so on: what the card is drawing. */
    label: string;
    /* The setting's own name, for the tile: "Top-rated scene". */
    prefLabel: string;
}

export function defaultBack(d: PerformerPics): DefaultBack {
    const pref = backSourcePref();
    let actual: BackSource = "portrait";
    let url: string | null = d.image;
    if (pref === "scene" && d.scenes[0]) {
        actual = "scene";
        url = d.scenes[0].url;
    } else if (pref === "photo" && d.photos[0]) {
        actual = "photo";
        url = d.photos[0].thumb;
    }
    return { pref, actual, url, label: NAMES[actual], prefLabel: NAMES[pref] };
}
