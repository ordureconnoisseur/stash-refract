import React, { useEffect, useRef, useState } from "react";
import ReactDOM from "react-dom";
import { RefractErrorBoundary } from "./ErrorBoundary";
import { announceOnce, pluginApi, warnOnce } from "./plugin-api";
import { clearCreateUnavailable, ownCreatePageEnabled } from "./settings";
import { watchSideDoor } from "./selfcheck";
import { CreatePage } from "./create/CreatePage";
import { EditPage } from "./create/EditPage";
import "./styles/create.css";

/*
   Registration: the create page's one door.

   Stash 0.31.1 has no patchable create component. `PerformerCreate` is a
   plain component (not in `PluginApi.components`), and a plugin route
   registered for `/performers/new` loses to Stash's own route on a direct
   load and on in-app navigation alike (measured, build log section 1).
   What IS a patch point on that page is `ImageInput`: Stash's
   `PerformerEditPanel` renders it in `renderButtons`, once in the toolbar
   above the form and once below it, and it sits inside every provider the
   page needs (router, Apollo, intl, configuration, toasts).

   So the page mounts from there, as a portal, the way the studio page
   mounts from `StudioDetailsPanel`. `ImageInput` also renders on the
   scene edit panel, on every detail page's `DetailsEditNavbar` (with
   `isEditing` false) and in the studio, tag and group edit forms, so the
   override passes straight through everywhere: it always renders Stash's
   own output by calling `next` with the original arguments, exactly as
   Stash's chain would, and on `/performers/new` alone it ADDS one sibling
   element that hosts the owned page. The two `renderButtons` calls give
   two hosts; a claim makes exactly one of them draw.

   The override calls no hooks of its own. `next(...args)` runs Stash's
   ImageInput inline, which is what `PatchFunction` does when nothing is
   registered, so its hooks sit in the same fiber in the same order on
   every render, on every route. The host is a separate element type with
   its own fiber.
*/

const CREATE_PATH = /\/performers\/new\/?$/;

export function onCreateRoute(): boolean {
    try {
        return CREATE_PATH.test(window.location.pathname);
    } catch {
        return false;
    }
}

interface ImageInputProps {
    isEditing?: boolean;
    onImageURL?: unknown;
}

/* ---------- one host out of two ---------- */

let owner = 0;
let seq = 0;
const subscribers = new Set<() => void>();

function notify(): void {
    subscribers.forEach((f) => {
        try {
            f();
        } catch {
            /* ignore */
        }
    });
}

function useClaim(): boolean {
    const id = useRef(0);
    if (!id.current) {
        seq += 1;
        id.current = seq;
    }
    const [, bump] = useState(0);
    useEffect(() => {
        const me = id.current;
        const sub = () => bump((n) => n + 1);
        subscribers.add(sub);
        return () => {
            subscribers.delete(sub);
            if (owner === me) {
                owner = 0;
                notify();
            }
        };
    }, []);
    /* Claimed from an effect, never during render: a render can be thrown
       away and a claim made in one could never be released. The first host
       to commit takes the page; the other re-renders to null. If the owner
       unmounts while the other lives on, the survivor claims next. */
    useEffect(() => {
        if (owner === 0) {
            owner = id.current;
            notify();
        }
    });
    return owner === id.current;
}

/* ---------- hand-back to Stash's own form ----------

   "Use Stash's form" replaces the current history entry with
   `/performers/new?q=<name>` (Stash's PerformerCreate reads the name from
   `q`, its own supported way in) and marks that entry in its history state.
   The owned page reads `?q=` too (it searches on arrival), so the query
   alone cannot say whose page this visit is: the MARK does. While the
   current entry carries it the host draws only the way back, so the hand-back
   holds for that visit, through a reload and through Back and Forward onto
   it. A new visit to the route (a link, the navbar's New performer) is a new
   entry without the mark, and the owned page takes it as before. "Use
   Refract's create page" clears the mark in place, without a navigation. */

const MARK = "refractStashForm";

interface RouterHistory {
    replace: (to: { pathname: string; search?: string; state?: unknown }) => void;
    location?: { pathname: string };
}
const routerLib = pluginApi() && pluginApi()!.libraries && pluginApi()!.libraries!.ReactRouterDOM;
const historyHook = routerLib && (routerLib.useHistory as (() => RouterHistory) | undefined);

function useHistorySafe(): RouterHistory | null {
    if (historyHook) return historyHook();
    return null;
}

/* react-router (history v4) keeps an entry's state at `history.state.state`. */
function entryMarked(): boolean {
    try {
        const st = window.history.state as { state?: Record<string, unknown> } | null;
        return !!(st && st.state && st.state[MARK]);
    } catch {
        return false;
    }
}

