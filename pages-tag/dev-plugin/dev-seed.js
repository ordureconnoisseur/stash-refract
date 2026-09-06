/* Development only.

   Two keys, and they do different jobs.

   `refract.ownTagPage` is the real switch. It ships in refract.js as
   "Owned tag page (preview)" under Settings > Interface > Refract, and
   refract.js on this machine is deployed by another lane, so it has no
   UI here. This seeds it on, once.

   `refract.tagPageDevMount` is not a setting and never will be. Stash
   v0.31.1 has no TagPage override point at all, so with the first key
   alone the page cannot appear on the Stash that is running here. This
   second key turns on the mount of last resort described in
   src/tag/DevMount.tsx, which portals the page into the route beside
   Stash's own so it can be looked at and measured. It ships with this
   development plugin only and the theme never writes it.

   Neither is overwritten when it is already set, so switching either off
   from the console sticks. */
(function () {
    "use strict";
    try {
        if (localStorage.getItem("refract.ownTagPage") === null) {
            localStorage.setItem("refract.ownTagPage", "1");
        }
        if (localStorage.getItem("refract.tagPageDevMount") === null) {
            localStorage.setItem("refract.tagPageDevMount", "1");
        }
    } catch (e) {
        /* ignore */
    }
})();
