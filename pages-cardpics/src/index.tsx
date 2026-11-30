import React from "react";
import ReactDOM from "react-dom";
import { RefractErrorBoundary } from "./ErrorBoundary";
import { Sheet, type Side } from "./Sheet";
import { load, refresh } from "./store";
import { Tiles } from "./Tiles";
import "./styles/cardpics.css";

/*
   Card pictures: the two tiles under a performer card and the one sheet
   they open.

   Both performer pages use THIS bundle, through one small window API,
   rather than each drawing its own: Refract's own page (the pages
   bundle) mounts the tiles into a slot under its card, and on Stash's own
   page refract.js appends a host under the card it builds and mounts the
   same tiles there. The sheet is rendered once, into its own root on
   <body>, whichever page opened it.

     window.RefractCardPictures.mountTiles(el, { pid, image })
         -> { update({ pid, image }), unmount() }
     window.RefractCardPictures.open({ pid, side, opener })

   The bundle announces itself with `refract:card-pictures-ready` on the
   window, for a caller that ran first.
*/

interface Root {
    render(node: React.ReactNode): void;
    unmount(): void;
}

/* React 18's root where Stash has it, the legacy render where it does not
   (Stash before 0.25 shipped React 17). */
function makeRoot(el: Element): Root {
    const D = ReactDOM as unknown as {
        createRoot?: (el: Element) => { render(n: React.ReactNode): void; unmount(): void };
        render?: (n: React.ReactNode, el: Element) => void;
        unmountComponentAtNode?: (el: Element) => void;
    };
    if (typeof D.createRoot === "function") {
        const r = D.createRoot(el);
        return { render: (n) => r.render(n), unmount: () => r.unmount() };
    }
    return {
        render: (n) => D.render && D.render(n, el),
        unmount: () => D.unmountComponentAtNode && D.unmountComponentAtNode(el),
    };
}

/* ── The sheet ─────────────────────────────────────────────────────── */
let sheetHost: HTMLElement | null = null;
let sheetRoot: Root | null = null;
let openCount = 0;

export interface OpenOptions {
    pid: string;
    side?: Side;
    opener?: HTMLElement | null;
}

function tileFor(pid: string, side: Side): HTMLElement | null {
    return document.querySelector(
        `.refract-cp-tiles[data-pid="${String(pid).replace(/"/g, "")}"] .refract-cp-tile[data-side="${side}"]`
    ) as HTMLElement | null;
}

function open(opts: OpenOptions): void {
    const pid = String(opts.pid || "");
    if (!pid) return;
    const side: Side = opts.side === "back" ? "back" : "front";
    if (!sheetHost || !sheetHost.isConnected) {
        sheetHost = document.createElement("div");
        sheetHost.className = "refract-cp-root";
        /* Keys pressed in the sheet stop here, so Stash's own shortcuts
           (and the page under the sheet) do not act on them. Here, on the
           root React listens on, and not lower down: stopped any lower,
           a key would never reach React, and the sheet's own handlers
           (Escape, the focus trap, the frame's arrow keys) would not run. */
        const stop = (e: Event) => e.stopPropagation();
        sheetHost.addEventListener("keydown", stop);
        sheetHost.addEventListener("keypress", stop);
        sheetHost.addEventListener("keyup", stop);
        document.body.appendChild(sheetHost);
        sheetRoot = makeRoot(sheetHost);
    }
    const opener = opts.opener || null;
    const n = ++openCount;
    const close = () => {
        if (n !== openCount) return;
        sheetRoot && sheetRoot.render(null);
    };
    /* The opener may have been rebuilt by the time the sheet closes (a save
       repaints the page's card); the same tile, found again, takes focus. */
    const returnTo = () => (opener && opener.isConnected ? opener : tileFor(pid, side));
    /* A fetch of its own, every time: the sheet is built from nothing
       older than the moment it opened (see store.ts). */
    const since = refresh(pid);
    sheetRoot!.render(
        <RefractErrorBoundary fallback={null} onTrip={() => document.documentElement.classList.remove("refract-cp-open")}>
            <Sheet key={n} pid={pid} side={side} since={since} onClose={close} returnTo={returnTo} />
        </RefractErrorBoundary>
    );
}

/* ── The tiles ─────────────────────────────────────────────────────── */
export interface TilesOptions {
    pid: string;
    image?: string | null;
}

function mountTiles(el: Element, opts: TilesOptions): { update(o: TilesOptions): void; unmount(): void } {
    const root = makeRoot(el);
    let gone = false;
    const draw = (o: TilesOptions) => {
        if (gone) return;
        const pid = String(o.pid || "");
        root.render(
            <RefractErrorBoundary fallback={null}>
                <Tiles
                    key={pid}
                    pid={pid}
                    image={o.image || null}
                    onOpen={(side, opener) => open({ pid, side, opener })}
                />
            </RefractErrorBoundary>
        );
    };
    draw(opts);
    return {
        update: draw,
        unmount: () => {
            if (gone) return;
            gone = true;
            /* Unmounting a root during another root's render warns; the
               next tick is always safe. */
            window.setTimeout(() => root.unmount(), 0);
        },
    };
}

/* A save made anywhere (another tab of this page, the sheet itself) is the
   answer the tiles show next; a performer saved elsewhere is fetched
   again the next time its tiles draw. */
window.addEventListener("refract:card-pictures", (e) => {
    const id = (e as CustomEvent<{ id?: string }>).detail && (e as CustomEvent<{ id?: string }>).detail.id;
    if (id && !document.querySelector(".refract-cp-sheet")) load(String(id), true);
});

const api = { open, mountTiles, version: 1 };
(window as unknown as { RefractCardPictures?: typeof api }).RefractCardPictures = api;
try {
    window.dispatchEvent(new CustomEvent("refract:card-pictures-ready"));
} catch {
    /* no CustomEvent */
}
