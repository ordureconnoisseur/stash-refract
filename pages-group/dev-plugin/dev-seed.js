/* Development only.

   The theme's own settings switch for "Owned group page (preview)" lives
   in refract.js, and refract.js on this machine is deployed by another
   lane. So the flag has no UI in a dev deploy. This seeds it on, once,
   so the owned page can be opened and measured. It never overwrites a
   value that is already set, so switching the page OFF from the console
   (set the key to "0") sticks, and a probe that seeds the key in a
   prescript always wins.

   This file ships with the dev plugin only. It is not part of the bundle
   and never reaches the theme. */
(function () {
    "use strict";
    try {
        if (localStorage.getItem("refract.ownGroupPage") === null) {
            localStorage.setItem("refract.ownGroupPage", "1");
        }
    } catch (e) {
        /* ignore */
    }
})();
