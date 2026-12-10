/* A stand-in for badly behaved third-party plugins. Only the Refract smoke
   suite installs it, on its own throwaway Stash, and it stays disabled
   except during the one check that turns it on (checks/rude.mjs).

   Each thing it does is something a real plugin has done:

   1. An `instead` patch that never calls `next`: it replaces Stash's
      ExternalLinkButtons (which Refract's own pages render) with a plain
      label, so everyone behind it in the chain is skipped.
   2. An `instead` patch on ScenePage that renders the rest of the chain as
      an element whose key changes every 3 seconds, so the whole scene panel
      is thrown away and mounted again on a timer (Stash TV did this on
      every watch-position save, forum #230).
   3. An `after` patch on FrontPage that adds its own row to the home page.
   4. A button put straight into Stash's navbar by hand, outside the
      UtilityItems slot plugins are meant to use, and put back whenever the
      navbar is drawn again.

   What it did is counted in window.__refractRude so the check can tell it
   actually ran. Stash loads plugins in reverse order of the list, so this
   one loads before Refract and its patches sit ahead of Refract's. */
(function () {
    "use strict";
    var api = window.PluginApi;
    if (!api || !api.React || !api.patch) { return; }
    var React = api.React;
    var h = React.createElement;
    var seen = window.__refractRude = { links: 0, scene: 0, remounts: 0, front: 0, navbar: 0 };

    /* 1. Takes over, never calls next. */
    api.patch.instead("ExternalLinkButtons", function () {
        seen.links++;
        return h("span", { className: "refract-rude-links" }, "links (rude)");
    });

    /* 2. Remounts the scene panel every 3 seconds. */
    var tick = 0;
    var listeners = [];
    setInterval(function () {
        tick++;
        listeners.forEach(function (f) { f(tick); });
    }, 3000);
    function Remounter(p) {
        var s = React.useState(tick);
        var set = s[1];
        React.useEffect(function () {
            listeners.push(set);
            return function () { listeners = listeners.filter(function (f) { return f !== set; }); };
        }, []);
        React.useEffect(function () { seen.remounts++; }, [s[0]]);
        return h(p.next, Object.assign({ key: "rude-" + s[0] }, p.props));
    }
    api.patch.instead("ScenePage", function () {
        var args = Array.prototype.slice.call(arguments);
        var next = args[args.length - 1];
        seen.scene++;
        return h(Remounter, { next: next, props: args[0] });
    });

    /* 3. Its own row on the home page. */
    api.patch.after("FrontPage", function () {
        var result = arguments[arguments.length - 1];
        seen.front++;
        return h(React.Fragment, null, result,
            h("div", { className: "refract-rude-row", style: { padding: "12px 0" } },
                h("h2", null, "Rude row"),
                h("a", { href: "/scenes", className: "refract-rude-row-link" }, "All scenes")));
    });

    /* 4. A navbar button outside the slot, put back after every redraw. */
    function plant() {
        var bar = document.querySelector("nav.top-nav .navbar-buttons");
        if (!bar || bar.querySelector(".refract-rude-nav")) { return; }
        var b = document.createElement("button");
        b.type = "button";
        b.className = "btn btn-secondary minimal refract-rude-nav";
        b.title = "Rude button";
        b.setAttribute("aria-label", "Rude button");
        b.textContent = "R";
        bar.insertBefore(b, bar.firstChild);
        seen.navbar++;
    }
    new MutationObserver(plant).observe(document.documentElement, { childList: true, subtree: true });
    plant();
})();
