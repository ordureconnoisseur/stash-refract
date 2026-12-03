import React from "react";

/*
   Keeping Refract's place when another plugin patches the same component
   ahead of it (forum #225-#227 and #230, with Stash TV).

   Stash runs every `instead` registered for a component as a chain
   (patch.tsx `runInstead`). The first function is called with the next
   link as its last argument. The last link is handed Stash's own
   component, the same function every render; every other link is handed
   to the one before it as a `new Proxy(...)` made on that render.

   Alone, Refract is the last link and nothing goes wrong. Stash's loader
   runs plugins that do not require one another in the reverse of the
   order the server lists their folders (plugins.tsx `sortPlugins`), so
   `stash-tv` runs before `refract`, and Stash TV's function is handed a
   fresh Proxy of Refract's on every render. Stash TV renders it as an
   element type: `<Next {...props} />`. A new type each render reads to
   React as a different component, so everything under it, all of
   Refract's page, is unmounted and mounted again each time the patched
   component renders. The scene page renders on every watch-position
   save, every few seconds while a video plays, so the panel went back to
   Details and dropped any half-typed edit. A list body renders on every
   selection change.

   Refract cannot change the argument the other plugin is handed. It can
   change the element that comes back. Each `instead` function of Refract's
   carries a private mark (markLink), and a Proxy reads through to the
   function it wraps, so the fresh Proxy carries the mark too. An `after`
   patch on the same component (keepLinkPlace) gets the finished result of
   the whole chain. It looks through that result for elements whose type
   carries the mark and puts in their place one element of a type that
   never changes, StableLink, holding the Proxy as a prop. StableLink calls
   the Proxy as a plain function in its own render. That runs Refract's
   function with the same props and the same next link, and StableLink
   returns what it returns. React then keeps StableLink, and everything
   under it, from one render to the next.

   Calling the link inline is safe because the marked functions call no
   hooks of their own: they read props and return elements. One of them
   calls Stash's component inline, whose hooks then belong to StableLink's
   fiber and run in the same order every render, as they did in the
   Proxy's fiber.

   The search is bounded: it follows `children` only, a few elements deep,
   and stops after a fixed number of nodes. Anything it cannot read is
   left as it is. With Refract alone, or first, no marked element is ever
   in the result and the result goes back untouched, the same object, so
   nothing changes for anyone without a second plugin on that component.
*/

const MARK = Symbol("refract.patchLink");
const LINK_PROP = "__refractLink";
const MAX_DEPTH = 5;
const MAX_NODES = 200;

type LinkFn = (props: Record<string, unknown>, second?: unknown) => React.ReactElement | null;

/* Marks one of Refract's own `instead` functions. */
export function markLink<T extends object>(fn: T): T {
    try {
        Object.defineProperty(fn, MARK, { value: true });
    } catch {
        /* Unmarked, the function behaves as it did before this file. */
    }
    return fn;
}

function isMarked(type: unknown): boolean {
    if (typeof type !== "function") return false;
    try {
        return (type as unknown as Record<symbol, unknown>)[MARK] === true;
    } catch {
        return false;
    }
}

/* One type for the life of the page: the place Refract's link keeps. */
const StableLink: React.FC<Record<string, unknown>> = (props, second) => {
    const { [LINK_PROP]: link, ...rest } = props;
    return (link as LinkFn)(rest, second);
};
StableLink.displayName = "RefractLink";

function swap(node: unknown, depth: number, budget: { n: number }): unknown {
    if (--budget.n < 0) return node;
    if (Array.isArray(node)) {
        let changed = false;
        const out = node.map((child) => {
            const r = swap(child, depth, budget);
            if (r !== child) changed = true;
            return r;
        });
        return changed ? out : node;
    }
    if (!React.isValidElement(node)) return node;
    const el = node as React.ReactElement<Record<string, unknown>>;
    if (isMarked(el.type)) {
        const config: Record<string, unknown> = { ...el.props, [LINK_PROP]: el.type };
        if (el.key !== null) config.key = el.key;
        return React.createElement(StableLink, config);
    }
    if (depth >= MAX_DEPTH) return node;
    const kids = el.props ? el.props.children : undefined;
    if (kids === null || typeof kids !== "object") return node;
    const next = swap(kids, depth + 1, budget);
    if (next === kids) return node;
    /* The children go back in the shape they came in: a list of two or
       more as separate arguments (which is how JSX and createElement
       built it, so React reconciles it by the same positions), anything
       else as the one `children` value. */
    if (Array.isArray(next) && next.length > 1) {
        return React.cloneElement(el, undefined, ...(next as React.ReactNode[]));
    }
    return React.cloneElement(el, { children: next } as Partial<Record<string, unknown>>);
}

/* The `after` function: the chain's result, with each of Refract's links
   in a place that keeps. */
export function keepLinkPlace(...args: unknown[]): unknown {
    const result = args[args.length - 1];
    try {
        return swap(result, 0, { n: MAX_NODES });
    } catch {
        return result;
    }
}
