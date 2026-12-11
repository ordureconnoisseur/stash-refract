import React, { useEffect, useMemo, useRef, useState } from "react";
import { stashComponent } from "../plugin-api";
import { CIRCUMCISED, GENDERS, multilineKeys, multilineShown, multilineTyped } from "./model";
import type { Draft, FieldKey, Problems, Source, StashIdValue, TagValue } from "./model";
import { CrossGlyph, PlusGlyph } from "./parts";

/*
   Every field Stash's create form offers, in the edit page's grouping
   (Identity, Appearance, Marks and notes, Career, Links and identifiers,
   Tags, Options, Custom fields), so nothing Stash's page can do is out of
   reach here (P6). Where Stash publishes the control it uses on that form,
   this form renders Stash's own: CountrySelect, DateInput, TagSelect and
   CustomFieldsInput, so a country, a date, a tag or a custom field behaves
   exactly as it does in Stash's form. The plain text and number fields are
   inputs of ours, because Stash's are formik rows bound to a form this
   page does not use.
*/

type Update = <K extends FieldKey>(k: K, v: Draft[K]) => void;

export const FIELD_ORDER: FieldKey[] = [
    "name", "disambiguation", "alias_list", "gender", "birthdate", "death_date", "country",
    "ethnicity", "hair_color", "eye_color", "height_cm", "weight", "penis_length", "circumcised",
    "measurements", "fake_tits", "tattoos", "piercings", "career_start", "career_end",
    "urls", "details", "tags", "stash_ids", "ignore_auto_tag", "custom_fields",
];

export function fieldId(k: string): string {
    return "roc-f-" + k;
}

const Row: React.FC<{
    k: FieldKey;
    label: string;
    span?: "full" | "half" | "third" | "wide";
    problem?: string;
    children: React.ReactNode;
    labelFor?: boolean;
    /* The Edit page marks a field that differs from the stored performer. */
    changed?: boolean;
}> = ({ k, label, span = "half", problem, children, labelFor = true, changed }) => (
    <div
        className={"roc-row is-" + span + (problem ? " has-problem" : "") + (changed ? " is-changed" : "")}
        id={fieldId(k)}
        data-field={k}
    >
        {labelFor ? (
            <label className="roc-row-label" id={fieldId(k) + "-label"} htmlFor={fieldId(k) + "-in"}>
                {label}
            </label>
        ) : (
            <span className="roc-row-label" id={fieldId(k) + "-label"}>
                {label}
            </span>
        )}
        {children}
        {problem ? (
            <p className="roc-field-err" id={fieldId(k) + "-err"} role="alert">
                {problem}
            </p>
        ) : null}
    </div>
);

const Text: React.FC<{
    k: FieldKey;
    value: string;
    update: Update;
    problem?: string;
    type?: string;
    multiline?: boolean;
    placeholder?: string;
    inputMode?: "numeric" | "decimal";
}> = ({ k, value, update, problem, type = "text", multiline, placeholder, inputMode }) => {
    const common = {
        id: fieldId(k) + "-in",
        className: "form-control",
        value,
        placeholder,
        "aria-invalid": problem ? true : undefined,
        "aria-describedby": problem ? fieldId(k) + "-err" : undefined,
    };
    if (multiline) {
        return (
            <textarea
                {...common}
                rows={3}
                onChange={(e) => update(k, e.currentTarget.value as Draft[typeof k])}
            />
        );
    }
    return (
        <input
            {...common}
            type={type}
            inputMode={inputMode}
            onChange={(e) => update(k, e.currentTarget.value as Draft[typeof k])}
        />
    );
};

const Choice: React.FC<{
    k: FieldKey;
    value: string;
    update: Update;
    table: Array<[string, string]>;
}> = ({ k, value, update, table }) => (
    <select
        id={fieldId(k) + "-in"}
        className="form-control roc-select"
        value={value}
        onChange={(e) => update(k, e.currentTarget.value as Draft[typeof k])}
    >
        <option value="">Not set</option>
        {table.map(([v, l]) => (
            <option key={v} value={v}>
                {l}
            </option>
        ))}
    </select>
);

