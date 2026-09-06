/*
   Stash's `useTagFilterHook`, rebuilt.

   The seven tag panels are the one part of this page that cannot be
   composed out of the component registry: `TagScenesPanel` and its six
   siblings are not `PatchComponent`s on any Stash, released or
   development (verified by scanning both trees; the five Performer
   panels are, which is why the performer page could reuse them). What
   IS registered, on both, is the list each panel wraps:
   `FilteredSceneList`, `FilteredImageList`, `FilteredGalleryList`,
   `FilteredGroupList`, `FilteredSceneMarkerList`,
   `FilteredPerformerList` and `FilteredStudioList`. So the page renders
   those directly and rebuilds the twenty lines of filter hook between
   them, which keeps the filter toolbar, the saved per-view filter state,
   selection, bulk edit, pagination and the URL query string as Stash's.

   The one thing that looked like a blocker: the hook has to push a
   `TagsCriterion`, and neither that class nor its option object is
   exported. `ListFilterModel` has a public `makeCriterion(type)` that
   builds one from the mode's own criterion options, and the model
   instance is what the hook is handed, so the criterion is built by the
   filter itself rather than by us. Its default modifier is already
   INCLUDES_ALL, which is what Stash sets by hand.

   The depth is the whole point of the hook: 0 for this tag, -1 for this
   tag and everything under it. That is the same switch the scope control
   in the header operates.
*/

interface CriterionLike {
    criterionOption: { type: string };
    modifier: string;
    value: {
        items: Array<{ id: string; label: string }>;
        excluded: Array<{ id: string; label: string }>;
        depth: number;
    };
}

export interface FilterLike {
    criteria: CriterionLike[];
    makeCriterion?: (type: string) => CriterionLike;
}

const INCLUDES_ALL = "INCLUDES_ALL";
const INCLUDES = "INCLUDES";

export function makeTagFilterHook(
    tag: { id: string; name: string },
    wide: boolean | undefined,
    /* The markers panel differs from the other six in Stash's own
       source: it overwrites the criterion when it finds one carrying a
       modifier it does not recognise, where the shared hook narrows the
       modifier instead. Reproduced rather than tidied, because a saved
       filter behaving differently here than on Stash's page is a
       difference a user would find and could not explain. */
    variant?: "markers"
) {
    return (filter: FilterLike): FilterLike => {
        const tagValue = { id: tag.id, label: tag.name };
        const existing = filter.criteria.find(
            (c) => c && c.criterionOption && c.criterionOption.type === "tags"
        );
        const usable =
            !!existing &&
            (existing.modifier === INCLUDES_ALL || existing.modifier === INCLUDES);

        /* Both of Stash's hooks agree here: a tags criterion that is
           already gathering tags gains this one and is narrowed to
           INCLUDES_ALL. */
        if (existing && usable) {
            if (!existing.value.items.find((p) => p.id === tag.id)) {
                existing.value.items.push(tagValue);
            }
            existing.modifier = INCLUDES_ALL;
            return filter;
        }

        /* They part company on a criterion of some other modifier. The
           shared hook overwrites its items in place; the markers panel
           builds a fresh criterion and pushes it. Kept apart rather than
           tidied into one, because a saved filter that behaves
           differently here than on Stash's page is a difference a user
           would find and could not explain. */
        if (existing && variant !== "markers") {
            existing.value.items = [tagValue];
            existing.modifier = INCLUDES_ALL;
            return filter;
        }

        if (typeof filter.makeCriterion !== "function") return filter;
        const made = filter.makeCriterion("tags");
        if (!made) return filter;
        made.value = {
            items: [tagValue],
            excluded: [],
            depth: wide ? -1 : 0,
        };
        /* makeCriterion already resolves the option's default modifier,
           which for tags IS INCLUDES_ALL. Stated anyway on the path the
           shared hook states it, so the two read the same. */
        if (variant !== "markers") made.modifier = INCLUDES_ALL;
        filter.criteria.push(made);
        return filter;
    };
}
