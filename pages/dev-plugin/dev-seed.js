/* Development only.

   The theme's own settings switch for "Owned performer page (preview)"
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
        if (localStorage.getItem("refract.ownPerformerPage") === null) {
            localStorage.setItem("refract.ownPerformerPage", "1");
        }
    } catch (e) {
        /* ignore */
    }
})();
