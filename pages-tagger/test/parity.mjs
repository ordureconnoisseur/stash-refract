/*
   Parity: the tagger's ported builders against Stash's own source.

   Every write the owned tagger makes is built by src/tagger/builders.ts,
   a line-by-line port of Stash v0.31.1. This test does not trust the
   port: it slices the original functions out of the v0.31.1 tag in the
   stash-fork checkout (git show, so the working tree's branch does not
   matter), strips their types with TypeScript, runs them with their
   React state passed in, and runs the port on the same records. Each
   case compares the JSON the two would send (undefined keys dropped,
   as JSON drops them on the wire), and the order of every mutation in
   a save sequence.

   Run: node pages-tagger/test/parity.mjs   (exit 0 = every case equal)
*/
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join } from "node:path";
import { mkdtempSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import ts from "../node_modules/typescript/lib/typescript.js";

const here = dirname(fileURLToPath(import.meta.url));
const FORK = process.env.STASH_FORK || "C:/Users/ethork/Projects/stash-fork";
const TAG = process.env.STASH_TAG || "v0.31.1";
const SRC = "ui/v2.5/src/";

function show(path) {
    return execFileSync("git", ["-C", FORK, "show", TAG + ":" + SRC + path], { encoding: "utf8", maxBuffer: 1 << 24 });
}

/* The text of a function from its first line through its matching brace.
   The body brace is found past the parameter list (whose types can carry
   braces) and, for an arrow, past its `=>` (the return type can too). */
function matchClose(text, i, open, close) {
    let depth = 0;
    for (let j = i; j < text.length; j++) {
        if (text[j] === open) depth++;
        else if (text[j] === close) {
            depth--;
            if (depth === 0) return j;
        }
    }
    throw new Error("unbalanced " + open);
}
function slice(text, startMarker) {
    const at = text.indexOf(startMarker);
    if (at < 0) throw new Error("marker not found: " + startMarker);
    const paren = text.indexOf("(", at);
    const paramsEnd = matchClose(text, paren, "(", ")");
    const isArrow = /^(export\s+)?const\s/.test(startMarker);
    const from = isArrow ? text.indexOf("=>", paramsEnd) : paramsEnd;
    const brace = text.indexOf("{", from);
    return text.slice(at, matchClose(text, brace, "{", "}") + 1);
}

function js(tsText) {
    return ts.transpileModule(tsText, {
        compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.None, removeComments: true },
    }).outputText;
}

/* A function built from sliced Stash text: `params` are the closure
   names the text reads, `body` runs after the declarations. */
function build(params, decls, body) {
    const src = decls.map(js).join("\n") + "\n" + body;
    return new Function(...params, src);
}

/* ---------- Stash's utils, sliced ---------- */

const NOW = "2026-10-03T12:00:00.000Z";
class FakeDate extends Date {
    toISOString() {
        return NOW;
    }
}

const GQL = {
    GenderEnum: {
        Female: "FEMALE",
        Intersex: "INTERSEX",
        Male: "MALE",
        NonBinary: "NON_BINARY",
        TransgenderFemale: "TRANSGENDER_FEMALE",
        TransgenderMale: "TRANSGENDER_MALE",
    },
    CriterionModifier: { Equals: "EQUALS", IsNull: "IS_NULL", NotNull: "NOT_NULL" },
};

const genderSrc = show("utils/gender.ts");
const stashboxSrc = show("utils/stashbox.ts");
const dataSrc = show("utils/data.ts");
const stashIdsSrc = show("utils/stashIds.ts");

/* stringGenderMap is `new Map(...)` over several lines: slice() stops at
   the first balanced brace, which is not the end of that statement. */
