import React, { useState } from "react";
import type { Kind, Rec } from "./builders";
import { ageFrom, careerRange, countryName, type Candidate, type Fact } from "./kinds";

/*
   What the desk already knows about the item in hand, in the same pills the
   results carry (Age, Height, Career, Stats, Country for a performer; Part
   of and Site for a studio; Under for a tag), so the two sides of a match
   read in one vocabulary. Once a result is picked, the pills it agrees
   with light on both sides: the evidence is where the eye already is.

   Read only from the list's own record (PerformerData, StudioData,
   TagData); nothing here is written or sent.
*/

function str(v: unknown): string {
    if (v === null || v === undefined) return "";
    return String(v).trim();
}

function names(v: unknown): string[] {
    if (!Array.isArray(v)) return [];
    return v.map((x) => (typeof x === "string" ? x : str((x as { name?: unknown }).name))).filter(Boolean);
}

function host(u: string): string {
    try {
        return new URL(u).hostname.replace(/^www\./, "");
    } catch {
        return u;
    }
}

/* A result's agreement labels (kinds.ts candidate) to the subject's pills. */
const AGREE_KEY: Record<string, string> = {
    Birthdate: "age",
    Height: "height",
    Career: "career",
    Measurements: "measure",
    Country: "country",
    Parent: "parent",
    URL: "url",
};

export function subjectFacts(kind: Kind, raw: Rec): Fact[] {
    const out: Fact[] = [];
    const push = (key: string, label: string, value: string) => {
        if (value) out.push({ key, label, value });
    };
    if (kind === "performer") {
        push("age", "Age", ageFrom(str(raw.birthdate), str(raw.death_date)));
        const h = Number(raw.height_cm) || 0;
        push("height", "Height", h > 0 ? Math.round(h) + "cm" : "");
        push("career", "Career", careerRange(str(raw.career_start), str(raw.career_end)));
        push("measure", "Stats", str(raw.measurements));
        push("country", "Country", countryName(str(raw.country)));
    } else if (kind === "studio") {
        push("parent", "Part of", str((raw.parent_studio as { name?: unknown } | null)?.name));
        const urls = names(raw.urls);
        push("url", "Site", urls.length ? host(urls[0]) : str(raw.url) ? host(str(raw.url)) : "");
    } else if (kind === "tag") {
        push("parent", "Under", names(raw.parents).join(", "));
    }
    const n = Number(raw.scene_count);
    if (n > 0) push("scenes", "Scenes", String(n));
    return out;
}

export function subjectAliases(kind: Kind, raw: Rec): string[] {
    return kind === "performer" ? names(raw.alias_list) : names(raw.aliases);
}

export const SubjectFacts: React.FC<{ kind: Kind; raw: Rec; cand?: Candidate }> = ({ kind, raw, cand }) => {
    const facts = subjectFacts(kind, raw);
    const aliases = subjectAliases(kind, raw);
    const lit = new Set((cand ? cand.agreements : []).map((a) => AGREE_KEY[a]).filter(Boolean));
    if (!facts.length && !aliases.length) {
        return <p className="rtg-known rtg-quiet">Nothing filled in yet, so the name is all a search has to go on.</p>;
    }
    const shown = aliases.slice(0, 3);
    return (
        <div className="rtg-known">
            {facts.length ? (
                <span className="rtg-facts">
                    {facts.map((f) => (
                        <span key={f.key} className={"rtg-fact" + (lit.has(f.key) ? " is-agree" : "")}>
                            <span className="rtg-fact-label">{f.label}</span>
                            <span className="rtg-fact-value">{f.value}</span>
                        </span>
                    ))}
                </span>
            ) : null}
            {shown.length ? (
                <p className="rtg-aka rtg-quiet">
                    Also {shown.join(", ")}
                    {aliases.length > shown.length ? " and " + (aliases.length - shown.length) + " more" : ""}
                </p>
            ) : null}
        </div>
    );
};

/* The place of a missing picture: an outline of the kind of thing it would
   show, quiet, so an empty frame reads as "no picture" and not as a
   broken one or a letter that means nothing. */
export const EmptyPic: React.FC<{ kind: Kind | "scene" }> = ({ kind }) => (
    <svg className="rtg-emptypic" viewBox="0 0 24 24" aria-hidden="true">
        {kind === "performer" ? (
            <path d="M12 12.2a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4.5 21c.6-4.1 3.7-6.6 7.5-6.6s6.9 2.5 7.5 6.6" />
        ) : kind === "studio" ? (
            <path d="M4 9.5h16V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V9.5ZM4 9.5 5.6 4.8l14 1.9-.6 2.8M9.2 5.3l-1 3.9M14.2 6l-1 3.5" />
        ) : kind === "tag" ? (
            <path d="M3.5 12.6V4.5a1 1 0 0 1 1-1h8.1l8 8a1 1 0 0 1 0 1.4l-7.4 7.4a1 1 0 0 1-1.4 0l-8.3-7.7ZM8.3 8.3h.01" />
        ) : (
            <path d="M3.5 6.5a1 1 0 0 1 1-1h15a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1v-11ZM10 9.5v5l4-2.5-4-2.5Z" />
        )}
    </svg>
);

/* Stash's stand-in for a tag (or studio) with no picture is an 800px SVG
   served from the same image URL a real picture would be, so the URL
   cannot tell them apart (refract.js refractMarkTaggerPlaceholders reads
   it the same way). A square 800px image is a candidate; one GET of it,
   already in the browser's cache, reads its type. Once per src. */
const standIns = new Map<string, boolean>();

export const ArtImg: React.FC<{ kind: Kind | "scene"; src: string }> = ({ kind, src }) => {
    const [stand, setStand] = useState(() => standIns.get(src) === true);
    const onLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
        if (kind !== "tag" && kind !== "studio") return;
        const known = standIns.get(src);
        if (known !== undefined) {
            if (known) setStand(true);
            return;
        }
        const im = e.currentTarget;
        if (im.naturalWidth !== 800 || im.naturalHeight !== 800 || !window.fetch) {
            standIns.set(src, false);
            return;
        }
        window
            .fetch(src, { credentials: "same-origin" })
            .then((r) => {
                const svg = /svg/i.test((r.headers && r.headers.get("content-type")) || "");
                standIns.set(src, svg);
                if (svg) setStand(true);
            })
            .catch(() => standIns.set(src, false));
    };
    if (stand) return <EmptyPic kind={kind} />;
    return <img src={src} alt="" loading="lazy" decoding="async" onLoad={onLoad} />;
};
