/*
   Refract's preferences, as this bundle sees them.

   refract.js is the owner: it pulls the server's ui.refract map into
   localStorage at boot and pushes changes back with configureUISetting.
   Reading localStorage here rather than Apollo's cached `configuration`
   is deliberate, and the route map says why: the customiser writes over
   XHR, so Apollo's copy of the map is stale until a reload. localStorage
   is the live value in every case.

   Every read is wrapped: a browser with site data blocked throws on the
   accessor itself, and a settings read is never worth taking the page
   down for.
*/

/* The lane's own flag. Default off. */
export const OWN_SCENE_PAGE_KEY = "refract.ownScenePage";

/* The scene panel's existing preferences, owned by refract.js and read
   here so the owned page honours the same switches the patched panel
   does. Each is "1" for on. */
export const HIDE_SCENE_META_KEY = "refract.hideSceneMeta";
export const STUDIO_BANNER_KEY = "refract.studioBanner";

export function readSetting(key: string): string | null {
    try {
        return window.localStorage.getItem(key);
    } catch {
        return null;
    }
}

export function settingIsOn(key: string): boolean {
    return readSetting(key) === "1";
}

/* Absent is not the same statement as off (component law 6.1). A key the
   user has never touched takes the default written here, once, so no
   reader downstream has to encode the default a second time. */
export function settingWithDefault(key: string, dflt: boolean): boolean {
    const v = readSetting(key);
    if (v === null || v === "") return dflt;
    return v === "1";
}

/* Read on every render rather than captured at load, so toggling the
   switch takes effect on the next navigation without a reload. */
export function ownScenePageEnabled(): boolean {
    return readSetting(OWN_SCENE_PAGE_KEY) !== "0";
}

/* Body classes are the mode contract (DESIGN_SYSTEM section 5), and
   refract.js has applied them before the first page render. */
export function bodyHasClass(cls: string): boolean {
    try {
        return !!document.body && document.body.classList.contains(cls);
    } catch {
        return false;
    }
}

/* refract.js dispatches this on document when a preference changes, so
   a mounted page can re-read without a reload. Absent on an older
   refract.js, in which case the page simply reads at render time. */
export const SETTINGS_EVENT = "refract:settings";

/* The body class refract.js flips for the same preference.

   The event above is the tidier contract and refract.js does not
   dispatch it: grepping the shipped build for "refract:settings" returns
   nothing, so a strip that only listened for it never heard the switch
   and the record stayed drawn until the next navigation. The class IS
   flipped, in the same function that writes the key
   (`applySceneMetaHiddenClass`), so it is the live signal and the one
   the patched panel has always used. Read both: the class where
   refract.js is present, the key where it is not. */
export const HIDE_SCENE_META_CLASS = "refract-hide-scene-meta";

export function sceneMetaHidden(): boolean {
    return bodyHasClass(HIDE_SCENE_META_CLASS) || settingWithDefault(HIDE_SCENE_META_KEY, false);
}

/*
   Watch the body's class list.

   A MutationObserver on one attribute of one element, shared by every
   caller, so a panel with several class-driven readings pays for one
   observer rather than one each. Returns an unsubscribe.
*/
type ClassListener = () => void;
const classListeners: ClassListener[] = [];
let classObserver: MutationObserver | null = null;

export function onBodyClassChange(fn: ClassListener): () => void {
    classListeners.push(fn);
    if (!classObserver && typeof MutationObserver !== "undefined") {
        try {
            classObserver = new MutationObserver(() => {
                for (const l of classListeners.slice()) l();
            });
            classObserver.observe(document.body, {
                attributes: true,
                attributeFilter: ["class"],
            });
        } catch {
            classObserver = null;
        }
    }
    return () => {
        const i = classListeners.indexOf(fn);
        if (i >= 0) classListeners.splice(i, 1);
        if (!classListeners.length && classObserver) {
            classObserver.disconnect();
            classObserver = null;
        }
    };
}
