import React, { useCallback, useEffect, useMemo, useState } from "react";
import { loadListChunks } from "./chunks";
import { makeTagFilterHook } from "./filter-hook";
import { haveComponents, pluginApi, stashComponent, warnOnce } from "../plugin-api";
import { useHistory, useUiConfig } from "../stash-service";
import type { TabKey, TagData } from "./types";

/*
   The seven tabs, and the lists under them.

   Each list is Stash's own registered `Filtered*List`, so the filter
   toolbar, the saved per-view filter state, selection, bulk edit,
   pagination and the URL query string all keep working, and a third
   party's patch on any of them still fires. What is rebuilt is the thin
   wrapper each Stash panel puts around its list (a filter hook and a
   view key) and the 25 lines of `useTabKey`, neither of which is
   exported.

   The wrappers keep Stash's own `detail-body > tag-body > tag-tabs`
   chain. That is not decoration: Stash's own stylesheet and four of the
   theme's files style the strip through those landmarks, including the
   theme's `:is(.performer-tabs, .studio-tabs, .tag-tabs, ...)` group and
   `18_entity_pages`' left-aligned strip. Three divs is a cheaper way to
   be the same strip than a private copy of everyone else's rules that
   would then have to be kept in step.
*/

export const VALID_TABS: readonly TabKey[] = [
    "default",
    "scenes",
    "images",
    "galleries",
    "groups",
    "markers",
    "performers",
    "studios",
];

interface BootstrapLibrary {
    Tabs?: React.ComponentType<{
        id?: string;
        mountOnEnter?: boolean;
        unmountOnExit?: boolean;
        activeKey?: string;
        onSelect?: (k: string | null) => void;
        children?: React.ReactNode;
    }>;
    Tab?: React.ComponentType<{
        eventKey: string;
        title: React.ReactNode;
        children?: React.ReactNode;
    }>;
}

const bootstrap = (() => {
    const api = pluginApi();
    return (api && api.libraries && api.libraries.Bootstrap) as BootstrapLibrary | undefined;
})();

/* Every count the strip needs, at both scopes, straight out of the
   fragment. `view` is Stash's saved-filter key for that list, and the
   studios list deliberately has none: Stash's own TagStudiosPanel
   passes no view, so passing one here would give this page a saved
   filter state that Stash's page does not share. */
interface TabSpec {
    key: TabKey;
    component: string;
    messageID: string;
    /* The word the scope control uses when this tab is open. */
    noun: string;
    view?: string;
    own: keyof TagData;
    all: keyof TagData;
    variant?: "markers";
}

export const TAB_SPECS: TabSpec[] = [
    { key: "scenes", component: "FilteredSceneList", messageID: "scenes", noun: "scenes", view: "tag_scenes", own: "scene_count", all: "scene_count_all" },
    { key: "images", component: "FilteredImageList", messageID: "images", noun: "images", view: "tag_images", own: "image_count", all: "image_count_all" },
    { key: "galleries", component: "FilteredGalleryList", messageID: "galleries", noun: "galleries", view: "tag_galleries", own: "gallery_count", all: "gallery_count_all" },
    { key: "groups", component: "FilteredGroupList", messageID: "groups", noun: "groups", view: "tag_groups", own: "group_count", all: "group_count_all" },
    { key: "markers", component: "FilteredSceneMarkerList", messageID: "markers", noun: "markers", view: "tag_markers", own: "scene_marker_count", all: "scene_marker_count_all", variant: "markers" },
    { key: "performers", component: "FilteredPerformerList", messageID: "performers", noun: "performers", view: "tag_performers", own: "performer_count", all: "performer_count_all" },
    { key: "studios", component: "FilteredStudioList", messageID: "studios", noun: "studios", own: "studio_count", all: "studio_count_all" },
];

export function countFor(tag: TagData, spec: TabSpec, wide: boolean): number {
    const v = tag[wide ? spec.all : spec.own];
    return typeof v === "number" ? v : 0;
}

/* Scenes unless there are none, then the first tab that holds
   something, in Stash's own order. */
export function defaultTabFor(tag: TagData, wide: boolean): TabKey {
    for (const spec of TAB_SPECS) {
        if (countFor(tag, spec, wide)) return spec.key;
    }
    return "scenes";
}

/*
   The lists arrive one chunk at a time, and a component read out of the
   registry during render is a plain value: nothing re-renders when the
   registry gains an entry. So the strip asks for the chunks and then
   polls until every list it needs is there, re-rendering as they land.
   Ten seconds, then it stops asking and says which never came, because a
   poll with no end is a leak and a silence with no line in the console is
   a tab that is empty for a reason nobody can find.
*/
const LIST_COMPONENTS = [
    "FilteredSceneList",
    "FilteredImageList",
    "FilteredGalleryList",
    "FilteredGroupList",
    "FilteredSceneMarkerList",
    "FilteredPerformerList",
    "FilteredStudioList",
];

