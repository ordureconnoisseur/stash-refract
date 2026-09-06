import React from "react";
import { pluginApi } from "../plugin-api";

/*
   An in-app link.

   A plain <a href="/studios/4"> reloads the whole SPA: the router never
   sees it, every Apollo cache entry is thrown away and the page boots
   from scratch. Stash's own detail rows use react-router's Link, so this
   page uses Stash's copy of it, from `PluginApi.libraries.ReactRouterDOM`.
   A second router instance would have no relationship to the one the app
   navigates, which is why the library is read rather than bundled.

   The anchor is the fallback and it is a working link, just a slower
   one, so a Stash that stops exporting the library degrades rather than
   losing the destination.
*/

interface RouterLibrary {
    Link?: React.ComponentType<{
        to: string;
        className?: string;
        title?: string;
        children?: React.ReactNode;
    }>;
}

const routerLibrary = (() => {
    const api = pluginApi();
    return (api && api.libraries && api.libraries.ReactRouterDOM) as RouterLibrary | undefined;
})();

const StashLink = routerLibrary && routerLibrary.Link;

export const RouteLink: React.FC<{
    to: string;
    className?: string;
    title?: string;
    children?: React.ReactNode;
}> = ({ to, className, title, children }) => {
    if (StashLink) {
        return (
            <StashLink to={to} className={className} title={title}>
                {children}
            </StashLink>
        );
    }
    return (
        <a href={to} className={className} title={title}>
            {children}
        </a>
    );
};
