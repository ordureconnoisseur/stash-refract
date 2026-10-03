import React, { useEffect, useRef, useState } from "react";
import { errorText, Rec, SceneServices } from "./deps";
import { durationStatus, fingerprintStatus, LocalScene, ScenePerformer, ScrapedScene, SceneStudio } from "./port";
import { CheckGlyph, Dialog, initials, plural } from "../ui";

/*
   The scene desk's smaller parts: the evidence meter, the rows for the
   record's studio and performers, the picker that chooses one of yours,
   and the create dialogs.
*/

/* ---------- time ---------- */

export function clock(sec: number | undefined | null): string {
    if (!sec || !(sec > 0)) return "";
    const s = Math.round(sec);
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = s % 60;
    const mm = h ? String(m).padStart(2, "0") : String(m);
    return (h ? h + ":" : "") + mm + ":" + String(r).padStart(2, "0");
}

/* ---------- the evidence ----------

   Three fingerprints, each said in words beside its mark: the file hash
   (Stash's checksum match: oshash or md5), the perceptual hash (any of the
   record's within 8 bits of one of the file's, Stash's threshold), and the
   length (how many of the record's submitted durations are within 5s of
   the file). Lit is agreement; unlit is no evidence either way, not a
   mismatch, except length "off", which is said as off. */

export interface Evidence {
    hash: boolean;
    phash: number;
    phashBest: number | null;
    length: "matches" | "match" | "off" | null;
    lengthText: string;
    /* Strong enough for the desk to pick the result by itself: the same
       file hash, or a perceptual hash within 8 bits AND a length within
       5s. A perceptual hash alone is not: a 1:21 clip matched a 30 minute
       scene's pHash within 4 bits (measured on this library), the length
       3:16 off. Stash shows both as matches; the desk only picks the
       first kind, and shows the rest for the author to judge. */
    printed: boolean;
}

export function evidenceOf(r: ScrapedScene, local: LocalScene): Evidence {
    const fp = fingerprintStatus(r, local);
    const file = local.files.length > 0 ? local.files[0] : undefined;
    const d = durationStatus(r, file?.duration);
    let lengthText = "";
    let length: Evidence["length"] = null;
    if (d) {
        length = d.kind;
        if (d.kind === "matches") lengthText = d.matchCount + " of " + d.durationsLength + " within 5s";
        else if (d.kind === "match") lengthText = "Same";
        else lengthText = "Off by " + (d.number < 60 ? d.number + "s" : clock(d.number));
    }
    return {
        hash: fp.checksumMatch,
        phash: fp.phashMatches.length,
        phashBest: fp.phashMatches.length ? fp.phashMatches[0][1] : null,
        length,
        lengthText,
        printed: fp.checksumMatch || (fp.phashMatches.length > 0 && (length === "matches" || length === "match")),
    };
}

export const Meter: React.FC<{ ev: Evidence; compact?: boolean }> = ({ ev, compact }) => {
    const seg = (on: boolean, off: boolean, label: string, text: string) => (
        <span className={"rtg-ev-seg" + (on ? " is-on" : "") + (off ? " is-off" : "")}>
            <i aria-hidden="true" />
            <span className="rtg-ev-label">{label}</span>
            {!compact ? <span className="rtg-ev-text">{text}</span> : null}
        </span>
    );
    const said = [
        ev.hash ? "file hash matches" : "",
        ev.phash ? plural(ev.phash, "perceptual hash", "perceptual hashes") + " match" : "",
        ev.lengthText ? "length " + ev.lengthText.toLowerCase() : "",
    ]
        .filter(Boolean)
        .join(", ");
    return (
        <span className={"rtg-ev" + (compact ? " is-compact" : "")} role="img" aria-label={said ? "Evidence: " + said : "No fingerprint evidence"}>
            {seg(ev.hash, false, "Hash", ev.hash ? "Same file" : "No match")}
            {seg(ev.phash > 0, false, "pHash", ev.phash ? (ev.phashBest === 0 ? "Exact" : ev.phash + " within " + ev.phashBest + " bits") : "No match")}
            {seg(ev.length === "matches" || ev.length === "match", ev.length === "off", "Length", ev.lengthText || "Unknown")}
        </span>
    );
};

/* ---------- your entities, read once per page ---------- */

export type EntityKind = "performer" | "studio" | "tag";

export interface LocalEntity {
    id: string;
    name: string;
    disambiguation?: string | null;
    image_path?: string | null;
    aliases?: string[] | null;
    alias_list?: string[] | null;
    stash_ids: Array<{ endpoint: string; stash_id: string; updated_at?: string }>;
}

const entityCache: Record<string, Promise<LocalEntity | null>> = {};