/* A box of Stash's (DateInput, CountrySelect, TagSelect) draws its own
   input, which the row's label cannot reach: a label's `for` names only a
   box of the page's own, so a reader heard the placeholder ("YYYY-MM-DD")
   or nothing. This names that input by the row's label, marks it invalid
   with the row's message, and names DateInput's calendar button, which
   holds only an icon. Set on every render, as Stash redraws them. */
function setAttr(n: Element, a: string, v: string | null) {
    if (v === null) {
        if (n.hasAttribute(a)) n.removeAttribute(a);
    } else if (n.getAttribute(a) !== v) n.setAttribute(a, v);
}

const StashControl: React.FC<{ k: FieldKey; id?: string; problem?: string; calendar?: boolean; children: React.ReactNode }> = ({
    k,
    id,
    problem,
    calendar,
    children,
}) => {
    const box = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const el = box.current;
        if (!el) return;
        const label = fieldId(k) + "-label";
        const input = el.querySelector("input:not([type='hidden'])");
        if (input) {
            setAttr(input, "aria-labelledby", label);
            setAttr(input, "aria-invalid", problem ? "true" : null);
            setAttr(input, "aria-describedby", problem ? fieldId(k) + "-err" : null);
        }
        if (!calendar) return;
        const words = ((document.getElementById(label) || {}).textContent || "").trim();
        el.querySelectorAll("button").forEach((b) => {
            if ((b.textContent || "").trim()) return;
            setAttr(b, "aria-label", (words ? words + ": " : "") + "pick from a calendar");
        });
    });
    return (
        <div className="roc-stash-control" id={id} aria-labelledby={id ? undefined : fieldId(k) + "-label"} ref={box}>
            {children}
        </div>
    );
};

const DateField: React.FC<{ k: FieldKey; value: string; update: Update; problem?: string; placeholder?: string }> = ({
    k,
    value,
    update,
    problem,
    placeholder,
}) => {
    const DateInput = stashComponent<{
        value: string;
        onValueChange: (v: string) => void;
        error?: string;
        placeholder?: string;
        placeholderOverride?: string;
    }>("DateInput");
    if (!DateInput) return <Text k={k} value={value} update={update} problem={problem} placeholder={placeholder || "YYYY-MM-DD"} />;
    /* Stash's DateInput renders its own input and picker; the id our label
       points at is carried by the wrapper, and the focus helper reaches the
       input inside it. */
    return (
        <StashControl k={k} id={fieldId(k) + "-in"} problem={problem} calendar>
            <DateInput
                value={value}
                onValueChange={(v) => update(k, v as Draft[typeof k])}
                placeholderOverride={placeholder}
            />
        </StashControl>
    );
};

const StringList: React.FC<{
    k: "alias_list" | "urls";
    values: string[];
    update: Update;
    addLabel: string;
    itemLabel: string;
    type?: string;
}> = ({ k, values, update, addLabel, itemLabel, type = "text" }) => {
    const list = values.length ? values : [""];
    const set = (i: number, v: string) => {
        const next = list.slice();
        next[i] = v;
        update(k, next);
    };
    const remove = (i: number) => {
        const next = list.slice();
        next.splice(i, 1);
        update(k, next);
    };
    return (
        <div className="roc-list" role="group" aria-labelledby={fieldId(k) + "-label"}>
            {list.map((v, i) => (
                <div className="roc-list-row" key={i}>
                    <input
                        id={i === 0 ? fieldId(k) + "-in" : undefined}
                        className="form-control"
                        type={type}
                        value={v}
                        aria-label={itemLabel + " " + (i + 1)}
                        onChange={(e) => set(i, e.currentTarget.value)}
                    />
                    {list.length > 1 || v ? (
                        <button type="button" className="roc-icon-btn" aria-label={"Remove " + itemLabel.toLowerCase() + " " + (i + 1)} onClick={() => remove(i)}>
                            <CrossGlyph />
                        </button>
                    ) : null}
                </div>
            ))}
            <button type="button" className="roc-btn is-small" onClick={() => update(k, list.concat([""]))}>
                <PlusGlyph /> {addLabel}
            </button>
        </div>
    );
};