function fixMap() {
    const m = genderSrc.match(/export const stringGenderMap[\s\S]*?\]\);/);
    return m[0].replace(/^export /, "");
}
const ref = build(
    ["GQL"],
    [
        fixMap(),
        slice(genderSrc, "export const stringToGender").replace(/^export /, "") + ";",
        slice(stashboxSrc, "export function mergeStashIDs").replace(/^export /, ""),
        slice(dataSrc, "export function excludeFields").replace(/^export /, ""),
        "const UUID_PATTERN =" + stashIdsSrc.split("const UUID_PATTERN =")[1].split(";")[0] + ";",
        slice(stashIdsSrc, "export function isUUID").replace(/^export /, ""),
        slice(stashIdsSrc, "export const separateNamesAndStashIds").replace(/^export /, "") + ";",
    ],
    "return { stringToGender, mergeStashIDs, excludeFields, separateNamesAndStashIds };"
)(GQL);

/* ---------- the port ---------- */

const portTs = readFileSync(join(here, "../src/tagger/builders.ts"), "utf8");
const portJs = ts.transpileModule(portTs, {
    compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext },
}).outputText;
const tmp = mkdtempSync(join(tmpdir(), "rtg-parity-"));
writeFileSync(join(tmp, "builders.mjs"), portJs);
const P = await import(pathToFileURL(join(tmp, "builders.mjs")).href);

/* ---------- compare ---------- */

function canon(v) {
    return JSON.stringify(v, (k, x) => {
        if (x && typeof x === "object" && !Array.isArray(x)) {
            const o = {};
            Object.keys(x)
                .sort()
                .forEach((key) => {
                    o[key] = x[key];
                });
            return o;
        }
        return x;
    });
}

let pass = 0;
let fail = 0;
function check(name, a, b) {
    const ca = canon(a);
    const cb = canon(b);
    if (ca === cb) {
        pass++;
    } else {
        fail++;
        console.log("FAIL " + name + "\n  stash: " + ca + "\n  port:  " + cb);
    }
}
function checkThrows(name, fa, fb) {
    let ea = null;
    let eb = null;
    try {
        fa();
    } catch (e) {
        ea = e.message;
    }
    try {
        fb();
    } catch (e) {
        eb = e.message;
    }
    check(name + " (throws)", ea, eb);
}

/* ---------- samples ---------- */

const EP = "https://stashdb.org/graphql";
const EP2 = "https://pmvstash.org/graphql";

const performers = [
    {
        name: "Mia Skye",
        disambiguation: "Czech",
        gender: "Female",
        urls: ["https://x.example/mia", "https://y.example/mia"],
        birthdate: "1996-04-02",
        ethnicity: "Caucasian",
        country: "CZ",
        eye_color: "Blue",
        height: "165",
        measurements: "32B-24-34",
        fake_tits: "Natural",
        penis_length: "",
        circumcised: "",
        career_start: "2016",
        career_end: "2021",
        tattoos: "Left wrist",
        piercings: "Navel",
        aliases: "Mia, mia skye, Mia S, MIA S, Skye",
        tags: [
            { stored_id: "11", name: "Blonde" },
            { stored_id: null, name: "Unknown" },
            { stored_id: "12", name: "Petite" },
        ],
        images: ["https://img/1.jpg", "https://img/2.jpg", "https://img/3.jpg"],
        details: "Bio.",
        death_date: null,
        hair_color: "Blonde",
        weight: "50",
        remote_site_id: "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee",
    },
    { name: "Solo", height: "", weight: "abc", gender: "female", images: [], aliases: null, tags: null },
    { name: "Trans", gender: "TRANSGENDER_FEMALE", height: "170.5", weight: "0", aliases: "", remote_site_id: "r2" },
    { name: "Odd", gender: "Non-Binary", career_start: 2010, career_end: null, aliases: " a , b ,", tags: [] },
    { name: "", gender: "Female" },
];

const excludes = [
    {},
    { name: true },
    { aliases: true, image: true, height: true, birthdate: true },
    { gender: true, urls: true, details: true, weight: true, career_start: true },
];

/* PerformerModal onSaveClicked */
const modalSrc = show("components/Tagger/PerformerModal.tsx");
const refPerformerInput = build(
    ["performer", "images", "imageIndex", "excluded", "endpoint", "onSave", "stringToGender", "Date", "GQL"],
    [slice(modalSrc, "function onSaveClicked() {")],
    "onSaveClicked();"
);
function stashPerformerInput(performer, imageIndex, excluded, endpoint) {
    let out;
    refPerformerInput(
        performer,
        performer.images ?? [],
        imageIndex,
        { ...excluded },
        endpoint,
        (d) => (out = d),
        ref.stringToGender,
        FakeDate,
        GQL
    );
    return out;
}

