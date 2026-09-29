import React, { useEffect, useRef, useState } from "react";
import ReactDOM from "react-dom";
import { RefractErrorBoundary } from "./ErrorBoundary";
import { announceOnce, pluginApi, warnOnce } from "./plugin-api";
import { clearCreateUnavailable, ownCreatePageEnabled } from "./settings";
import { watchSideDoor } from "./selfcheck";
import { CreatePage } from "./create/CreatePage";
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

/* ---------- hand-back to Stash's own form ---------- */

let handedBack = false;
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

/* Leaving the create route forgets a hand-back, so the next visit opens on
   the owned page again. */
function watchRoute(): void {
    const api = pluginApi();
    const ev = api && api.Event;
    if (!ev || typeof ev.addEventListener !== "function") return;
    try {
        ev.addEventListener("stash:location", () => {
            if (!onCreateRoute() && handedBack) setHandedBack(false);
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
                <button type="button" className="roc-link" onClick={() => setBack(false)}>
                    Use Refract's create page
                </button>
            </div>,
            container
        );
    }

    return ReactDOM.createPortal(
        <RefractErrorBoundary fallback={null} onTrip={() => setTripped(true)}>
            <CreatePage onUseStashForm={() => setBack(true)} />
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
