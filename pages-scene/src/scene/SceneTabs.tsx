import React from "react";
import { pluginApi, stashComponent } from "../plugin-api";
import { useLoadablePanel } from "../loadable";
import { DetailsPanel } from "./DetailsPanel";
import {
    TAB_DETAILS,
    TAB_EDIT,
    TAB_FILE_INFO,
    TAB_FILTER,
    TAB_GALLERIES,
    TAB_GROUP,
    TAB_HISTORY,
    TAB_MARKERS,
    TAB_QUEUE,
} from "./types";
import type { SceneData, SceneMarker, ScenePageProps } from "./types";

/*
   The tab strip, and the eight panels under it.

   This is where the scene page differs most from the performer page, and
   the route map states it as the lane's central fact: on the performer
   page every panel is a registered component, and here exactly one is.
   `SceneFileInfoPanel` is a `PatchComponent`; the details, queue,
   markers, group, galleries, video-filter and history panels are plain
   function components with no patch point and no registry entry.

   They are still reachable, through the other door Stash publishes:
   `PluginApi.loadableComponents` carries the lazy import of each one by
   name, and the default export of each module is the panel. So every one
   of them renders here as Stash's own component, unchanged, with its own
   state, its own queries and its own behaviour. Nothing is reimplemented
   and nothing is delegated away.

   Two exceptions, both deliberate:

   - **Details** is Refract's. It is the panel the theme has redesigned,
     and the only one whose content the theme was rewriting in the DOM.
   - **Edit** is Stash's whole page. `SceneEditPanel` is neither
     registered nor loadable, and `activeTabKey` lives in `useState`
     inside Stash's component, so an override can neither render the form
     nor ask Stash to open it. Clicking Edit hands the page back and
     fires the key Stash binds to that tab, which is the same door the
     owned performer page uses.

   The strip renders `ScenePage.Tabs` and `ScenePage.TabContent`, which
   are container patch points: `PatchContainerComponent` registers them
   like any other component, so they are in `PluginApi.components` and a
   plugin's `before` on either still adds its tab and its pane here.
*/

interface BootstrapTabs {
    Container?: React.ComponentType<{
        activeKey?: string;
        onSelect?: (k: string | null) => void;
        children?: React.ReactNode;
    }>;
    Content?: React.ComponentType<{ children?: React.ReactNode }>;
    Pane?: React.ComponentType<{
        eventKey: string;
        className?: string;
        mountOnEnter?: boolean;
        unmountOnExit?: boolean;
        children?: React.ReactNode;
    }>;
}

interface BootstrapNav {
    (props: {
        variant?: string;
        className?: string;
        children?: React.ReactNode;
    }): React.ReactElement | null;
    Item?: React.ComponentType<{ children?: React.ReactNode }>;
    Link?: React.ComponentType<{
        eventKey: string;
        onClick?: () => void;
        children?: React.ReactNode;
    }>;
}

const bootstrap = (() => {
    const api = pluginApi();
    return (api && api.libraries && api.libraries.Bootstrap) as
        | { Tab?: BootstrapTabs; Nav?: BootstrapNav }
        | undefined;
})();

export interface SceneTabsProps extends ScenePageProps {
    activeTabKey: string;
    setActiveTabKey: (k: string) => void;
    onEdit: () => void;
    onClickMarker: (marker: SceneMarker) => void;
    onLoopMarker: (marker: SceneMarker) => void;
}