function clearMark(): void {
    try {
        const st = window.history.state as { state?: Record<string, unknown> } | null;
        if (!st || !st.state || !st.state[MARK]) return;
        const next = { ...st.state };
        delete next[MARK];
        window.history.replaceState({ ...st, state: Object.keys(next).length ? next : undefined }, "");
    } catch {
        /* ignore */
    }
}

/* The way back resets Stash's form before the owned page covers it.
   Stash's form stays mounted under the owned page, so anything typed into
   it during the hand-back would stay there, dirty and hidden, with its own
   unsaved-changes Prompt armed beside the owned page's: two prompts
   competing for the one slot react-router's history has, and either can
   lose (review-create F13, create-fix ledger). Stash's form takes its
   initial name from `?q=` with formik's enableReinitialize, so a different
   `?q=` resets it to clean. Two replaces: one to a different query (if the
   form holds changes, Stash's own Prompt asks here, once, in Stash's own
   words, and Cancel keeps Stash's form exactly as it is), then back to the
   name, so the owned page searches it as before. No push: Back still leaves
   the route. The second replace waits for Stash's form to reset (formik
   resets in an effect after the render) so its Prompt is no longer armed
   and does not ask twice. Resolves false when the author chose to stay. */
async function returnToOwned(history: RouterHistory | null): Promise<boolean> {
    if (!history) {
        clearMark();
        return true;
    }
    const path = history.location ? history.location.pathname : window.location.pathname;
    let name = "";
    try {
        name = new URLSearchParams(window.location.search).get("q") || "";
    } catch {
        /* ignore */
    }
    const before = window.location.search;
    history.replace({ pathname: path, search: name ? "" : "?q=%20", state: { [MARK]: true } });
    if (window.location.search === before) return false;
    await new Promise((r) => window.setTimeout(r, 80));
    history.replace({ pathname: path, search: name ? "?q=" + encodeURIComponent(name) : "" });
    return true;
}

let handedBack = onCreateRoute() && entryMarked();
const handSubs = new Set<() => void>();

function setHandedBack(v: boolean): void {
    handedBack = v;
    handSubs.forEach((f) => f());
}

function useHandedBack(): [boolean, (v: boolean) => void] {
    const [v, setV] = useState(handedBack);
    useEffect(() => {
        const f = () => setV(handedBack);
        handSubs.add(f);
        return () => {
            handSubs.delete(f);
        };
    }, []);
    return [v, setHandedBack];
}

/* Every route change re-reads the mark: leaving the create route forgets a
   hand-back, a new visit opens on the owned page, and Back or Forward onto a
   marked entry opens on Stash's form again. */
function watchRoute(): void {
    const api = pluginApi();
    const ev = api && api.Event;
    if (!ev || typeof ev.addEventListener !== "function") return;
    try {
        ev.addEventListener("stash:location", () => {
            const want = onCreateRoute() && entryMarked();
            if (want !== handedBack) setHandedBack(want);
        });
    } catch {
        /* ignore */
    }
}

/* ---------- the portal ---------- */

export const HOST_CLASS = "refract-oc-host";
export const OWNED_BODY_CLASS = "refract-owned-create";

function pageRoot(): HTMLElement | null {
    try {
        return document.querySelector("#performer-page.new-view") as HTMLElement | null;
    } catch {
        return null;
    }
}

/* After the hand-back the author is in Stash's form, so focus goes to its
   Name field (or its first field), not to <body> (review2-create N10).
   Stash's form shows once the body class is gone, a render or two later,
   so this looks for a visible field for at most a second. Focus only: the
   field is Stash's, and nothing in it is read or written. */
function focusStashForm(): void {
    let tries = 0;
    const look = () => {
        tries += 1;
        const root = pageRoot();
        const pick = (sel: string): HTMLElement | null => {
            if (!root) return null;
            const all = root.querySelectorAll(sel);
            for (let i = 0; i < all.length; i++) {
                const el = all[i] as HTMLElement;
                if (el.closest("." + HOST_CLASS)) continue;
                const r = el.getBoundingClientRect();
                if (r.width > 0 && r.height > 0) return el;
            }
            return null;
        };
        const el = pick('input[name="name"]') || pick("form input:not([type=hidden]), form select, form textarea");
        if (el) {
            try {
                el.focus({ preventScroll: true });
            } catch {
                /* ignore */
            }
            return;
        }
        if (tries < 20) window.setTimeout(look, 50);
    };
    window.setTimeout(look, 0);
}

