/* A stand-in for third-party plugins that put buttons in Stash's top bar.
   Only the Refract smoke suite installs it, on its own throwaway Stash.

   1. "Smoke menu": a react-bootstrap drop-down with an id on its root, like
      most menu plugins. Its picks are recorded in window.__refractSmoke.picks.
   2. A toggle with no id and a solid icon that says what it will do next
      ("Hide watched", then "Show watched"), changing its label and icon on
      every click, like a watched-filter plugin. The suite flips it with
      window.__refractSmoke.toggle() so the flip does not depend on the bar. */
(function () {
    "use strict";
    var api = window.PluginApi;
    if (!api || !api.React || !api.patch) { return; }
    var React = api.React;
    var B = api.libraries && api.libraries.Bootstrap;
    var h = React.createElement;

    var state = window.__refractSmoke = { picks: [], watched: false, renders: 0 };
    var subs = [];
    state.toggle = function () {
        state.watched = !state.watched;
        subs.forEach(function (f) { f(state.watched); });
        return state.watched;
    };

    function svg(paths, attrs) {
        var p = { xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", width: 16, height: 16, "aria-hidden": "true" };
        for (var k in attrs) { p[k] = attrs[k]; }
        return h.apply(null, ["svg", p].concat(paths));
    }
    /* An outline drawing: little ink, so it keeps its full size. */
    var menuIcon = svg([
        h("path", { key: 1, d: "M4 7h16M4 12h16M4 17h10", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" }),
    ], {});
    /* Solid drawings: lots of ink, so the bar shrinks them a little. */
    function eyeIcon(open) {
        return open
            ? svg([h("rect", { key: 1, x: 2, y: 2, width: 20, height: 20, rx: 3, fill: "currentColor" })], { "data-smoke-icon": "hide" })
            : svg([h("circle", { key: 1, cx: 12, cy: 12, r: 11, fill: "currentColor" })], { "data-smoke-icon": "show" });
    }

    function SmokeMenu() {
        if (!B || !B.Dropdown) { return null; }
        var D = B.Dropdown;
        var pick = function (what) { return function () { state.picks.push(what); }; };
        return h("div", { id: "refract-smoke-menu", className: "refract-smoke-menu mr-2" },
            h(D, null,
                h(D.Toggle, { variant: "secondary", className: "minimal", title: "Smoke menu", "aria-label": "Smoke menu", id: "refract-smoke-menu-toggle" }, menuIcon),
                h(D.Menu, { alignRight: true },
                    h(D.Item, { as: "button", onClick: pick("alpha"), className: "refract-smoke-alpha" }, "Alpha"),
                    h(D.Item, { as: "button", onClick: pick("beta"), className: "refract-smoke-beta" }, "Beta"))));
    }

    function SmokeToggle() {
        var s = React.useState(state.watched);
        var watched = s[0];
        var set = s[1];
        React.useEffect(function () {
            subs.push(set);
            return function () { subs = subs.filter(function (f) { return f !== set; }); };
        }, []);
        var label = watched ? "Show watched" : "Hide watched";
        state.renders++;
        return h("button", {
            type: "button",
            className: "btn btn-secondary minimal refract-smoke-toggle",
            title: label,
            "aria-label": label,
            onClick: function () { state.toggle(); },
        }, eyeIcon(!watched));
    }

    api.patch.before("MainNavBar.UtilityItems", function (props) {
        return [{
            children: h(React.Fragment, null,
                props.children,
                h(SmokeMenu, { key: "refract-smoke-menu" }),
                h(SmokeToggle, { key: "refract-smoke-toggle" })),
        }];
    });
})();