const StashIds: React.FC<{ values: StashIdValue[]; update: Update; boxes: Source[] }> = ({ values, update, boxes }) => {
    const endpoints = boxes.map((b) => (b.kind === "box" ? b.endpoint : "")).filter(Boolean);
    const nameOf = (ep: string) => {
        const b = boxes.find((x) => x.kind === "box" && x.endpoint === ep);
        return b ? b.name : ep;
    };
    const set = (i: number, patch: Partial<StashIdValue>) => {
        const next = values.slice();
        next[i] = { ...next[i], ...patch };
        update("stash_ids", next);
    };
    return (
        <div className="roc-list" role="group" aria-labelledby={fieldId("stash_ids") + "-label"}>
            {values.map((v, i) => (
                <div className="roc-list-row is-id" key={i}>
                    <select
                        id={i === 0 ? fieldId("stash_ids") + "-in" : undefined}
                        className="form-control roc-select"
                        aria-label={"Stash-box for stash ID " + (i + 1)}
                        value={v.endpoint}
                        onChange={(e) => set(i, { endpoint: e.currentTarget.value })}
                    >
                        {endpoints.indexOf(v.endpoint) < 0 && v.endpoint ? <option value={v.endpoint}>{v.endpoint}</option> : null}
                        {!v.endpoint ? <option value="">Choose a stash-box</option> : null}
                        {endpoints.map((ep) => (
                            <option key={ep} value={ep}>
                                {nameOf(ep)}
                            </option>
                        ))}
                    </select>
                    <input
                        className="form-control"
                        aria-label={"Stash ID " + (i + 1)}
                        value={v.stash_id}
                        onChange={(e) => set(i, { stash_id: e.currentTarget.value })}
                    />
                    <button
                        type="button"
                        className="roc-icon-btn"
                        aria-label={"Remove stash ID " + (i + 1)}
                        onClick={() => {
                            const next = values.slice();
                            next.splice(i, 1);
                            update("stash_ids", next);
                        }}
                    >
                        <CrossGlyph />
                    </button>
                </div>
            ))}
            <button
                type="button"
                className="roc-btn is-small"
                id={values.length ? undefined : fieldId("stash_ids") + "-in"}
                disabled={!endpoints.length}
                onClick={() => update("stash_ids", values.concat([{ endpoint: endpoints[0] || "", stash_id: "" }]))}
            >
                <PlusGlyph /> Add a stash ID
            </button>
            {!endpoints.length ? <p className="roc-quiet">Stash IDs belong to a stash-box, and none is set up.</p> : null}
        </div>
    );
};

export const UnmatchedTags: React.FC<{
    names: string[];
    source: string;
    create: (name: string) => Promise<void>;
}> = ({ names, source, create }) => {
    const [busy, setBusy] = useState<string | null>(null);
    const [err, setErr] = useState<string | null>(null);
    const box = useRef<HTMLDivElement>(null);
    if (!names.length) return null;
    return (
        <div className="roc-unmatched" ref={box}>
            <p className="roc-quiet">
                {names.length === 1 ? "1 tag" : names.length + " tags"} from {source} {names.length === 1 ? "is" : "are"} not in your library.
                Add any you want as a new tag; the rest are left out.
            </p>
            <div className="roc-chips">
                {names.map((n) => (
                    <button
                        key={n}
                        type="button"
                        className="roc-chip is-add"
                        aria-disabled={busy === n}
                        onClick={async () => {
                            if (busy) return;
                            setBusy(n);
                            setErr(null);
                            /* Read before the create: the last chip's list
                               unmounts as soon as its tag exists. */
                            const row = box.current && box.current.closest(".roc-row");
                            try {
                                await create(n);
                                /* The chip goes once its tag exists; focus moves
                                   to the next one, else to the tag picker, not to
                                   <body>. */
                                window.setTimeout(() => {
                                    const next =
                                        (box.current && (box.current.querySelector(".roc-chip.is-add") as HTMLElement | null)) ||
                                        (row && (row.querySelector("input.react-select__input, input:not([type=hidden])") as HTMLElement | null));
                                    if (next) next.focus();
                                }, 0);
                            } catch (e) {
                                setErr((e as Error).message || String(e));
                            }
                            setBusy(null);
                        }}
                    >
                        <PlusGlyph /> {busy === n ? "Adding " + n : n}
                    </button>
                ))}
            </div>
            {err ? (
                <p className="roc-field-err" role="alert">
                    {err}
                </p>
            ) : null}
        </div>
    );
};

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
    <fieldset className="roc-sec" data-section={title}>
        <legend className="roc-eyebrow">{title}</legend>
        <div className="roc-sec-grid">{children}</div>
    </fieldset>
);

