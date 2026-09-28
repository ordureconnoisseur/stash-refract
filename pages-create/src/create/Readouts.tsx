import React from "react";
import { CIRCUMCISED, GENDERS, countryName, enumLabel } from "./model";
import type { Draft, FieldKey, Source } from "./model";

/*
   The record as words, in the card back's vocabulary: every cell is a
   door into the form at that field, with focus in it. A value the record
   does not carry says "Not set" in the muted ink rather than hiding the
   cell, so the author can see what is missing and fill it (6.22: an
   absent value is a state, stated).
*/

interface Cell {
    key: string;
    label: string;
    value: React.ReactNode;
    empty: boolean;
    field: FieldKey;
    span?: boolean;
}

function join(parts: string[], sep = ", "): string {
    return parts.filter(Boolean).join(sep);
}

export const Readouts: React.FC<{
    draft: Draft;
    boxes: Source[];
    unmatched: string[];
    open: (field: FieldKey) => void;
}> = ({ draft, boxes, unmatched, open }) => {
    const d = draft;
    const boxName = (ep: string) => {
        const b = boxes.find((x) => x.kind === "box" && x.endpoint === ep);
        return b ? b.name : ep.replace(/^https?:\/\//, "").replace(/\/graphql$/, "");
    };
    const height = d.height_cm ? d.height_cm + " cm" : "";
    const weight = d.weight ? d.weight + " kg" : "";
    const career = d.career_start || d.career_end ? (d.career_start || "?") + " to " + (d.career_end || "present") : "";
    const customCount = Object.keys(d.custom_fields).length;

    const cells: Cell[] = [
        {
            key: "name",
            label: "Name and aliases",
            value: (
                <>
                    {d.name || "Not set"}
                    {d.disambiguation ? <span className="roc-muted"> ({d.disambiguation})</span> : null}
                    {d.alias_list.length ? <span className="roc-muted">{", also " + d.alias_list.join(", ")}</span> : null}
                </>
            ),
            empty: !d.name,
            field: "name",
            span: true,
        },
        { key: "born", label: "Born", value: d.birthdate || "Not set", empty: !d.birthdate, field: "birthdate" },
        {
            key: "gc",
            label: "Gender and country",
            value: join([d.gender ? enumLabel(d.gender, GENDERS) : "", countryName(d.country)]) || "Not set",
            empty: !d.gender && !d.country,
            field: d.gender ? "country" : "gender",
        },
        { key: "eth", label: "Ethnicity", value: d.ethnicity || "Not set", empty: !d.ethnicity, field: "ethnicity" },
        { key: "hw", label: "Height and weight", value: join([height, weight]) || "Not set", empty: !height && !weight, field: "height_cm" },
        { key: "he", label: "Hair and eyes", value: join([d.hair_color, d.eye_color]) || "Not set", empty: !d.hair_color && !d.eye_color, field: "hair_color" },
        {
            key: "meas",
            label: "Measurements",
            value: join([d.measurements, d.fake_tits ? "fake tits: " + d.fake_tits : ""]) || "Not set",
            empty: !d.measurements && !d.fake_tits,
            field: "measurements",
        },
        { key: "career", label: "Career", value: career || "Not set", empty: !career, field: "career_start" },
        {
            key: "marks",
            label: "Tattoos and piercings",
            value: join([d.tattoos, d.piercings], "; ") || "None listed",
            empty: !d.tattoos && !d.piercings,
            field: "tattoos",
        },
    ];
    if (d.penis_length || d.circumcised) {
        cells.push({
            key: "pl",
            label: "Penis",
            value: join([d.penis_length ? d.penis_length + " cm" : "", d.circumcised ? enumLabel(d.circumcised, CIRCUMCISED) : ""]),
            empty: false,
            field: "penis_length",
        });
    }
    if (d.death_date) cells.push({ key: "died", label: "Died", value: d.death_date, empty: false, field: "death_date" });

    const links = (
        <span className="roc-chips is-static">
            {d.stash_ids.map((s) => (
                <span className="roc-chip is-id" key={s.endpoint + s.stash_id}>
                    {boxName(s.endpoint)}
                    {s.stash_id ? " " + s.stash_id.slice(0, 4) + "..." + s.stash_id.slice(-4) : ""}
                </span>
            ))}
            {d.urls.filter(Boolean).slice(0, 4).map((u) => (
                <span className="roc-chip" key={u}>
                    {u.replace(/^https?:\/\/(www\.)?/, "").split("/")[0]}
                </span>
            ))}
            {d.urls.length > 4 ? <span className="roc-chip">+{d.urls.length - 4}</span> : null}
        </span>
    );
    cells.push({
        key: "links",
        label: "Links",
        value: d.urls.length || d.stash_ids.length ? links : "None",
        empty: !d.urls.length && !d.stash_ids.length,
        field: "urls",
        span: true,
    });
    cells.push({
        key: "tags",
        label: "Tags",
        value: d.tags.length ? (
            <span className="roc-chips is-static">
                {d.tags.map((t) => (
                    <span className="roc-chip" key={t.id}>
                        {t.name}
                    </span>
                ))}
            </span>
        ) : unmatched.length ? (
            "None in your library yet"
        ) : (
            "None"
        ),
        empty: !d.tags.length,
        field: "tags",
        span: true,
    });
    if (unmatched.length) {
        cells.push({
            key: "unmatched",
            label: "Tags not in your library",
            value: unmatched.join(", ") + ". Left out unless you add them.",
            empty: true,
            field: "tags",
            span: true,
        });
    }
    cells.push({
        key: "details",
        label: "Details",
        value: d.details ? <span className="roc-clamp">{d.details}</span> : "None",
        empty: !d.details,
        field: "details",
        span: true,
    });
    cells.push({
        key: "custom",
        label: "Custom fields and options",
        value:
            join([
                customCount ? customCount + (customCount === 1 ? " custom field" : " custom fields") : "",
                d.ignore_auto_tag ? "ignored by auto tag" : "",
            ]) || "None",
        empty: !customCount && !d.ignore_auto_tag,
        field: "custom_fields",
        span: true,
    });

    return (
        <div className="roc-readouts" role="list" aria-label="The record">
            {cells.map((c) => (
                <div role="listitem" key={c.key} className={"roc-cell-wrap" + (c.span ? " is-span" : "")}>
                    <button type="button" className={"roc-cell" + (c.empty ? " is-empty" : "")} onClick={() => open(c.field)}>
                        <span className="roc-eyebrow">{c.label}</span>
                        <span className="roc-cell-value">{c.value}</span>
                        <span className="roc-sr">, change</span>
                    </button>
                </div>
            ))}
        </div>
    );
};