export function readEntity(svc: SceneServices, kind: EntityKind, id: string, fresh?: boolean): Promise<LocalEntity | null> {
    const key = kind + ":" + id;
    if (!fresh && key in entityCache) return entityCache[key];
    const q = kind === "performer" ? svc.queryFindPerformer : kind === "studio" ? svc.queryFindStudio : svc.queryFindTag;
    const field = kind === "performer" ? "findPerformer" : kind === "studio" ? "findStudio" : "findTag";
    entityCache[key] = q(id)
        .then((r) => ((r?.data as Rec | undefined)?.[field] as LocalEntity | undefined) ?? null)
        .catch(() => null);
    return entityCache[key];
}

export function useEntity(svc: SceneServices, kind: EntityKind, id: string | undefined, bump: number): LocalEntity | null {
    const [e, setE] = useState<LocalEntity | null>(null);
    useEffect(() => {
        let live = true;
        setE(null);
        if (!id) return undefined;
        readEntity(svc, kind, id, bump > 0).then((v) => live && setE(v));
        return () => {
            live = false;
        };
    }, [svc, kind, id, bump]);
    return e;
}

/* ---------- the picker: one of yours ---------- */

export const LocalPicker: React.FC<{
    svc: SceneServices;
    kind: EntityKind;
    initial: string;
    onPick: (e: LocalEntity) => void;
    onCancel: () => void;
}> = ({ svc, kind, initial, onPick, onCancel }) => {
    const [q, setQ] = useState(initial);
    const [list, setList] = useState<LocalEntity[] | null>(null);
    const [busy, setBusy] = useState(false);
    const ref = useRef<HTMLInputElement>(null);
    useEffect(() => {
        ref.current?.focus();
    }, []);
    useEffect(() => {
        let live = true;
        const t = window.setTimeout(async () => {
            setBusy(true);
            try {
                const client = svc.getClient() as unknown as { query: (o: Rec) => Promise<{ data?: Rec }> };
                const doc = kind === "performer" ? svc.FindPerformersDocument : kind === "studio" ? svc.FindStudiosDocument : svc.FindTagsDocument;
                const r = await client.query({
                    query: doc,
                    variables: { filter: { q: q.trim(), per_page: 8, sort: "name", direction: "ASC" } },
                    fetchPolicy: "network-only",
                });
                const key = kind === "performer" ? "findPerformers" : kind === "studio" ? "findStudios" : "findTags";
                const plural = kind === "performer" ? "performers" : kind === "studio" ? "studios" : "tags";
                if (live) setList((((r.data || {})[key] as Rec | undefined)?.[plural] as LocalEntity[] | undefined) ?? []);
            } catch {
                if (live) setList([]);
            } finally {
                if (live) setBusy(false);
            }
        }, 200);
        return () => {
            live = false;
            window.clearTimeout(t);
        };
    }, [svc, kind, q]);
    return (
        <div className="rtg-picker">
            <input
                ref={ref}
                className="rtg-input"
                value={q}
                placeholder={"Find one of your " + kind + "s"}
                onChange={(e) => setQ(e.currentTarget.value)}
                onKeyDown={(e) => {
                    if (e.key === "Escape") {
                        e.stopPropagation();
                        onCancel();
                    }
                }}
                aria-label={"Find one of your " + kind + "s"}
            />
            <ul className="rtg-picker-list" role="listbox">
                {list && !list.length && !busy ? <li className="rtg-quiet rtg-picker-none">None of yours match.</li> : null}
                {(list || []).map((e) => (
                    <li key={e.id}>
                        <button type="button" role="option" aria-selected="false" className="rtg-picker-item" onClick={() => onPick(e)}>
                            {kind !== "tag" ? (
                                <span className={"rtg-mini is-" + kind}>{e.image_path ? <img src={e.image_path} alt="" loading="lazy" /> : initials(e.name)}</span>
                            ) : null}
                            <span>
                                {e.name}
                                {e.disambiguation ? <span className="rtg-quiet"> ({e.disambiguation})</span> : null}
                            </span>
                        </button>
                    </li>
                ))}
            </ul>
            <button type="button" className="rtg-link" onClick={onCancel}>
                Cancel
            </button>
        </div>
    );
};

/* ---------- the record's studio and performers ----------

   One row each: StashDB's name on the left, what the save does with it
   on the right. A record entity your library already has (Stash's
   stored_id) is set; one it lacks starts skipped, with Create and Choose
   one of yours beside it. Skip and Change are always there. */

export interface EntityRowProps {
    svc: SceneServices;
    kind: "performer" | "studio";
    scraped: ScenePerformer | SceneStudio;
    chosen: string | undefined;
    endpoint: string;
    boxName: string;
    remoteLink?: string;
    bump: number;
    busy?: string;
    onChoose: (id: string | undefined) => void;
    onCreate: () => void;
    onLink: () => void;
}

