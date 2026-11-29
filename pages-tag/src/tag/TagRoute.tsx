import React, { useCallback, useEffect, useState } from "react";
import { ActionBar } from "./ActionBar";
import { Band } from "./Band";
import { countFor, defaultTabFor, TAB_SPECS, TagTabs } from "./TagTabs";
import { useEscapeToReturn, useReturnFromEdit } from "./useHandBack";
import { RefractErrorBoundary } from "../ErrorBoundary";
import { usePageKeybinds } from "../keybinds";
import { useStashPageEvent } from "../pageEvent";
import { announceOnce, haveComponents, mousetrap, warnOnce } from "../plugin-api";
import { ownTagPageEnabled } from "../settings";
import { useUiConfig } from "../stash-service";
import type { TabKey, TagData, TagPageProps } from "./types";

/*
   The components the BAND needs before this page may take the route.
   Every one is a PatchComponent on v0.31.1 and on develop, so
   third-party before / instead / after patches on them keep firing
   inside our layout. If any is missing, this Stash is not one we know
   how to build a page from and we hand the route back rather than
   rendering half of it.

   The seven list components the tabs need are deliberately NOT here, and
   that distinction cost a live failure worth recording. The seven tag
   panels (`TagScenesPanel` and its siblings) are not registered on any
   Stash, released or development, so the page renders the
   `Filtered*List` each of them wraps instead (see filter-hook.ts). Those
   seven live in seven lazy chunks and only ONE of them, the scene list,
   is loaded when a tag page first paints: react-bootstrap's Tabs are
   `mountOnEnter`, so nothing behind an unopened tab has ever been
   imported. Requiring all seven at render time therefore answered "this
   Stash cannot do it" on a Stash that could, every time, on v0.31.1.

   So the gate is the band's components, the chunks are asked for
   explicitly through `loadableComponents`, and the strip re-renders as
   each list lands.
*/
export const REQUIRED_COMPONENTS = ["TagLink", "TabTitleCounter", "CustomFields"] as const;

export const OWNED_BODY_CLASS = "refract-owned-tag";

/*
   view    ours.
   edit    Stash's page, told to open its edit form.
   stash   Stash's page, as it is: the door to Merge and Set image, which
           live in Stash's own action row.
*/
type Mode = "view" | "edit" | "stash";

export interface RouteProps extends TagPageProps {
    /* Stash's own TagPage. Rendered as an ELEMENT, never called inline:
       calling it would interleave its hooks with ours in one fiber and
       the hook order would change with our mode. Absent in the
       development mount, where there is no original to hand back to. */
    next?: React.ComponentType<TagPageProps>;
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
   "Is this Stash one we can build a page from" is not a question the
   first render can answer.

