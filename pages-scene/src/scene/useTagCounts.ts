import { useMemo } from "react";
import { pluginApi, warnOnce } from "../plugin-api";

/*
   How many scenes each of this scene's tags appears on.

   The panel orders tags rarest first, because a tag that fits 40,000
   scenes says nothing about this one and a tag that fits nine says a
   great deal. `SlimTagData`, which is what the scene fragment carries,
   has no `scene_count`, so this is the one query the owned panel adds:
   the same aliased `findTag` read refract.js already issues today, so
   the page makes no more round trips than it did.

   It is guarded three ways. It is skipped entirely when the scene has no
   tags. Its result is optional: with no counts the order falls back to
   the order Stash gave, which is stable and alphabetical-ish, and the
   fold still folds. And the document is memoised on the id list, so a
   re-render does not rebuild it and Apollo answers from cache.
*/

interface ApolloLibrary {
    gql?: (literals: TemplateStringsArray | string[], ...args: unknown[]) => unknown;
    useQuery?: (
        doc: unknown,
        opts?: { skip?: boolean; fetchPolicy?: string }
    ) => { data?: unknown; loading?: boolean };
}

const apollo = (() => {
    const api = pluginApi();
    return (api && api.libraries && api.libraries.Apollo) as ApolloLibrary | undefined;
})();

export type TagCounts = Record<string, number>;

const EMPTY: TagCounts = {};

export function useTagCounts(ids: readonly string[]): TagCounts {
    const key = ids.join(",");

    const doc = useMemo(() => {
        if (!apollo || !apollo.gql || !ids.length) return undefined;
        /* Aliased so one request answers for every tag. The alias has to
           start with a letter, hence the prefix; ids are numeric strings
           from Stash, so nothing else needs escaping. */
        const body = ids
            .map((id) => "t" + id + ": findTag(id: " + JSON.stringify(id) + ") { scene_count }")
            .join("\n");
        try {
            return apollo.gql(["query RefractSceneTagCounts {\n" + body + "\n}"] as unknown as
                TemplateStringsArray);
        } catch (e) {
            warnOnce("could not build the tag count query", e);
            return undefined;
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key]);

    const useQuery = apollo && apollo.useQuery;
    /* The hook is always called, with `skip` doing the conditional work.
       A hook called only when there are tags is a hook order that changes
       with the data. */
    const result = useQuery
        ? useQuery(doc || FALLBACK_DOC, { skip: !doc, fetchPolicy: "cache-first" })
        : undefined;

    return useMemo(() => {
        const data = result && (result.data as Record<string, { scene_count?: number } | null>);
        if (!data) return EMPTY;
        const out: TagCounts = {};
        for (const id of ids) {
            const row = data["t" + id];
            if (row && typeof row.scene_count === "number") out[id] = row.scene_count;
        }
        return out;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [result && result.data, key]);
}

/* A valid document for the skipped case: Apollo still parses whatever it
   is handed even when it will not send it. */
const FALLBACK_DOC = (() => {
    if (!apollo || !apollo.gql) return undefined;
    try {
        return apollo.gql(["query RefractSceneTagCountsNone { version { version } }"] as
            unknown as TemplateStringsArray);
    } catch {
        return undefined;
    }
})();
