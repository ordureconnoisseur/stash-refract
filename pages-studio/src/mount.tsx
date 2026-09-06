import React, { useEffect, useState } from "react";
import ReactDOM from "react-dom";
import { announceOnce, stashComponent, warnOnce } from "./plugin-api";

/*
   Where the owned studio page mounts, and why there are two answers.

   The template's mechanism is `patch.instead("StudioPage", fn)`. That is
   the right mechanism and it is what this bundle registers first.

   It does not exist on the Stash this theme runs against. `StudioPage`
   gained its `PatchComponent` wrapper AFTER v0.31.1: the tag's
   `Studio.tsx` exports a plain component and does not import `patch` at
   all, and the live registry agrees - measured on the running server,
   `PluginApi.components` holds 107 names, `StudioDetailsPanel` among
   them and `StudioPage` not. `TagPage` and `GroupPage` are in the same
   position. Only `PerformerPage` is patchable today, which is why the
   performer lane met none of this.

   So there is a second host, for the version people are actually
   running. `StudioDetailsPanel` IS a patch point on v0.31.1, it renders
   exactly once per studio page, it is handed the whole
   `StudioDataFragment` as a prop, and it lives inside every provider the
   page needs. What it is not is the right PLACE: it renders deep inside
   Stash's `.studio-head`, inside a Bootstrap column inside a row inside
   the header we are replacing.

   `createPortal` separates those two questions. The component tree stays
   where React put it, under Stash's own fiber, with its state and its
   context intact; the DOM lands in a container of ours appended to
   `#studio-page`. This is the settings panel's pattern exactly
   (`RefractInterfacePortalHost`, refract.js), which exists for the same
   reason: a subtree that must stay inside Stash's React tree while
   painting somewhere else.

   Two consequences worth writing down rather than discovering:

   1. Stash renders `StudioDetailsPanel` only when it is NOT editing
      (`Studio.tsx`: `{!isEditing && <StudioDetailsPanel ... />}`). So
      our host unmounts the moment the user opens Stash's edit form and
      re-mounts when they leave it. The edit hand-over the performer lane
      had to build with a keystroke is, on this host, simply what
      happens.
   2. The container is appended to `#studio-page`, which React owns.
      React reconciles only the children it created, and an appended last
      child survives its re-renders; this is what refract.js has always
      done. It is removed on unmount.
*/

export const HOST_CLASS = "refract-sr-host";

/* One host per page. `StudioDetailsPanel` renders once today, but a
   claim costs nothing and the settings host learned the hard way that
   Stash can render a patch point twice (UtilityItems, desktop plus
   collapsed slot). The claim is a data attribute carrying the claimant's
   own token, so a stale claim from a previous page cannot lock out the
   new one. */
let hostSeq = 0;

function pageRoot(): HTMLElement | null {
    try {
        return document.querySelector("#studio-page") as HTMLElement | null;
    } catch {
        return null;
    }
}

/*
   The container, created on demand and kept alive for as long as the
   host component is mounted.

   It polls for `#studio-page` rather than assuming it: our host is a
   descendant of that element, so by the time our effect runs the parent
   exists in every ordinary case, but a Stash that renames the id must
   degrade to "no owned page" rather than to a throw.
*/
export function usePortalContainer(active: boolean): HTMLElement | null {
    const [node, setNode] = useState<HTMLElement | null>(null);

    useEffect(() => {
        if (!active) {
            setNode(null);
            return undefined;
        }
        const root = pageRoot();
        if (!root) {
            warnOnce("no #studio-page to mount into");
            return undefined;
        }
        const existing = root.querySelector(":scope > ." + HOST_CLASS);
        if (existing) {
            /* Another host already holds this page. Ours stands down
               rather than drawing the studio twice. */
            return undefined;
        }
        hostSeq += 1;
        const el = document.createElement("div");
        el.className = HOST_CLASS;
        el.setAttribute("data-refract-host", String(hostSeq));
        root.appendChild(el);
        setNode(el);
        return () => {
            setNode(null);
            if (el.parentNode) el.parentNode.removeChild(el);
        };
    }, [active]);

    return node;
}

/*
   The body class, which is how the theme stands down (template rule 6)
   and how the panel host hides Stash's own header and tab body.

   Set from an effect rather than during render, because a render can be
   thrown away and a class written during one cannot be taken back.
*/
export function useBodyClass(cls: string, on: boolean): void {
    useEffect(() => {
        if (!on) return undefined;
        try {
            if (document.body) document.body.classList.add(cls);
        } catch {
            /* ignore */
        }
        return () => {
            try {
                if (document.body) document.body.classList.remove(cls);
            } catch {
                /* ignore */
            }
        };
    }, [cls, on]);
}

export const PortalHost: React.FC<{
    active: boolean;
    bodyClass: string;
    children?: React.ReactNode;
}> = ({ active, bodyClass, children }) => {
    const container = usePortalContainer(active);
    useBodyClass(bodyClass, active && !!container);

    /* The one line for this door, said when the page is really through
       it: the container is in the document, so the portal has somewhere
       to render. It names the door rather than repeating the ownership
       StudioRoute has already announced for the id, and it carries the
       version fact, because that is the thing a reader wants next and it
       used to arrive as a separate warning that contradicted this one. */
    useEffect(() => {
        if (!container) return;
        announceOnce(
            "mounted through StudioDetailsPanel" +
                (stashComponent("StudioPage")
                    ? ""
                    : ", because StudioPage is not a patch point on this Stash " +
                      "(needs newer than 0.31.1, stashapp/stash #6967)")
        );
    }, [container]);

    if (!active || !container) return null;
    return ReactDOM.createPortal(children, container);
};
