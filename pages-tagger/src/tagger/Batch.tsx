import React, { useMemo, useRef, useState } from "react";
import { errorText, Services } from "../plugin-api";
import { batchAddInput, batchUpdateInput } from "./builders";
import type { StashBox, TaggerConfig } from "./hooks";
import type { Adapter, LocalItem } from "./kinds";
import type { ItemState } from "./Desk";
import { CheckGlyph, Dialog, plural } from "./ui";

/*
   The desk's batch work, each behind a dialog that says what will happen
   before anything does.

   Save ready: the page's picked items, listed one by one (yours, and the
   record it will be linked to), every one untickable, saved one after
   another through the same save as the desk's own Save. This is what the
   stashBatchSave plugin's "Save All" did on Stash's tagger, which cannot
   reach an owned tagger's rows.

   Batch add / batch update: Stash's own stash-box jobs
   (stashBoxBatch*Tag), with the inputs builders.ts ports, and the job's
   progress followed on the desk's header from the job subscription.
*/

export interface JobState {
    id: string;
    queued?: boolean;
    progress?: number | null;
    description?: string;
}

export const SaveAllDialog: React.FC<{
    A: Adapter;
    items: Array<{ local: LocalItem; st: ItemState }>;
    onClose: () => void;
    save: (l: LocalItem) => Promise<boolean>;
}> = ({ A, items, onClose, save }) => {
    const [off, setOff] = useState<Record<string, boolean>>({});
    const [busy, setBusy] = useState(false);
    const [done, setDone] = useState<Record<string, boolean | undefined>>({});
    const [finished, setFinished] = useState(false);
    const chosen = items.filter((x) => !off[x.local.id]);
    const ok = Object.values(done).filter((v) => v === true).length;
    const bad = Object.values(done).filter((v) => v === false).length;

    const run = async () => {
        setBusy(true);
        for (const x of chosen) {
            const r = await save(x.local);
            setDone((d) => ({ ...d, [x.local.id]: r }));
        }
        setBusy(false);
        setFinished(true);
    };

    return (
        <Dialog
            title={finished ? "Saved" : "Save " + plural(chosen.length, A.noun, A.plural)}
            onClose={onClose}
            busy={busy}
            wide
            actions={
                finished ? (
                    <button type="button" className="rtg-btn is-primary" onClick={onClose}>
                        Done
                    </button>
                ) : (
                    <>
                        <button type="button" className="rtg-btn" onClick={onClose} disabled={busy}>
                            Cancel
                        </button>
                        <button type="button" className="rtg-btn is-primary" onClick={run} disabled={busy || !chosen.length}>
                            {busy ? "Saving " + (ok + bad + 1) + " of " + chosen.length : "Save " + chosen.length}
                        </button>
                    </>
                )
            }
        >
            <p className="rtg-quiet">
                {finished
                    ? plural(ok, A.noun + " saved", A.plural + " saved") + (bad ? ", " + bad + " not saved. The desk shows why on each one." : ".")
                    : "Each is linked to the record shown and filled in with the fields its ledger has ticked. Untick any you have not checked."}
            </p>
            <ul className="rtg-savelist">
                {items.map(({ local, st }) => {
                    const c = st.results && st.picked !== undefined ? st.results[st.picked] : undefined;
                    const res = done[local.id];
                    return (
                        <li key={local.id} className={"rtg-saverow" + (off[local.id] ? " is-off" : "")}>
                            <label className="rtg-tick">
                                <input
                                    type="checkbox"
                                    checked={!off[local.id]}
                                    disabled={busy || finished}
                                    onChange={(e) => {
                                        const v = e.currentTarget.checked;
                                        setOff((o) => ({ ...o, [local.id]: !v }));
                                    }}
                                />
                                <span className="rtg-tick-box" aria-hidden="true">
                                    <CheckGlyph />
                                </span>
                                <span className="rtg-saverow-text">
                                    <span className="rtg-saverow-name">{local.name}</span>
                                    <span className="rtg-quiet">
                                        {" as " + (c ? c.name + (c.disambiguation && A.kind !== "tag" ? " (" + c.disambiguation + ")" : "") : "?")}
                                    </span>
                                    {st.byName ? <span className="rtg-tag">Picked by name</span> : null}
                                    {c && c.agreements.length ? (
                                        <span className="rtg-quiet rtg-saverow-why">{"Same " + c.agreements.join(", ").toLowerCase()}</span>
                                    ) : null}
                                </span>
                            </label>
                            {res === true ? <span className="rtg-status is-same">Saved</span> : null}
                            {res === false ? <span className="rtg-status is-bad">Not saved</span> : null}
                        </li>
                    );
                })}
            </ul>
        </Dialog>
    );
};

