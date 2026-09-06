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

export const OWN_STUDIO_PAGE_KEY = "refract.ownStudioPage";

/* A key the theme never writes, and no user ever has set.

   The shipping page is `patch.instead("StudioPage")`, which needs a Stash
   newer than v0.31.1 (stashapp/stash #6967). Until that lands in a
   release there is nowhere on the real library to look at the page, so
   the bundle carries a second mount through `StudioDetailsPanel` for
   development only. Gating it on its own key rather than on the theme's
   switch is what keeps it out of everyone's way: `refract.js` writes
   `refract.ownStudioPage` and nothing else, so this can only be turned
   on by the development plugin's seed or by hand in a console. */
export const STUDIO_DEV_MOUNT_KEY = "refract.studioPageDevMount";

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

/* Read on every render rather than captured at load, so toggling the
   switch takes effect on the next navigation without a reload. */
export function ownStudioPageEnabled(): boolean {
    return settingIsOn(OWN_STUDIO_PAGE_KEY);
}

export function devMountEnabled(): boolean {
    return settingIsOn(STUDIO_DEV_MOUNT_KEY);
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