export const DetailsForm: React.FC<{
    draft: Draft;
    update: Update;
    problems: Problems;
    boxes: Source[];
    unmatched: string[];
    unmatchedSource: string;
    createTag: (name: string) => Promise<void>;
    focusField: string | null;
    focused: () => void;
    customError: string | undefined;
    setCustomError: (e?: string) => void;
    /* "edit" is the Edit page's sheet: the mockup's grouping (Links, Tags
       and Stash IDs each their own group), the custom field editor open,
       and every field that differs from the stored performer marked. */
    variant?: "create" | "edit";
    changed?: Partial<Record<FieldKey, boolean>>;
}> = ({
    draft,
    update,
    problems,
    boxes,
    unmatched,
    unmatchedSource,
    createTag,
    focusField,
    focused,
    customError,
    setCustomError,
    variant = "create",
    changed = {},
}) => {
    const root = useRef<HTMLDivElement>(null);

    /* Opened from a read-out cell: arrive at that field with focus in it. */
    useEffect(() => {
        if (!focusField || !root.current) return;
        const row = root.current.querySelector("#" + fieldId(focusField)) as HTMLElement | null;
        if (row) {
            const target = row.querySelector(
                "input:not([type=hidden]):not([tabindex='-1']), select, textarea, button"
            ) as HTMLElement | null;
            try {
                row.scrollIntoView({ block: "center" });
            } catch {
                /* ignore */
            }
            if (target) target.focus();
        }
        focused();
    }, [focusField, focused]);

    const CountrySelect = stashComponent<{
        value?: string;
        onChange?: (v: string) => void;
        showFlag?: boolean;
        menuPortalTarget?: HTMLElement | null;
    }>("CountrySelect");
    const TagSelect = stashComponent<{
        isMulti?: boolean;
        creatable?: boolean;
        values?: TagValue[];
        onSelect?: (items: TagValue[]) => void;
        menuPortalTarget?: HTMLElement | null;
    }>("TagSelect");
    const CustomFieldsInput = stashComponent<{
        values: Record<string, unknown>;
        onChange: (v: Record<string, unknown>) => void;
        error?: string;
        setError: (e?: string) => void;
    }>("CustomFieldsInput");

    const t = (k: FieldKey, label: string, span: "full" | "half" | "third" = "half", extra: Partial<React.ComponentProps<typeof Text>> = {}) => (
        <Row k={k} label={label} span={span} problem={problems[k]} changed={!!changed[k]}>
            <Text k={k} value={String(draft[k] || "")} update={update} problem={problems[k]} {...extra} />
        </Row>
    );

    if (variant === "edit") {
        return (
            <EditSheet
                root={root}
                draft={draft}
                update={update}
                problems={problems}
                boxes={boxes}
                unmatched={unmatched}
                unmatchedSource={unmatchedSource}
                createTag={createTag}
                customError={customError}
                setCustomError={setCustomError}
                changed={changed}
                t={t}
                CountrySelect={CountrySelect}
                TagSelect={TagSelect}
                CustomFieldsInput={CustomFieldsInput}
            />
        );
    }

    return (
        <div className="roc-form" ref={root}>
            <Section title="Identity">
                {t("name", "Name", "full")}
                {t("disambiguation", "Disambiguation", "half")}
                <Row k="gender" label="Gender">
                    <Choice k="gender" value={draft.gender} update={update} table={GENDERS} />
                </Row>
                <Row k="alias_list" label="Aliases" span="full" labelFor={false}>
                    <StringList k="alias_list" values={draft.alias_list} update={update} addLabel="Add an alias" itemLabel="Alias" />
                </Row>
            </Section>

            <Section title="Appearance">
                <Row k="birthdate" label="Birthdate" span="half" problem={problems.birthdate}>
                    <DateField k="birthdate" value={draft.birthdate} update={update} problem={problems.birthdate} />
                </Row>
                <Row k="death_date" label="Death date" span="half" problem={problems.death_date}>
                    <DateField k="death_date" value={draft.death_date} update={update} problem={problems.death_date} />
                </Row>
                <Row k="country" label="Country" span="wide" labelFor={!CountrySelect}>
                    {CountrySelect ? (
                        <StashControl k="country">
                            <CountrySelect
                                value={draft.country}
                                onChange={(v) => update("country", v || "")}
                                showFlag
                                menuPortalTarget={document.body}
                            />
                        </StashControl>
                    ) : (
                        <Text k="country" value={draft.country} update={update} />
                    )}
                </Row>
                {t("ethnicity", "Ethnicity", "third")}
                {t("hair_color", "Hair colour", "third")}
                {t("eye_color", "Eye colour", "third")}
                {t("height_cm", "Height (cm)", "third", { inputMode: "numeric" })}
                {t("weight", "Weight (kg)", "third", { inputMode: "numeric" })}
                {t("measurements", "Measurements", "third")}
                {t("fake_tits", "Fake tits", "third")}
                {t("penis_length", "Penis length (cm)", "half", { inputMode: "decimal" })}
                <Row k="circumcised" label="Circumcised" span="half">
                    <Choice k="circumcised" value={draft.circumcised} update={update} table={CIRCUMCISED} />
                </Row>
            </Section>

            <Section title="Marks and notes">
                {t("tattoos", "Tattoos", "half", { multiline: true })}
                {t("piercings", "Piercings", "half", { multiline: true })}
                {t("details", "Details", "full", { multiline: true })}
            </Section>

            <Section title="Career">
                <Row k="career_start" label="Career start" problem={problems.career_start}>
                    <DateField k="career_start" value={draft.career_start} update={update} problem={problems.career_start} />
                </Row>
                <Row k="career_end" label="Career end" problem={problems.career_end}>
                    <DateField k="career_end" value={draft.career_end} update={update} problem={problems.career_end} />
                </Row>
            </Section>

            <Section title="Links and identifiers">
                <Row k="urls" label="Links" span="full" problem={problems.urls} labelFor={false}>
                    <StringList k="urls" values={draft.urls} update={update} addLabel="Add a link" itemLabel="Link" type="url" />
                </Row>
                <Row k="stash_ids" label="Stash IDs" span="full" labelFor={false}>
                    <StashIds values={draft.stash_ids} update={update} boxes={boxes} />
                </Row>
            </Section>

            <Section title="Tags">
                <Row k="tags" label="Tags" span="full" labelFor={false}>
                    {TagSelect ? (
                        <StashControl k="tags">
                            <TagSelect
                                isMulti
                                creatable
                                values={draft.tags}
                                onSelect={(items) => update("tags", items.map((x) => ({ id: String(x.id), name: x.name })))}
                                menuPortalTarget={document.body}
                            />
                        </StashControl>
                    ) : (
                        <p className="roc-quiet">Stash's tag picker is not available here; add tags on the performer's page after adding.</p>
                    )}
                    <UnmatchedTags names={unmatched} source={unmatchedSource} create={createTag} />
                </Row>
            </Section>

            <Section title="Options">
                <div className="roc-row is-full" id={fieldId("ignore_auto_tag")} data-field="ignore_auto_tag">
                    <label className="roc-check">
                        <input
                            type="checkbox"
                            id={fieldId("ignore_auto_tag") + "-in"}
                            checked={draft.ignore_auto_tag}
                            onChange={(e) => update("ignore_auto_tag", e.currentTarget.checked)}
                        />
                        <span>Ignore auto tag</span>
                    </label>
                </div>
            </Section>

            <Section title="Custom fields">
                <div className="roc-row is-full" id={fieldId("custom_fields")} data-field="custom_fields">
                    {CustomFieldsInput ? (
                        <div className="roc-stash-control roc-custom">
                            <CustomFieldsInput
                                values={draft.custom_fields}
                                onChange={(v) => update("custom_fields", v)}
                                error={customError}
                                setError={setCustomError}
                            />
                        </div>
                    ) : (
                        <p className="roc-quiet">Stash's custom field editor is not available here; add them on the performer's page after adding.</p>
                    )}
                    {problems.custom_fields ? (
                        <p className="roc-field-err" id={fieldId("custom_fields") + "-err"} role="alert">
                            {problems.custom_fields}
                        </p>
                    ) : null}
                </div>
            </Section>
        </div>
    );
};

