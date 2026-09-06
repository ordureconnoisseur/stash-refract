import { useEffect, useState } from "react";
import { pluginApi } from "../plugin-api";

/*
   Where this performer stands in the library.

   Two sources, in order of how much they know:

   1. The Ascension plugin's rank badge, which is a real ranking rather
      than an ordering by score. It is read from the badge's own text,
      as the patched band already does, because the JSON behind it is
      undocumented. Ascension injects on a timer, so this looks for a
      short while and then stops: a bounded retry, never a standing
      observer.
   2. Failing that, position by rating: how many performers are rated
      above this one, out of how many are rated at all. One query, both
      counts, issued only when the performer has a rating.

   Neither is fetched when the performer has no rating and no badge, and
   the row then simply has no ranking cell.
*/

export interface Rank {
    position: number;
    of: number | null;
    source: "ascension" | "rating";
}

const BADGE_SELECTOR = "#hon-battle-rank-badge, .hon-battle-rank-badge";
/* The badge's TITLE, not its text. Its rendered text begins with the
   Ascended score ("8.92 | 988.92 of 492 ..."), so a plain digit match on
   it reads the score's first digit as the rank and answers 8 for a
   performer ranked 98. The title is the one place the plugin states the
   figure unambiguously, and it carries the field size with it. */
const BADGE_TITLE = /battle\s+rank\s+#\s*(\d+)\s*of\s*([\d,]+)/i;

function readBadge(): Rank | null {
    let el: Element | null = null;
    try {
        el = document.querySelector(BADGE_SELECTOR);
    } catch {
        return null;
    }
    if (!el) return null;
    const m = BADGE_TITLE.exec(el.getAttribute("title") || "");
    if (m) {
        const position = parseInt(m[1], 10);
        const of = parseInt(m[2].replace(/,/g, ""), 10);
        if (position) return { position, of: of || null, source: "ascension" };
    }
    /* No title, or a shape this does not know: the rank element itself
       holds the bare number. */
    const rankEl = el.querySelector(".hon-rank-text");
    const bare = parseInt((rankEl ? rankEl.textContent || "" : "").trim(), 10);
    if (bare) return { position: bare, of: null, source: "ascension" };
    return null;
}

const RANK_QUERY = `
  query RefractPerformerRank($v: Int!) {
    above: findPerformers(
      filter: { per_page: 0 }
      performer_filter: { rating100: { value: $v, modifier: GREATER_THAN } }
    ) { count }
    rated: findPerformers(
      filter: { per_page: 0 }
      performer_filter: { rating100: { value: 0, modifier: GREATER_THAN } }
    ) { count }
  }
`;

interface ApolloLike {
    gql?: (literals: TemplateStringsArray, ...rest: unknown[]) => unknown;
    useQuery?: (
        doc: unknown,
        opts: { variables: Record<string, unknown>; skip?: boolean }
    ) => { data?: { above?: { count: number }; rated?: { count: number } } };
}

const apollo = (() => {
    const api = pluginApi();
    return (api && api.libraries && api.libraries.Apollo) as ApolloLike | undefined;
})();

/* Built once. gql parses and caches by document, and rebuilding it every
   render would defeat Apollo's own cache key. */
const rankDocument = (() => {
    try {
        if (!apollo || !apollo.gql) return null;
        return apollo.gql([RANK_QUERY] as unknown as TemplateStringsArray);
    } catch {
        return null;
    }
})();

const useApolloQuery = apollo && apollo.useQuery;

export function useRank(rating100: number | null | undefined): Rank | null {
    const [badge, setBadge] = useState<Rank | null>(null);

    useEffect(() => {
        setBadge(readBadge());
        /* Ascension paints on a 300ms timer of its own; look for two
           seconds and then leave the page alone. */
        let tries = 0;
        const t = window.setInterval(() => {
            tries += 1;
            const found = readBadge();
            if (found || tries > 8) {
                window.clearInterval(t);
                if (found) setBadge(found);
            }
        }, 250);
        return () => window.clearInterval(t);
    }, [rating100]);

    const wantQuery = !badge && !!rating100 && !!rankDocument && !!useApolloQuery;
    /* The hook itself is always called; `skip` is what makes the request
       conditional. Calling it conditionally would change hook order the
       moment the badge arrives. */
    const result = useApolloQuery
        ? useApolloQuery(rankDocument, {
              variables: { v: rating100 || 0 },
              skip: !wantQuery,
          })
        : undefined;

    if (badge) return badge;
    const above = result && result.data && result.data.above;
    const rated = result && result.data && result.data.rated;
    if (!above || !rated) return null;
    return { position: above.count + 1, of: rated.count, source: "rating" };
}
