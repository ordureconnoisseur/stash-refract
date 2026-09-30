import React from "react";
import { CIRCUMCISED, GENDERS, countryName, enumLabel } from "./model";
import type { Draft, FieldKey, Source } from "./model";
import { fuzzyDate, useStashLocale } from "./format";

/*
   The back of the card: the record as words, beside the card it will
   become. Only what the record carries is drawn (6.22 rule 1: a slot that
   prints "None" is a repeated placeholder, and it hides the facts that are
   there among the ones that are not). Anything missing is one click away:
   every line is a door into the form at its field, with focus in it, and
   "Correct something" under the back opens the form at the top.

   Labels are sentence case above their value, the label pattern of the
   form itself; the uppercase eyebrow is kept for what it is for (6.13),
   the form's group headings. Long free text gets a budget from the layout,
   not from the content (6.4): a list of tattoos shows its first two
   entries and says how many more there are.
*/

interface Line {
    key: string;
    label: string;
    value: React.ReactNode;
    field: FieldKey;
    wide?: boolean;
    title?: string;
}

function join(parts: string[], sep = ", "): string {
    return parts.filter(Boolean).join(sep);
}

/* "Back of each thigh, Bow; Inside left forearm, Face; ..." is a list: the
   label counts it ("8 tattoos") and the value is clamped to two lines, so
   twelve tattoos cost one line of the back rather than twelve, and the
   count says how much the clamp is holding back. The whole text is the
   line's title, and the line opens the form at the field. */
function marks(key: string, text: string, word: string, field: "tattoos" | "piercings"): Line {
    const n = text
        .split(/\s*;\s*/)
        .map((s) => s.trim())
        .filter(Boolean).length;
    const label = n > 1 ? n + " " + word : word.charAt(0).toUpperCase() + word.slice(1);
    return { key, label, value: <span className="roc-back-clamp">{text}</span>, field, title: text };
}

/* Stash's fake_tits is free text; StashDB sends "Natural" or "Augmented".
   In a sentence it is an adjective on the measurements, lower case. */
function breasts(v: string): string {
    return v.trim().toLowerCase();
}

