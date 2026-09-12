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

export const OWN_TAG_PAGE_KEY = "refract.ownTagPage";

/* Development only, and never seeded by the theme. On Stash v0.31.1
   there is no TagPage override point at all (see the build log), so the
   page cannot be reached the way it ships. This key turns on a mount of
   last resort that portals the page into the route beside Stash's own,
   purely so the design can be looked at and measured on the Stash that
   is actually running here. It is documented as a harness, it is off
   unless something sets it, and it is never written by refract.js. */
export const TAG_PAGE_DEV_MOUNT_KEY = "refract.tagPageDevMount";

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
export function ownTagPageEnabled(): boolean {
    return readSetting(OWN_TAG_PAGE_KEY) !== "0";
}

export function devMountEnabled(): boolean {
    return settingIsOn(TAG_PAGE_DEV_MOUNT_KEY);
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
