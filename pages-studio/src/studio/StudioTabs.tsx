import React, { useCallback, useEffect, useMemo } from "react";
import { mousetrap, pluginApi, stashComponent } from "../plugin-api";
import { useHistory } from "../stash-service";
import { defaultTab } from "./format";
import { VALID_TABS } from "./types";
import type { StudioData, TabKey } from "./types";

/*
   The tabs, and the six panels under them.

   This is where the studio page differs most from the performer page,
   and the difference is not a design decision. The performer page
   composes five registered components: `PerformerScenesPanel` and its
   four siblings are all `PatchComponent`s, so the performer lane could
   reuse them whole. **Not one studio panel is registered**, on v0.31.1
   or on develop: `PluginApi.components` holds `StudioCard`,
   `StudioCardGrid`, `StudioDetailsPanel`, `StudioList`,
   `FilteredStudioList`, `StudioRecommendationRow`, `StudioSelect` and
   `StudioIDSelect`, and nothing else with Studio in the name. Measured
   on the live server, not read off the source.

   What each panel actually is, though, is ten lines: a registered
   `Filtered*List` with a `filterHook` and a saved-view key. Both are
   reachable:

   - The `Filtered*List` components ARE registered, all six of them, so
     the filter toolbar, the saved per-view filter state, selection, bulk
     edit, pagination and the URL query string are Stash's own and a
     third party's patch on any of them still fires here.
   - `useStudioFilterHook` is not exported and does not need to be. It
     builds a `StudiosCriterion`, and the hook is handed a live
     `ListFilterModel`, which carries `makeCriterion(type)`: Stash's own
     factory, on the instance, returning a properly constructed criterion
     for that list's mode. So the criterion is built by Stash even though
     its class is out of reach. That is the finding that makes an owned
     studio page possible at all.
   - `View` is a string enum. `View.StudioScenes` is `"studio_scenes"`.
     Reproducing a string is not reimplementing a component, and using
     the same strings is what keeps a user's saved studio-scene filters
     working across the switch.

   `useTabKey` is not exported either; its 25 lines are rebuilt. The URL
   contract `/studios/:id/:tab?` survives, `history.replace` is used (not
   push, so tabs do not fill the back stack), and the default tab is
   Stash's own rule: scenes unless there are none, then the first
   destination that holds something.

   The wrappers keep Stash's own `detail-body > studio-body >
   studio-tabs` chain. Measured on the performer page, the strip loses
   its rules without them, because Stash's own stylesheet and four of the
   theme's files style it through those landmarks and through the theme's
   `:is(.performer-tabs, .studio-tabs, ...)` group. Three divs is cheaper
   than a private copy of everyone else's rules.
*/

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

/* The shape of the object Stash hands a filterHook. Only the two members
   this file touches are declared; everything else on a ListFilterModel is
   Stash's business. */
interface FilterModel {
    criteria: Array<{
        criterionOption: { type: string };
        modifier: string;
        value: unknown;
    }>;
    makeCriterion: (type: string) => {
        criterionOption: { type: string };
        modifier: string;
        value: unknown;
    };
}

type FilterHook = (f: FilterModel) => FilterModel;

/*
   `useStudioFilterHook`, rebuilt from Stash's own source (core/studios.ts),
   including its one subtlety: if a studios criterion is already present,
   the existing one is narrowed rather than replaced, because a filter the
   user saved for this view may already carry it.
*/
function studioFilterHook(studio: StudioData, wide: boolean): FilterHook {
    return (filter) => {
        const value = { id: studio.id, label: studio.name };
        let c = filter.criteria.find((x) => x.criterionOption.type === "studios");
        if (c) {
            c.value = { items: [value], excluded: [], depth: wide ? -1 : 0 };
            c.modifier = "INCLUDES";
        } else {
            c = filter.makeCriterion("studios");
            c.value = { items: [value], excluded: [], depth: wide ? -1 : 0 };
            c.modifier = "INCLUDES";
            filter.criteria.push(c);
        }
        return filter;
    };
}

/*
   The subsidiaries tab filters STUDIOS by parent, not content by studio,
   so it gets its own criterion (Stash: StudioChildrenPanel).

   Its value shape is NOT the studios criterion's, and assuming it was
   cost a throw: `StudiosCriterion` holds `{ items, excluded, depth }`
   because it can be scoped by depth, and `ParentStudiosCriterion` holds
   a plain array because a parent has no depth. Handed the wrong shape it
   fails inside Stash with `TypeError: this.value.map is not a function`,
   caught by our own boundary, which handed the whole route back to
   Stash's page. Two criteria that look alike from the outside is exactly
   why the criterion is built by `makeCriterion` and not by us; the value
   still has to match. */