export const FieldsDialog: React.FC<{
    A: Adapter;
    config: TaggerConfig;
    setConfig: (c: TaggerConfig) => Promise<string>;
    onClose: () => void;
}> = ({ A, config, setConfig, onClose }) => {
    const [busy, setBusy] = useState(false);
    const [err, setErr] = useState("");
    const [ex, setEx] = useState<string[]>(() => ((config[A.configKey] as string[] | undefined) ?? []).slice());
    const parentKey = A.kind === "studio" ? "createParentStudios" : A.kind === "tag" ? "createParentTags" : null;
    const [parents, setParents] = useState<boolean>(parentKey ? !!config[parentKey] : false);
    return (
        <Dialog
            title="Fields to leave alone"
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
                            const next: TaggerConfig = { ...config, [A.configKey]: ex };
                            if (parentKey) next[parentKey] = parents;
                            setBusy(true);
                            setErr("");
                            const why = await setConfig(next);
                            if (!why) {
                                onClose();
                                return;
                            }
                            setErr(why);
                            setBusy(false);
                        }}
                    >
                        {busy ? "Saving" : "Save"}
                    </button>
                </>
            }
        >
            <p className="rtg-quiet">
                Ticked fields start unticked in every ledger and are never changed by the batch update. This is Stash's own tagger setting, so its tagger
                follows it too.
            </p>
            <div className="rtg-fieldgrid">
                {A.configFields.map(([key, label]) => (
                    <label key={key} className="rtg-tick">
                        <input
                            type="checkbox"
                            checked={ex.indexOf(key) !== -1}
                            onChange={(e) => {
                                const on = e.currentTarget.checked;
                                setEx((cur) => (on ? cur.concat(key) : cur.filter((k) => k !== key)));
                            }}
                        />
                        <span className="rtg-tick-box" aria-hidden="true">
                            <CheckGlyph />
                        </span>
                        <span>{label}</span>
                    </label>
                ))}
            </div>
            {parentKey ? (
                <label className="rtg-tick rtg-sep">
                    <input type="checkbox" checked={parents} onChange={(e) => setParents(e.currentTarget.checked)} />
                    <span className="rtg-tick-box" aria-hidden="true">
                        <CheckGlyph />
                    </span>
                    <span>Batch jobs create missing parent {A.plural}</span>
                </label>
            ) : null}
            {err ? (
                <p className="rtg-bad" role="alert">
                    Not saved: {err}
                </p>
            ) : null}
        </Dialog>
    );
};

export const BatchJobs: React.FC<{
    A: Adapter;
    svc: Services;
    mode: "add" | "update";
    box: StashBox;
    epIndex: number;
    config: TaggerConfig;
    pageIds: string[];
    pageLinked: number;
    idle: boolean;
    onClose: () => void;
    onJob: (j: JobState) => void;
}> = (props) => (props.mode === "add" ? <BatchAdd {...props} /> : <BatchUpdate {...props} />);

const parentKeyOf = (A: Adapter) => (A.kind === "studio" ? "createParentStudios" : A.kind === "tag" ? "createParentTags" : null);

async function sendJob(svc: Services, A: Adapter, input: Record<string, unknown>): Promise<string | undefined> {
    const fn =
        A.kind === "performer"
            ? svc.mutateStashBoxBatchPerformerTag
            : A.kind === "studio"
              ? svc.mutateStashBoxBatchStudioTag
              : svc.mutateStashBoxBatchTagTag;
    const key = A.kind === "performer" ? "stashBoxBatchPerformerTag" : A.kind === "studio" ? "stashBoxBatchStudioTag" : "stashBoxBatchTagTag";
    const r = await fn(input);
    const d = r && (r.data as Record<string, unknown> | null | undefined);
    const id = d && d[key];
    return id ? String(id) : undefined;
}

const BatchAdd: React.FC<React.ComponentProps<typeof BatchJobs>> = ({ A, svc, box, epIndex, config, idle, onClose, onJob }) => {
    const ref = useRef<HTMLTextAreaElement>(null);
    const pk = parentKeyOf(A);
    const [parents, setParents] = useState(pk ? !!config[pk] : false);
    const [busy, setBusy] = useState(false);
    const [err, setErr] = useState("");
    const go = async () => {
        const input = batchAddInput(A.kind, ref.current ? ref.current.value : "", epIndex, config[A.configKey] as string[] | undefined, parents);
        if (!input) {
            onClose();
            return;
        }
        setBusy(true);
        try {
            const id = await sendJob(svc, A, input);
            if (id) onJob({ id, queued: true });
            onClose();
        } catch (e) {
            setErr(errorText(e));
            setBusy(false);
        }
    };
    return (
        <Dialog
            title={"Add " + A.plural + " from " + (box.name || "the stash-box")}
            onClose={onClose}
            busy={busy}
            actions={
                <>
                    <button type="button" className="rtg-btn" onClick={onClose} disabled={busy}>
                        Cancel
                    </button>
                    <button type="button" className="rtg-btn is-primary" onClick={go} disabled={busy || !idle}>
                        {idle ? "Start" : "A job is already running"}
                    </button>
                </>
            }
        >
            <label className="rtg-field">
                <span>Names or {box.name || "stash-box"} ids, separated by commas</span>
                <textarea ref={ref} className="rtg-input" rows={5} />
            </label>
            <p className="rtg-quiet">
                Stash looks each one up and creates the {A.plural} it finds, as a background job.
            </p>
            {pk ? (
                <label className="rtg-tick">
                    <input type="checkbox" checked={parents} onChange={(e) => setParents(e.currentTarget.checked)} />
                    <span className="rtg-tick-box" aria-hidden="true">
                        <CheckGlyph />
                    </span>
                    <span>Create missing parent {A.plural}</span>
                </label>
            ) : null}
            {err ? <p className="rtg-bad">{err}</p> : null}
        </Dialog>
    );
};