export const EntityRow: React.FC<EntityRowProps> = (p) => {
    const { svc, kind, scraped, chosen, endpoint, boxName } = p;
    const [picking, setPicking] = useState(false);
    const mine = useEntity(svc, kind, chosen, p.bump);
    const linked = !!mine && mine.stash_ids.some((s) => s.endpoint === endpoint && s.stash_id === scraped.remote_site_id);
    const stored = scraped.stored_id || undefined;
    const name = String(scraped.name || "");
    const dis = (scraped as ScenePerformer).disambiguation;
    return (
        <li className={"rtg-erow" + (chosen ? " is-set" : " is-skip")}>
            <div className="rtg-erow-theirs">
                <span className="rtg-erow-kind rtg-quiet">{kind === "studio" ? "Studio" : "Performer"}</span>
                <span className="rtg-erow-name">
                    {p.remoteLink ? (
                        <a href={p.remoteLink} target="_blank" rel="noopener noreferrer">
                            {name}
                        </a>
                    ) : (
                        name
                    )}
                    {dis ? <span className="rtg-quiet"> ({dis})</span> : null}
                </span>
            </div>
            <div className="rtg-erow-yours">
                {picking ? (
                    <LocalPicker
                        svc={svc}
                        kind={kind}
                        initial={name}
                        onPick={(e) => {
                            setPicking(false);
                            p.onChoose(e.id);
                        }}
                        onCancel={() => setPicking(false)}
                    />
                ) : chosen ? (
                    <>
                        <span className="rtg-erow-state">
                            <CheckGlyph />
                            <span>
                                {mine ? (
                                    <a href={"/" + kind + "s/" + mine.id} target="_blank" rel="noopener noreferrer">
                                        {mine.name}
                                    </a>
                                ) : (
                                    "Yours"
                                )}
                                {mine && mine.disambiguation ? <span className="rtg-quiet"> ({mine.disambiguation})</span> : null}
                                {mine && !linked && endpoint && scraped.remote_site_id ? (
                                    <span className="rtg-quiet"> {chosen === stored ? ", matched by name" : ", not linked to " + boxName}</span>
                                ) : null}
                            </span>
                        </span>
                        <span className="rtg-erow-acts">
                            {mine && !linked && endpoint && scraped.remote_site_id ? (
                                <button type="button" className="rtg-btn is-small" disabled={!!p.busy} onClick={p.onLink}>
                                    {p.busy === "link" ? "Linking" : "Link to " + boxName}
                                </button>
                            ) : null}
                            <button type="button" className="rtg-link" onClick={() => setPicking(true)}>
                                Change
                            </button>
                            <button type="button" className="rtg-link" onClick={() => p.onChoose(undefined)}>
                                Skip
                            </button>
                        </span>
                    </>
                ) : (
                    <>
                        <span className="rtg-erow-state rtg-quiet">{stored ? "Skipped" : "Not in your library"}</span>
                        <span className="rtg-erow-acts">
                            <button type="button" className="rtg-btn is-small" disabled={!!p.busy} onClick={p.onCreate}>
                                {p.busy === "create" ? "Creating" : "Create"}
                            </button>
                            <button type="button" className="rtg-btn is-small" onClick={() => setPicking(true)}>
                                Choose one of yours
                            </button>
                            {stored ? (
                                <button type="button" className="rtg-link" onClick={() => p.onChoose(stored)}>
                                    Use the match
                                </button>
                            ) : null}
                        </span>
                    </>
                )}
            </div>
        </li>
    );
};

/* ---------- create dialogs ----------

   The scene tagger's PerformerModal in create mode sends every field the
   record has (no field toggles there), with the picture the author picks;
   its StudioModal sends every field, and offers to create the record's
   parent studio (or link yours, when the parent is already in your
   library and not linked). These say that, and ask only those choices. */