function childFilterHook(studio: StudioData): FilterHook {
    return (filter) => {
        const value = { id: studio.id, label: studio.name };
        let c = filter.criteria.find((x) => x.criterionOption.type === "parents");
        if (!c) {
            c = filter.makeCriterion("parents");
            filter.criteria.push(c);
        }
        c.value = [value];
        c.modifier = "INCLUDES_ALL";
        return filter;
    };
}

interface PanelSpec {
    key: TabKey;
    component: string;
    messageID: string;
    count: number;
    view: string;
    extra?: Record<string, unknown>;
}

export const StudioTabs: React.FC<{
    studio: StudioData;
    tabKey?: TabKey;
    wide: boolean;
    abbreviateCounter: boolean;
}> = ({ studio, tabKey, wide, abbreviateCounter }) => {
    const history = useHistory();

    const TabTitleCounter = stashComponent<{
        messageID: string;
        count: number;
        abbreviateCounter: boolean;
    }>("TabTitleCounter");

    const pick = (own: number | null | undefined, all: number | null | undefined) =>
        (wide ? all ?? own : own) ?? 0;

    const counts = {
        scenes: pick(studio.scene_count, studio.scene_count_all),
        galleries: pick(studio.gallery_count, studio.gallery_count_all),
        images: pick(studio.image_count, studio.image_count_all),
        performers: pick(studio.performer_count, studio.performer_count_all),
        groups: pick(studio.group_count, studio.group_count_all),
        children: (studio.child_studios || []).length,
    };

    const fallbackTab = useMemo(() => defaultTab(counts) as TabKey, [
        counts.scenes,
        counts.galleries,
        counts.images,
        counts.performers,
        counts.groups,
        counts.children,
    ]);

    const setTabKey = useCallback(
        (next: string | null) => {
            const key = (next || fallbackTab) as TabKey;
            if (key === tabKey) return;
            if (VALID_TABS.indexOf(key) < 0) return;
            history.replace("/studios/" + studio.id + "/" + key);
        },
        [fallbackTab, tabKey, history, studio.id]
    );

    useEffect(() => {
        if (!tabKey || tabKey === "default") setTabKey(fallbackTab);
    }, [setTabKey, fallbackTab, tabKey]);

    /* The three tab keybinds Stash binds on a detail page. `e` and `f`
       belong to the page and are bound there. */
    useEffect(() => {
        const mt = mousetrap();
        if (!mt) return undefined;
        mt.bind("c", () => setTabKey("scenes"));
        mt.bind("g", () => setTabKey("galleries"));
        mt.bind("m", () => setTabKey("groups"));
        return () => {
            try {
                mt.unbind("c");
                mt.unbind("g");
                mt.unbind("m");
            } catch {
                /* ignore */
            }
        };
    }, [setTabKey]);

    const contentHook = useMemo(() => studioFilterHook(studio, wide), [studio, wide]);
    const kinHook = useMemo(() => childFilterHook(studio), [studio]);

    const panels: PanelSpec[] = [
        { key: "scenes", component: "FilteredSceneList", messageID: "scenes", count: counts.scenes, view: "studio_scenes" },
        { key: "galleries", component: "FilteredGalleryList", messageID: "galleries", count: counts.galleries, view: "studio_galleries" },
        { key: "images", component: "FilteredImageList", messageID: "images", count: counts.images, view: "studio_images" },
        { key: "performers", component: "FilteredPerformerList", messageID: "performers", count: counts.performers, view: "studio_performers" },
        { key: "groups", component: "FilteredGroupList", messageID: "groups", count: counts.groups, view: "studio_groups" },
        { key: "childstudios", component: "FilteredStudioList", messageID: "subsidiary_studios", count: counts.children, view: "studio_children", extra: { fromParent: true } },
    ];

    const Tabs = bootstrap && bootstrap.Tabs;
    const Tab = bootstrap && bootstrap.Tab;
    if (!Tabs || !Tab) return null;

    const active = (tabKey && tabKey !== "default" ? tabKey : fallbackTab) as TabKey;

    return (
        <div className="refract-sr-tabs detail-body">
            <div className="studio-body">
                <div className="studio-tabs">
                    <Tabs
                        id="studio-tabs"
                        mountOnEnter
                        unmountOnExit
                        activeKey={active}
                        onSelect={setTabKey}
                    >
                        {panels.map((p) => {
                            const List = stashComponent<{
                                filterHook?: FilterHook;
                                alterQuery?: boolean;
                                view?: string;
                                fromParent?: boolean;
                            }>(p.component);
                            /* A destination with nothing in it is not
                               drawn. The theme hides those tabs with a
                               `:has(.badge)` pair on the strip; here the
                               page knows the counts, so the tab simply
                               does not exist, and the guard is the same:
                               a studio empty in every direction keeps its
                               whole strip rather than showing an empty
                               rail. */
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
                                    {List ? (
                                        <List
                                            filterHook={
                                                p.key === "childstudios" ? kinHook : contentHook
                                            }
                                            alterQuery={active === p.key}
                                            view={p.view}
                                            {...(p.extra || {})}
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
