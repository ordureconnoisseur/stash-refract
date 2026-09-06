/* Development only.

   The theme's own settings switch for "Owned studio page (preview)"
   lives in refract.js, and refract.js on this machine is deployed by
   another lane. So the flag has no UI here. This seeds it on, once, so
   the owned page can be opened and measured. It never overwrites a value
   that is already set, so switching the page OFF from the console (set
   the key to "0") sticks.

   This file ships with the dev plugin only. It is not part of the
   bundle and never reaches the theme. */
(function () {
    "use strict";
    try {
        if (localStorage.getItem("refract.ownStudioPage") === null) {
            localStorage.setItem("refract.ownStudioPage", "1");
        }
        /* The development mount, which is the only way to see the page on
           a Stash older than the one that made StudioPage patchable
           (#6967). The theme never writes this key, so nothing but this
           file and a console can set it. */
        if (localStorage.getItem("refract.studioPageDevMount") === null) {
            localStorage.setItem("refract.studioPageDevMount", "1");
        }
    } catch (e) {
        /* ignore */
    }
})();
