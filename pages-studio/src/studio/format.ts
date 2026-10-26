/*
   Value formatting for the studio page.

   Every function answers "is there anything to show" as well as "what
   does it say", because the read-out grid draws only the fields a studio
   actually has. Measured on this library: 1 of 2,401 studios carries a
   rating and 1 carries details, so a fixed table of labelled blanks is
   what a studio page mostly IS if nobody decides otherwise (DESIGN_SYSTEM
   6.22 rule 1).
*/

export function num(n: number | null | undefined): string {
    const v = n || 0;
    try {
        return v.toLocaleString();
    } catch {
        return String(v);
    }
}

/* Stash's own abbreviation, reproduced because `TabTitleCounter` takes
   the raw count and the flag, and the scope control needs the same
   vocabulary as the tabs beside it.

   Reproduced from `TextUtils.abbreviateCounter` and `Shared/Counter`
   rather than from memory, because the first version of this function
   was written and never called, and both of its two mistakes only
   showed the moment it was: it printed a lower-case `k` where Stash
   prints `K`, and it rounded to a whole number above 100 where Stash
   keeps one decimal place at every magnitude (123,456 reads `123.5K`
   there and read `123K` here). A helper nobody calls cannot be wrong
   yet, which is the argument for wiring one up rather than leaving it
   as a note. */
const COUNT_UNITS = ["", "K", "M", "B"];

export function abbreviate(n: number | null | undefined, on: boolean): string {
    const v = n || 0;
    if (!on) return num(v);
    let count = v;
    let unit = 0;
    let digits = 0;
    while (count >= 1000 && unit + 1 < COUNT_UNITS.length) {
        count /= 1000;
        unit += 1;
        digits = 1;
    }
    try {
        return (
            count.toLocaleString(undefined, { maximumFractionDigits: digits }) +
            COUNT_UNITS[unit]
        );
    } catch {
        return String(Math.round(count)) + COUNT_UNITS[unit];
    }
}

export function plain(v?: string | null): string | null {
    const s = (v || "").trim();
    return s ? s : null;
}

/* An endpoint is a graphql URL; what a reader wants beside a Stash ID is
   which box it came from. */
export function endpointHost(endpoint: string): string {
    try {
        return new URL(endpoint).hostname.replace(/^www\./, "");
    } catch {
        return endpoint;
    }
}

export function endpointBase(endpoint: string): string {
    return endpoint.replace(/\/graphql\/?$/, "");
}

/* The tab a bare /studios/:id resolves to. Stash's own order, and its
   own rule: scenes unless there are none, then the first destination
   that holds something, and the subsidiaries last because a network with
   nothing else is still worth opening. */
export function defaultTab(counts: {
    scenes: number;
    galleries: number;
    images: number;
    performers: number;
    groups: number;
    children: number;
}): string {
    if (counts.scenes) return "scenes";
    if (counts.galleries) return "galleries";
    if (counts.images) return "images";
    if (counts.performers) return "performers";
    if (counts.groups) return "groups";
    if (counts.children) return "childstudios";
    return "scenes";
}

/*
   The tier ladder (DESIGN_SYSTEM section 4), on the 0-10 scale the cards
   use. Below 5.0 there is no tier, on purpose. The same rungs as the
   performer and scene pages, so a Gold studio is the same Gold.
*/
export type Tier = "perfect" | "legendary" | "diamond" | "gold" | "silver" | "bronze";

export function tierFor(rating100?: number | null): Tier | undefined {
    if (rating100 === null || rating100 === undefined) return undefined;
    const v = rating100 / 10;
    if (v >= 10) return "perfect";
    if (v >= 9.5) return "legendary";
    if (v >= 8.5) return "diamond";
    if (v >= 7.5) return "gold";
    if (v >= 6.5) return "silver";
    if (v >= 5) return "bronze";
    return undefined;
}

/* The score in whichever system the user chose, so the chip never
   disagrees with the stars it opens. */
export function ratingDisplay(rating100: number, starsMode: boolean): string {
    const v = starsMode ? rating100 / 20 : rating100 / 10;
    return Math.round(v * 10) % 10 === 0 ? String(Math.round(v)) : v.toFixed(1);
}