performers.forEach((p, pi) => {
    excludes.forEach((ex, ei) => {
        [0, 2, 5].forEach((ii) => {
            [EP, undefined].forEach((ep) => {
                const name = `performerInput p${pi} ex${ei} img${ii} ep${ep ? 1 : 0}`;
                if (!p.name) {
                    checkThrows(
                        name,
                        () => stashPerformerInput(p, ii, ex, ep),
                        () => P.performerInput(p, ii, { ...ex }, ep, NOW, GQL.GenderEnum)
                    );
                    return;
                }
                check(name, stashPerformerInput(p, ii, ex, ep), P.performerInput(p, ii, { ...ex }, ep, NOW, GQL.GenderEnum));
            });
        });
    });
});

/* Save sequences: a recorder stands in for every mutation. */
function recorder(fail) {
    const calls = [];
    const update = (key) => async (input) => {
        calls.push([key, JSON.parse(JSON.stringify(input))]);
        if (fail === key) return { data: { [key]: null }, errors: [{ message: "UNIQUE constraint failed: performers.name" }] };
        return { data: { [key]: { id: input.id || "new" } } };
    };
    return { calls, update };
}

/* performers/StashSearchResult handleSave */
const perfResultSrc = show("components/Tagger/performers/StashSearchResult.tsx");
const refPerfMatch = build(
    [
        "performer",
        "updatePerformer",
        "mergeStashIDs",
        "setError",
        "setSaveState",
        "setModalPerformer",
        "onPerformerTagged",
    ],
    [slice(perfResultSrc, "function cleanAliases("), slice(perfResultSrc, "const handleSave = async (")],
    "return handleSave;"
);

const existingPerformers = [
    { id: "7", name: "Mia Skye", stash_ids: [{ endpoint: EP2, stash_id: "old2", updated_at: "x" }] },
    { id: "8", name: "mia", stash_ids: [{ endpoint: EP, stash_id: "old", updated_at: "y" }] },
    { id: "9", name: "Solo", stash_ids: [] },
];

for (const [pi, p] of performers.entries()) {
    if (!p.name) continue;
    for (const [ei, ex] of excludes.entries()) {
        for (const existing of existingPerformers) {
            for (const failKey of [null, "performerUpdate"]) {
                const a = recorder(failKey);
                let errA = null;
                let tagged = false;
                const handleSave = refPerfMatch(
                    existing,
                    a.update("performerUpdate"),
                    ref.mergeStashIDs,
                    (e) => (errA = e),
                    () => {},
                    () => {},
                    () => (tagged = true)
                );
                await handleSave(stashPerformerInput(p, 1, ex, EP));
                const b = recorder(failKey);
                const outB = await P.performerMatchSave(
                    existing,
                    P.performerInput(p, 1, { ...ex }, EP, NOW, GQL.GenderEnum),
                    b.update("performerUpdate")
                );
                const name = `performerMatchSave p${pi} ex${ei} e${existing.id} fail${failKey ? 1 : 0}`;
                check(name + " calls", a.calls, b.calls);
                check(name + " outcome", { ok: tagged, details: errA && errA.message ? errA.details : null }, { ok: outB.ok, details: outB.ok ? null : outB.details });
            }
        }
    }
}

/* PerformerTagger handlePerformerUpdate */
const perfTaggerSrc = show("components/Tagger/performers/PerformerTagger.tsx");
const refPerfRefresh = build(
    ["modalPerformer", "setModalPerformer", "updatePerformer", "mergeStashIDs", "handleSaveError"],
    [slice(perfTaggerSrc, "const handlePerformerUpdate = async (")],
    "return handlePerformerUpdate;"
);
for (const [pi, p] of performers.entries()) {
    if (!p.name) continue;
    for (const existing of existingPerformers) {
        const a = recorder(null);
        const fn = refPerfRefresh({ ...p, stored_id: existing.id }, () => {}, a.update("performerUpdate"), ref.mergeStashIDs, () => {});
        await fn(existing, stashPerformerInput(p, 0, {}, EP));
        const b = recorder(null);
        await P.performerRefreshSave(existing, P.performerInput(p, 0, {}, EP, NOW, GQL.GenderEnum), b.update("performerUpdate"));
        check(`performerRefreshSave p${pi} e${existing.id}`, a.calls, b.calls);
    }
}

