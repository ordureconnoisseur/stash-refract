import React, { useEffect, useState } from "react";
import { RefractErrorBoundary } from "./ErrorBoundary";
import { announceOnce, sceneServices, services } from "./plugin-api";
import { NativeList, type NextFn } from "./native";
import type { Kind, Rec } from "./tagger/builders";
import { Desk } from "./tagger/Desk";
import { dropHandOff, handOff, ScraperPick, StashTaggerHandoff, useHandOff } from "./tagger/scenes/handoff";
import { SceneDesk, storeSceneBox } from "./tagger/scenes/SceneDesk";
import "./styles/tagger.css";

/*
   The tagger's body: the desks, their stylesheet, and the two components
   the doors draw. It is built on its own (vite.body.config.ts) and is not
   in refract.yml, so it is not part of the script Stash serves on every
   page load. The doors in index.tsx fetch it from the plugin's assets the
   first time a list is drawn in Tagger mode with Refract's tagger on
   (load-body.ts), and draw these once it is in.
*/

export type DoorKind = Kind | "scene";

export const OWNED_BODY_CLASS = "refract-owned-tagger";

export const TaggerHost: React.FC<{ kind: DoorKind; items: Rec[]; next: NextFn; args: unknown[]; onUseScraper?: (s: ScraperPick) => void }> = ({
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
export const SceneDoor: React.FC<{ native: React.ReactNode; items: Rec[]; next: NextFn; args: unknown[] }> = ({ native, items, next, args }) => {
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

export { dropHandOff };
