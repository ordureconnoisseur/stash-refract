import { useEffect, useState } from "react";
import { pluginApi } from "../plugin-api";
import { readSetting } from "../settings";
import type { CustomFields, PerformerData } from "./types";

/*
   Which picture the other side of the portrait shows.

   This is not a new rule. refract.js has answered the same question for
   every performer card and for the 1.24 page's photo stage since the
   flip shipped (`refractBackImageUrl`, `refractBackOverride`,
   `backSrcPref`), and the answer has to be the same here or the page
   would show one picture and the card in the grid would show another.
   So the order is copied exactly:

   1. `custom_fields.refract_back`, the per-performer override, which is
      a JSON string carrying a `path`. It beats everything; that is the
      whole point of it. It arrives in the props Stash already fetched,
      so the override case costs no request at all.
   2. the library-wide preference `refract.cbSrc`: the performer's
      top-rated SCENE (the default), their top-rated PHOTO, or their
      PORTRAIT.
   3. the portrait, for anyone who asked for a scene and has none, or a
      photo from an empty gallery. It is the one picture that always
      exists.

   The override is stored host-relative on purpose (refract.js strips
   this origin before saving, so a back set on localhost still resolves
   over a domain or a tailnet), so it is used as it comes and the browser
   resolves it.
*/

const BACK_FIELD = "refract_back";
/* refract.js's own key, verbatim. A second name for one preference is
   two preferences. */
const BACK_SRC_KEY = "refract.cbSrc";

export type BackSource = "scene" | "photo" | "portrait";

export function backSourcePref(): BackSource {
    const v = readSetting(BACK_SRC_KEY);
    return v === "portrait" || v === "photo" ? v : "scene";
}

export function backOverride(cf?: CustomFields | null): string | null {
    try {
        const raw = cf ? cf[BACK_FIELD] : null;
        if (!raw) return null;
        const o = typeof raw === "string" ? JSON.parse(raw) : raw;
        const path = o && typeof o === "object" ? (o as { path?: unknown }).path : null;
        return typeof path === "string" && path ? path : null;
    } catch {
        return null;
    }
}

/* The same two lists the theme's stage asks for, at the one row each
   that is read. refract.js asks for twelve because its picker dialog
   shows twelve cells; the page itself only ever paints the first.
*/
const BACK_QUERY = `
  query RefractPerformerBackPhoto($id: ID!) {
    findScenes(
      scene_filter: { performers: { value: [$id], modifier: INCLUDES } }
      filter: { per_page: 1, sort: "rating", direction: DESC }
    ) { scenes { id paths { screenshot } } }
    findImages(
      image_filter: { performers: { value: [$id], modifier: INCLUDES } }
      filter: { per_page: 1, sort: "rating", direction: DESC }
    ) { images { id paths { thumbnail } } }
  }
`;

interface BackData {
    findScenes?: { scenes?: Array<{ paths?: { screenshot?: string | null } | null }> | null } | null;
    findImages?: { images?: Array<{ paths?: { thumbnail?: string | null } | null }> | null } | null;
}

interface ApolloLike {
    gql?: (literals: TemplateStringsArray, ...rest: unknown[]) => unknown;
    useQuery?: (
        doc: unknown,
        opts: { variables: Record<string, unknown>; skip?: boolean }
    ) => { data?: BackData; error?: unknown; loading?: boolean };
}

const apollo = (() => {
    const api = pluginApi();
    return (api && api.libraries && api.libraries.Apollo) as ApolloLike | undefined;
})();

/* Parsed once. gql caches by document and rebuilding it every render
   would defeat Apollo's own cache key (the same note as useRank). */
const backDocument = (() => {
    try {
        if (!apollo || !apollo.gql) return null;
        return apollo.gql([BACK_QUERY] as unknown as TemplateStringsArray);
    } catch {
        return null;
    }
})();

const useApolloQuery = apollo && apollo.useQuery;

/*
   A back chosen in the card-pictures sheet while this page is open.

   The sheet saves `refract_back` and then announces it on
   `refract:card-pictures` with the parsed value (null when the performer
   went back to the default), so every card on screen can turn to the new
   picture without a reload. The props Stash handed this page still carry
   the old custom_fields until its own query runs again, so what was
   announced wins over them, for that performer, until they hold something
   other than what they held when it came (`base`): props that differ
   from that were fetched after the save, whether they caught up with it
   or the performer was changed since in another tab or in Stash's edit
   form, and they are the newer answer. `seen` is the last raw value the
   props carried for each performer. The grid's cardPictures.ts and
   refract.js's refractPicHeard keep the same rule.
*/
const CARD_PICTURES_EVENT = "refract:card-pictures";
interface Announced {
    back: unknown;
    /* the announced picture, as compared */
    path: string;
    /* the props' picture when it was announced; null when no props had been seen */
    base: string | null;
}
const announced: Record<string, Announced> = {};
const seen: Record<string, unknown> = {};
const hearers = new Set<(id: string) => void>();
const pathOf = (raw: unknown): string => backOverride({ [BACK_FIELD]: raw }) || "";
try {
    window.addEventListener(CARD_PICTURES_EVENT, (e) => {
        const d = (e as CustomEvent).detail as { id?: unknown; back?: unknown } | null;
        if (!d || d.id == null) return;
        const id = String(d.id);
        const back = d.back == null ? null : d.back;
        announced[id] = {
            back,
            path: pathOf(back),
            base: Object.prototype.hasOwnProperty.call(seen, id) ? pathOf(seen[id]) : null,
        };
        hearers.forEach((fn) => fn(id));
    });
} catch {
    /* no window: nothing will be announced either */
}