/* ---------- studios ---------- */

const studios = [
    {
        name: "Brazzers",
        urls: ["https://brazzers.example"],
        image: "https://img/s.png",
        details: "Studio.",
        aliases: "BZ, Brazzers Network,",
        tags: [{ stored_id: "3", name: "x" }, { stored_id: null, name: "y" }],
        remote_site_id: "s-1",
        parent: {
            stored_id: null,
            name: "MindGeek",
            urls: ["https://mg.example"],
            image: "https://img/p.png",
            details: "Parent.",
            aliases: "MG",
            tags: [{ stored_id: "4", name: "z" }],
            remote_site_id: "p-1",
        },
    },
    {
        name: "Child",
        urls: null,
        image: null,
        remote_site_id: "s-2",
        parent: { stored_id: "55", name: "Existing Parent", remote_site_id: "p-2", aliases: null },
    },
    { name: "Lonely", remote_site_id: "s-3", parent: null, aliases: null, tags: null },
    { name: "Nameless parent", remote_site_id: "s-4", parent: { stored_id: null, name: "" } },
    { name: "" },
];
const studioExcludes = [{}, { parent_id: true }, { name: true, image: true, urls: true }, { details: true, aliases: true }];
const parentExcludes = [{}, { name: true, image: true }, { details: true }];

const studioModalSrc = show("components/Tagger/scenes/StudioModal.tsx");
const refStudioInputs = build(
    ["studio", "endpoint", "excluded", "parentExcluded", "createParentStudio", "sendParentStudio", "excludeFields", "handleStudioCreate", "Date"],
    [slice(studioModalSrc, "function onSave() {")],
    "onSave();"
);
function stashStudioInputs(studio, excluded, parentExcluded, createParent, parentHasStashIds, endpoint) {
    let out;
    refStudioInputs(
        studio,
        endpoint,
        { ...excluded },
        { ...parentExcluded },
        createParent,
        !parentHasStashIds,
        ref.excludeFields,
        (input, parent) => (out = { input, parent }),
        FakeDate
    );
    return out;
}

for (const [si, s] of studios.entries()) {
    for (const [ei, ex] of studioExcludes.entries()) {
        for (const [pi, pex] of parentExcludes.entries()) {
            for (const createParent of [true, false]) {
                for (const has of [true, false]) {
                    for (const ep of [EP, undefined]) {
                        const name = `studioInputs s${si} ex${ei} pex${pi} cp${+createParent} has${+has} ep${ep ? 1 : 0}`;
                        const fa = () => stashStudioInputs(s, ex, pex, createParent, has, ep);
                        const fb = () => P.studioInputs(s, { ...ex }, { ...pex }, createParent, has, ep, NOW);
                        let threw = false;
                        try {
                            fa();
                        } catch {
                            threw = true;
                        }
                        if (threw) checkThrows(name, fa, fb);
                        else check(name, fa(), fb());
                    }
                }
            }
        }
    }
}
check(
    "studioCreateParentDefault",
    studios.map((s) => studioExcludes.map((ex) => !ex.parent_id && !!s.parent)),
    studios.map((s) => studioExcludes.map((ex) => P.studioCreateParentDefault(s, ex)))
);

/* studios/StashSearchResult handleSave */
const studioResultSrc = show("components/Tagger/studios/StashSearchResult.tsx");
const refStudioSave = build(
    [
        "studio",
        "createStudio",
        "updateStudio",
        "mergeStudioStashIDs",
        "handleSaveError",
        "setError",
        "setModalStudio",
        "setSaveState",
        "onStudioTagged",
        "apolloError",
    ],
    [slice(studioResultSrc, "const handleSave = async (")],
    "return handleSave;"
);