function useListsReady(): boolean {
    const [ready, setReady] = useState(() => haveComponents(LIST_COMPONENTS));
    useEffect(() => {
        if (ready) return undefined;
        loadListChunks();
        let tries = 0;
        const t = window.setInterval(() => {
            tries += 1;
            if (haveComponents(LIST_COMPONENTS)) {
                window.clearInterval(t);
                setReady(true);
            } else if (tries > 50) {
                window.clearInterval(t);
                warnOnce(
                    "these lists never registered, their tabs will be empty: " +
                        LIST_COMPONENTS.filter((n) => !haveComponents([n])).join(", ")
                );
            }
        }, 200);
        return () => window.clearInterval(t);
    }, [ready]);
    return ready;
}

export const TagTabs: React.FC<{
    tag: TagData;
    tabKey?: TabKey;
    wide: boolean;
}> = ({ tag, tabKey, wide }) => {
    const history = useHistory();
    useListsReady();
    const ui = useUiConfig();
    const abbreviateCounter = !!ui.abbreviateCounters;

    const TabTitleCounter = stashComponent<{
        messageID: string;
        count: number;
        abbreviateCounter: boolean;
    }>("TabTitleCounter");

    const defaultTabKey = useMemo(() => defaultTabFor(tag, wide), [tag, wide]);

    const setTabKey = useCallback(
        (next: string | null) => {
            const key = (next || defaultTabKey) as TabKey;
            if (key === tabKey) return;
            if (VALID_TABS.indexOf(key) < 0) return;
            /* replace, not push: tabs are a view of one page and should
               not fill the back stack. */
            history.replace("/tags/" + tag.id + "/" + key);
        },
        [defaultTabKey, tabKey, history, tag.id]
    );

    useEffect(() => {
        if (!tabKey) setTabKey(defaultTabKey);
    }, [setTabKey, defaultTabKey, tabKey]);

    /* The default tab is the one mounted first, as on the studio and group
       pages. With `activeKey={tabKey}` the first render (no tab in the URL
       yet) fell back to the first tab, Scenes, whose list started Stash's
       read of its "interface" browser store and was swapped a commit later
       for the real default. Stash's `useLocalForage` tells only the
       component that started a read when it ends, so a list that mounts
       while the read is in flight keeps `loading` and renders null: home ->
       a tag with no scenes showed an empty tab. Same choice as TagRoute's
       own `activeKey`. */
    const activeKey: TabKey = tabKey && tabKey !== "default" ? tabKey : defaultTabKey;

    const Tabs = bootstrap && bootstrap.Tabs;
    const Tab = bootstrap && bootstrap.Tab;
    if (!Tabs || !Tab) return null;

    return (
        <div className="refract-tr-tabs detail-body">
            <div className="tag-body">
                <div className="tag-tabs">
                    <Tabs
                        id="tag-tabs"
                        mountOnEnter
                        unmountOnExit
                        activeKey={activeKey}
                        onSelect={setTabKey}
                    >
                        {TAB_SPECS.map((spec) => {
                            const count = countFor(tag, spec, wide);
                            /* EVERY destination draws. Stash's own page
                               renders seven tab links on every tag whatever
                               the counts, measured on the fixture and on the
                               user's v0.31.1, and this page used to render
                               only the ones with a count, so no stylesheet
                               could ever give it the "nothing is badged, so
                               keep them all" branch the theme's own rule
                               has: tag 41 drew one tab where the theme drew
                               seven. The hiding is `18_entity_pages`' job
                               and its alone, which is also how the sibling
                               group page has always worked.

                               `data-refract-other-scope` is the second half
                               of that ruling. A destination that is empty at
                               this scope and not at the other one is never
                               hidden: on `/tags/3/performers` at "This tag",
                               Scenes holds 20 scenes one scope-click away
                               and the rail was collapsing to the single tab
                               the user was standing on. The stylesheet reads
                               the attribute; the count itself stays the
                               scope's own, because a badge showing the other
                               scope's figure would be a lie. */
                            const otherCount = countFor(tag, spec, !wide);
                            const List = stashComponent<{
                                filterHook: unknown;
                                alterQuery?: boolean;
                                view?: string;
                            }>(spec.component);
                            return (
                                <Tab
                                    key={spec.key}
                                    eventKey={spec.key}
                                    title={
                                        <span
                                            className="refract-tr-tab-title"
                                            data-refract-other-scope={
                                                otherCount ? "1" : undefined
                                            }
                                        >
                                            {TabTitleCounter ? (
                                                <TabTitleCounter
                                                    messageID={spec.messageID}
                                                    count={count}
                                                    abbreviateCounter={abbreviateCounter}
                                                />
                                            ) : (
                                                spec.messageID
                                            )}
                                        </span>
                                    }
                                >
                                    {List ? (
                                        <List
                                            filterHook={makeTagFilterHook(tag, wide, spec.variant)}
                                            alterQuery={activeKey === spec.key}
                                            view={spec.view}
                                        />
                                    ) : null}
                                </Tab>
                            );
                        })}
                    </Tabs>
                </div>
            </div>
        </div>
    );
};