export function readoutLines(d: Draft, boxName: (endpoint: string) => string, unmatched: string[], locale?: string): Line[] {
    const lines: Line[] = [];
    const height = d.height_cm ? d.height_cm + " cm" : "";
    const weight = d.weight ? d.weight + " kg" : "";
    /* Dates read as words in Stash's own rules (format.ts); the drawer keeps ISO. */
    const date = (v: string) => fuzzyDate(v, locale);
    const career =
        d.career_start || d.career_end
            ? (d.career_start ? date(d.career_start) : "Unknown") + " to " + (d.career_end ? date(d.career_end) : "present")
            : "";

    if (d.alias_list.length) {
        lines.push({ key: "aliases", label: "Also known as", value: d.alias_list.join(", "), field: "alias_list", wide: true });
    }
    if (d.disambiguation) {
        lines.push({ key: "dis", label: "Disambiguation", value: d.disambiguation, field: "disambiguation" });
    }
    if (d.birthdate) lines.push({ key: "born", label: "Born", value: date(d.birthdate), field: "birthdate" });
    if (d.death_date) lines.push({ key: "died", label: "Died", value: date(d.death_date), field: "death_date" });
    if (d.gender || d.country) {
        lines.push({
            key: "gc",
            label: d.gender && d.country ? "Gender and country" : d.gender ? "Gender" : "Country",
            value: join([d.gender ? enumLabel(d.gender, GENDERS) : "", countryName(d.country)]),
            field: d.gender ? "gender" : "country",
        });
    }
    if (d.ethnicity) lines.push({ key: "eth", label: "Ethnicity", value: d.ethnicity, field: "ethnicity" });
    if (height || weight) {
        lines.push({
            key: "hw",
            label: height && weight ? "Height and weight" : height ? "Height" : "Weight",
            value: join([height, weight]),
            field: height ? "height_cm" : "weight",
        });
    }
    if (d.hair_color || d.eye_color) {
        lines.push({
            key: "he",
            label: d.hair_color && d.eye_color ? "Hair and eyes" : d.hair_color ? "Hair" : "Eyes",
            value: join([d.hair_color, d.eye_color]),
            field: d.hair_color ? "hair_color" : "eye_color",
        });
    }
    if (d.measurements) {
        lines.push({
            key: "meas",
            label: "Measurements",
            value: join([d.measurements, d.fake_tits ? breasts(d.fake_tits) : ""]),
            field: "measurements",
        });
    } else if (d.fake_tits) {
        lines.push({ key: "ft", label: "Breasts", value: d.fake_tits, field: "fake_tits" });
    }
    if (d.penis_length || d.circumcised) {
        lines.push({
            key: "pl",
            label: "Penis",
            value: join([d.penis_length ? d.penis_length + " cm" : "", d.circumcised ? enumLabel(d.circumcised, CIRCUMCISED).toLowerCase() : ""]),
            field: d.penis_length ? "penis_length" : "circumcised",
        });
    }
    if (career) lines.push({ key: "career", label: "Career", value: career, field: "career_start" });
    if (d.tattoos) lines.push(marks("tat", d.tattoos, "tattoos", "tattoos"));
    if (d.piercings) lines.push(marks("pie", d.piercings, "piercings", "piercings"));

    const urls = d.urls.filter(Boolean);
    if (urls.length || d.stash_ids.length) {
        lines.push({
            key: "links",
            label: "Links",
            field: urls.length ? "urls" : "stash_ids",
            wide: true,
            value: (
                <span className="roc-chips is-static">
                    {d.stash_ids.map((s) => (
                        <span className="roc-chip is-id" key={s.endpoint + s.stash_id}>
                            {boxName(s.endpoint)}
                        </span>
                    ))}
                    {urls.slice(0, 3).map((u) => (
                        <span className="roc-chip" key={u}>
                            {u.replace(/^https?:\/\/(www\.)?/, "").split("/")[0]}
                        </span>
                    ))}
                    {urls.length > 3 ? <span className="roc-chip is-more">{urls.length - 3} more</span> : null}
                </span>
            ),
        });
    }
    if (d.tags.length || unmatched.length) {
        lines.push({
            key: "tags",
            label: "Tags",
            field: "tags",
            wide: true,
            value: (
                <>
                    <span className="roc-chips is-static">
                        {d.tags.map((t) => (
                            <span className="roc-chip" key={t.id}>
                                {t.name}
                            </span>
                        ))}
                        {unmatched.map((n) => (
                            <span className="roc-chip is-add" key={"u" + n}>
                                {n}
                            </span>
                        ))}
                    </span>
                    {unmatched.length ? (
                        <span className="roc-back-note">
                            {unmatched.length === 1 ? "The dashed tag is" : "The " + unmatched.length + " dashed tags are"} not in your
                            library and {unmatched.length === 1 ? "is" : "are"} left out unless you add {unmatched.length === 1 ? "it" : "them"}.
                        </span>
                    ) : null}
                </>
            ),
        });
    }
    if (d.details) {
        lines.push({
            key: "details",
            label: "Details",
            field: "details",
            wide: true,
            title: d.details,
            value: <span className="roc-back-clamp is-three">{d.details}</span>,
        });
    }
    const customCount = Object.keys(d.custom_fields).length;
    if (customCount) {
        lines.push({
            key: "custom",
            label: "Custom fields",
            field: "custom_fields",
            value: customCount === 1 ? "1 field" : customCount + " fields",
        });
    }
    if (d.ignore_auto_tag) {
        lines.push({ key: "iat", label: "Auto tag", value: "Ignored", field: "ignore_auto_tag" });
    }
    return lines;
}

export const Readouts: React.FC<{
    draft: Draft;
    boxes: Source[];
    unmatched: string[];
    open: (field: FieldKey, opener: HTMLElement | null) => void;
}> = ({ draft, boxes, unmatched, open }) => {
    const boxName = (ep: string) => {
        const b = boxes.find((x) => x.kind === "box" && x.endpoint === ep);
        return b ? b.name : ep.replace(/^https?:\/\//, "").replace(/\/graphql$/, "");
    };
    const locale = useStashLocale();
    const lines = readoutLines(draft, boxName, unmatched, locale);
    if (!lines.length) {
        return (
            <p className="roc-back-empty">
                Nothing but a name yet. Correct something to add the rest; the card follows as you type.
            </p>
        );
    }
    /* Narrow lines pair up two to a row; a narrow line left alone before a
       wide one takes the whole row rather than leaving a hole beside it. */
    const placed = lines.map((l, i) => {
        if (l.wide) return { l, span: true };
        let before = 0;
        for (let j = i - 1; j >= 0 && !lines[j].wide; j--) before++;
        const next = lines[i + 1];
        const alone = before % 2 === 0 && (!next || next.wide);
        return { l, span: alone };
    });
    return (
        <ul className="roc-back-lines" aria-label="The record">
            {placed.map(({ l, span }) => (
                <li key={l.key} className={"roc-back-li" + (span ? " is-wide" : "")}>
                    <button type="button" className="roc-line" title={l.title} onClick={(e) => open(l.field, e.currentTarget)}>
                        <span className="roc-line-label">{l.label}</span>
                        <span className="roc-line-value">{l.value}</span>
                        <span className="roc-sr">, change</span>
                    </button>
                </li>
            ))}
        </ul>
    );
};