export const SceneTabs: React.FC<SceneTabsProps> = (props) => {
    const {
        scene,
        activeTabKey,
        setActiveTabKey,
        onEdit,
        onClickMarker,
        onLoopMarker,
        queueScenes,
        queueStart,
        queueHasMoreScenes,
        continuePlaylist,
        setContinuePlaylist,
        onQueueSceneClicked,
        onQueueNext,
        onQueuePrevious,
        onQueueRandom,
        onQueueMoreScenes,
        onQueueLessScenes,
    } = props;

    const Tab = bootstrap && bootstrap.Tab;
    const Nav = bootstrap && bootstrap.Nav;

    const TabsContainer = stashComponent<
        ScenePageProps & { children?: React.ReactNode }
    >("ScenePage.Tabs");
    const TabContentContainer = stashComponent<
        ScenePageProps & { children?: React.ReactNode }
    >("ScenePage.TabContent");

    const QueueViewer = useLoadablePanel<{
        scenes: unknown[];
        currentID?: string;
        continue: boolean;
        setContinue: (v: boolean) => void;
        onSceneClicked: (id: string) => void;
        onNext: () => void;
        onPrevious: () => void;
        onRandom: () => void;
        start: number;
        hasMoreScenes: boolean;
        onLessScenes: () => void;
        onMoreScenes: () => void;
    }>("QueueViewer");

    const MarkersPanel = useLoadablePanel<{
        sceneId: string;
        onClickMarker: (m: SceneMarker) => void;
        onLoopMarker: (m: SceneMarker) => void;
        isVisible: boolean;
    }>("SceneMarkersPanel");

    const GroupPanel = useLoadablePanel<{ scene: SceneData }>("SceneGroupPanel");
    const GalleriesPanel = useLoadablePanel<{ galleries: unknown[] }>(
        "SceneGalleriesPanel"
    );
    const GalleryViewerPanel = useLoadablePanel<{ galleryId: string }>("GalleryViewer");
    const VideoFilterPanel = useLoadablePanel<{ scene: SceneData }>(
        "SceneVideoFilterPanel"
    );
    const HistoryPanel = useLoadablePanel<{ scene: SceneData }>("SceneHistoryPanel");

    const FileInfoPanel = stashComponent<{ scene: SceneData }>("SceneFileInfoPanel");

    if (!Tab || !Tab.Container || !Tab.Content || !Tab.Pane || !Nav || !Nav.Item || !Nav.Link) {
        return null;
    }

    const NavItem = Nav.Item;
    const NavLink = Nav.Link;
    const TabPane = Tab.Pane;

    const hasQueue = queueScenes.length > 0;
    const hasGroups = scene.groups.length > 0;
    const hasGalleries = scene.galleries.length >= 1;
    const fileCount = scene.files ? scene.files.length : 0;

    /* Edit does not select a tab: it hands the page back. Everything
       else selects. */
    const select = (k: string | null) => {
        if (!k) return;
        if (k === TAB_EDIT) {
            onEdit();
            return;
        }
        setActiveTabKey(k);
    };

    const tabs = (
        <>
            <NavItem>
                <NavLink eventKey={TAB_DETAILS}>Details</NavLink>
            </NavItem>
            {hasQueue ? (
                <NavItem>
                    <NavLink eventKey={TAB_QUEUE}>Queue</NavLink>
                </NavItem>
            ) : null}
            <NavItem>
                <NavLink eventKey={TAB_MARKERS}>Markers</NavLink>
            </NavItem>
            {hasGroups ? (
                <NavItem>
                    <NavLink eventKey={TAB_GROUP}>
                        {scene.groups.length === 1 ? "Group" : "Groups"}
                    </NavLink>
                </NavItem>
            ) : null}
            {hasGalleries ? (
                <NavItem>
                    <NavLink eventKey={TAB_GALLERIES}>
                        {scene.galleries.length === 1 ? "Gallery" : "Galleries"}
                    </NavLink>
                </NavItem>
            ) : null}
            <NavItem>
                <NavLink eventKey={TAB_FILTER}>Filters</NavLink>
            </NavItem>
            <NavItem>
                <NavLink eventKey={TAB_FILE_INFO}>
                    File Info
                    <CountBadge count={fileCount} />
                </NavLink>
            </NavItem>
            <NavItem>
                <NavLink eventKey={TAB_HISTORY}>History</NavLink>
            </NavItem>
            <NavItem>
                <NavLink eventKey={TAB_EDIT} onClick={onEdit}>
                    Edit
                </NavLink>
            </NavItem>
        </>
    );

    const panes = (
        <>
            <TabPane eventKey={TAB_DETAILS}>
                <DetailsPanel scene={scene} onEdit={onEdit} />
            </TabPane>
            {hasQueue && QueueViewer ? (
                <TabPane eventKey={TAB_QUEUE}>
                    <QueueViewer
                        scenes={queueScenes}
                        currentID={scene.id}
                        continue={continuePlaylist}
                        setContinue={setContinuePlaylist}
                        onSceneClicked={onQueueSceneClicked}
                        onNext={onQueueNext}
                        onPrevious={onQueuePrevious}
                        onRandom={onQueueRandom}
                        start={queueStart}
                        hasMoreScenes={queueHasMoreScenes}
                        onLessScenes={onQueueLessScenes}
                        onMoreScenes={onQueueMoreScenes}
                    />
                </TabPane>
            ) : null}
            {MarkersPanel ? (
                <TabPane eventKey={TAB_MARKERS}>
                    <MarkersPanel
                        sceneId={scene.id}
                        onClickMarker={onClickMarker}
                        onLoopMarker={onLoopMarker}
                        isVisible={activeTabKey === TAB_MARKERS}
                    />
                </TabPane>
            ) : null}
            {hasGroups && GroupPanel ? (
                <TabPane eventKey={TAB_GROUP}>
                    <GroupPanel scene={scene} />
                </TabPane>
            ) : null}
            {hasGalleries && GalleriesPanel ? (
                <TabPane eventKey={TAB_GALLERIES}>
                    <GalleriesPanel galleries={scene.galleries} />
                    {scene.galleries.length === 1 && GalleryViewerPanel ? (
                        <GalleryViewerPanel galleryId={scene.galleries[0].id} />
                    ) : null}
                </TabPane>
            ) : null}
            {VideoFilterPanel ? (
                <TabPane eventKey={TAB_FILTER}>
                    <VideoFilterPanel scene={scene} />
                </TabPane>
            ) : null}
            {FileInfoPanel ? (
                <TabPane className="file-info-panel" eventKey={TAB_FILE_INFO}>
                    <FileInfoPanel scene={scene} />
                </TabPane>
            ) : null}
            {HistoryPanel ? (
                <TabPane eventKey={TAB_HISTORY}>
                    <HistoryPanel scene={scene} />
                </TabPane>
            ) : null}
        </>
    );

    return (
        <Tab.Container activeKey={activeTabKey} onSelect={select}>
            <div>
                <Nav variant="tabs" className="mr-auto">
                    {TabsContainer ? (
                        <TabsContainer {...(props as ScenePageProps)}>{tabs}</TabsContainer>
                    ) : (
                        tabs
                    )}
                </Nav>
            </div>
            <Tab.Content>
                {TabContentContainer ? (
                    <TabContentContainer {...(props as ScenePageProps)}>
                        {panes}
                    </TabContentContainer>
                ) : (
                    panes
                )}
            </Tab.Content>
        </Tab.Container>
    );
};

/* Stash's Counter with hideZero and hideOne, which is what the File Info
   tab passes. Bootstrap's Badge markup, rebuilt: the component is not
   registered, and the theme styles the badge through these classes. */
const CountBadge: React.FC<{ count: number }> = ({ count }) => {
    if (count === 0 || count === 1) return null;
    return (
        <span
            className="badge badge-pill badge-secondary left-spacing"
            data-value={count}
        >
            {count}
        </span>
    );
};