function usePortalContainer(active: boolean): HTMLElement | null {
    const [node, setNode] = useState<HTMLElement | null>(null);
    useEffect(() => {
        if (!active) return undefined;
        const root = pageRoot();
        if (!root) {
            warnOnce("no #performer-page.new-view to mount into; Stash's form stays");
            return undefined;
        }
        /* Appended as the page row's last child. React reconciles only the
           children it created, so an appended node survives its re-renders;
           nothing of Stash's is moved (CLAUDE.md, React-managed nodes). */
        const el = document.createElement("div");
        el.className = HOST_CLASS;
        root.appendChild(el);
        setNode(el);
        return () => {
            setNode(null);
            if (el.parentNode) el.parentNode.removeChild(el);
        };
    }, [active]);
    return node;
}

function useBodyClass(cls: string, on: boolean): void {
    useEffect(() => {
        if (!on) return undefined;
        try {
            document.body.classList.add(cls);
        } catch {
            /* ignore */
        }
        return () => {
            try {
                document.body.classList.remove(cls);
            } catch {
                /* ignore */
            }
        };
    }, [cls, on]);
}

const CreateHost: React.FC = () => {
    const mine = useClaim();
    const container = usePortalContainer(mine);
    const [back, setBack] = useHandedBack();
    const history = useHistorySafe();
    const [tripped, setTripped] = useState(false);
    const owned = mine && !!container && !back && !tripped;
    useBodyClass(OWNED_BODY_CLASS, owned);

    useEffect(() => {
        if (!owned) return;
        announceOnce("create page mounted through ImageInput");
        /* The door opened: forget any earlier report that it did not. */
        clearCreateUnavailable();
    }, [owned]);

    if (!mine || !container || tripped) return null;

    if (back) {
        return ReactDOM.createPortal(
            <div className="roc-return">
                <button
                    type="button"
                    className="roc-link"
                    onClick={() => {
                        returnToOwned(history).then((ok) => {
                            if (ok) setBack(false);
                        });
                    }}
                >
                    <span aria-hidden="true" className="roc-back-glyph" />
                    Use Refract's create page
                </button>
                <span className="roc-muted">It starts from the name; nothing typed here is carried over.</span>
            </div>,
            container
        );
    }

    return ReactDOM.createPortal(
        <RefractErrorBoundary fallback={null} onTrip={() => setTripped(true)}>
            <CreatePage
                onUseStashForm={(name) => {
                    setBack(true);
                    if (history) {
                        /* A replace, not a push: this is a change of view,
                           and Back should leave the route as it did before. */
                        history.replace({
                            pathname: history.location ? history.location.pathname : window.location.pathname,
                            search: name ? "?q=" + encodeURIComponent(name) : "",
                            state: { [MARK]: true },
                        });
                    }
                    /* The hand-back link sits at the end of the composed page;
                       Stash's form and the way back start at the top. */
                    try {
                        window.scrollTo(0, 0);
                    } catch {
                        /* ignore */
                    }
                    focusStashForm();
                }}
            />
        </RefractErrorBoundary>,
        container
    );
};

/* ---------- the override ---------- */

function register(): void {
    const api = pluginApi();
    if (!api || !api.patch || typeof api.patch.instead !== "function" || !api.React) {
        window.setTimeout(register, 100);
        return;
    }
    try {
        api.patch.instead("ImageInput", function (this: unknown, ...args: unknown[]) {
            const next = args.pop() as (...a: unknown[]) => React.ReactNode;
            const out = next.apply(this, args);
            if (!onCreateRoute()) return out;
            const props = (args[0] || {}) as ImageInputProps;
            if (!props.isEditing || typeof props.onImageURL !== "function") return out;
            if (!ownCreatePageEnabled()) return out;
            return React.createElement(
                React.Fragment,
                null,
                out,
                React.createElement(CreateHost, { key: "refract-create-host" })
            );
        });
    } catch (e) {
        warnOnce("could not patch ImageInput; Stash's create form stays", e);
    }
    watchRoute();
}

register();
/* Independent of register(): a Stash that stops rendering ImageInput on
   its create form, or stops accepting the patch, is exactly the case this
   has to catch. */
watchSideDoor();

/* Refract's own Edit page (create/EditPage.tsx), drawn by the pages
   bundle's performer route, which owns the route, the mode and the way
   back. This bundle owns the form, so the Edit page and the New performer
   page share one. The bundles load in either order: the route waits for
   the ready event when this global is not there yet. */
const performerEdit = { version: 1, EditPage };
(window as unknown as { RefractPerformerEdit?: typeof performerEdit }).RefractPerformerEdit = performerEdit;
try {
    window.dispatchEvent(new CustomEvent("refract:performer-edit-ready"));
} catch {
    /* ignore */
}
