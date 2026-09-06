import React, { useEffect, useState } from "react";
import { GroupRoute } from "./GroupRoute";
import { pluginApi, stashComponent } from "../plugin-api";
import type { GroupData, GroupPageProps, TabKey } from "./types";

/*
   The development mount, and why it has to exist.

   `GroupPage` is not a patch point on any released Stash (see index.ts),
   so on the user's own library there is no way to see this page at all.
   Neither is `register.route`'s `override` option, which arrives in the
   same window of develop commits. What v0.31.1 DOES have is the plain
   `register.route`, and Stash's router reaches it: `/groups/...` is
   taken by a built-in route before `<PluginRoutes />` is ever consulted,
   but `/refract-group/...` is a path Stash has no route for, so the
   Switch falls through to PluginRoutes and this one matches.

   So the page gets a second door at `/refract-group/:id/:tab?`, on the
   real library, today. It is a development mount and nothing links to
   it: it is gated on `refract.devGroupMount`, a key refract.js never
   writes and REFRACT_SYNC_KEYS does not carry, so it cannot be switched
   on by accident and cannot reach the server. Its only job is to let
   this page be looked at and measured against the theme's page on real
   data before the Stash that can host it properly exists.

   What it is NOT: a way to ship the page early. The route has a
   different URL, so every link in the application still goes to
   `/groups/:id` and gets the theme's page. When Stash ships #6967 the
   patch point takes over at the real URL and this mount stops being
   interesting.

   The loader is Stash's own `useFindGroup`, so the query, the cache,
   the loading indicator and the error message are all the ones the real
   page uses.
*/

export const DEV_MOUNT_KEY = "refract.devGroupMount";
export const DEV_MOUNT_PATH = "/refract-group/:id/:tab?";

export function devMountEnabled(): boolean {
    try {
        return window.localStorage.getItem(DEV_MOUNT_KEY) === "1";
    } catch {
        return false;
    }
}

interface RouteProps {
    match?: { params?: { id?: string; tab?: string } };
}

/*
   The chunks this route has to force-load.

   On `/groups/:id` Stash's own router pulls the Groups chunk in, and
   with it every component this page composes. On `/refract-group/:id`
   nothing does, so the capability check stands down after its three
   seconds and the page hands itself back: measured, exactly that, on the
   first run of this mount. `loadableComponents` exists for this case and
   `utils.loadComponents` awaits them, so the mount asks for the three
   chunks it needs and shows Stash's own loading indicator until they
   arrive.
*/
const CHUNKS = ["Groups", "Scenes", "Performers"] as const;

function useChunks(): boolean {
    const [ready, setReady] = useState(false);
    useEffect(() => {
        let live = true;
        const api = pluginApi();
        const utils = api && (api.utils as
            | {
                  loadComponents?: (l: Array<() => Promise<unknown>>) => Promise<unknown>;
              }
            | undefined);
        const lc = (api && api.loadableComponents) || {};
        const loaders = CHUNKS.map((n) => lc[n]).filter(Boolean) as Array<() => Promise<unknown>>;
        if (!utils || !utils.loadComponents || !loaders.length) {
            setReady(true);
            return undefined;
        }
        utils
            .loadComponents(loaders)
            .catch(() => undefined)
            .then(() => {
                if (live) setReady(true);
            });
        return () => {
            live = false;
        };
    }, []);
    return ready;
}

interface StashServiceShape {
    useFindGroup?: (id: string) => {
        data?: { findGroup?: GroupData | null };
        loading?: boolean;
        error?: { message?: string };
    };
}

/* What the owned page renders when it hands the route back. On the real
   page this is Stash's own component; here there is none to hand back
   to, so it says so rather than rendering nothing, because a blank page
   is indistinguishable from a broken one. */
const NoFallback: React.FC<GroupPageProps> = ({ group }) => (
    <div className="refract-gr-devnote">
        <p>
            Refract stood down for group {group.id}. On a real group page Stash's own
            component renders here; this development mount has none to hand back to.
        </p>
    </div>
);

export const DevGroupMount: React.FC<RouteProps> = (props) => {
    const api = pluginApi();
    const svc = ((api && api.utils && api.utils.StashService) || {}) as StashServiceShape;
    const params = (props.match && props.match.params) || {};
    const id = params.id || "";

    const LoadingIndicator = stashComponent<Record<string, never>>("LoadingIndicator");
    const chunksReady = useChunks();

    /* Called unconditionally: a hook whose presence depends on a value
       is a crash waiting for the render that changes the value. */
    const result = svc.useFindGroup ? svc.useFindGroup(id) : undefined;

    if (!svc.useFindGroup) {
        return <div className="refract-gr-devnote">This Stash has no useFindGroup to load from.</div>;
    }
    if (!chunksReady || (result && result.loading)) {
        return LoadingIndicator ? <LoadingIndicator /> : <div className="refract-gr-devnote">Loading…</div>;
    }
    if (result && result.error) {
        return <div className="refract-gr-devnote">{result.error.message}</div>;
    }
    const group = result && result.data && result.data.findGroup;
    if (!group) {
        return <div className="refract-gr-devnote">No group found with id {id}.</div>;
    }

    return (
        <GroupRoute
            group={group}
            tabKey={params.tab as TabKey | undefined}
            baseUrl={"/refract-group/" + id}
            next={NoFallback}
        />
    );
};
