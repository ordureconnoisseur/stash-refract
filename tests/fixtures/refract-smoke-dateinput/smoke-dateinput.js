/* A stand-in for third-party plugins that patch one of Stash's shared
   components. Only the Refract smoke suite installs it, on its own
   throwaway Stash.

   It patches DateInput with an `after` patch that puts an empty marker,
   <span data-smoke-dateinput>, after every date box Stash draws. Refract's
   own Edit page borrows DateInput from PluginApi.components rather than
   drawing its own, so the marker must show beside each of its date fields:
   a plugin that changes how dates are entered changes them there too. */
(function () {
    "use strict";
    var api = window.PluginApi;
    if (!api || !api.React || !api.patch || typeof api.patch.after !== "function") { return; }
    var React = api.React;
    var state = window.__refractSmokeDate = { renders: 0 };
    api.patch.after("DateInput", function () {
        // Stash passes the component's arguments, then what it drew.
        var out = arguments[arguments.length - 1];
        state.renders++;
        return React.createElement(
            React.Fragment,
            null,
            out,
            React.createElement("span", { "data-smoke-dateinput": "1", "aria-hidden": "true", key: "smoke-dateinput" })
        );
    });
})();
