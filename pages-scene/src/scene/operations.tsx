import React, { useCallback, useMemo, useState } from "react";
import { stashComponent, warnOnce } from "../plugin-api";
import { useLoadablePanel } from "../loadable";
import {
    metadataScan,
    useSceneGenerateScreenshot,
    useSceneIncrementO,
    useSceneIncrementPlayCount,
    useSceneUpdate,
    useStashConfiguration,
    useToast,
} from "../stash-service";
import { scenePath } from "./format";
import type { ScenePageProps } from "./types";

/*
   Everything the panel can DO, in one hook, so the control strip, the
   operations menu and the keybinds all fire the same function rather
   than three copies of it.

   Every write goes through Stash's own StashService hooks. That is not
   tidiness: the hooks carry Apollo cache updates, so the counters and
   the rating re-render from the props Stash hands us. A raw XHR write
   returns 200 and leaves the number on screen unchanged.
*/

export interface SceneOps {
    setRating: (v: number | null) => void;
    incrementO: () => void;
    incrementPlay: () => void;
    toggleOrganized: () => void;
    organizedLoading: boolean;
    rescan: () => void;
    generateScreenshot: (at?: number) => void;
    openGenerate: () => void;
    openMerge: () => void;
    openDelete: () => void;
    openDraft: () => void;
    hasStashBoxes: boolean;
    hasFiles: boolean;
    /* Dialog state, read by SceneDialogs below. */
    generateOpen: boolean;
    mergeOpen: boolean;
    deleteOpen: boolean;
    draftOpen: boolean;
    closeGenerate: () => void;
    closeMerge: (mergedID?: string) => void;
    closeDelete: (deleted: boolean) => void;
    closeDraft: () => void;
}

export function useSceneOperations(props: ScenePageProps): SceneOps {
    const { scene, onDelete } = props;
    const Toast = useToast();
    const { stashBoxes } = useStashConfiguration();

    const [updateScene] = useSceneUpdate();
    const [incrementOMutation] = useSceneIncrementO(scene.id);
    const [incrementPlayMutation] = useSceneIncrementPlayCount();
    const [generateScreenshotMutation] = useSceneGenerateScreenshot();

    const [organizedLoading, setOrganizedLoading] = useState(false);
    const [generateOpen, setGenerateOpen] = useState(false);
    const [mergeOpen, setMergeOpen] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [draftOpen, setDraftOpen] = useState(false);

    const setRating = useCallback(
        (v: number | null) => {
            updateScene({
                variables: { input: { id: scene.id, rating100: v } },
            }).catch((e) => Toast.error(e));
        },
        [updateScene, scene.id, Toast]
    );

    const incrementO = useCallback(() => {
        incrementOMutation().catch((e: unknown) => Toast.error(e));
    }, [incrementOMutation, Toast]);

    const incrementPlay = useCallback(() => {
        incrementPlayMutation({ variables: { id: scene.id } }).catch((e: unknown) =>
            Toast.error(e)
        );
    }, [incrementPlayMutation, scene.id, Toast]);

    const toggleOrganized = useCallback(() => {
        setOrganizedLoading(true);
        updateScene({ variables: { input: { id: scene.id, organized: !scene.organized } } })
            .catch((e) => Toast.error(e))
            .then(() => setOrganizedLoading(false));
    }, [updateScene, scene.id, scene.organized, Toast]);

    const rescan = useCallback(() => {
        metadataScan({ paths: [scenePath(scene)], rescan: true })
            .then(() => Toast.success("Rescanning scene"))
            .catch((e) => Toast.error(e));
    }, [scene, Toast]);

    /*
       Screenshot generation, at the playhead or at the default frame.
       On v0.31.1 these are two items in the operations menu; on develop
       Stash moved them into the edit panel and started monitoring the
       job. The running server is v0.31.1, so the menu keeps them, and
       the toast is the same fire-and-forget one that Stash shows there.
    */
    const generateScreenshot = useCallback(
        (at?: number) => {
            generateScreenshotMutation({ variables: { id: scene.id, at } })
                .then(() => Toast.success("Generating screenshot"))
                .catch((e) => Toast.error(e));
        },
        [generateScreenshotMutation, scene.id, Toast]
    );

    const closeMerge = useCallback(
        (mergedID?: string) => {
            setMergeOpen(false);
            if (mergedID !== undefined && mergedID !== scene.id) {
                /* The merge destination defaults to this scene, but the
                   user can change it, in which case the page has to
                   follow the survivor. */
                try {
                    window.location.assign("/scenes/" + mergedID);
                } catch {
                    /* ignore */
                }
            }
        },
        [scene.id]
    );

    const closeDelete = useCallback(
        (deleted: boolean) => {
            setDeleteOpen(false);
            if (deleted) onDelete();
        },
        [onDelete]
    );

    return useMemo(
        () => ({
            setRating,
            incrementO,
            incrementPlay,
            toggleOrganized,
            organizedLoading,
            rescan,
            generateScreenshot,
            openGenerate: () => setGenerateOpen(true),
            openMerge: () => setMergeOpen(true),
            openDelete: () => setDeleteOpen(true),
            openDraft: () => setDraftOpen(true),
            hasStashBoxes: stashBoxes.length > 0,
            hasFiles: !!(scene.files && scene.files.length),
            generateOpen,
            mergeOpen,
            deleteOpen,
            draftOpen,
            closeGenerate: () => setGenerateOpen(false),
            closeMerge,
            closeDelete,
            closeDraft: () => setDraftOpen(false),
        }),
        [
            setRating,
            incrementO,
            incrementPlay,
            toggleOrganized,
            organizedLoading,
            rescan,
            generateScreenshot,
            stashBoxes.length,
            scene.files,
            generateOpen,
            mergeOpen,
            deleteOpen,
            draftOpen,
            closeMerge,
            closeDelete,
        ]
    );
}