/* The announced back while the props are still the ones from before it. */
function newsFor(id: string, cf: CustomFields | null | undefined): Announced | undefined {
    const raw = cf ? cf[BACK_FIELD] : undefined;
    if (cf) seen[id] = raw;
    const news = announced[id];
    if (!news || !cf) return news;
    const path = pathOf(raw);
    let moved: boolean;
    if (news.base === null) {
        /* No props had been seen before the save: the first that disagree
           with it are taken as the ones from before. */
        moved = path === news.path;
        if (!moved) news.base = path;
    } else {
        moved = path !== news.base;
    }
    if (!moved) return news;
    delete announced[id];
    return undefined;
}

export interface BackPhoto {
    /* The picture to paint, or null while the answer is still being
       fetched. Never null once `resolved` is true. */
    url: string | null;
    resolved: boolean;
    /* True when answering needs a request that has not been armed yet,
       so the caller knows the difference between "no back" and "not
       asked yet". */
    needsQuery: boolean;
}

/*
   `armed` is the lazy gate. The 1.24 page issues this query on the first
   flip and so does this: the tab arms it on hover and on focus, which is
   refract.js's own reasoning for building a card's back on hover rather
   than on click (the thumbnails load asynchronously and a back built at
   the moment the turn starts lands half-painted). Nobody who never goes
   near the tab pays for it.
*/
export function useBackPhoto(performer: PerformerData, armed: boolean): BackPhoto {
    const portrait = performer.image_path || null;
    const [, heard] = useState(0);
    useEffect(() => {
        const mine = String(performer.id);
        const fn = (id: string) => {
            if (id === mine) heard((n) => n + 1);
        };
        hearers.add(fn);
        return () => {
            hearers.delete(fn);
        };
    }, [performer.id]);
    const news = newsFor(String(performer.id), performer.custom_fields);
    const override = news
        ? backOverride({ [BACK_FIELD]: news.back })
        : backOverride(performer.custom_fields);
    const pref = backSourcePref();

    const needsQuery = !override && pref !== "portrait" && !!backDocument && !!useApolloQuery;

    /* Called unconditionally; `skip` is what makes the request
       conditional. A hook behind an if changes order the moment the
       condition does. */
    const result = useApolloQuery
        ? useApolloQuery(backDocument, {
              variables: { id: performer.id },
              skip: !needsQuery || !armed,
          })
        : undefined;

    if (override) return { url: override, resolved: true, needsQuery: false };
    if (!needsQuery) return { url: portrait, resolved: true, needsQuery: false };
    if (!armed) return { url: null, resolved: false, needsQuery: true };

    const data = result && result.data;
    const failed = !!(result && result.error);
    if (!data && !failed) return { url: null, resolved: false, needsQuery: true };

    const scene = data && data.findScenes && (data.findScenes.scenes || [])[0];
    const image = data && data.findImages && (data.findImages.images || [])[0];
    const shot = scene && scene.paths ? scene.paths.screenshot : null;
    const thumb = image && image.paths ? image.paths.thumbnail : null;
    if (pref === "scene" && shot) return { url: shot, resolved: true, needsQuery: true };
    if (pref === "photo" && thumb) return { url: thumb, resolved: true, needsQuery: true };
    return { url: portrait, resolved: true, needsQuery: true };
}

/*
   Fetch the picture before the turn starts, or the back lands blank and
   fills in, which is the one moment the feature is selling itself. The
   theme's stage does the same with the same 5s ceiling: a request that
   neither loads nor errors used to leave its busy flag set forever,
   which is a dead flip button.
*/
const loaded: Record<string, true> = {};

export function preloadPhoto(url: string | null): Promise<void> {
    if (!url) return Promise.resolve();
    if (loaded[url]) return Promise.resolve();
    return new Promise<void>((done) => {
        let settled = false;
        const finish = () => {
            if (settled) return;
            settled = true;
            loaded[url] = true;
            done();
        };
        try {
            const probe = new Image();
            probe.onload = finish;
            probe.onerror = finish;
            window.setTimeout(finish, 5000);
            probe.src = url;
        } catch {
            finish();
        }
    });
}

export function prefersReducedMotion(): boolean {
    try {
        return !!(
            window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches
        );
    } catch {
        return false;
    }
}

/* A mounted flag, so a turn that finishes after the page has gone does
   not set state on a dead component. */
export function useMounted(): { current: boolean } {
    const [ref] = useState(() => ({ current: true }));
    useEffect(() => {
        ref.current = true;
        return () => {
            ref.current = false;
        };
    }, [ref]);
    return ref;
}
