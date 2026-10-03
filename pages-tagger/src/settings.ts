/*
   The tagger's one preference, as this bundle sees it.

   refract.js owns the key: it pulls the server's ui.refract map into
   localStorage at boot, pushes changes back with configureUISetting, and
   draws the switch in "Pages and lists Refract draws". This bundle only
   reads it, on every render of a list in Tagger mode, so turning the
   switch off takes effect the next time the tagger draws. Default ON:
   only an explicit "0" turns it off.
*/
export const OWN_TAGGER_KEY = "refract.ownTagger";

export function ownTaggerEnabled(): boolean {
    try {
        return window.localStorage.getItem(OWN_TAGGER_KEY) !== "0";
    } catch {
        return true;
    }
}
