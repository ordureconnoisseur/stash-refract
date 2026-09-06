/*
   Value formatting for the group record.

   Every function answers "is there anything to show" as well as "what
   does it say", because the record draws only the fields a group
   actually has: a tile reading "Director -" is a cell of nothing
   pretending to be information (DESIGN_SYSTEM 6.22).
*/

/* Stash stores a group's running time in seconds and prints it with
   TextUtils.secondsToTimestamp, which gives 2:29:00. That is a clock
   reading, and this figure is a DURATION, so the standing row says
   "2 h 29" and the tooltip keeps the exact timestamp. Hours are dropped
   entirely under an hour, because "0 h 47" is a clock pretending to be a
   length. */
export function runningTime(seconds?: number | null): { short: string; exact: string } | null {
    const s = Math.round(Number(seconds) || 0);
    if (!s || s < 0) return null;
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    const two = (n: number) => (n < 10 ? "0" + n : String(n));
    const exact = h ? h + ":" + two(m) + ":" + two(sec) : two(m) + ":" + two(sec);
    const short = h ? h + " h " + two(m) : m + " min";
    return { short, exact };
}

/* Stash renders a group's date through formatFuzzyDate, which honours a
   partial date: "2021" and "2021-10" are both legal stored values and
   both mean something. Splitting on the parts present says the same
   thing without a locale table, and a full date reads as "8 October
   2021" rather than the stored digits. */
const MONTHS = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
];

export function releaseDate(date?: string | null): { short: string; full: string } | null {
    const raw = (date || "").trim();
    if (!raw) return null;
    const parts = raw.split("-");
    const y = parseInt(parts[0], 10);
    if (!y || y < 1000) return { short: raw, full: raw };
    const mo = parts.length > 1 ? parseInt(parts[1], 10) : 0;
    const d = parts.length > 2 ? parseInt(parts[2], 10) : 0;
    if (!mo) return { short: String(y), full: String(y) };
    const month = MONTHS[mo - 1] || String(mo);
    if (!d) return { short: month.slice(0, 3) + " " + y, full: month + " " + y };
    return { short: d + " " + month.slice(0, 3) + " " + y, full: d + " " + month + " " + y };
}

export function plain(v?: string | null): string | null {
    const s = (v || "").trim();
    return s ? s : null;
}

export function counted(n?: number | null): number {
    const v = Number(n);
    return Number.isFinite(v) && v > 0 ? v : 0;
}

export function num(n: number): string {
    try {
        return n.toLocaleString();
    } catch {
        return String(n);
    }
}

/* A group image Stash could not find resolves to its own placeholder and
   says so in the query string. The theme already refuses to draw that
   plate on studio and tag pages (18_entity_pages, DESIGN_SYSTEM 6.22
   rule 1: a repeated placeholder destroys the information an empty slot
   carries), and the same answer applies here. */
export function realImage(path?: string | null): string | null {
    const p = (path || "").trim();
    if (!p) return null;
    if (p.indexOf("default=true") !== -1) return null;
    return p;
}