export const CreatePerformerDialog: React.FC<{
    performer: ScenePerformer;
    boxName: string;
    onClose: () => void;
    onCreate: (imageIndex: number) => Promise<string | undefined>;
}> = ({ performer, boxName, onClose, onCreate }) => {
    const images = (performer.images as string[] | null | undefined) ?? [];
    const [img, setImg] = useState(0);
    const [busy, setBusy] = useState(false);
    const [err, setErr] = useState<string | undefined>();
    const facts: Array<[string, unknown]> = [
        ["Gender", performer.gender],
        ["Born", performer.birthdate],
        ["Country", performer.country],
        ["Height", performer.height ? performer.height + " cm" : ""],
        ["Measurements", performer.measurements],
        ["Career", [performer.career_start, performer.career_end].filter(Boolean).join(" to ")],
        ["Aliases", performer.aliases],
    ];
    return (
        <Dialog
            title={"Create " + (performer.name || "performer")}
            onClose={onClose}
            busy={busy}
            actions={
                <>
                    <button type="button" className="rtg-btn" onClick={onClose} disabled={busy}>
                        Cancel
                    </button>
                    <button
                        type="button"
                        className="rtg-btn is-primary"
                        disabled={busy}
                        onClick={async () => {
                            setBusy(true);
                            setErr(undefined);
                            try {
                                const id = await onCreate(img);
                                if (id) onClose();
                                else setErr("Stash did not create the performer.");
                            } catch (e) {
                                setErr(errorText(e));
                            } finally {
                                setBusy(false);
                            }
                        }}
                    >
                        {busy ? "Creating" : "Create performer"}
                    </button>
                </>
            }
        >
            <p className="rtg-quiet">Creates a performer from {boxName}'s record with every field it has, linked to it, and adds the performer to this scene's save.</p>
            {images.length ? (
                <div className="rtg-imgpick" role="radiogroup" aria-label="Picture to store">
                    {images.map((src, i) => (
                        <button
                            key={src + i}
                            type="button"
                            role="radio"
                            aria-checked={img === i}
                            className={"rtg-imgopt" + (img === i ? " is-on" : "")}
                            onClick={() => setImg(i)}
                        >
                            <img src={src} alt={"Picture " + (i + 1) + " of " + images.length} loading="lazy" />
                        </button>
                    ))}
                </div>
            ) : null}
            <dl className="rtg-facts-list">
                {facts
                    .filter(([, v]) => v !== null && v !== undefined && String(v).trim() !== "")
                    .map(([k, v]) => (
                        <React.Fragment key={k}>
                            <dt>{k}</dt>
                            <dd>{String(v)}</dd>
                        </React.Fragment>
                    ))}
            </dl>
            {err ? <p className="rtg-bad">{err}</p> : null}
        </Dialog>
    );
};

export const CreateStudioDialog: React.FC<{
    svc: SceneServices;
    studio: SceneStudio;
    boxName: string;
    onClose: () => void;
    onCreate: (createParent: boolean, parentHasStashIds: boolean) => Promise<string | undefined>;
}> = ({ svc, studio, boxName, onClose, onCreate }) => {
    const parent = studio.parent;
    const [createParent, setCreateParent] = useState(!!parent);
    const [parentHas, setParentHas] = useState<boolean | null>(parent && parent.stored_id ? null : false);
    const [busy, setBusy] = useState(false);
    const [err, setErr] = useState<string | undefined>();
    useEffect(() => {
        if (!parent || !parent.stored_id) return undefined;
        let live = true;
        readEntity(svc, "studio", String(parent.stored_id), true).then((e) => live && setParentHas(!!(e && e.stash_ids && e.stash_ids.length > 0)));
        return () => {
            live = false;
        };
    }, [svc, parent]);
    const pname = parent ? String(parent.name || "") : "";
    return (
        <Dialog
            title={"Create " + studio.name}
            onClose={onClose}
            busy={busy}
            actions={
                <>
                    <button type="button" className="rtg-btn" onClick={onClose} disabled={busy}>
                        Cancel
                    </button>
                    <button
                        type="button"
                        className="rtg-btn is-primary"
                        disabled={busy || parentHas === null}
                        onClick={async () => {
                            setBusy(true);
                            setErr(undefined);
                            try {
                                const id = await onCreate(createParent, !!parentHas);
                                if (id) onClose();
                                else setErr("Stash did not create the studio.");
                            } catch (e) {
                                setErr(errorText(e));
                            } finally {
                                setBusy(false);
                            }
                        }}
                    >
                        {busy ? "Creating" : "Create studio"}
                    </button>
                </>
            }
        >
            <p className="rtg-quiet">Creates the studio from {boxName}'s record with every field it has, linked to it, and sets it on this scene's save.</p>
            {studio.image ? <img className="rtg-studio-logo" src={String(studio.image)} alt="" /> : null}
            {parent ? (
                parentHas ? (
                    <p>Its parent, your studio {pname}, is already linked, so it is set as the parent as it is.</p>
                ) : (
                    <label className="rtg-tick">
                        <input type="checkbox" checked={createParent} onChange={(e) => setCreateParent(e.currentTarget.checked)} />
                        <span className="rtg-tick-box" aria-hidden="true">
                            <CheckGlyph />
                        </span>
                        <span>
                            {parent.stored_id
                                ? "Also fill in your studio " + pname + " from " + boxName + " and set it as the parent"
                                : "Also create its parent studio " + pname + " and set it as the parent"}
                        </span>
                    </label>
                )
            ) : null}
            {err ? <p className="rtg-bad">{err}</p> : null}
        </Dialog>
    );
};

export { plural };
