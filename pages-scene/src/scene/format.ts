import type { SceneData, SceneFile } from "./types";

/* Stash's own objectTitle, rebuilt: the scene's title, else the file name
   of its first file, else nothing. `core/files.ts` is not exported through
   PluginApi and the function is eight lines. */
export function fileNameFromPath(path: string): string {
    if (!path) return "";
    const parts = path.split(/[/\\]/);
    return parts[parts.length - 1] || "";
}

export function sceneTitle(scene: Pick<SceneData, "title" | "files">): string {
    if (scene.title) return scene.title;
    if (scene.files && scene.files.length > 0) {
        return fileNameFromPath(scene.files[0].path || "");
    }
    return "";
}

export function scenePath(scene: Pick<SceneData, "files">): string {
    if (scene.files && scene.files.length > 0) return scene.files[0].path || "";
    return "";
}

export function primaryFile(scene: Pick<SceneData, "files">): SceneFile | undefined {
    return scene.files && scene.files.length > 0 ? scene.files[0] : undefined;
}

/* Stash's TextUtils.resolution, the same ladder, so the subheader reads
   the same word Stash's does. */
export function resolutionLabel(width?: number | null, height?: number | null): string {
    if (!width || !height) return "";
    const shortest = Math.min(width, height);
    if (shortest >= 6144) return "8K";
    if (shortest >= 3840) return "HUGE";
    if (shortest >= 3584) return "4K";
    if (shortest >= 2880) return "5K";
    if (shortest >= 2160) return "4K";
    if (shortest >= 1440) return "1440p";
    if (shortest >= 1080) return "1080p";
    if (shortest >= 720) return "720p";
    if (shortest >= 540) return "540p";
    if (shortest >= 480) return "480p";
    if (shortest >= 360) return "360p";
    if (shortest >= 240) return "240p";
    if (shortest >= 144) return "144p";
    return "";
}

/* The tier ladder, section 4 of the design system. The floor is 5.0 and
   it is deliberate: below it a surface is plain glass. rating100 is a
   percentage; the ladder is expressed out of ten because that is how the
   theme's chip reads it. */
export type Tier = "bronze" | "silver" | "gold" | "diamond" | "legendary" | "perfect";

export function tierFor(rating100?: number | null): Tier | undefined {
    if (rating100 === null || rating100 === undefined) return undefined;
    const v = rating100 / 10;
    if (v >= 10) return "perfect";
    if (v >= 9.5) return "legendary";
    if (v >= 8.5) return "diamond";
    if (v >= 7.5) return "gold";
    if (v >= 6.5) return "silver";
    if (v >= 5) return "bronze";
    return undefined;
}

/*
   The chip states the score in whichever system the user chose, so it
   never disagrees with the stars it discloses; the TIER is always
   computed on the 0 to 10 scale, because that is what section 4 is
   written in. `stRatingDisplay` in refract.js, rebuilt from the value
   rather than from the rendered stars: the patched panel has to sum
   `star-fill-N` classes off the DOM because it has no data, and every
   tier read one or two rungs low until that arithmetic was corrected.
   Here the number is simply `rating100`.
*/
export function ratingDisplay(rating100: number, starsMode: boolean): string {
    const v = starsMode ? rating100 / 20 : rating100 / 10;
    return Math.round(v * 10) % 10 === 0 ? String(Math.round(v)) : v.toFixed(1);
}
