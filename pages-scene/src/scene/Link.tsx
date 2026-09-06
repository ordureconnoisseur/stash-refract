import React from "react";
import { pluginApi } from "../plugin-api";

/*
   react-router 5's Link, from Stash's own copy.

   An `<a href>` works and navigates, but it reloads the whole
   application: a full page load, every plugin script again, the player
   torn down and rebuilt. Stash's own links are router links, so ours are
   too. The plain anchor is the fallback for a Stash that does not
   publish the library, where a working link that costs a reload beats no
   link at all.
*/
interface RouterLibrary {
    Link?: React.ComponentType<{
        to: string;
        className?: string;
        title?: string;
        children?: React.ReactNode;
    }>;
}

const RouterLink = (() => {
    const api = pluginApi();
    const lib = (api && api.libraries && api.libraries.ReactRouterDOM) as
        | RouterLibrary
        | undefined;
    return lib && lib.Link;
})();

export const AppLink: React.FC<{
    to: string;
    className?: string;
    title?: string;
    children?: React.ReactNode;
}> = ({ to, className, title, children }) => {
    if (RouterLink) {
        return (
            <RouterLink to={to} className={className} title={title}>
                {children}
            </RouterLink>
        );
    }
    return (
        <a href={to} className={className} title={title}>
            {children}
        </a>
    );
};
