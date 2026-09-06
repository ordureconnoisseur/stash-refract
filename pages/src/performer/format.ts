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

/* Imperial height and weight are deliberately absent. Stash renders
   both and the theme hides them (`08_misc_mid.css`: `.height-imperial
   { display: none }`), because a second unit in a 187px tile is a
   second reading of the same fact. Same decision here, made once
   rather than drawn and then hidden.
*/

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
