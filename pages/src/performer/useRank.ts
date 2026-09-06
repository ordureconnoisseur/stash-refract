import { useEffect, useState } from "react";
import { pluginApi } from "../plugin-api";

/*
   Where this performer stands in the library.

   Two sources, in order of how much they know:

   1. The Ascension plugin's rank badge, which is a real ranking rather
      than an ordering by score. Its own rendered text is read first and
      believed: the badge says "Unranked" for a performer it has never
      matched, and it says so while still carrying a title claiming a
      position one past the end of the field. Ascension injects on a
      timer, so this looks for a short while and then stops: a bounded
      retry, never a standing observer.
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
/* The rank element inside the badge is what the plugin PUTS ON SCREEN, and
   it is the first thing read here. Ascension writes "Unranked" into it for
   a performer it has never matched, while still writing a title that reads
   "Battle Rank #493 of 492 performers (Ascended Score: 0.00)". A parse that
   starts at the title therefore prints "RANKING 493 of 492" on 769 of this
   library's 1,261 performers, which is a number the page does not have
   (P8, and 6.22 rule 2: absent is a state and says so). */
const RANK_TEXT_SELECTOR = ".hon-rank-text";
/* The title, read only once the visible text has said there is a rank. Its
   rendered text begins with the Ascended score ("8.92 | 988.92 of 492"), so
   a plain digit match on the whole badge reads the score's first digit as
   the rank and answers 8 for a performer ranked 98. The title is the one
   place the plugin states the figure unambiguously, and it carries the
   field size with it. */
const BADGE_TITLE = /battle\s+rank\s+#\s*(\d+)\s*of\s*([\d,]+)/i;

/* A whole number and nothing else. "Unranked", "-", "" and "98 of 492" are
   all rejected: this is the badge's own statement of the position, and
   anything that is not just a position is not one. */
function wholeNumber(text: string): number | null {
    const t = text.trim();
    if (!/^\d{1,9}$/.test(t)) return null;
    const n = parseInt(t, 10);
    return n > 0 ? n : null;
}

function readBadge(): Rank | null {
    let el: Element | null = null;
    try {
        el = document.querySelector(BADGE_SELECTOR);
    } catch {
        return null;
    }
    if (!el) return null;

    /* Read the text first. When the badge carries a rank element, that
       element is the answer: a number is a rank and anything else is the
       plugin saying it has none. */
    const rankEl = el.querySelector(RANK_TEXT_SELECTOR);
    const shown = rankEl ? wholeNumber(rankEl.textContent || "") : null;
    if (rankEl && shown === null) return null;

    const m = BADGE_TITLE.exec(el.getAttribute("title") || "");
    if (m) {
        const position = parseInt(m[1], 10);
        const of = parseInt(m[2].replace(/,/g, ""), 10);
        /* A position past the end of the field is not a position. It is
           what Ascension writes for everyone it has not ranked, and it is
           the second tell the old parse ignored. */
        if (position > 0 && (!of || position <= of)) {
            /* The two sources must agree. They differ only when the badge
               has been repainted since the title was written, and a figure
               nobody can corroborate is not one to print. */
            if (shown !== null && shown !== position) return null;
            return { position, of: of || null, source: "ascension" };
        }
        return null;
    }

    /* No title, or a shape this does not know: the rank element itself
       holds the bare number. */
    if (shown !== null) return { position: shown, of: null, source: "ascension" };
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
           seconds and then leave the page alone. The badge ARRIVING is
           what stops the retry, not the badge carrying a rank: a badge
           that says Unranked is an answer, and retrying past it would
           spend two seconds asking a question that has been answered. */
        let tries = 0;
        const t = window.setInterval(() => {
            tries += 1;
            const present = !!document.querySelector(BADGE_SELECTOR);
            if (present || tries > 8) {
                window.clearInterval(t);
                if (present) setBadge(readBadge());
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
