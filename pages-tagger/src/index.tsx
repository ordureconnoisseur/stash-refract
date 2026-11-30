import React, { useEffect, useState } from "react";
import { RefractErrorBoundary } from "./ErrorBoundary";
import { announceOnce, missingSceneServices, missingServices, pluginApi, sceneServices, services, warnOnce } from "./plugin-api";
import { ownTaggerEnabled } from "./settings";
import type { Kind, Rec } from "./tagger/builders";
import { Desk } from "./tagger/Desk";
import { dropHandOff, handOff, ScraperPick, StashTaggerHandoff, useHandOff } from "./tagger/scenes/handoff";
import { SceneDesk, storeSceneBox } from "./tagger/scenes/SceneDesk";
import "./styles/tagger.css";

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

type DoorKind = Kind | "scene";

const POINTS: Array<{ point: string; kind: DoorKind; items: string }> = [
    { point: "PerformerList", kind: "performer", items: "performers" },
    { point: "StudioList", kind: "studio", items: "studios" },
    { point: "TagList", kind: "tag", items: "tags" },
    { point: "SceneList", kind: "scene", items: "scenes" },
];

export const OWNED_BODY_CLASS = "refract-owned-tagger";

type NextFn = (...a: unknown[]) => React.ReactNode;

/* Stash's own list body, as its own element, for the boundary to fall back
   to. */
const NativeList: React.FC<{ next: NextFn; args: unknown[] }> = ({ next, args }) => <>{next(...args)}</>;

const TaggerHost: React.FC<{ kind: DoorKind; items: Rec[]; next: NextFn; args: unknown[]; onUseScraper?: (s: ScraperPick) => void }> = ({
    kind,
    items,
    next,
    args,
    onUseScraper,
}) => {
    const [tripped, setTripped] = useState(false);
    const svc = services();
    useEffect(() => {
        if (tripped) return undefined;
        announceOnce(kind + " tagger drawn by Refract");
        document.body.classList.add(OWNED_BODY_CLASS);
        return () => document.body.classList.remove(OWNED_BODY_CLASS);
    }, [kind, tripped]);
    if (!svc || tripped) return <NativeList next={next} args={args} />;
    return (
        <RefractErrorBoundary fallback={<NativeList next={next} args={args} />} onTrip={() => setTripped(true)}>
            {kind === "scene" ? (
                <SceneDesk items={items} svc={svc} ssvc={sceneServices()!} onUseScraper={onUseScraper} />
            ) : (
                <Desk kind={kind} items={items} svc={svc} />
            )}
        </RefractErrorBoundary>
    );
};

/* The scene door: Refract's desk, or Stash's own tagger while the user
   matches with a scraper (handoff.tsx keeps which, across pages). Going
   back takes along a stash-box the user chose in Stash's tagger. */
const toStashTagger = (s: ScraperPick) => handOff(s);
const SceneDoor: React.FC<{ native: React.ReactNode; items: Rec[]; next: NextFn; args: unknown[] }> = ({ native, items, next, args }) => {
    const scraper = useHandOff();
    if (scraper) {
        return (
            <StashTaggerHandoff
                pick={scraper}
                onBack={(box) => {
                    if (box) storeSceneBox(box);
                    handOff(null);
                }}
            >
                {native}
            </StashTaggerHandoff>
        );
    }
    return <TaggerHost kind="scene" items={items} next={next} args={args} onUseScraper={toStashTagger} />;
};

function register(): void {
    const api = pluginApi();
    if (!api || !api.patch || typeof api.patch.instead !== "function" || !api.React) {
        window.setTimeout(register, 100);
        return;
    }
    POINTS.forEach(({ point, kind, items }) => {
        try {
            api.patch!.instead!(point, function (this: unknown, ...args: unknown[]) {
                const next = args.pop() as NextFn;
                const props = (args[0] || {}) as Record<string, unknown>;
                const filter = props.filter as { displayMode?: number } | undefined;
                if (!filter || filter.displayMode !== TAGGER || !ownTaggerEnabled()) {
                    if (kind === "scene") dropHandOff();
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
                        <SceneDoor
                            key="refract-tagger-scene"
                            native={native}
                            items={Array.isArray(list) ? (list as Rec[]) : []}
                            next={next}
                            args={args}
                        />
                    );
                }
                return (
                    <TaggerHost
                        key={"refract-tagger-" + kind}
                        kind={kind}
                        items={Array.isArray(list) ? (list as Rec[]) : []}
                        next={next}
                        args={args}
                    />
                );
            });
        } catch (e) {
            warnOnce("could not patch " + point + "; Stash's tagger stays", e);
        }
    });
}

register();
