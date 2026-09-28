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
