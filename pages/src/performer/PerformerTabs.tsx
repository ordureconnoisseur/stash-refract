import React, { useCallback, useEffect, useMemo } from "react";
import { usePageKeybinds } from "../keybinds";
import { pluginApi, stashComponent } from "../plugin-api";
import { stashService, useHistory } from "../stash-service";
import type { PerformerData, TabKey } from "./types";

/*
   The tabs, and the five panels under them, are Stash's.

   Every panel is a registered component, so a third party's before /
   instead / after on any of them still fires here, and each is a thin
   wrapper over Stash's filtered list: the filter toolbar, the saved
   per-view filter state, selection, bulk edit, pagination and the URL
   query string all keep working because none of them was reimplemented.

   What is rebuilt is the 25 lines of `useTabKey`, which is not exported:
   the URL contract `/performers/:id/:tab?` and the default tab chosen by
   which counts are non-zero.

   The wrappers keep Stash's own `detail-body > performer-body >
   performer-tabs` chain. That is not decoration and it is not
   superstition: measured, the strip loses `justify-content: center` and
   its 2px bottom rule without them, because Stash's own stylesheet and
   four of the theme's files style the strip through those landmarks and
   the theme's `:is(.performer-tabs, .studio-tabs, ...)` group. Three
   divs is a cheaper way to be the same strip than a private copy of
   everyone else's rules, which would then have to be kept in step.
*/

const VALID_TABS: readonly TabKey[] = [
    "default",
    "scenes",
    "galleries",
    "images",
    "groups",
    "appearswith",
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

const configurationHook = stashService().useConfiguration;

function useAbbreviateCounters(): boolean {
    const result = configurationHook ? configurationHook() : undefined;
    const data = result && (result.data as
        | { configuration?: { ui?: { abbreviateCounters?: boolean } } }
        | undefined);
    return !!(data && data.configuration && data.configuration.ui &&
        data.configuration.ui.abbreviateCounters);
}

export const PerformerTabs: React.FC<{
    performer: PerformerData;
    tabKey?: TabKey;
}> = ({ performer, tabKey }) => {
    const history = useHistory();
    const abbreviateCounter = useAbbreviateCounters();

    const TabTitleCounter = stashComponent<{
        messageID: string;
        count: number;
        abbreviateCounter: boolean;
    }>("TabTitleCounter");

    /* Scenes unless there are none, then the first tab that has
       something in it. Same order Stash uses. */
    const defaultTabKey = useMemo<TabKey>(() => {
        if (performer.scene_count) return "scenes";
        if (performer.gallery_count) return "galleries";
        if (performer.image_count) return "images";
        if (performer.group_count) return "groups";
        return "scenes";
    }, [performer]);

    const setTabKey = useCallback(
        (next: string | null) => {
            const key = (next || defaultTabKey) as TabKey;
            if (key === tabKey) return;
            if (VALID_TABS.indexOf(key) < 0) return;
            history.replace("/performers/" + performer.id + "/" + key);
        },
        [defaultTabKey, tabKey, history, performer.id]
    );

    useEffect(() => {
        if (!tabKey) setTabKey(defaultTabKey);
    }, [setTabKey, defaultTabKey, tabKey]);

    /* THE DEFAULT TAB IS THE ONE MOUNTED FIRST, not the one the URL gets
       a moment later. With `activeKey={tabKey}` the first render (URL
       `/performers/1`, no tab yet) let Bootstrap's Tabs fall back to its
       first child, so the scenes list mounted, started Stash's read of its
       "interface" browser store, and was swapped for the galleries list a
       commit later. Stash's `useLocalForage` tells only the component that
       started a read when it ends; one that mounts while it is in flight
       copies `loading: true` and keeps it, and `FilteredGalleryList`
       renders null while loading. So home -> a performer with no scenes
       showed an empty galleries tab until the next visit. The studio and
       group pages already pick the tab this way. */
    const activeKey: TabKey = tabKey || defaultTabKey;

    /* The three tab keybinds Stash binds. `e` and `f` belong to the
       page and are bound there. */
    usePageKeybinds({
        c: () => setTabKey("scenes"),
        g: () => setTabKey("galleries"),
        m: () => setTabKey("groups"),
    });

    const Tabs = bootstrap && bootstrap.Tabs;
    const Tab = bootstrap && bootstrap.Tab;

    const panels: Array<{
        key: TabKey;
        component: string;
        messageID: string;
        count: number;
    }> = [
        { key: "scenes", component: "PerformerScenesPanel", messageID: "scenes", count: performer.scene_count || 0 },
        { key: "galleries", component: "PerformerGalleriesPanel", messageID: "galleries", count: performer.gallery_count || 0 },
        { key: "images", component: "PerformerImagesPanel", messageID: "images", count: performer.image_count || 0 },
        { key: "groups", component: "PerformerGroupsPanel", messageID: "groups", count: performer.group_count || 0 },
        { key: "appearswith", component: "PerformerAppearsWithPanel", messageID: "appears_with", count: performer.performer_count || 0 },
    ];

    if (!Tabs || !Tab) return null;

    return (
        <div className="refract-pr-tabs detail-body">
          <div className="performer-body">
            <div className="performer-tabs">
            <Tabs
                id="performer-tabs"
                mountOnEnter
                unmountOnExit
                activeKey={activeKey}
                onSelect={setTabKey}
            >
                {panels.map((p) => {
                    const Panel = stashComponent<{
                        active: boolean;
                        performer: PerformerData;
                    }>(p.component);
                    return (
                        <Tab
                            key={p.key}
                            eventKey={p.key}
                            title={
                                TabTitleCounter ? (
                                    <TabTitleCounter
                                        messageID={p.messageID}
                                        count={p.count}
                                        abbreviateCounter={abbreviateCounter}
                                    />
                                ) : (
                                    p.messageID
                                )
                            }
                        >
                            {Panel ? (
                                <Panel active={activeKey === p.key} performer={performer} />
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