/*
   The Edit page's sheet: the same rows, controls and Stash components as
   the create form above, grouped the way the Edit mockup groups them
   (Identity, Appearance, Marks and notes, Career, Links, Tags, Stash IDs,
   Custom fields). Two fields the mockup leaves out are kept so that every
   field Stash's form edits is here: penis length and circumcised at the
   end of Appearance, and "Ignore auto tag" under the tags it is about.

   The custom field editor shows every key but the card pictures' two
   (model.ts editableCustomFields): the tiles under the card edit those.
*/
type Comp<P> = React.ComponentType<P> | undefined;

type CustomFieldsComp = Comp<{
    values: Record<string, unknown>;
    onChange: (v: Record<string, unknown>) => void;
    error?: string;
    setError: (e?: string) => void;
}>;

const hasKey = (o: Record<string, unknown>, k: string) => Object.prototype.hasOwnProperty.call(o, k);

/* The Edit sheet's custom fields. Stash's editor holds each value in a
   one-line input, which drops line breaks (model.ts hasLineBreak), so a
   value that held one when the page opened (stashScribe's review) is
   shown in a box of several lines of ours, the Tattoos box's kind, and
   Stash's editor gets every other key. What either one changes lands in
   the same map, so the save is the same partial and remove. A new field
   named in Stash's editor after one of ours is refused the way Stash
   refuses a name it already lists. */
