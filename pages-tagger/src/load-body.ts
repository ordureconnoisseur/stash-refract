import { useEffect, useState } from "react";
import { warnOnce } from "./plugin-api";
import type * as Body from "./body";

/*
   Fetching the tagger's body (body.tsx) the first time it is needed.

   The body is nearly all of the tagger: the desks and their stylesheet,
   about 95 bytes in every 100 the bundle used to put in every page load. It is opt-in (the "Refract's tagger" switch,
   off by default), so it is not in refract.yml: Stash would otherwise put
   it in the one script and the one stylesheet every page load fetches and
   runs, for everyone. It sits beside this bundle as two files the plugin's
   assets serve (refract.yml maps the plugin folder to /assets), and the
   first door that draws in Tagger mode asks for them.

   The URL is the one this script was served from, with `javascript`
   swapped for `assets/...` (refract.js finds multiview-player.css the same
   way from the stylesheet's URL), so it holds under any base path Stash is
   served from. `?v=` is a hash of the two files, put in at build time
   (vite.config.ts), so a browser that cached an older body fetches the one
   that matches this stub.

   The stylesheet goes right after Refract's own, before any later plugin's,
   which is where it stood in Refract's sheet. Every rule in it is scoped to
   the tagger's own classes, so the one file it used to precede
   (cardpics) shares no element with it.

   If either file fails or neither arrives in 30 s, the doors give Stash's
   own tagger, the same as when this Stash lacks a service the desk needs.
*/

declare const __REFRACT_TAGGER_BODY__: string;

type Loaded = typeof Body;
type State = Loaded | "failed" | null;

const JS = "pages-tagger/dist/refract-tagger-body.js";
const CSS = "pages-tagger/dist/refract-tagger-body.css";
const GIVE_UP_MS = 30000;

/* Read while this bundle runs: document.currentScript is only set then. */
const SERVED_FROM: string = (() => {
    try {
        const s = document.currentScript as HTMLScriptElement | null;
        return (s && s.src) || "";
    } catch {
        return "";
    }
})();

function refractSheet(): HTMLLinkElement | null {
    const links = document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]');
    for (let i = 0; i < links.length; i++) {
        if (/\/plugin\/refract\/css(\?.*)?$/.test(links[i].href || "")) return links[i];
    }
    return null;
}

function assets(): string {
    if (/\/javascript(\?.*)?$/.test(SERVED_FROM)) return SERVED_FROM.replace(/\/javascript(\?.*)?$/, "/assets/");
    const sheet = refractSheet();
    if (sheet) return sheet.href.replace(/\/css(\?.*)?$/, "/assets/");
    return "/plugin/refract/assets/";
}

function addSheet(href: string): Promise<void> {
    return new Promise((resolve, reject) => {
        const link = document.createElement("link");
        link.rel = "stylesheet";
        link.href = href;
        link.setAttribute("data-refract", "tagger");
        link.onload = () => resolve();
        link.onerror = () => reject(new Error("could not load " + href));
        const after = refractSheet();
        if (after && after.parentNode) after.parentNode.insertBefore(link, after.nextSibling);
        else document.head.appendChild(link);
    });
}

function addScript(src: string): Promise<void> {
    return new Promise((resolve, reject) => {
        const s = document.createElement("script");
        s.src = src;
        s.async = true;
        s.setAttribute("data-refract", "tagger");
        s.onload = () => resolve();
        s.onerror = () => reject(new Error("could not load " + src));
        document.head.appendChild(s);
    });
}

let state: State = null;
let started = false;
const waiting = new Set<() => void>();

function settle(to: Loaded | "failed"): void {
    if (state) return;
    state = to;
    waiting.forEach((fn) => fn());
    waiting.clear();
}

export function loadBody(): void {
    if (started) return;
    started = true;
    try {
        const base = assets();
        const v = "?v=" + __REFRACT_TAGGER_BODY__;
        const timer = window.setTimeout(() => {
            warnOnce("Stash's tagger stays: Refract's tagger took over " + GIVE_UP_MS / 1000 + " s to load");
            settle("failed");
        }, GIVE_UP_MS);
        Promise.all([addSheet(base + CSS + v), addScript(base + JS + v)])
            .then(() => {
                const body = (window as unknown as { RefractTaggerBody?: Loaded }).RefractTaggerBody;
                if (!body || typeof body.TaggerHost !== "function" || typeof body.SceneDoor !== "function") {
                    throw new Error("the tagger's body loaded but gave nothing");
                }
                window.clearTimeout(timer);
                settle(body);
            })
            .catch((e) => {
                window.clearTimeout(timer);
                warnOnce("Stash's tagger stays: Refract's tagger did not load", e);
                settle("failed");
            });
    } catch (e) {
        warnOnce("Stash's tagger stays: Refract's tagger did not load", e);
        settle("failed");
    }
}

/* The body once it is in, else null. */
export function bodyNow(): Loaded | null {
    return state && state !== "failed" ? state : null;
}

/* The body, "failed", or null while it loads. Starts the load. */
export function useBody(): State {
    const [, bump] = useState(0);
    if (!state) loadBody();
    const drawn = state;
    useEffect(() => {
        /* It may have settled between the first render and this effect. */
        if (state !== drawn) {
            bump((n) => n + 1);
            return undefined;
        }
        if (state) return undefined;
        const fn = () => bump((n) => n + 1);
        waiting.add(fn);
        return () => {
            waiting.delete(fn);
        };
    }, []);
    return state;
}
