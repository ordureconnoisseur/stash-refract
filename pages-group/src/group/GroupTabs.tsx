import React, { useCallback, useEffect, useMemo } from "react";
import { pluginApi, stashComponent } from "../plugin-api";
import { useHistory, useStashUiConfig } from "../stash-service";
import { counted } from "./format";
import type { GroupData, TabKey } from "./types";

/*
   The tabs, and the three panels under them.

   One of the three is a registered component and two are not, and that
   asymmetry is the single biggest difference between this page and the
   owned performer page. On this Stash the registry holds
   `GroupSubGroupsPanel` (its file wraps it in `PatchComponent`) but NOT
   `GroupScenesPanel` or `GroupPerformersPanel`, which are plain function
   components in their own files. Verified live, after force-loading
   every loadable chunk.

   So Sub-groups is Stash's panel, unchanged, which keeps its Add
   sub-groups and Remove operations and its drag reordering for free.
   Scenes and Performers are Stash's `FilteredSceneList` and
   `FilteredPerformerList` (both registered) with the panel's own
   twenty-line filter hook rebuilt here. Everything the lists own is
   still theirs: the toolbar, the saved per-view filter state, selection,
   bulk edit, pagination and the URL query string.

   The filter hook is rebuilt WITHOUT importing Stash's criterion class,
   which is not exported. `ListFilterModel.makeCriterion` is public on
   the model the hook is handed, so the criterion is built by Stash's own
   factory from Stash's own registry of options: no private class, no
   hand-rolled object that has to keep matching a shape we cannot see.

   `fromGroupId` is what puts the scene NUMBER on each card. Stash reads
   it back out of `scene.groups` and renders "Scene #1"; drop the prop
   and an ordered release becomes an unordered pile, which on this page
   is the one fact the ordering carries.
*/

const VALID_TABS: readonly TabKey[] = ["default", "scenes", "performers", "subgroups"];

interface Criterion {
    modifier: string;
    value: { items: Array<{ id: string; label: string }>; excluded: unknown[]; depth: number };
    criterionOption: { type: string };
}

interface ListFilterModelLike {
    criteria: Criterion[];
    makeCriterion: (type: string) => Criterion;
}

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

/* Stash's own enum rather than the literal, so a rename is a missing
   value we can see rather than a filter that silently matches nothing. */
const INCLUDES = (() => {
    const api = pluginApi();
    const gql = api && (api.GQL as { CriterionModifier?: Record<string, string> } | undefined);
    return (gql && gql.CriterionModifier && gql.CriterionModifier.Includes) || "INCLUDES";
})();

function useGroupFilterHook(group: GroupData) {
    return useMemo(() => {
        return (filter: ListFilterModelLike) => {
            const value = { id: group.id, label: group.name };
            let criterion = filter.criteria.find(
                (c) => c.criterionOption && c.criterionOption.type === "groups"
            );
            if (!criterion) {
                criterion = filter.makeCriterion("groups");
                filter.criteria.push(criterion);
            }
            criterion.value = { items: [value], excluded: [], depth: 0 };
            criterion.modifier = INCLUDES;
            return filter;
        };
    }, [group.id, group.name]);
}

