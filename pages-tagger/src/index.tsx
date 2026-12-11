import React from "react";
import { missingSceneServices, missingServices, pluginApi, sceneServices, services, warnOnce } from "./plugin-api";
import { keepLinkPlace, markLink } from "./patch-link";
import { ownTaggerEnabled } from "./settings";
import { bodyNow, useBody } from "./load-body";
import { NativeList, type NextFn } from "./native";
import type { DoorKind } from "./body";
import type { Rec } from "./tagger/builders";

/*
   Registration: the tagger's four doors.

   Stash 0.31.1 renders each list's body through a patchable component,
   PerformerList / StudioList / TagList, which picks the grid, the table
   or the tagger by the filter's display mode. Those three components
   call no hooks of their own (each is a switch over displayMode), so the
   override can call Stash's version inline in one render and draw the
   desk in the next without upsetting React's hook order.

   The desk is drawn only in Tagger mode, only while the switch in
   "Pages and lists Refract draws" is on, and only when every Stash
   service it saves through is present (plugin-api.ts services()).
   Anything else, and any throw inside the desk, is Stash's own tagger.

   No other Refract bundle patches these three (grid-entities and grid
   take the CardGrid points one level down, which the desk never renders),
   so nothing here has to chain with a sibling.

   SceneList is the fourth door, with one difference: unlike the other
   three it calls a hook of its own (useMemo, for the list's play queue),
   so its body still runs in Tagger mode, every render, and its answer
   (Stash's tagger element) is handed to SceneDoor, which mounts it only
   while the user is matching with a scraper (tagger/scenes/handoff.tsx)
   and otherwise draws the desk. That keeps the hook count of the one
   component instance the same whichever mode is drawn. grid-scenes
   patches SceneCardGrid, one level down, so nothing chains here either.
   The scene desk also needs its own set of services (sceneServices());
   without them Stash's scene tagger stays.
*/

const TAGGER = 3; /* DisplayMode.Tagger in models/list-filter/types.ts */

const POINTS: Array<{ point: string; kind: DoorKind; items: string }> = [
    { point: "PerformerList", kind: "performer", items: "performers" },
    { point: "StudioList", kind: "studio", items: "studios" },
    { point: "TagList", kind: "tag", items: "tags" },
    { point: "SceneList", kind: "scene", items: "scenes" },
];

/*
   What each door draws in Tagger mode. The desks themselves are the
   tagger's body (body.tsx), which is not part of the script Stash serves
   on every page load: the first door drawn fetches it (load-body.ts) and
   draws nothing until it is in, a moment on a local Stash. If it cannot
   load, the door is Stash's own tagger: `native` for scenes (Stash's
   element, already made in the same render), Stash's list for the rest.
*/
const Door: React.FC<{ kind: DoorKind; items: Rec[]; next: NextFn; args: unknown[]; native?: React.ReactNode }> = ({ kind, items, next, args, native }) => {
    const body = useBody();
    if (body === "failed") return kind === "scene" ? <>{native}</> : <NativeList next={next} args={args} />;
    if (!body) return null;
    if (kind === "scene") return <body.SceneDoor native={native} items={items} next={next} args={args} />;
    return <body.TaggerHost kind={kind} items={items} next={next} args={args} />;
};

/*
   Only while the switch is on (forum #230).

   The four doors used to be registered whatever the switch said, with the
   function handing each list straight to Stash while it was off. Being in
   the chain is not free. Stash TV patches SceneList too and loads first,
   and it renders the link after it as an element; with Refract there that
   link was a fresh Proxy every render, so every selection change mounted
   the whole scene list again, Stash's grid and tagger included, with the
   tagger switch off. Now off means not registered, and the lists are
   exactly what they are without Refract.

   On, each function is marked and an `after` patch on the same point
   keeps its place behind a plugin like Stash TV (patch-link.ts). Alone or
   first in the chain, the after patch finds nothing and changes nothing.

   Turning the switch on later registers on the next navigation
   (`stash:location`). Turning it off later leaves the doors registered
   until a reload; the check on every render then hands each list
   straight to Stash, as it always did.
*/
let registered = false;
let watching = false;

function register(): void {
    if (registered) return;
    const api = pluginApi();
    if (!api || !api.patch || typeof api.patch.instead !== "function" || !api.React) {
        window.setTimeout(register, 100);
        return;
    }
    if (!ownTaggerEnabled()) {
        if (!watching && api.Event && typeof api.Event.addEventListener === "function") {
            watching = true;
            api.Event.addEventListener("stash:location", () => {
                if (!registered && ownTaggerEnabled()) register();
            });
        }
        return;
    }
    registered = true;
    const patch = api.patch;
    POINTS.forEach(({ point, kind, items }) => {
        try {
            patch.instead!(point, markLink(function (this: unknown, ...args: unknown[]) {
                const next = args.pop() as NextFn;
                const props = (args[0] || {}) as Record<string, unknown>;
                const filter = props.filter as { displayMode?: number } | undefined;
                if (!filter || filter.displayMode !== TAGGER || !ownTaggerEnabled()) {
                    if (kind === "scene") {
                        /* The hand-off lives in the body; with no body
                           loaded there is none to drop. */
                        const body = bodyNow();
                        if (body) body.dropHandOff();
                    }
                    return next.apply(this, args);
                }
                if (!services()) {
                    warnOnce("Stash's tagger stays: this Stash lacks " + missingServices().join(", "));
                    return next.apply(this, args);
                }
                const list = props[items];
                if (kind === "scene") {
                    const native = next.apply(this, args);
                    const ssvc = sceneServices();
                    if (!ssvc) {
                        warnOnce("Stash's scene tagger stays: this Stash lacks " + missingSceneServices().join(", "));
                        return native;
                    }
                    return (
                        <Door
                            key="refract-tagger-scene"
                            kind="scene"
                            native={native}
                            items={Array.isArray(list) ? (list as Rec[]) : []}
                            next={next}
                            args={args}
                        />
                    );
                }
                return (
                    <Door
                        key={"refract-tagger-" + kind}
                        kind={kind}
                        items={Array.isArray(list) ? (list as Rec[]) : []}
                        next={next}
                        args={args}
                    />
                );
            }));
        } catch (e) {
            warnOnce("could not patch " + point + "; Stash's tagger stays", e);
            return;
        }
        if (typeof patch.after === "function") {
            try {
                patch.after(point, keepLinkPlace);
            } catch (e) {
                warnOnce("could not keep " + point + "'s place behind another plugin", e);
            }
        }
    });
}

register();
