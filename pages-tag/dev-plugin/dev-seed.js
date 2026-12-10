/* Development only.

   `refract.ownTagPage` is the real switch. It ships in refract.js as
   "Owned tag page (preview)" under Settings > Interface > Refract, and
   refract.js on this machine is deployed by another lane, so it has no
   UI here. This seeds it on, once. (A second key, refract.tagPageDevMount,
   turned on a development mount for Stash v0.31.x; the mount went in
   1.26.1.)

   It is not overwritten when it is already set, so switching it off
   from the console sticks. */
(function () {
    "use strict";
    try {
        if (localStorage.getItem("refract.ownTagPage") === null) {
            localStorage.setItem("refract.ownTagPage", "1");
        }
    } catch (e) {
        /* ignore */
    }
})();