export const GroupTabs: React.FC<{
    group: GroupData;
    tabKey?: TabKey;
    baseUrl?: string;
}> = ({ group, tabKey, baseUrl }) => {
    const base = baseUrl || "/groups/" + group.id;
    const history = useHistory();
    const { abbreviateCounters } = useStashUiConfig();
    const filterHook = useGroupFilterHook(group);

    const TabTitleCounter = stashComponent<{
        messageID: string;
        count: number;
        abbreviateCounter: boolean;
    }>("TabTitleCounter");

    const sceneCount = counted(group.scene_count);
    const performerCount = counted(group.performer_count);
    const subGroupCount = counted(group.sub_group_count);

    /* Stash's own order: scenes unless there are none, then the first
       tab that holds something. */
    const defaultTabKey = useMemo<TabKey>(() => {
        if (sceneCount === 0) {
            if (performerCount !== 0) return "performers";
            if (subGroupCount !== 0) return "subgroups";
        }
        return "scenes";
    }, [sceneCount, performerCount, subGroupCount]);

    const setTabKey = useCallback(
        (next: string | null) => {
            const key = (next || defaultTabKey) as TabKey;
            if (key === tabKey) return;
            if (VALID_TABS.indexOf(key) < 0) return;
            /* replace, not push: tabs do not fill the back stack, which
               is what Stash's own useTabKey does. */
            history.replace(base + "/" + key);
        },
        [defaultTabKey, tabKey, history, base]
    );

    useEffect(() => {
        if (!tabKey || tabKey === "default") setTabKey(defaultTabKey);
    }, [setTabKey, defaultTabKey, tabKey]);

    const activeKey = tabKey && tabKey !== "default" ? tabKey : defaultTabKey;

    const Tabs = bootstrap && bootstrap.Tabs;
    const Tab = bootstrap && bootstrap.Tab;

    const FilteredSceneList = stashComponent<{
        filterHook?: (f: ListFilterModelLike) => ListFilterModelLike;
        defaultSort?: string;
        view?: string;
        alterQuery?: boolean;
        fromGroupId?: string;
    }>("FilteredSceneList");

    const FilteredPerformerList = stashComponent<{
        filterHook?: (f: ListFilterModelLike) => ListFilterModelLike;
        view?: string;
        alterQuery?: boolean;
    }>("FilteredPerformerList");

    const SubGroupsPanel = stashComponent<{ active: boolean; group: GroupData }>(
        "GroupSubGroupsPanel"
    );

    if (!Tabs || !Tab) return null;

    /*
       The three wrapper divs are Stash's own `detail-body > group-body >
       group-tabs` chain, kept for the reason the performer lane measured:
       Stash's stylesheet and four of the theme's files style the strip
       through those landmarks and through the theme's
       `:is(.performer-tabs, .studio-tabs, .group-tabs, ...)` group, so
       without them the strip loses its rule and its alignment. Three
       nodes is cheaper than a private copy of everyone else's rules that
       would then have to be kept in step.
    */
    return (
        <div className="refract-gr-tabs detail-body">
            <div className="group-body">
                <div className="group-tabs">
                    <Tabs
                        id="group-tabs"
                        mountOnEnter
                        unmountOnExit
                        activeKey={activeKey}
                        onSelect={setTabKey}
                    >
                        <Tab
                            eventKey="scenes"
                            title={
                                TabTitleCounter ? (
                                    <TabTitleCounter
                                        messageID="scenes"
                                        count={sceneCount}
                                        abbreviateCounter={abbreviateCounters}
                                    />
                                ) : (
                                    "Scenes"
                                )
                            }
                        >
                            {FilteredSceneList ? (
                                <FilteredSceneList
                                    filterHook={filterHook}
                                    defaultSort="group_scene_number"
                                    alterQuery={activeKey === "scenes"}
                                    view="group_scenes"
                                    fromGroupId={group.id}
                                />
                            ) : null}
                        </Tab>
                        <Tab
                            eventKey="performers"
                            title={
                                TabTitleCounter ? (
                                    <TabTitleCounter
                                        messageID="performers"
                                        count={performerCount}
                                        abbreviateCounter={abbreviateCounters}
                                    />
                                ) : (
                                    "Performers"
                                )
                            }
                        >
                            {FilteredPerformerList ? (
                                <FilteredPerformerList
                                    filterHook={filterHook}
                                    alterQuery={activeKey === "performers"}
                                    view="group_performers"
                                />
                            ) : null}
                        </Tab>
                        <Tab
                            eventKey="subgroups"
                            title={
                                TabTitleCounter ? (
                                    <TabTitleCounter
                                        messageID="sub_groups"
                                        count={subGroupCount}
                                        abbreviateCounter={abbreviateCounters}
                                    />
                                ) : (
                                    "Sub-groups"
                                )
                            }
                        >
                            {SubGroupsPanel ? (
                                <SubGroupsPanel active={activeKey === "subgroups"} group={group} />
                            ) : null}
                        </Tab>
                    </Tabs>
                </div>
            </div>
        </div>
    );
};