/*
   The four dialogs the operations menu opens.

   `SceneMergeModal` is a registered component. The other three
   (`DeleteScenesDialog`, `GenerateDialog`, `SubmitStashBoxDraft`) are
   published as lazy imports on `PluginApi.loadableComponents`, which is
   how Stash's own page reaches them too. None is reimplemented: a merge
   dialog changed by 39 lines between two Stash tags, and owning one is
   owning every bug in it forever (P4).

   Each is mounted only while open, so a panel that nobody has opened a
   menu on pays for none of them.
*/
export const SceneDialogs: React.FC<{
    ops: SceneOps;
    scene: ScenePageProps["scene"];
    title: string;
}> = ({ ops, scene, title }) => {
    const { stashBoxes } = useStashConfiguration();

    const MergeModal = stashComponent<{
        show: boolean;
        onClose: (mergedID?: string) => void;
        scenes: Array<{ id: string; title: string }>;
    }>("SceneMergeModal");

    const DeleteDialog = useLoadablePanel<{
        selected: unknown[];
        onClose: (confirmed: boolean) => void;
    }>("DeleteScenesDialog");

    const GenerateDialogComp = useLoadablePanel<{
        selectedIds?: string[];
        onClose: () => void;
        type: "scene" | "image" | "gallery";
    }>("GenerateDialog");

    const SubmitDraft = useLoadablePanel<{
        type: "scene" | "performer";
        entity: unknown;
        boxes: Array<{ name: string; endpoint: string }>;
        show: boolean;
        onHide: () => void;
    }>("SubmitStashBoxDraft");

    return (
        <>
            {ops.generateOpen && GenerateDialogComp ? (
                <GenerateDialogComp
                    selectedIds={[scene.id]}
                    onClose={ops.closeGenerate}
                    type="scene"
                />
            ) : null}
            {MergeModal ? (
                <MergeModal
                    show={ops.mergeOpen}
                    onClose={ops.closeMerge}
                    scenes={[{ id: scene.id, title }]}
                />
            ) : null}
            {ops.deleteOpen && DeleteDialog ? (
                <DeleteDialog selected={[scene]} onClose={ops.closeDelete} />
            ) : null}
            {SubmitDraft ? (
                <SubmitDraft
                    type="scene"
                    boxes={stashBoxes}
                    entity={scene}
                    show={ops.draftOpen}
                    onHide={ops.closeDraft}
                />
            ) : null}
        </>
    );
};

export function reportOperationFailure(what: string, e: unknown): void {
    warnOnce("scene operation failed: " + what, e);
}