const studioDb = {
    "21": [{ endpoint: EP2, stash_id: "o", updated_at: "u" }],
    "55": [{ endpoint: EP, stash_id: "oldp", updated_at: "v" }],
};
function studioDeps(fail, throwParent) {
    const calls = [];
    return {
        calls,
        updateStudio: async (input) => {
            calls.push(["studioUpdate", JSON.parse(JSON.stringify(input))]);
            if (fail) return { data: { studioUpdate: null }, errors: [{ message: "UNIQUE constraint failed: studios.name" }] };
            return { data: { studioUpdate: { id: input.id } } };
        },
        createStudio: async ({ variables }) => {
            calls.push(["studioCreate", JSON.parse(JSON.stringify(variables.input))]);
            if (throwParent) throw new Error("boom");
            return { data: { studioCreate: { id: "900" } } };
        },
        mergeStudioStashIDs: async (id, newIds) => ref.mergeStashIDs(studioDb[id] || [], newIds),
    };
}

for (const [si, s] of studios.entries()) {
    if (!s.name) continue;
    for (const [ei, ex] of studioExcludes.entries()) {
        for (const has of [true, false]) {
            for (const [fail, throwParent] of [
                [false, false],
                [true, false],
                [false, true],
            ]) {
                let inputs;
                try {
                    inputs = stashStudioInputs(s, ex, {}, !ex.parent_id && !!s.parent, has, EP);
                } catch {
                    continue;
                }
                const a = studioDeps(fail, throwParent);
                let tagged = false;
                const fn = refStudioSave(
                    { id: "21", name: "Local" },
                    a.createStudio,
                    a.updateStudio,
                    a.mergeStudioStashIDs,
                    () => {},
                    () => {},
                    () => {},
                    () => {},
                    () => (tagged = true),
                    () => "boom"
                );
                await fn(inputs.input, inputs.parent);
                const pi2 = P.studioInputs(s, { ...ex }, {}, !ex.parent_id && !!s.parent, has, EP, NOW);
                const b = studioDeps(fail, throwParent);
                const out = await P.studioSave({ id: "21", name: "Local" }, pi2.input, pi2.parent, {
                    updateStudio: b.updateStudio,
                    createStudio: b.createStudio,
                    mergeStudioStashIDs: b.mergeStudioStashIDs,
                    errorText: () => "boom",
                });
                const name = `studioSave s${si} ex${ei} has${+has} fail${+fail} throw${+throwParent}`;
                check(name + " calls", a.calls, b.calls);
                check(name + " ok", tagged, out.ok);
            }
        }
    }
}

/* ---------- tags ---------- */

const tags = [
    {
        name: "Blowjob",
        description: "Oral.",
        alias_list: ["BJ", "", "Oral sex"],
        parent: { stored_id: null, name: "Sex acts", description: "Category." },
        remote_site_id: "t-1",
    },
    { name: "Stored parent", description: null, alias_list: null, parent: { stored_id: "77", name: "Cat" }, remote_site_id: "t-2" },
    { name: "Orphan", alias_list: [], parent: null, remote_site_id: "t-3" },
    { name: "No remote", description: "d" },
    { name: "" },
];
const tagExcludes = [{}, { parent_ids: true }, { description: true, aliases: true }, { name: true }];

const tagModalSrc = show("components/Tagger/tags/TagModal.tsx");
const refTagInputs = build(
    ["tag", "existingParentId", "endpoint", "excluded", "parentExcluded", "createParentTag", "sendParentTag", "excludeFields", "onSave", "Date"],
    [slice(tagModalSrc, "function handleSave() {")],
    "handleSave();"
);
function stashTagInputs(tag, excluded, parentExcluded, createParent, existingParentId, endpoint) {
    let out;
    refTagInputs(
        tag,
        existingParentId,
        endpoint,
        { ...excluded },
        { ...parentExcluded },
        createParent,
        !existingParentId,
        ref.excludeFields,
        (input, parent) => (out = { input, parent }),
        FakeDate
    );
    return out;
}