const EditCustomFields: React.FC<{
    values: Record<string, unknown>;
    update: Update;
    customError: string | undefined;
    setCustomError: (e?: string) => void;
    CustomFieldsInput: CustomFieldsComp;
}> = ({ values, update, customError, setCustomError, CustomFieldsInput }) => {
    /* Fixed when the sheet opens; a key removed here leaves the list, so
       a field added again by that name is Stash's to edit. */
    const [multi, setMulti] = useState<string[]>(() => multilineKeys(values));
    const own = multi.filter((k) => hasKey(values, k));
    const ownKey = own.join("\u0000");
    /* The map as it is now, for Stash's editor's callbacks. */
    const latest = useRef(values);
    latest.current = values;
    const clash = useRef<string | null>(null);

    const stashValues = useMemo(() => {
        const out: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(values)) if (own.indexOf(k) < 0) out[k] = v;
        return out;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [values, ownKey]);

    const onStashChange = (v: Record<string, unknown>) => {
        const now = latest.current;
        const out: Record<string, unknown> = { ...v };
        clash.current = null;
        for (const k of own) {
            if (hasKey(out, k)) clash.current = k;
            out[k] = now[k];
        }
        update("custom_fields", out);
    };
    /* Stash's editor calls this right after onChange for its new row. */
    const setStashError = (e?: string) =>
        setCustomError(e || (clash.current ? "There is already a field called " + clash.current + ". Give the new one another name." : undefined));

    const setOwn = (k: string, typed: string) => {
        const now = latest.current;
        update("custom_fields", { ...now, [k]: multilineTyped(now[k], typed) });
    };
    const removeOwn = (k: string) => {
        const next = { ...latest.current };
        delete next[k];
        setMulti((m) => m.filter((x) => x !== k));
        update("custom_fields", next);
    };

    return (
        <>
            {CustomFieldsInput ? (
                <div className="roc-stash-control roc-custom">
                    <CustomFieldsInput values={stashValues} onChange={onStashChange} error={customError} setError={setStashError} />
                </div>
            ) : (
                <p className="roc-quiet">Stash&rsquo;s custom field editor is not available here; use Stash&rsquo;s form for them.</p>
            )}
            {own.map((k, i) => {
                const text = multilineShown(values[k]);
                const id = fieldId("custom_fields") + "-multi-" + i;
                return (
                    <div className="roc-custom-multi" data-custom-key={k} key={k}>
                        <label className="roc-row-label" htmlFor={id}>
                            {k}
                        </label>
                        <div className="roc-custom-multi-row">
                            <textarea
                                id={id}
                                className="form-control"
                                rows={Math.min(10, Math.max(3, text.split("\n").length))}
                                value={text}
                                onChange={(e) => setOwn(k, e.currentTarget.value)}
                            />
                            <button type="button" className="roc-icon-btn" aria-label={"Remove " + k} onClick={() => removeOwn(k)}>
                                <CrossGlyph />
                            </button>
                        </div>
                    </div>
                );
            })}
        </>
    );
};

