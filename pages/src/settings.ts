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

export const OWN_PERFORMER_PAGE_KEY = "refract.ownPerformerPage";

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
export function ownPerformerPageEnabled(): boolean {
    return readSetting(OWN_PERFORMER_PAGE_KEY) !== "0";
}

/* Ascension's Match History and Past Matchups on the performer page.
   refract.js owns the switch; the key records only a decision to hide,
   so unset is shown, the way Ascension draws them. Read on every render
   like the switch above. */
export const HIDE_ASCENSION_HISTORY_KEY = "refract.hideAscensionHistory";

export function ascensionHistoryHidden(): boolean {
    return readSetting(HIDE_ASCENSION_HISTORY_KEY) === "1";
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

/* What Edit opens on the owned performer page: Refract's own Edit page
   (the create bundle's EditPage) or Stash's own edit form. refract.js
   owns the switch ("Edit opens" in the settings panel); unset is
   Refract's page. Read on every render like the switches above. */
export const PERFORMER_EDIT_OPENS_KEY = "refract.performerEditOpens";

export function editOpensStashForm(): boolean {
    return readSetting(PERFORMER_EDIT_OPENS_KEY) === "stash";
}