for (const [ti, t] of tags.entries()) {
    for (const [ei, ex] of tagExcludes.entries()) {
        for (const [pi, pex] of [{}, { description: true }].entries()) {
            for (const createParent of [true, false]) {
                for (const existingParentId of [undefined, "88"]) {
                    for (const ep of [EP, undefined]) {
                        const name = `tagInputs t${ti} ex${ei} pex${pi} cp${+createParent} epid${existingParentId ? 1 : 0} ep${ep ? 1 : 0}`;
                        const fa = () => stashTagInputs(t, ex, pex, createParent, existingParentId, ep);
                        const fb = () => P.tagInputs(t, { ...ex }, { ...pex }, createParent, existingParentId, ep, NOW);
                        let threw = false;
                        try {
                            fa();
                        } catch {
                            threw = true;
                        }
                        if (threw) checkThrows(name, fa, fb);
                        else check(name, fa(), fb());
                    }
                }
            }
        }
    }
}

const tagDb = { "31": [{ endpoint: EP2, stash_id: "q", updated_at: "w" }] };
function tagDeps(fail, throwParent) {
    const calls = [];
    return {
        calls,
        updateTag: async (input) => {
            calls.push(["tagUpdate", JSON.parse(JSON.stringify(input))]);
            if (fail) return { data: { tagUpdate: null }, errors: [{ message: "UNIQUE constraint failed: tags.name" }] };
            return { data: { tagUpdate: { id: input.id } } };
        },
        createTag: async ({ variables }) => {
            calls.push(["tagCreate", JSON.parse(JSON.stringify(variables.input))]);
            if (throwParent) throw new Error("boom");
            return { data: { tagCreate: { id: "901" } } };
        },
        mergeTagStashIDs: async (id, newIds) => ref.mergeStashIDs(tagDb[id] || [], newIds),
    };
}

/* tags/StashSearchResult handleSave */
const tagResultSrc = show("components/Tagger/tags/StashSearchResult.tsx");
const refTagMatch = build(
    ["tag", "createTag", "updateTag", "mergeTagStashIDs", "handleSaveError", "setError", "setModalTag", "setSaveState", "onTagTagged", "apolloError"],
    [slice(tagResultSrc, "const handleSave = async (")],
    "return handleSave;"
);
/* TagTagger handleTagUpdate */
const tagTaggerSrc = show("components/Tagger/tags/TagTagger.tsx");
const refTagRefresh = build(
    ["modalTag", "setModalTag", "createTag", "updateTag", "mergeTagStashIDs", "handleSaveError", "apolloError", "uniq"],
    [slice(tagTaggerSrc, "const handleTagUpdate = async (")],
    "return handleTagUpdate;"
);
const lodashUniq = (a) => a.filter((x, i) => a.indexOf(x) === i);

const existingTag = { id: "31", name: "Local tag", parents: [{ id: "5" }, { id: "77" }] };
for (const [ti, t] of tags.entries()) {
    if (!t.name) continue;
    for (const [ei, ex] of tagExcludes.entries()) {
        for (const existingParentId of [undefined, "88"]) {
            for (const [fail, throwParent] of [
                [false, false],
                [true, false],
                [false, true],
            ]) {
                const cp = !ex.parent_ids && !!t.parent;
                const ia = stashTagInputs(t, ex, {}, cp, existingParentId, EP);
                const a = tagDeps(fail, throwParent);
                let tagged = false;
                const fnA = refTagMatch(existingTag, a.createTag, a.updateTag, a.mergeTagStashIDs, () => {}, () => {}, () => {}, () => {}, () => (tagged = true), () => "boom");
                await fnA(ia.input, ia.parent);
                const ib = P.tagInputs(t, { ...ex }, {}, cp, existingParentId, EP, NOW);
                const b = tagDeps(fail, throwParent);
                const out = await P.tagMatchSave(existingTag, ib.input, ib.parent, {
                    updateTag: b.updateTag,
                    createTag: b.createTag,
                    mergeTagStashIDs: b.mergeTagStashIDs,
                    errorText: () => "boom",
                });
                const name = `tagMatchSave t${ti} ex${ei} epid${existingParentId ? 1 : 0} fail${+fail} throw${+throwParent}`;
                check(name + " calls", a.calls, b.calls);
                check(name + " ok", tagged, out.ok);

                const ra = stashTagInputs(t, ex, {}, cp, existingParentId, EP);
                const c = tagDeps(fail, throwParent);
                const fnC = refTagRefresh(
                    { existingTag, scrapedTag: { ...t, stored_id: existingTag.id } },
                    () => {},
                    c.createTag,
                    c.updateTag,
                    c.mergeTagStashIDs,
                    () => {},
                    () => "boom",
                    lodashUniq
                );
                await fnC(ra.input, ra.parent);
                const rb = P.tagInputs(t, { ...ex }, {}, cp, existingParentId, EP, NOW);
                const d = tagDeps(fail, throwParent);
                await P.tagRefreshSave(existingTag, t.name, rb.input, rb.parent, {
                    updateTag: d.updateTag,
                    createTag: d.createTag,
                    mergeTagStashIDs: d.mergeTagStashIDs,
                    errorText: () => "boom",
                });
                check(`tagRefreshSave t${ti} ex${ei} epid${existingParentId ? 1 : 0} fail${+fail} throw${+throwParent}`, c.calls, d.calls);
            }
        }
    }
}

