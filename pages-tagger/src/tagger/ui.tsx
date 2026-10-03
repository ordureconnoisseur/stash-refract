import React, { useEffect, useRef, useState } from "react";
import ReactDOM from "react-dom";

/* Small parts the desk and its dialogs share. */

export function useNarrow(query = "(max-width: 767.98px)"): boolean {
    const get = () => {
        try {
            return window.matchMedia(query).matches;
        } catch {
            return false;
        }
    };
    const [v, setV] = useState(get);
    useEffect(() => {
        let mq: MediaQueryList | null = null;
        try {
            mq = window.matchMedia(query);
        } catch {
            return undefined;
        }
        const f = () => setV(mq!.matches);
        f();
        if (mq.addEventListener) mq.addEventListener("change", f);
        else mq.addListener(f);
        return () => {
            if (!mq) return;
            if (mq.removeEventListener) mq.removeEventListener("change", f);
            else mq.removeListener(f);
        };
    }, [query]);
    return v;
}

/* A modal of our own, portalled to <body> so no list container clips it.
   Escape and the scrim close it; focus moves into it on open and back to
   whatever had it on close. */
export const Dialog: React.FC<{
    title: string;
    onClose: () => void;
    children?: React.ReactNode;
    actions?: React.ReactNode;
    wide?: boolean;
    busy?: boolean;
}> = ({ title, onClose, children, actions, wide, busy }) => {
    const ref = useRef<HTMLDivElement>(null);
    const closeRef = useRef(onClose);
    closeRef.current = onClose;
    const busyRef = useRef(busy);
    busyRef.current = busy;
    useEffect(() => {
        const before = document.activeElement as HTMLElement | null;
        const el = ref.current;
        if (el) {
            const first = el.querySelector<HTMLElement>("textarea, input, select, button.rtg-btn.is-primary, button");
            (first || el).focus({ preventScroll: true });
        }
        const key = (e: KeyboardEvent) => {
            if (e.key === "Escape" && !busyRef.current) {
                e.stopPropagation();
                closeRef.current();
            }
        };
        window.addEventListener("keydown", key, true);
        return () => {
            window.removeEventListener("keydown", key, true);
            try {
                if (before && before.focus) before.focus({ preventScroll: true });
            } catch {
                /* ignore */
            }
        };
    }, []);
    return ReactDOM.createPortal(
        <div className="rtg-scrim" onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()}>
            <div
                className={"rtg-dialog" + (wide ? " is-wide" : "")}
                role="dialog"
                aria-modal="true"
                aria-label={title}
                ref={ref}
                tabIndex={-1}
            >
                <h2 className="rtg-dialog-title">{title}</h2>
                <div className="rtg-dialog-body">{children}</div>
                {actions ? <div className="rtg-dialog-actions">{actions}</div> : null}
            </div>
        </div>,
        document.body
    );
};

/* A menu anchored to its button, closed by Escape, an outside press or a
   pick. */
export const Menu: React.FC<{
    label: string;
    glyph?: React.ReactNode;
    items: Array<{ label: string; hint?: string; onSelect: () => void; disabled?: boolean }>;
    className?: string;
}> = ({ label, glyph, items, className }) => {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (!open) return undefined;
        const down = (e: MouseEvent) => {
            if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
        };
        const key = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                e.stopPropagation();
                setOpen(false);
            }
        };
        document.addEventListener("mousedown", down);
        window.addEventListener("keydown", key, true);
        return () => {
            document.removeEventListener("mousedown", down);
            window.removeEventListener("keydown", key, true);
        };
    }, [open]);
    return (
        <div className={"rtg-menu " + (className || "")} ref={ref}>
            <button
                type="button"
                className="rtg-btn is-quiet"
                aria-haspopup="menu"
                aria-expanded={open}
                onClick={() => setOpen(!open)}
            >
                {glyph}
                <span className={glyph ? "rtg-sr" : ""}>{label}</span>
            </button>
            {open ? (
                <div className="rtg-menu-pop" role="menu">
                    {items.map((it) => (
                        <button
                            key={it.label}
                            type="button"
                            role="menuitem"
                            className="rtg-menu-item"
                            disabled={it.disabled}
                            onClick={() => {
                                setOpen(false);
                                it.onSelect();
                            }}
                        >
                            <span>{it.label}</span>
                            {it.hint ? <span className="rtg-menu-hint">{it.hint}</span> : null}
                        </button>
                    ))}
                </div>
            ) : null}
        </div>
    );
};

export const MoreGlyph: React.FC = () => (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
        <circle cx="3.5" cy="8" r="1.4" fill="currentColor" />
        <circle cx="8" cy="8" r="1.4" fill="currentColor" />
        <circle cx="12.5" cy="8" r="1.4" fill="currentColor" />
    </svg>
);

export const SearchGlyph: React.FC = () => (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
        <circle cx="7" cy="7" r="4.6" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <path d="M10.4 10.4 14 14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
);

export const CheckGlyph: React.FC = () => (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
        <path d="M3.5 8.5 6.5 11.5 12.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

export const LinkGlyph: React.FC = () => (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
        <path d="M9 3h4v4M13 3 7.5 8.5M11 9.5V13H3V5h3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

export const ArrowGlyph: React.FC<{ dir: "left" | "right" }> = ({ dir }) => (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
        <path
            d={dir === "left" ? "M10 3.5 5.5 8l4.5 4.5" : "M6 3.5 10.5 8 6 12.5"}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </svg>
);

export function plural(n: number, one: string, many: string): string {
    return n + " " + (n === 1 ? one : many);
}

/* The initials a picture-less item shows in its place. */
export function initials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return "?";
    return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}
