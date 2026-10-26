/*
   Value formatting for the read-out grid.

   Every function answers "is there anything to show" as well as "what
   does it say", because the grid draws only the fields a performer
   actually has: a tile reading "Eye colour -" is a cell of nothing
   pretending to be information.
*/

export function ageFrom(birthdate?: string | null, deathDate?: string | null): number | null {
    if (!birthdate) return null;
    const b = String(birthdate).split("-");
    if (b.length < 3) return null;
    const end = deathDate ? new Date(deathDate) : new Date();
    if (isNaN(end.getTime())) return null;
    let age = end.getFullYear() - parseInt(b[0], 10);
    const m = end.getMonth() + 1 - parseInt(b[1], 10);
    if (m < 0 || (m === 0 && end.getDate() < parseInt(b[2], 10))) age -= 1;
    return age > 0 && age < 130 ? age : null;
}

/*
   Height drops its imperial half and weight keeps its own, and the
   difference is the theme's, not this page's.

   Stash renders both units for both fields, a metric span beside an
   imperial one. The theme hides the height's (`08_misc_mid.css`:
   `#performer-page .refract-ph .detail-group .height-imperial
   { display: none }`) and `css/` carries no rule of any kind for
   `.weight-imperial`, so the theme's own performer page reads
   `167 cm` and `52 kg (115 lb)`. Measured on 257 at 1600 dark: the
   imperial span holds `115 lb`, Stash's own `::before " ("` and
   `::after ")"` sit around it, and it paints at opacity 0.65, which
   is a muted parenthetical rather than a second value.

   The tiles now say the same thing. Height drops the second unit and
   weight carries it as a muted tail, which is the shape the age tile
   already gives the birthdate. The note that stood here claimed one
   rule covered both fields, so the tile dropped a fact the theme's
   page shows and switching the page on quietly removed it
   (`docs/briefs/review4-performer/REVIEW.md` N3).

   The conversion is Stash's own, constant and rounding included
   (`ui/v2.5/src/utils/units.ts`), so the two pages can never disagree
   by a pound.
*/
export function weightImperial(kg?: number | null): string | null {
    if (!kg) return null;
    const lbs = Math.round(kg * 2.20462262185);
    return lbs > 0 ? lbs + " lb" : null;
}

/* Intl.DisplayNames turns "JP" into "Japan" without the theme shipping a
   country table. Absent on very old engines, in which case the code is
   still a truthful answer. */
let regionNames: { of: (code: string) => string | undefined } | null | undefined;

export function countryName(code?: string | null): string | null {
    if (!code) return null;
    if (regionNames === undefined) {
        try {
            const DN = (Intl as unknown as {
                DisplayNames?: new (
                    l: string[],
                    o: { type: string }
                ) => { of: (code: string) => string | undefined };
            }).DisplayNames;
            regionNames = DN ? new DN(["en"], { type: "region" }) : null;
        } catch {
            regionNames = null;
        }
    }
    if (!regionNames) return code;
    try {
        return regionNames.of(code.toUpperCase()) || code;
    } catch {
        return code;
    }
}

export function careerRange(start?: number | null, end?: number | null): string | null {
    if (!start && !end) return null;
    if (start && end) return start === end ? String(start) : start + " to " + end;
    if (start) return start + " to now";
    return "until " + end;
}

/* Stash stores the value as a string that is sometimes "Yes"/"No" and
   sometimes free text; show what is there rather than interpreting it. */
export function plain(v?: string | null): string | null {
    const s = (v || "").trim();
    return s ? s : null;
}

/*
   The performer's own portrait, or nothing.

   Stash always answers `image_path`, and for a performer with no picture
   it answers its own shared silhouette with `default=true` on the query
   string. Treating that as a photograph is what put the same grey smear
   behind the band on all 234 performers here who have none, blurred to
   52px: a repeated placeholder where an empty slot carried information
   (DESIGN_SYSTEM 6.22 rule 1). The band draws its designed ground
   instead when this returns null.
*/
export function portraitPath(imagePath?: string | null): string | null {
    const p = (imagePath || "").trim();
    if (!p) return null;
    if (/[?&]default=true(&|$)/i.test(p)) return null;
    return p;
}

/*
   The tier ladder (DESIGN_SYSTEM section 4), on the 0-10 scale the cards
   use. Below 5.0 there is no tier, on purpose. The same rungs as the
   owned scene page's `tierFor`, so a Gold performer and a Gold scene are
   the same Gold.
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
   disagrees with the stars it opens. The tier is always computed on the
   0-10 scale. */
export function ratingDisplay(rating100: number, starsMode: boolean): string {
    const v = starsMode ? rating100 / 20 : rating100 / 10;
    return Math.round(v * 10) % 10 === 0 ? String(Math.round(v)) : v.toFixed(1);
}