/* ---------- batch jobs ---------- */

const studioTaggerSrc = show("components/Tagger/studios/StudioTagger.tsx");
const batchCases = ["", "Mia Skye, Lena", " , ", "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee, Name", "0190a9e2-1b2c-7d3e-8f4a-5b6c7d8e9f00"];
const kinds = [
    ["performer", perfTaggerSrc, "mutateStashBoxBatchPerformerTag", "stashBoxBatchPerformerTag", "excludedPerformerFields"],
    ["studio", studioTaggerSrc, "mutateStashBoxBatchStudioTag", "stashBoxBatchStudioTag", "excludedStudioFields"],
    ["tag", tagTaggerSrc, "mutateStashBoxBatchTagTag", "stashBoxBatchTagTag", "excludedTagFields"],
];
for (const [kind, src, mut, , cfgKey] of kinds) {
    const add = build(
        ["selectedEndpoint", "selectedEndpointIndex", "separateNamesAndStashIds", mut, "setBatchJobID", "config"],
        [slice(src, "async function batchAdd(")],
        "return batchAdd;"
    );
    const upd = build(
        ["selectedEndpoint", "selectedEndpointIndex", mut, "setBatchJobID", "config"],
        [slice(src, "async function batchUpdate(")],
        "return batchUpdate;"
    );
    for (const cfg of [{}, { [cfgKey]: ["name", "image"] }]) {
        for (const createParent of [true, false]) {
            for (const text of batchCases) {
                let sent = null;
                const fn = add({ endpoint: EP }, 1, ref.separateNamesAndStashIds, async (input) => {
                    sent = input;
                    return { data: {} };
                }, () => {}, cfg);
                await fn(text, createParent);
                check(`batchAdd ${kind} "${text}" cp${+createParent}`, sent, P.batchAddInput(kind, text, 1, cfg[cfgKey], createParent));
            }
            for (const ids of [undefined, ["1", "2"]]) {
                for (const refresh of [true, false]) {
                    let sent = null;
                    const fn = upd({ endpoint: EP }, 0, async (input) => {
                        sent = input;
                        return { data: {} };
                    }, () => {}, cfg);
                    await fn(ids, refresh, createParent);
                    check(
                        `batchUpdate ${kind} ids${ids ? 2 : 0} r${+refresh} cp${+createParent}`,
                        sent,
                        P.batchUpdateInput(kind, ids, 0, refresh, cfg[cfgKey], createParent)
                    );
                }
            }
        }
    }
}

/* ---------- the scene tagger (parity-scenes.mjs) ---------- */
const { sceneParity } = await import(pathToFileURL(join(here, "parity-scenes.mjs")).href);
await sceneParity({ show, slice, matchClose, check, ts, tmp, here, NOW, GQL, FakeDate, ref });

console.log(`parity: ${pass} equal, ${fail} different (Stash ${TAG})`);
process.exit(fail ? 1 : 0);
