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
   vocabulary as the tabs beside it. */
export function abbreviate(n: number | null | undefined, on: boolean): string {
    const v = n || 0;
    if (!on || v < 1000) return num(v);
    const units = ["k", "M", "B"];
    let value = v;
    let unit = -1;
    while (value >= 1000 && unit < units.length - 1) {
        value /= 1000;
        unit += 1;
    }
    const rounded = value >= 100 ? Math.round(value) : Math.round(value * 10) / 10;
    return String(rounded) + units[unit];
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