   `PluginApi.components` fills as Stash's lazy chunks load, and the
   seven list components this page needs live in seven different chunks,
   none of which is loaded until something renders one. Reading the
   registry once and handing the route back on a miss therefore answers
   "no" to a question that was only "not yet". So the check retries for
   three seconds and only then stands down.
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

export const TagRoute: React.FC<RouteProps> = (props) => {
    const { tag, tabKey, next: Next } = props;
    const [mode, setMode] = useState<Mode>("view");
    const [handedBack, setHandedBack] = useState(false);

    /* The flag is read on every render, so the switch takes effect on
       the next navigation with no reload. */
    const enabled = ownTagPageEnabled();
    const capable = useCapability();
    const owning = enabled && capable && !handedBack && mode === "view";

    useEffect(() => {
        if (!owning) return undefined;
        announceOnce("owns /tags/" + tag.id);
        setBodyClass(true);
        return () => setBodyClass(false);
    }, [owning, tag.id]);

    /* Edit is Stash's. Ours is a door to it: flip to the handed-over
       render, then fire the key Stash binds to toggleEditing. React runs
       child effects before parent effects, so by the time this runs
       Stash's page has mounted and re-bound "e" over ours. */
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

    /* Whenever Stash's page is the one on screen, a plugin that set up on
       the userscript library's page event gets to set up on it again if
       an earlier copy of the page took its work away (pageEvent.ts). */
    useStashPageEvent(!owning, "page:tag:any");

    const startEdit = useCallback(() => setMode("edit"), []);
    const handOver = useCallback(() => setMode("stash"), []);
    const returnToView = useCallback(() => setMode("view"), []);

    /* And the way back from both doors. Stash's form closing ends the
       edit hand-over; Escape ends the "stash" one, which opens no form
       and so has nothing else to say it is finished. See useHandBack.ts
       for the signal and why it is that one. */
    useReturnFromEdit(mode !== "view", returnToView);
    useEscapeToReturn(mode === "stash", returnToView);

    const fallback = Next ? <Next tag={tag} tabKey={tabKey} /> : null;

    if (!owning) return fallback;

    return (
        <RefractErrorBoundary fallback={fallback} onTrip={() => setHandedBack(true)}>
            <TagView tag={tag} tabKey={tabKey} onEdit={startEdit} onHandOver={handOver} />
        </RefractErrorBoundary>
    );
};

/*
   The id is kept, because the route and this id are what the theme's own
   `#tag-page` rules, `setRouteClass` and any plugin scoped to the tag
   page all key on.
*/
const TagView: React.FC<
    TagPageProps & { onEdit: () => void; onHandOver: () => void }
> = ({ tag, tabKey, onEdit, onHandOver }) => {
    const ui = useUiConfig();

    /* Stash opens a tag page at the wider scope when the user has asked
       for it (`showChildTagContent`), and only when the tag has children
       to widen to. Its own page keeps this in the tab strip's state; the
       owned page keeps it here, because the header states it and the
       lists read it.

       One case is added, and it is the case a taxonomy has: a parent
       that is never applied to anything itself. Measured on the fixture's
       "Performer attribute", which is the shape tag 2628 has here: nought
       of its own, twenty underneath. Stash opens that at its own scope,
       so the page arrives with every tab empty and every counter zero
       over a library that plainly holds the content. Opening wide when
       there is nothing else to show is not a preference, it is the
       difference between a page and a blank one, and the scope control
       says which side it is on the moment it is read. */
    const children = tag.children || [];
    const nothingOfItsOwn =
        children.length > 0 &&
        !TAB_SPECS.some((s) => countFor(tag, s, false)) &&
        TAB_SPECS.some((s) => countFor(tag, s, true));
    const [wide, setWide] = useState<boolean>(
        () => (!!ui.showChildTagContent && children.length > 0) || nothingOfItsOwn
    );

    useEffect(() => {
        const was = document.title;
        document.title = tag.name;
        return () => {
            document.title = was;
        };
    }, [tag.name]);

    /* Delete is Stash's `d d` chord and edit is `e`, both as on Stash's
       page; `f` is bound in FavouriteButton, beside the handler it fires.
       `,` is deliberately absent: the band has no collapsed state and
       that subtraction is settled (DESIGN_SYSTEM section 8). */
    const [confirming, setConfirming] = useState(false);
    usePageKeybinds({ e: onEdit, "d d": () => setConfirming(true) });

    /* The scope control counts whatever the open tab holds, so the
       figures on it are always about what is on screen. */
    const activeKey: TabKey = tabKey && tabKey !== "default" ? tabKey : defaultTabFor(tag, wide);
    const activeSpec = TAB_SPECS.find((s) => s.key === activeKey) || TAB_SPECS[0];

    return (
        <div id="tag-page" className="refract-tr">
            <Band
                tag={tag}
                actions={
                    <ActionBar
                        tag={tag}
                        onEdit={onEdit}
                        onHandOver={onHandOver}
                        confirming={confirming}
                        setConfirming={setConfirming}
                    />
                }
                scope={{
                    childCount: children.length,
                    ownCount: countFor(tag, activeSpec, false),
                    allCount: countFor(tag, activeSpec, true),
                    noun: activeSpec.noun,
                    wide,
                    onChange: setWide,
                }}
            />
            <TagTabs tag={tag} tabKey={tabKey} wide={wide} />
        </div>
    );
};

export type { TagData };
