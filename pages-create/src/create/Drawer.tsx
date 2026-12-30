import React, { useEffect, useRef } from "react";

/*
   "Correct something": the form, when you ask for it. The Mint drew it as
   Stash's own form node positioned as a panel from the right; this is
   Refract's own panel holding Refract's own form (DetailsForm), so nothing
   of Stash's is moved or restyled. The card stays on the stage beside it
   and follows every keystroke, so a correction is seen, not trusted.

   The panel carries the page's actions in its foot, so there is one set of
   actions on screen at a time and no close step before adding. Escape, the
   scrim and "Back to the card" close it, and focus goes back to the line
   that opened it. While it is open the stage behind it is inert, so the
   keyboard stays in the panel. On a phone it is a full-height sheet.

   The panel and its scrim sit at z-index 1 in the page's own stacking
   order, above the stage and below everything Stash floats: the navbar,
   toasts, and the menus that CountrySelect and TagSelect portal to the end
   of <body> (react-select gives its portal z-index 1, and a later sibling
   at the same level paints on top), so those menus open over the panel
   without this page touching them.
*/
export const Drawer: React.FC<{
    open: boolean;
    onClose: () => void;
    title: string;
    note: string;
    /* What the way out says. The New page's panel goes back to its card. */
    back?: string;
    /* The page's actions, where the panel carries them. */
    foot?: React.ReactNode;
    stage: React.RefObject<HTMLElement>;
    /* Where focus goes on close when the control that opened the panel is
       gone (by hand: the zero plate's "Add X by hand" unmounts as the page
       composes) or was nothing at all. */
    fallback?: string;
    children: React.ReactNode;
}> = ({ open, onClose, title, note, back: backText, foot, stage, fallback, children }) => {
    const opener = useRef<HTMLElement | null>(null);
    const panel = useRef<HTMLDivElement>(null);
    const [top, setTop] = React.useState<number | null>(null);

    /* Under the floating navbar with the navbar's own 12px inset, however
       tall the navbar is at this width; on a phone there is none on top. */
    React.useLayoutEffect(() => {
        if (!open) return;
        let y: number | null = null;
        try {
            const nav = document.querySelector("nav.navbar, .navbar") as HTMLElement | null;
            const r = nav && nav.getBoundingClientRect();
            if (r && r.height > 0 && r.bottom > 0 && r.bottom < 200) y = Math.round(r.bottom + 12);
        } catch {
            /* ignore */
        }
        setTop(y);
    }, [open]);

    /* The control that opened the panel, read while rendering: the form's
       own focus effect (a child) moves focus into the field before any
       effect here runs, so an effect would record the field, not the line. */
    if (open && !opener.current) opener.current = document.activeElement as HTMLElement | null;

    useEffect(() => {
        if (!open) return undefined;
        const st = stage.current;
        if (st) st.setAttribute("inert", "");
        /* Read in the capture phase, before the control in focus handles
           the key: react-select calls preventDefault on every Escape, with
           its menu open or not, so a bubbling listener that respected that
           never closed the panel from Stash's tag or country picker. An open
           menu (aria-expanded) or an open date picker takes Escape first;
           anything else closes the panel. */
        const onKey = (e: KeyboardEvent) => {
            if (e.key !== "Escape") return;
            const t = e.target as HTMLElement | null;
            if (t && t.getAttribute && t.getAttribute("aria-expanded") === "true") return;
            if (document.querySelector(".react-datepicker-popper")) return;
            /* The source menu closes itself first. */
            if (panel.current && panel.current.querySelector(".roc-menu")) return;
            onClose();
        };
        document.addEventListener("keydown", onKey, true);
        return () => {
            document.removeEventListener("keydown", onKey, true);
            if (st) st.removeAttribute("inert");
            const back = opener.current;
            opener.current = null;
            window.setTimeout(() => {
                const live = back && back !== document.body && document.contains(back) ? back : null;
                const to = live || (fallback ? (document.querySelector(fallback) as HTMLElement | null) : null);
                if (to) to.focus({ preventScroll: true });
            }, 0);
        };
    }, [open, onClose, stage, fallback]);

    if (!open) return null;
    return (
        <>
            <div className="roc-scrim" onClick={onClose} aria-hidden="true" />
            <div
                className="roc-drawer"
                ref={panel}
                role="dialog"
                aria-modal="true"
                aria-label={title}
                style={top !== null ? ({ ["--roc-drawer-top" as string]: top + "px" } as React.CSSProperties) : undefined}
            >
                <div className="roc-drawer-head">
                    <button type="button" className="roc-btn" onClick={onClose}>
                        {backText || "Back to the card"}
                    </button>
                    <p className="roc-drawer-note">{note}</p>
                </div>
                <div className="roc-drawer-body">{children}</div>
                {foot ? <div className="roc-drawer-foot">{foot}</div> : null}
            </div>
        </>
    );
};
