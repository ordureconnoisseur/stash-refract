import React from "react";

/*
   The rest of Stash's patch chain, as one component that keeps its place.

   Stash hands an `instead` patch the next link of the chain as its last
   argument (patch.tsx `runInstead`). Alone in the chain, that is Stash's
   own ScenePage, the same function every render. With a second plugin
   patching ScenePage, it is a `new Proxy(...)` built afresh on every
   render. Rendered as an element type, a new type each render reads to
   React as a different component, so it unmounts and remounts Stash's
   whole panel each time ScenePage renders. ScenePage keeps the open tab
   in `useState`, and it renders every time the player saves the watch
   position (`SceneSaveActivity`, every few seconds while a video plays),
   so the panel fell back to Details every few seconds and took any
   half-typed edit with it (forum #225, #226, #227). Measured on Stash
   0.32.0 with a second plugin that patches ScenePage: Edit open, play,
   and 3.6 seconds in the panel was a new node on Details while the video
   played on.

   So the chain is called here, as a function, inside this component's
   own render. This component is the same type every render, so React
   keeps it and everything under it; the chain's hooks become this
   fiber's hooks, in the same order every render because the chain is the
   same list of functions every render. It never shares a fiber with
   SceneRoute's own hooks, which is what the note on RouteProps.next
   guards against.

   `second` is the second argument React gave the patched component; the
   chain receives it as React would have passed it, so a plugin written
   to Stash's documented `(props, _, Original)` shape still finds
   `Original` in third place.

   This is the case where Refract is ahead in the chain. The other case,
   Refract behind a plugin that renders it as an element, is
   patch-link.ts.
*/
type ChainFn<P> = (props: P, second?: unknown) => React.ReactElement | null;

export interface ChainProps<P> {
    chain: unknown;
    second?: unknown;
    props: P;
}

export function ChainNext<P>({ chain, second, props }: ChainProps<P>): React.ReactElement | null {
    return (chain as ChainFn<P>)(props, second);
}

export function chainElement<P>(chain: unknown, second: unknown, props: P): React.ReactElement {
    return React.createElement(ChainNext as React.FC<ChainProps<P>>, { chain, second, props });
}
