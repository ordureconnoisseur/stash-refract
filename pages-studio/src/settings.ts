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

/* There was a second key here, `refract.studioPageDevMount`, gating the
   `StudioDetailsPanel` mount as development-only. It is gone. No user
   interface ever wrote it, so the switch above turned on and the page
   did not appear on any released Stash; the details-panel mount is a
   component override like any other and is now the shipping door
   wherever `StudioPage` is not a patch point (index.tsx). Removing it
   rather than keeping it for development is the honest call: where the
   page override exists Stash never renders the details panel, so the key
   could not have shown anything there either. */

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
    return readSetting(OWN_STUDIO_PAGE_KEY) !== "0";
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
