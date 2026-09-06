import { useEffect, useState } from "react";
import { pluginApi } from "../plugin-api";
import type { StudioData } from "./types";

/*
   The one query this page issues, and the one thing the props do not
   carry.

   `StudioDataFragment` gives every count twice (depth 0 and depth -1),
   so the scope control needs nothing from the server. It gives
   `child_studios { id name image_path }` and no counts, so a grid of
   subsidiaries RANKED BY WHAT EACH HOLDS does. Ranking is the whole
   point of the grid: alphabetically, Brazzers opens on "Baby Got Boobs";
   by scenes it opens on "Brazzers Exxtra", which is 58% of the network
   in one cell.

   One request per studio, cached for the session, skipped entirely when
   the studio has no children. Failure is an empty state, never a throw:
   the grid falls back to the names it already has from the props, in the
   order Stash gave them, with no counts.
*/

const CACHE: Record<string, Record<string, number>> = {};

interface ApolloLike {
    gql?: (literals: TemplateStringsArray, ...rest: unknown[]) => unknown;
    useQuery?: (
        doc: unknown,
        opts: { variables: Record<string, unknown>; skip?: boolean }
    ) => {
        data?: { findStudio?: { child_studios?: Array<{ id: string; scene_count?: number }> } };
    };
}

const apollo = (() => {
    const api = pluginApi();
    return (api && api.libraries && api.libraries.Apollo) as ApolloLike | undefined;
})();

const QUERY = `
  query RefractStudioChildCounts($id: ID!) {
    findStudio(id: $id) {
      id
      child_studios { id scene_count }
    }
  }
`;

/* Built once. gql parses and caches by document, and rebuilding it every
   render would defeat Apollo's own cache key. */
const document_ = (() => {
    try {
        if (!apollo || !apollo.gql) return null;
        return apollo.gql([QUERY] as unknown as TemplateStringsArray);
    } catch {
        return null;
    }
})();

const useApolloQuery = apollo && apollo.useQuery;

export interface Kin {
    id: string;
    name: string;
    count: number | null;
}

export function useRankedChildren(studio: StudioData): Kin[] {
    const children = studio.child_studios || [];
    const [, force] = useState(0);

    const want = children.length > 0 && !!document_ && !!useApolloQuery;
    const cached = CACHE[studio.id];

    /* The hook is always called; `skip` is what makes the request
       conditional. Calling it conditionally would change hook order the
       moment the cache filled. */
    const result = useApolloQuery
        ? useApolloQuery(document_, { variables: { id: studio.id }, skip: !want || !!cached })
        : undefined;

    const rows = result && result.data && result.data.findStudio &&
        result.data.findStudio.child_studios;

    useEffect(() => {
        if (!rows || CACHE[studio.id]) return;
        const map: Record<string, number> = {};
        rows.forEach((r) => {
            map[r.id] = r.scene_count || 0;
        });
        CACHE[studio.id] = map;
        force((n) => n + 1);
    }, [rows, studio.id]);

    const counts = cached || (rows
        ? rows.reduce((acc: Record<string, number>, r) => {
              acc[r.id] = r.scene_count || 0;
              return acc;
          }, {})
        : null);

    const kin: Kin[] = children.map((c) => ({
        id: c.id,
        name: c.name || "Untitled",
        count: counts ? counts[c.id] ?? 0 : null,
    }));

    /* Ranked only once the counts are in. Sorting a list of nulls would
       reorder the grid under the reader the moment they arrive, so until
       then it keeps Stash's order and simply has no numbers. */
    if (counts) {
        kin.sort((a, b) => (b.count || 0) - (a.count || 0));
    }
    return kin;
}