const BatchUpdate: React.FC<React.ComponentProps<typeof BatchJobs>> = ({
    A,
    svc,
    box,
    epIndex,
    config,
    pageIds,
    pageLinked,
    idle,
    onClose,
    onJob,
}) => {
    const [all, setAll] = useState(false);
    const [refresh, setRefresh] = useState(false);
    const pk = parentKeyOf(A);
    const [parents, setParents] = useState(pk ? !!config[pk] : false);
    const [busy, setBusy] = useState(false);
    const [err, setErr] = useState("");
    /* The library-wide count, by the same query Stash's dialog runs. The
       hook is chosen by kind, which never changes for one dialog. */
    const vars = useMemo(() => {
        const f = {
            stash_id_endpoint: {
                endpoint: box.endpoint,
                modifier: refresh ? svc.CriterionModifier.NotNull : svc.CriterionModifier.IsNull,
            },
        };
        const key = A.kind === "performer" ? "performer_filter" : A.kind === "studio" ? "studio_filter" : "tag_filter";
        return { variables: { [key]: f, filter: { per_page: 0 } } };
    }, [A, box, refresh, svc]);
    const useCount =
        A.kind === "performer" ? svc.useFindPerformersQuery : A.kind === "studio" ? svc.useFindStudiosQuery : svc.useFindTagsQuery;
    const q = useCount(vars);
    const qd = q.data as Record<string, { count?: number }> | undefined;
    const libraryCount = qd ? (qd.findPerformers || qd.findStudios || qd.findTags || {}).count : undefined;
    const pageCount = refresh ? pageLinked : pageIds.length - pageLinked;
    const count = all ? libraryCount : pageCount;

    const go = async () => {
        setBusy(true);
        try {
            const input = batchUpdateInput(A.kind, all ? undefined : pageIds, epIndex, refresh, config[A.configKey] as string[] | undefined, parents);
            const id = await sendJob(svc, A, input);
            if (id) onJob({ id, queued: true });
            onClose();
        } catch (e) {
            setErr(errorText(e));
            setBusy(false);
        }
    };

    return (
        <Dialog
            title={"Update " + A.plural + " from " + (box.name || "the stash-box")}
            onClose={onClose}
            busy={busy}
            actions={
                <>
                    <button type="button" className="rtg-btn" onClick={onClose} disabled={busy}>
                        Cancel
                    </button>
                    <button type="button" className="rtg-btn is-primary" onClick={go} disabled={busy || !idle || count === 0}>
                        {!idle ? "A job is already running" : count === undefined ? "Start" : "Update " + plural(count, A.noun, A.plural)}
                    </button>
                </>
            }
        >
            <fieldset className="rtg-radios">
                <legend>Which {A.plural}</legend>
                <label className="rtg-radio">
                    <input type="radio" name="rtg-scope" checked={!all} onChange={() => setAll(false)} />
                    <span>This page</span>
                </label>
                <label className="rtg-radio">
                    <input type="radio" name="rtg-scope" checked={all} onChange={() => setAll(true)} />
                    <span>Every {A.noun} in your library</span>
                </label>
            </fieldset>
            <fieldset className="rtg-radios">
                <legend>Which of those</legend>
                <label className="rtg-radio">
                    <input type="radio" name="rtg-refresh" checked={!refresh} onChange={() => setRefresh(false)} />
                    <span>
                        Not linked yet
                        <span className="rtg-quiet rtg-radio-help">Stash looks each one up by name and links it to the record it finds.</span>
                    </span>
                </label>
                <label className="rtg-radio">
                    <input type="radio" name="rtg-refresh" checked={refresh} onChange={() => setRefresh(true)} />
                    <span>
                        Already linked
                        <span className="rtg-quiet rtg-radio-help">Stash fills their fields in again from {box.name || "the stash-box"}.</span>
                    </span>
                </label>
            </fieldset>
            {pk ? (
                <label className="rtg-tick">
                    <input type="checkbox" checked={parents} onChange={(e) => setParents(e.currentTarget.checked)} />
                    <span className="rtg-tick-box" aria-hidden="true">
                        <CheckGlyph />
                    </span>
                    <span>Create missing parent {A.plural}</span>
                </label>
            ) : null}
            <p className="rtg-quiet">
                {count === undefined ? "Counting" : plural(count, A.noun, A.plural) + " will be processed"}, as a background job. Fields set to be left alone
                are not changed.
            </p>
            {err ? <p className="rtg-bad">{err}</p> : null}
        </Dialog>
    );
};
