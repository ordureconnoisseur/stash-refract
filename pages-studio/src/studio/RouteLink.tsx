import React from "react";
import { pluginApi } from "../plugin-api";

/*
   An in-app link.

   A plain `<a href="/studios/4">` reloads the whole application: the
   router never sees the click, every Apollo cache entry is thrown away,
   every plugin bundle runs again and the page boots from scratch.
   Measured on this page before this component existed:
   `performance.getEntriesByType("navigation")[0].type` came back
   `"navigate"` and a marker set on `window` before the click was gone
   after it. That is twelve cells per network studio by default and
   twenty-one with the disclosure open, plus the "Part of" link.

   Being inside the router is the whole argument for owning the page, so
   the links are router links: Stash's own copy of react-router 5's
   `Link`, from `PluginApi.libraries.ReactRouterDOM`. Stash's copy rather
   than a bundled one, because a second router instance has no
   relationship to the one the application navigates.

   The group and scene lanes wrote this twice already
   (`pages-group/src/group/RouteLink.tsx`, `pages-scene/src/scene/Link.tsx`)
   and this is the same component, with one difference: the library is
   resolved on use rather than at module scope. This bundle's own
   `register()` polls for `PluginApi`, which is the admission that it can
   be missing when the file is evaluated, and a module-level read taken
   one tick early would pin the fallback for the life of the session.

   The anchor IS the fallback and it is a working link, just a slower
   one, so a Stash that does not publish the library degrades to a reload
   rather than losing the destination (P6).
*/

interface LinkProps {
    to: string;
    className?: string;
    title?: string;
    children?: React.ReactNode;
}

type StashLink = React.ComponentType<LinkProps>;

let resolved: StashLink | null | undefined;

function routerLink(): StashLink | null {
    if (resolved !== undefined) return resolved;
    const api = pluginApi();
    const lib = api && api.libraries && api.libraries.ReactRouterDOM;
    const link = lib && (lib as { Link?: StashLink }).Link;
    /* Only cache a hit. A miss may be "not yet", and this is asked from
       a render on a page that is already up, so the next one can differ. */
    if (link) resolved = link;
    return link || null;
}

export const RouteLink: React.FC<LinkProps> = ({ to, className, title, children }) => {
    const Link = routerLink();
    if (Link) {
        return (
            <Link to={to} className={className} title={title}>
                {children}
            </Link>
        );
    }
    return (
        <a href={to} className={className} title={title}>
            {children}
        </a>
    );
};