const EditSheet: React.FC<{
    root: React.RefObject<HTMLDivElement>;
    draft: Draft;
    update: Update;
    problems: Problems;
    boxes: Source[];
    unmatched: string[];
    unmatchedSource: string;
    createTag: (name: string) => Promise<void>;
    customError: string | undefined;
    setCustomError: (e?: string) => void;
    changed: Partial<Record<FieldKey, boolean>>;
    t: (
        k: FieldKey,
        label: string,
        span?: "full" | "half" | "third",
        extra?: Partial<React.ComponentProps<typeof Text>>
    ) => React.ReactNode;
    CountrySelect: Comp<{ value?: string; onChange?: (v: string) => void; showFlag?: boolean; menuPortalTarget?: HTMLElement | null }>;
    TagSelect: Comp<{
        isMulti?: boolean;
        creatable?: boolean;
        values?: TagValue[];
        onSelect?: (items: TagValue[]) => void;
        menuPortalTarget?: HTMLElement | null;
    }>;
    CustomFieldsInput: CustomFieldsComp;
}> = ({
    root,
    draft,
    update,
    problems,
    boxes,
    unmatched,
    unmatchedSource,
    createTag,
    customError,
    setCustomError,
    changed,
    t,
    CountrySelect,
    TagSelect,
    CustomFieldsInput,
}) => {
    const ch = (k: FieldKey) => !!changed[k];
    const date = (k: "birthdate" | "death_date" | "career_start" | "career_end", label: string, placeholder?: string) => (
        <Row k={k} label={label} span="half" problem={problems[k]} changed={ch(k)}>
            <DateField k={k} value={draft[k]} update={update} problem={problems[k]} placeholder={placeholder} />
        </Row>
    );
    return (
        <div className="roc-form is-edit" ref={root}>
            <Section title="Identity">
                {t("name", "Name", "full")}
                {t("disambiguation", "Disambiguation", "half")}
                <Row k="gender" label="Gender" changed={ch("gender")}>
                    <Choice k="gender" value={draft.gender} update={update} table={GENDERS} />
                </Row>
                <Row k="alias_list" label="Aliases" span="full" labelFor={false} changed={ch("alias_list")}>
                    <StringList k="alias_list" values={draft.alias_list} update={update} addLabel="Add an alias" itemLabel="Alias" />
                </Row>
            </Section>

            <Section title="Appearance">
                {date("birthdate", "Birthdate")}
                {date("death_date", "Death date")}
                <Row k="country" label="Country" span="half" labelFor={!CountrySelect} changed={ch("country")}>
                    {CountrySelect ? (
                        <StashControl k="country">
                            <CountrySelect
                                value={draft.country}
                                onChange={(v) => update("country", v || "")}
                                showFlag
                                menuPortalTarget={document.body}
                            />
                        </StashControl>
                    ) : (
                        <Text k="country" value={draft.country} update={update} />
                    )}
                </Row>
                {t("ethnicity", "Ethnicity", "half")}
                {t("hair_color", "Hair colour", "third")}
                {t("eye_color", "Eye colour", "third")}
                {t("height_cm", "Height (cm)", "third", { inputMode: "numeric" })}
                {t("weight", "Weight (kg)", "third", { inputMode: "numeric" })}
                {t("measurements", "Measurements", "third")}
                {t("fake_tits", "Fake tits", "third")}
                {t("penis_length", "Penis length (cm)", "half", { inputMode: "decimal" })}
                <Row k="circumcised" label="Circumcised" span="half" changed={ch("circumcised")}>
                    <Choice k="circumcised" value={draft.circumcised} update={update} table={CIRCUMCISED} />
                </Row>
            </Section>

            <Section title="Marks and notes">
                {/* Several lines, as on the create page and Stash's form: a
                    one-line box would join a stored list into one line. */}
                {t("tattoos", "Tattoos", "half", { multiline: true })}
                {t("piercings", "Piercings", "half", { multiline: true })}
                {t("details", "Details", "full", { multiline: true })}
            </Section>

            <Section title="Career">
                {date("career_start", "Career start")}
                {date("career_end", "Career end", "Still active")}
            </Section>

            <Section title="Links">
                <Row k="urls" label="URLs" span="full" problem={problems.urls} labelFor={false} changed={ch("urls")}>
                    <StringList k="urls" values={draft.urls} update={update} addLabel="Add a link" itemLabel="Link" type="url" />
                </Row>
            </Section>

            <Section title="Tags">
                <Row k="tags" label="Tags" span="full" labelFor={false} changed={ch("tags")}>
                    {TagSelect ? (
                        <StashControl k="tags">
                            <TagSelect
                                isMulti
                                creatable
                                values={draft.tags}
                                onSelect={(items) => update("tags", items.map((x) => ({ id: String(x.id), name: x.name })))}
                                menuPortalTarget={document.body}
                            />
                        </StashControl>
                    ) : (
                        <p className="roc-quiet">Stash&rsquo;s tag picker is not available here; use Stash&rsquo;s form for tags.</p>
                    )}
                    <UnmatchedTags names={unmatched} source={unmatchedSource} create={createTag} />
                </Row>
                <div
                    className={"roc-row is-full" + (ch("ignore_auto_tag") ? " is-changed" : "")}
                    id={fieldId("ignore_auto_tag")}
                    data-field="ignore_auto_tag"
                >
                    <label className="roc-check">
                        <input
                            type="checkbox"
                            id={fieldId("ignore_auto_tag") + "-in"}
                            checked={draft.ignore_auto_tag}
                            onChange={(e) => update("ignore_auto_tag", e.currentTarget.checked)}
                        />
                        <span>Ignore auto tag</span>
                    </label>
                </div>
            </Section>

            <Section title="Stash IDs">
                <Row k="stash_ids" label="Stash IDs" span="full" labelFor={false} changed={ch("stash_ids")}>
                    <StashIds values={draft.stash_ids} update={update} boxes={boxes} />
                </Row>
            </Section>

            <Section title="Custom fields">
                <div
                    className={"roc-row is-full" + (ch("custom_fields") ? " is-changed" : "") + (problems.custom_fields ? " has-problem" : "")}
                    id={fieldId("custom_fields")}
                    data-field="custom_fields"
                >
                    <p className="roc-quiet roc-custom-note">
                        Fields other plugins keep on this performer show here. Refract&rsquo;s own card-picture fields stay
                        hidden; the tiles under the card edit them.
                    </p>
                    <EditCustomFields
                        values={draft.custom_fields}
                        update={update}
                        customError={customError}
                        setCustomError={setCustomError}
                        CustomFieldsInput={CustomFieldsInput}
                    />
                    {problems.custom_fields ? (
                        <p className="roc-field-err" id={fieldId("custom_fields") + "-err"} role="alert">
                            {problems.custom_fields}
                        </p>
                    ) : null}
                </div>
            </Section>
        </div>
    );
};
