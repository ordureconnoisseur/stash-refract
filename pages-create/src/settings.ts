/*
   The create page's one preference, as this bundle sees it.

   refract.js owns the key: it pulls the server's ui.refract map into
   localStorage at boot and pushes changes back with configureUISetting,
   and draws the switch in "Pages and lists Refract draws". This bundle
   only reads it, on every render, so turning the switch off takes effect
   the next time the create page opens. Default ON (refractOwnedSurfaceOn
   in refract.js): only an explicit "0" turns it off.
*/
export const OWN_CREATE_PAGE_KEY = "refract.ownCreatePage";

export function ownCreatePageEnabled(): boolean {
    try {
        return window.localStorage.getItem(OWN_CREATE_PAGE_KEY) !== "0";
    } catch {
        return true;
    }
}

/*
   The side door's own report. Stash has no patch point for its create
   page, and upstream will not add one, so this page mounts through
   ImageInput for good. If a Stash release stops rendering ImageInput
   there (or renders it differently), the page must say so rather than
   quietly not appear: selfcheck.ts records the Stash version here when
   Stash's create form stood alone, and the next successful mount clears
   it. refract.js reads the key to draw the switch in "Pages and lists
   Refract draws" as the tag and group rows do when their door is shut.
   A per-browser fact, deliberately not in refract.js's sync list.
*/
export const CREATE_UNAVAILABLE_KEY = "refract.ownCreatePage.unavailable";

export function markCreateUnavailable(stashVersion: string): void {
    try {
        window.localStorage.setItem(
            CREATE_UNAVAILABLE_KEY,
            JSON.stringify({ stash: stashVersion || "unknown", at: new Date().toISOString() })
        );
    } catch {
        /* ignore */
    }
}

export function clearCreateUnavailable(): void {
    try {
        if (window.localStorage.getItem(CREATE_UNAVAILABLE_KEY) !== null) {
            window.localStorage.removeItem(CREATE_UNAVAILABLE_KEY);
        }
    } catch {
        /* ignore */
    }
}
