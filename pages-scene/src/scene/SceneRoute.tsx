import React, {
    useCallback,
    useEffect,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import { createPortal } from "react-dom";
import { RefractErrorBoundary } from "../ErrorBoundary";
import { announceOnce, haveComponents, mousetrap, warnOnce } from "../plugin-api";
import { ownScenePageEnabled } from "../settings";
import { Marquee } from "./Marquee";
import { ControlStrip } from "./ControlStrip";
import { SceneDialogs, useSceneOperations } from "./operations";
import { SceneTabs } from "./SceneTabs";
import { removeThemeChrome } from "./themeChrome";
import { usePageKeybinds, useRatingKeybinds } from "../keybinds";
import { getAbLoopPlugin, getPlayerPosition } from "./player";
import { sceneTitle } from "./format";
import {
    OWNED_BODY_CLASS,
    TAB_DETAILS,
    TAB_EDIT,
    TAB_FILE_INFO,
    TAB_HISTORY,
    TAB_MARKERS,
    TAB_QUEUE,
} from "./types";
import type { SceneData, SceneMarker, ScenePageProps } from "./types";
import { useEscapeToReturn, useReturnFromEdit } from "./useHandBack";
import { chainElement } from "./chain";

/*
   The components this page composes out of Stash's own registry. Every
   one is a PatchComponent on v0.31.1, so third-party before / instead /
   after patches on them keep firing inside our layout. If any name is
   missing, this Stash is not one we know how to build a panel from and
   we hand the page back rather than rendering half of it.

   Short, compared with the performer page's list, and the route map says
   why: on the scene page almost nothing is registered. Seven of the
   eight tab panels are plain function components with no patch point,
   and they are composed through `PluginApi.loadableComponents` instead.

   Shorter still than the list this page actually composes, and that is
   the second lesson. Every name here is one that Scene.tsx imports
   STATICALLY, so it is registered before `ScenePage` can render.
   `TagLink`, `SceneFileInfoPanel`, `PerformerCard` and `CustomFields`
   are behind lazy imports; gating on them made the first renders fail,
   handed the page to Stash, and cost a plugin its injected controls
   (see the note in `loadable.ts`). They are warmed at bundle load and
   rendered when they arrive instead.
*/
export const REQUIRED_COMPONENTS = [
    "ScenePage.Tabs",
    "ScenePage.TabContent",
    "RatingSystem",
    "Icon",
    "SweatDrops",
] as const;

/*
   view    ours.
   edit    Stash's own panel, told to open its edit form.
   stash   Stash's own panel, as it is.

   The mode is three-valued for the same reason the owned performer page's
   is. Stash keeps `activeTabKey` in `useState` inside its own component,
   so an override can neither read it nor set it, and `SceneEditPanel` is
   neither a registered component nor a loadable one. Edit therefore hands
   the page back and fires the key Stash binds to that tab.

   `stash` is the door for the one control this Stash cannot lend us:
   `SceneMergeModal` only became a `PatchComponent` after v0.31.1, and it
   is not in `loadableComponents` there either (both checked live on the
   running server: 69 registered components, no name matching /erge/, 35
   loadables, none of them a merge dialog). So the merge dialog is
   genuinely unreachable from a plugin on this Stash. Rather than
   reimplement a dialog that changed by 39 lines between two tags, Merge
   hands the page back and then opens Stash's own Merge, in the same
   gesture: the hand-over carries an INTENT, and an effect completes it
   once Stash's panel has mounted. One click, one dialog, which is what
   the user asked for. Where the registry does have the modal, the menu
   opens it in place and no hand-over happens at all.
*/
type Mode = "view" | "edit" | "stash";

/* What the hand-over was for, so it can be finished on the other side. */
export type HandOverIntent = "merge" | undefined;

export interface RouteProps extends ScenePageProps {
    /* The rest of the patch chain, ending in Stash's own ScenePage.
       Never called inline HERE: that would interleave its hooks with ours
       in one fiber and the hook order would change with our mode. It is
       not rendered as an element type either, because with a second
       plugin on ScenePage it is a new function every render and React
       would remount Stash's panel each time (forum #226). ChainNext
       calls it inside a fiber of its own; see scene/chain.tsx. */
    next: unknown;
    /* The second argument React passed the patched component. */
    nextSecond?: unknown;
}

function setBodyClass(on: boolean): void {
    try {
        if (!document.body) return;
        document.body.classList.toggle(OWNED_BODY_CLASS, on);
    } catch {
        /* ignore */
    }
}

/*
   "Is this Stash one we can build a panel from" is not a question the
   first render can answer.

   `PluginApi.components` fills as Stash's lazy chunks load, and on a
   cold load ScenePage can render before every component this page
   composes has registered. Reading the registry once and handing the
   page back on a miss therefore answers "no" to a question that was only
   "not yet", and it does so intermittently. So the check retries for
   three seconds and only then stands down. A Stash that genuinely lacks
   a component never becomes capable and the retry costs it 3s of one
   interval; a Stash that was merely mid-load takes the page as soon as
   it can.
*/
function useCapability(): boolean {
    const [capable, setCapable] = useState(() => haveComponents(REQUIRED_COMPONENTS));

    useEffect(() => {
        if (capable) return undefined;
        let tries = 0;
        const t = window.setInterval(() => {
            tries += 1;
            if (haveComponents(REQUIRED_COMPONENTS)) {
                window.clearInterval(t);
                setCapable(true);
            } else if (tries > 60) {
                window.clearInterval(t);
                warnOnce(
                    "standing down: this Stash is missing one of " +
                        REQUIRED_COMPONENTS.join(", ")
                );
            }
        }, 50);
        return () => window.clearInterval(t);
    }, [capable]);

    return capable;
}

/*
   The container the panel renders into, and the switch that puts it in
   the document or takes it out.

   STANDBY, ported from `pages/src/performer/PerformerRoute.tsx`. The
   container is created once and never re-created, because it is what
   holds the tree together: React portals into it, so its children are
   React's and are reconciled normally whether or not it is attached,
   while the container itself belongs to us and can be moved without
   breaking a fiber (the rule in CLAUDE.md is about moving nodes React
   manages; this one it does not).

   ONE THING HAD TO CHANGE FROM THE PERFORMER PAGE, and it is not a
   preference. There the stage is a `display: contents` wrapper INSIDE a
   host, because the owned page is one div and nothing selects it by
   position. Here the panel's root has to stay a DIRECT CHILD of Stash's
   `.row`: `07_scene_details.css` builds the whole two-column scene
   layout out of `.row:has(> :is(.scene-tabs, .image-tabs))`, keys the
   collapse reflow and the divider's seam on `:has(> .scene-tabs.collapsed)`,
   restacks the panel below 1200 through the same selector, and
   `01_tokens.css` sets the page's outer padding from
   `:has(> .row > :is(.scene-tabs, .image-tabs))`. `display: contents`
   makes a wrapper transparent to LAYOUT and not to SELECTORS, so a
   wrapper around `.scene-tabs` would leave every one of those rules
   matching nothing and the page laid out as a Bootstrap row again.

   So the stage IS `.scene-tabs`, and the host is an empty
   `display: contents` marker React renders at the place the panel
   belongs; the stage is inserted as the marker's SIBLING, which keeps it
   a direct child of `.row`. The host draws nothing and takes no grid
   cell. The class list is written here rather than by React, because the
   element is ours; `collapsed` therefore arrives through `className`
   below and not through a render.

   A layout effect, not an effect, because the container has to be in
   place before the browser paints the frame that brings the panel back.

   React 17 binds its delegated listeners to a portal container as well
   as to the root, so clicks inside the panel work the same in both
   states, and the whole point of the container is that in one of them
   there is nothing to click.
*/
const STAGE_STANDBY_CLASS = "refract-sp-stage";

/*
   What the stage must SHED before it leaves the document.

   The stage is the panel's own root, so everything inside it travels
   with it, and not everything inside it is ours. `refract.js` paints
   transient chrome INTO the panel it restyles, and it addresses that
   chrome through `document.querySelector`. So a hand-over that carries
   the chrome out of the document leaves the theme unable to find its own
   node, and the node comes back with the panel two clicks after the user
   dismissed it.

   Measured on 103836 at 1600, three real clicks (kebab, Merge, Cancel):
   `.st-op-menu-overlay` was still a child of the restored panel, an
   `rgba(0, 0, 0, 0.6)` scrim at `21, 90.8, 373, 888` with its seven items
   painted at full opacity, and `document.elementFromPoint` at the Details
   tab, the Markers tab, the kebab and the title all returned the overlay.
   The click that dismissed it was spent on dismissing it, so clicking
   Markers through it did not change tab. On Stash's own panel the same
   three clicks leave nothing behind, because `refract.js` tears the
   overlay down itself the moment the item is clicked; it is only the
   detached stage that hides the node from that teardown.

   So the stage sheds it on the way out. The list is the theme's
   transient overlays, the things `refract.js` appends to the panel and
   removes again by hand:

   - `.st-op-menu-overlay`: the centred operations menu
     (`initOperationMenuOverlay`, `refract.js`), appended with
     `panel.appendChild(overlay)` and the one node in `refract.js` that is
     a direct child of this stage.

   Nothing a plugin INJECTS is swept. The heart Advanced Rating appends
   inside `.scene-toolbar-group` is exactly what the standby stage exists
   to carry, and the difference is not "whose node is it" but "is it
   transient": a menu the user closed two clicks ago is not part of the
   panel's state, and a control the user can still see is.

   The generalisation belongs in the ledger and not only here: every
   owned page whose stage is a surface `refract.js` also paints into
   wants the same sweep, and this is the only one that has had it.

   The list and the removal live in `themeChrome.ts`, because the strip
   needs the same two facts to answer a press on the overlay (review5
   N1).
*/
function sweepTransientChrome(stage: HTMLElement): void {
    removeThemeChrome(stage);
}

function useStandbyStage(
    attached: boolean,
    mounted: boolean,
    className: string
): [HTMLElement | null, React.RefObject<HTMLDivElement>] {
    const host = useRef<HTMLDivElement>(null);
    const stage = useRef<HTMLElement | null>(null);
    if (!stage.current && typeof document !== "undefined") {
        stage.current = document.createElement("div");
        stage.current.className = STAGE_STANDBY_CLASS;
        stage.current.style.display = "none";
    }

    /* In the document, or out of it. Nothing else, so that a class change
       (the collapse toggle) cannot detach and re-attach the panel. */
    useLayoutEffect(() => {
        const el = stage.current;
        if (!el) return undefined;
        if (attached && mounted) {
            const anchor = host.current;
            const parent = anchor && anchor.parentNode;
            if (parent && el.parentNode !== parent) parent.insertBefore(el, anchor);
        } else if (el.parentNode) {
            sweepTransientChrome(el);
            el.parentNode.removeChild(el);
        }
        return () => {
            if (el.parentNode) {
                sweepTransientChrome(el);
                el.parentNode.removeChild(el);
            }
        };
    }, [attached, mounted]);

    /* Belt and braces. On standby the whole tree is out of the document,
       so nothing can see these classes and nothing can paint; the inline
       `display: none` and the dropped `scene-tabs` hold the same line a
       second time in case a future React defers the layout effect. */
    useLayoutEffect(() => {
        const el = stage.current;
        if (!el) return;
        if (attached) {
            el.className = className;
            el.style.removeProperty("display");
        } else {
            el.className = STAGE_STANDBY_CLASS;
            el.style.display = "none";
        }
    }, [attached, className]);

    return [stage.current, host];
}

/* Not a box, an address. One object, so the identity never changes and
   React never rewrites the attribute. */
const HOST_STYLE: React.CSSProperties = { display: "contents" };

/*
   Which tab Stash's own panel is showing.

   React-Bootstrap's `Nav.Link` writes its `eventKey` to
   `data-rb-event-key`, and Stash's scene tabs use the same keys this
   bundle does (`scene-details-panel`, `scene-markers-panel`, and so on),
   verified on the running server. So the active link's key is the tab,
   with no text matching and nothing to translate.

   The edit key is refused rather than adopted: it is the mode this panel
   expresses by handing the page over, not a tab it can show, and taking
   it would put the panel straight back where it came from.
*/
function stashActiveTabKey(): string | undefined {
    try {
        const link = document.querySelector(
            ".scene-tabs .nav-link.active[data-rb-event-key]"
        );
        const key = link && link.getAttribute("data-rb-event-key");
        if (!key || key === TAB_EDIT) return undefined;
        return key;
    } catch {
        return undefined;
    }
}

/* Whether the panel was left folded, in this browser. Stash forgets it
   with the page. */
const FOLDED_KEY = "refract.scenePanelFolded";
function leftFolded(): boolean {
    try {
        /* the width the panel folds at; below it there is no way to unfold */
        return (
            window.localStorage.getItem(FOLDED_KEY) === "1" &&
            window.matchMedia("(min-width: 1200px)").matches
        );
    } catch {
        return false;
    }
}

export const SceneRoute: React.FC<RouteProps> = (props) => {
    const { next, nextSecond, scene, ...given } = props;
    const { collapsed } = given;
    /* Folded or not is Stash's own state, one level above this page; what
       is added is that it is remembered. Every fold on this page, by the
       divider or by `,`, comes through here. */
    const setStashCollapsed = given.setCollapsed;
    const setCollapsed = useCallback(
        (state: boolean) => {
            try {
                window.localStorage.setItem(FOLDED_KEY, state ? "1" : "0");
            } catch {
                /* this visit only */
            }
            setStashCollapsed(state);
        },
        [setStashCollapsed]
    );
    const rest = { ...given, setCollapsed };
    const [mode, setMode] = useState<Mode>("view");
    const [intent, setIntent] = useState<HandOverIntent>(undefined);
    const [handedBack, setHandedBack] = useState(false);

    /*
       The tab lives here rather than in the panel because the hand-back
       has to be able to write it, and the hand-back is the route's. The
       panel keeps the same state it always had, one level up; it stays
       mounted through a hand-over either way, so nothing about it is
       reset by the move.
    */
    const [activeTabKey, setActiveTabKey] = useState<string>(TAB_DETAILS);

    /* Which door the hand-over went through, readable from a callback
       that fires long after the render that set it. */
    const doorRef = useRef<Mode>("view");
    useEffect(() => {
        doorRef.current = mode;
    }, [mode]);

    /* The flag is read on every render, so the switch takes effect on
       the next navigation with no reload. */
    const enabled = ownScenePageEnabled();
    const capable = useCapability();

    /* Put back before the first paint, once, so the page opens the way it
       was left and does not move. Whichever page is drawn below: Stash's
       own folds by the same state. */
    useLayoutEffect(() => {
        if (!collapsed && leftFolded()) setStashCollapsed(true);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    /* The picture's own shape, for the player's box on a phone or a tablet
       (12_mobile.css): the player is Stash's and says no more than
       "portrait". Before the first paint, so the page does not move, and
       whichever page is drawn below. Wide pictures keep the 16:9 box. */
    const file = scene.files && scene.files[0];
    const shape =
        file && file.width && file.height && file.width / file.height < 1.75
            ? file.width + " / " + file.height
            : null;
    useLayoutEffect(() => {
        if (!shape) return undefined;
        const root = document.documentElement.style;
        root.setProperty("--refract-scene-shape", shape);
        return () => {
            root.removeProperty("--refract-scene-shape");
        };
    }, [shape]);

    /*
       STANDBY: two flags, not one.

       `mounted` is whether this panel's tree exists at all. `owning` is
       whether it is the panel the user is looking at. They differ for
       exactly as long as a hand-over lasts, and that gap is the fix for
       a real defect rather than a nicety.

       Measured on the user's Stash, scene 103836 at 1600 and at 390,
       with real pointer clicks: the Edit tab and Merge both took the
       rating group from 3 children to 1 and the strip from 9 visible
       controls to 8, and the control that went was Advanced Rating's
       favourite heart. That plugin appends its trigger inside
       `.scene-toolbar-group` and re-injects only when `stash:location`
       reports a CHANGED pathname (`advanced-rating-ui.js`,
       `onLocationChange`, then a bounded poll for its anchor). A
       hand-over changes no path, so unmounting the panel destroyed the
       node and nothing put it back: the control stayed missing until the
       user happened to navigate. Stash's own panel keeps its toolbar
       mounted through the same gesture and keeps the heart, so this was
       a regression the owned panel introduced.

       Re-firing the plugin's signal is not available: `onLocationChange`
       reads `window.location.pathname` itself and acts only when it
       differs from its own module-private `lastPath`. No event this
       panel can dispatch looks like a route change. That is why the
       answer is in the page rather than in a signal, and why it is the
       same answer the owned performer page took.

       `display: none` was measured and rejected on the performer page
       and the reasoning carries: a hidden copy is still a copy, and the
       plugins on a Stash page find each other by asking the document
       whether their own node already exists. Out of the document, every
       one of those questions gets the answer it got before this panel
       existed.
    */
    const mounted = enabled && capable && !handedBack;
    const owning = mounted && mode === "view";
    const stageClass =
        "scene-tabs refract-sp order-xl-first order-last" +
        (collapsed ? " collapsed" : "");
    const [stage, host] = useStandbyStage(owning, mounted, stageClass);

    /* Stash keeps one ScenePage mounted across a move to the next scene
       in the queue, so a hand-over would otherwise outlive the scene it
       was made for. The panel comes back at the scene boundary. */
    useEffect(() => {
        setMode("view");
    }, [scene.id]);

    useEffect(() => {
        if (!owning) return undefined;
        announceOnce("owns the scene panel on /scenes/" + scene.id);
        setBodyClass(true);
        return () => setBodyClass(false);
    }, [owning, scene.id]);

    /* Edit is Stash's. Ours is a door to it: flip to the handed-over
       render, then fire the key Stash binds to its edit tab. React runs
       child effects before parent effects, so by the time this runs
       Stash's panel has mounted and bound "e" over ours. */
    useEffect(() => {
        if (mode !== "edit") return;
        const mt = mousetrap();
        if (!mt) return;
        try {
            mt.trigger("e");
        } catch {
            /* ignore */
        }
    }, [mode]);

    /*
       Finish what the hand-over was for.

       Stash's own operations menu is a Bootstrap dropdown that only
       renders its items while it is open, so the item cannot be clicked
       until the toggle has been. Both clicks are real clicks on Stash's
       own controls, which keeps every one of Stash's own handlers in
       charge of what happens next; nothing here reimplements the dialog
       or the mutation.

       The item is found by POSITION rather than by text, and that is
       the deliberate choice: Stash's menu order is fixed at both tags
       (rescan with files, generate, two thumbnail items, submit with a
       Stash-box, merge, delete), so Merge is always the last item but
       one, and position is the one handle that survives a translated
       install. The English label is checked as a sanity test only, and a
       mismatch is logged rather than acted on.
    */
    useEffect(() => {
        if (mode !== "stash" || intent !== "merge") return undefined;
        let tries = 0;
        const t = window.setInterval(() => {
            tries += 1;
            if (tries > 60) {
                window.clearInterval(t);
                warnOnce("handed the page back for Merge but never found Stash's menu");
                setIntent(undefined);
                return;
            }
            const toggle = document.querySelector(
                "#operation-menu"
            ) as HTMLElement | null;
            if (!toggle) return;
            if (toggle.getAttribute("aria-expanded") !== "true") {
                toggle.click();
                return;
            }
            /*
               Press the button the user would have pressed.

               `refract.js` replaces this dropdown with a centred overlay
               of its own and hides the native menu, so on a themed Stash
               the visible Merge item is `.st-op-menu-item` and the
               native `.dropdown-item` behind it measures 0 x 0. Both
               work, because the overlay's items proxy the native ones in
               the same order, but only the overlay's item runs the
               theme's own teardown afterwards. Clicking the native item
               instead left the theme's scrim painted over Stash's panel
               for the length of the dialog, which is the same class of
               fault as N2 seen from the other side. On a Stash without
               the theme's JS there is no overlay and the native items
               are the visible menu, so the fallback is not dead code.
            */
            const menu = toggle.parentElement;
            const overlay = document.querySelector(".st-op-menu-overlay");
            const items = (
                overlay
                    ? Array.prototype.slice.call(
                          overlay.querySelectorAll(".st-op-menu-item")
                      )
                    : menu
                      ? Array.prototype.slice.call(
                            menu.querySelectorAll(".dropdown-item")
                        )
                      : []
            ) as HTMLElement[];
            if (items.length < 2) return;
            const item = items[items.length - 2];
            window.clearInterval(t);
            setIntent(undefined);
            if (!item) {
                warnOnce("Stash's operations menu carried no Merge item");
                return;
            }
            if (!/^merge/i.test((item.textContent || "").trim())) {
                warnOnce(
                    "Stash's second-from-last menu item does not read Merge: " +
                        (item.textContent || "")
                );
            }
            item.click();
        }, 50);
        return () => window.clearInterval(t);
    }, [mode, intent]);

    const startEdit = useCallback(() => setMode("edit"), []);
    const handOver = useCallback((why?: HandOverIntent) => {
        setIntent(why);
        setMode("stash");
    }, []);

    /*
       The way back.

       Both doors hand the whole page to Stash to reach something this
       panel does not draw, and neither of them used to have a return:
       the mode stayed latched for the life of the mounted route, so a
       user who declined the merge dialog was left on Stash's own panel,
       on the same scene, with no way back except a navigation nobody
       signposted. Merge is the one that stings, because Cancel is a
       user saying "not that" and losing their page for it.

       The signal is Stash's own and needs no cooperation from it: the
       surface the hand-over opened appears, and then it goes. Appearing
       is what proves the hand-over worked, so only then does its going
       mean "closed" rather than "never opened". Nothing is on a timer,
       and if Stash's surface never opens the page stays handed over,
       which is the honest outcome rather than a second surprise.

       Escape covers the hand-over that opened nothing at all, and it
       stands aside for anything that owns Escape first, which includes
       the dialog and the edit form themselves.
    */
    const handBack = useCallback(() => {
        /*
           The tab the user clicked is the tab that opens.

           Leaving Edit is not an act of its own on this panel: Stash's
           scene edit form has no Cancel, so the only way out is to click
           another tab, and that click is both "close the form" and "show
           me that tab". Stash honours it, and then the owned panel
           replaces Stash's an instant later with the tab it was showing
           before the hand-over, which discards half of it. Measured on
           103836 at 1600 with six real clicks: Edit then Markers came
           back on Details, Edit then Filters came back on File Info, and
           Edit then History came back on File Info, where Stash's own
           panel gave Markers, Filters and History.

           So the hand-back reads which tab Stash ended on. That is a
           read of Stash's own chrome rather than of its data, and it is
           the only door there is: `activeTabKey` lives in `useState`
           inside Stash's component, so it can be neither read nor set,
           and this bundle already drives Stash's own operations menu the
           same way for Merge. It also covers the keyboard for free,
           because Stash binds a, k, i and h to its own tabs while it has
           the page.

           Only the EDIT door, and this is not caution for its own sake:
           the Merge door hands over to a panel Stash has just mounted,
           which starts on its own default tab, so adopting it would
           throw away the tab the user was on to no purpose.
        */
        if (doorRef.current === "edit") {
            const key = stashActiveTabKey();
            if (key) setActiveTabKey(key);
        }
        setIntent(undefined);
        setMode("view");
    }, []);
    const handedOver = mode !== "view";
    useReturnFromEdit(handedOver, handBack);
    useEscapeToReturn(handedOver, handBack);

    const fallback = chainElement<ScenePageProps>(next, nextSecond, { scene, ...rest });

    /*
       Three slots, and they never change shape.

       React reconciles a fragment's children by position, so the slots
       are fixed and each one is emptied rather than removed. That is
       what makes the standby tree survive: slot two holds the same
       element type in the same place in every mode, so a hand-over is a
       prop change to it and not an unmount. Writing this as an early
       return for the handed-over case, which is how it read before,
       changes the tree's top-level type and remounts everything under
       it, which is the defect.

       The divider is slot three and is deliberately NOT in the standby
       tree: it is a direct child of Stash's `.row` (`07` gives that row
       `position: relative` through `:has(> .scene-divider)` and parks the
       chevron on the seam against it), it holds no third-party
       injection, and while the panel is handed over Stash renders its
       own.
    */
    return (
        <>
            {owning ? null : fallback}
            {mounted ? (
                <div className="refract-sp-host" style={HOST_STYLE} ref={host}>
                    {stage
                        ? createPortal(
                              <RefractErrorBoundary
                                  /* Only while we are the visible panel.
                                     A throw on standby must not put a
                                     second copy of Stash's panel on
                                     screen beside the one in slot one;
                                     `onTrip` unmounts this slot
                                     instead. */
                                  fallback={owning ? fallback : null}
                                  onTrip={() => setHandedBack(true)}
                              >
                                  <SceneView
                                      scene={scene}
                                      {...rest}
                                      owned={owning}
                                      activeTabKey={activeTabKey}
                                      setActiveTabKey={setActiveTabKey}
                                      onEdit={startEdit}
                                      onHandOver={handOver}
                                  />
                              </RefractErrorBoundary>,
                              stage
                          )
                        : null}
                </div>
            ) : null}
            {owning ? (
                <div className="scene-divider d-none d-xl-block">
                    <button
                        type="button"
                        className="btn btn-primary"
                        title={collapsed ? "Show the panel" : "Hide the panel"}
                        aria-expanded={!collapsed}
                        onClick={() => setCollapsed(!collapsed)}
                    >
                        <Chevron pointsRight={collapsed} />
                    </button>
                </div>
            ) : null}
        </>
    );
};

type ViewProps = ScenePageProps & {
    /* Whether this tree is the panel on screen. False for the length of
       a hand-over, when it is mounted, out of the document, and standing
       down from everything global. */
    owned: boolean;
    /* Held by the route, so the hand-back can land the panel on the tab
       the user clicked on Stash's own strip. */
    activeTabKey: string;
    setActiveTabKey: (k: string) => void;
    onEdit: () => void;
    onHandOver: (why?: HandOverIntent) => void;
};

/*
   The panel.

   `.scene-tabs` is kept as the root class, and that is load-bearing
   rather than sentimental. The page's two-column grid is
   `.row:has(> :is(.scene-tabs, .image-tabs))` in `07_scene_details.css`,
   the collapse reflow and the divider's seam position are keyed on the
   same selector, and `12_mobile.css` restacks the panel under the player
   below 1200px through it. The player container is Stash's sibling in
   that grid: renaming our root would leave the player laid out against a
   column that no longer exists.

   The root itself is no longer rendered here. It is the standby stage
   (see `useStandbyStage` above), an element this bundle owns so that it
   can leave the document for the length of a hand-over and come back
   with everything a third-party plugin put inside it. What renders here
   is what goes IN that root, which is why this returns a fragment.
*/
const SceneView: React.FC<ViewProps> = (props) => {
    const {
        scene,
        collapsed,
        setCollapsed,
        setTimestamp,
        onQueueNext,
        onQueuePrevious,
        onQueueRandom,
        owned,
        activeTabKey,
        setActiveTabKey,
        onEdit,
        onHandOver,
    } = props;

    const ops = useSceneOperations(props);

    const title = useMemo(() => sceneTitle(scene), [scene]);

    /* The title belongs to whichever panel is on screen. On standby it is
       Stash's, through its own Helmet, so ours is asserted and given up
       with the hand-over rather than held across it. */
    useEffect(() => {
        if (!owned) return undefined;
        const was = document.title;
        if (title) document.title = title;
        return () => {
            document.title = was;
        };
    }, [title, owned]);

    /* Marker clicks, verbatim from Stash's page: seek, and if an A-B
       loop is running that does not contain the marker, turn the loop
       off rather than fighting the seek. */
    const onClickMarker = useCallback(
        (marker: SceneMarker) => {
            const plugin = getAbLoopPlugin();
            const opts = plugin && plugin.getOptions();
            const start = opts && opts.start;
            const end = opts && opts.end;
            const hasRange =
                !!opts &&
                !!opts.enabled &&
                typeof start === "number" &&
                typeof end === "number" &&
                isFinite(start) &&
                isFinite(end);
            if (
                plugin &&
                opts &&
                hasRange &&
                (marker.seconds < Math.min(start as number, end as number) ||
                    marker.seconds > Math.max(start as number, end as number))
            ) {
                plugin.setOptions({ ...opts, enabled: false });
            }
            setTimestamp(marker.seconds);
        },
        [setTimestamp]
    );

    const onLoopMarker = useCallback(
        (marker: SceneMarker) => {
            if (marker.end_seconds === null || marker.end_seconds === undefined) return;
            setTimestamp(marker.seconds);
            const start = Math.min(marker.seconds, marker.end_seconds);
            const end = Math.max(marker.seconds, marker.end_seconds);
            const plugin = getAbLoopPlugin();
            const opts = plugin && plugin.getOptions();
            if (plugin && opts) {
                plugin.setOptions({ ...opts, start, end, enabled: true });
            }
        },
        [setTimestamp]
    );

    /*
       Every keybind Stash's panel binds, rebound here. P6: nothing that
       worked may stop working. Held through the shared module, which
       re-asserts them while the panel is mounted: the queue list and the
       markers panel bind e and d d over the page shortly after it mounts
       and an effect alone never gets them back. See keybinds.ts.

       Absent deliberately: none. `.` belongs to SceneLoader, which is
       above this component and untouched.
    */
    usePageKeybinds(
        {
            a: () => setActiveTabKey(TAB_DETAILS),
            q: () => setActiveTabKey(TAB_QUEUE),
            e: onEdit,
            k: () => setActiveTabKey(TAB_MARKERS),
            i: () => setActiveTabKey(TAB_FILE_INFO),
            h: () => setActiveTabKey(TAB_HISTORY),
            o: () => ops.incrementO(),
            "p n": () => onQueueNext(),
            "p p": () => onQueuePrevious(),
            "p r": () => onQueueRandom(),
            ",": () => setCollapsed(!collapsed),
            "d d": () => ops.openDelete(),
            "c c": () => ops.generateScreenshot(getPlayerPosition()),
            "c d": () => ops.generateScreenshot(),
        },
        /* A keybind is global. On standby Stash's own panel is binding
           these same keys for itself a moment later, so the claim is
           released on the way over and taken again on the way back. */
        owned
    );

    useRatingKeybinds(ops.setRating, owned);

    return (
        <>
            <SceneDialogs ops={ops} scene={scene} title={title} />
            {/* The marquee and the strip are what has to survive a
                hand-over, because the strip is where other plugins put
                their controls. They stay mounted on standby, out of the
                document, and come back with everything in them. */}
            <div className="refract-sp-marquee">
                <Marquee scene={scene} title={title} />
                <ControlStrip scene={scene} ops={ops} onHandOver={onHandOver} />
            </div>
            {/* Stash's panels. On standby Stash's own page renders its
                copies of them, so ours stand down: two mounted copies of
                the same panel would run the same queries and claim the
                same tab keys. */}
            {owned ? (
                <SceneTabs
                    {...props}
                    activeTabKey={activeTabKey}
                    setActiveTabKey={setActiveTabKey}
                    onEdit={onEdit}
                    onClickMarker={onClickMarker}
                    onLoopMarker={onLoopMarker}
                />
            ) : null}
        </>
    );
};

/* Stash draws this with Font Awesome's chevron; the theme then scales it
   2x vertically. Drawn here as a path so the control carries no icon
   dependency and inherits currentColor (6.12). */
const Chevron: React.FC<{ pointsRight: boolean }> = ({ pointsRight }) => (
    <svg
        className="fa-fw refract-sp-chevron"
        viewBox="0 0 320 512"
        width="1em"
        height="1em"
        aria-hidden="true"
        focusable="false"
    >
        <path
            fill="currentColor"
            d={
                pointsRight
                    ? "M285.5 273L91.5 467c-9.4 9.4-24.6 9.4-33.9 0l-22.6-22.6c-9.4-9.4-9.4-24.6 0-33.9L188.5 256 34.9 101.5c-9.4-9.4-9.4-24.6 0-33.9L57.5 45c9.4-9.4 24.6-9.4 33.9 0l194 194c9.4 9.4 9.4 24.6 0 34z"
                    : "M34.5 239L228.5 45c9.4-9.4 24.6-9.4 33.9 0l22.6 22.6c9.4 9.4 9.4 24.6 0 33.9L131.5 256l153.6 154.5c9.4 9.4 9.4 24.6 0 33.9L262.5 467c-9.4 9.4-24.6 9.4-33.9 0l-194-194c-9.4-9.4-9.4-24.6 0-34z"
            }
        />
    </svg>
);

export type { SceneData };
