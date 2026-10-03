/*
   Parity, scene tagger: src/tagger/scenes/port.ts against Stash v0.31.1.

   Called from parity.mjs with its helpers. Same method: the Stash text is
   sliced out of the tag with git show, its types stripped (JSX compiled
   against a recording createElement where the function draws markup),
   and run beside the port on the same records. What is compared is what
   would be sent (mutation inputs, in order), what the page's results
   become after each write, and the numbers the desk shows as evidence.
*/
import { writeFileSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

export async function sceneParity(h) {
    const { show, slice, matchClose, check, ts, tmp, here, NOW, GQL, FakeDate, ref } = h;

    /* ---------- the port ---------- */
    const portTs = readFileSync(join(here, "../src/tagger/scenes/port.ts"), "utf8");
    const portJs = ts
        .transpileModule(portTs, { compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext } })
        .outputText.replace(/from\s+"\.\.\/builders"/g, 'from "./builders.mjs"');
    writeFileSync(join(tmp, "scene-port.mjs"), portJs);
    const S = await import(pathToFileURL(join(tmp, "scene-port.mjs")).href);

    /* ---------- Stash's text ---------- */
    const strip = (t) =>
        t
            .replace(/^import[\s\S]*?;\s*$/gm, "")
            .replace(/^export\s+(?=(const|function|async|let|type|interface))/gm, "");
    const tsx = (text) =>
        ts.transpileModule(text, {
            fileName: "x.tsx",
            compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.None, jsx: ts.JsxEmit.React, removeComments: true },
        }).outputText;
    const run = (params, text, ret, args) => new Function(...params, tsx(text) + "\n" + ret)(...args);

    /* A createElement that keeps the tree, so the JSX functions can be
       read for what they decided to show. */
    const React = {
        createElement: (type, props, ...children) => ({ type: typeof type === "string" ? type : type && type.name, props: props || {}, children }),
        Fragment: "Fragment",
    };
    function FormattedMessage() {}
    function Icon() {}
    function SuccessIcon() {}
    function HoverPopover() {}
    const messages = (node, out = []) => {
        if (!node || typeof node !== "object") return out;
        if (Array.isArray(node)) {
            node.forEach((n) => messages(n, out));
            return out;
        }
        if (node.type === "FormattedMessage") {
            const v = {};
            Object.keys(node.props.values || {}).forEach((k) => {
                const x = node.props.values[k];
                v[k] = x && typeof x === "object" ? x.props.id : x;
            });
            out.push({ id: node.props.id, values: v });
        }
        messages(node.props && node.props.children, out);
        messages(node.children, out);
        if (node.props && node.props.content) messages(node.props.content, out);
        return out;
    };

    const hamming = strip(show("utils/hamming.ts"));
    const taggerUtils = strip(show("components/Tagger/utils.ts"));
    const sceneUtils = strip(show("components/Tagger/scenes/utils.ts"));
    const ssr = show("components/Tagger/scenes/StashSearchResult.tsx");
    const ctx = show("components/Tagger/context.tsx");
    const linkTag = show("components/Shared/ScrapeDialog/CreateLinkTagDialog.tsx");
    const filesSrc = show("core/files.ts");
    const textSrc = show("utils/text.ts");

    const U = run(
        ["GQL", "TextUtils"],
        hamming + "\n" + taggerUtils + "\n" + sceneUtils + "\n" + strip(slice(filesSrc, "export function objectPath")),
        "return { distance, prepareQueryString, parsePath, compareScenesForSort, objectPath };",
        [GQL, {}]
    );
    const fileNameFromPath = run([], textSrc.match(/const fileNameFromPath = [\s\S]*?\n};/)[0], "return fileNameFromPath;", []);
    const objectTitle = run(["TextUtils"], strip(slice(filesSrc, "export function objectTitle")), "return objectTitle;", [{ fileNameFromPath }]);

    /* StashSearchResult's top-level helpers, JSX and all. */
    const evidence = run(
        ["React", "FormattedMessage", "Icon", "SuccessIcon", "HoverPopover", "distance", "faCheckCircle", "faTriangleExclamation", "faXmark"],
        [
            slice(ssr, "const getDurationIcon = ("),
            ";",
            slice(ssr, "const getDurationStatus = ("),
            ";",
            slice(ssr, "function matchPhashes("),
            slice(ssr, "const getFingerprintStatus = ("),
            ";",
        ].join("\n"),
        "return { getDurationStatus, matchPhashes, getFingerprintStatus };",
        [React, FormattedMessage, Icon, SuccessIcon, HoverPopover, U.distance, {}, {}, {}]
    );

    /* The bodies of StashSearchResult's useCallback / useMemo arrows. */
    function arrowIn(text, marker) {
        const at = text.indexOf(marker);
        if (at < 0) throw new Error("marker not found: " + marker);
        const arrow = text.indexOf("() =>", at);
        const brace = text.indexOf("{", arrow);
        const between = text.slice(arrow + 5, brace);
        if (between.trim() === "") return text.slice(arrow, matchClose(text, brace, "{", "}") + 1);
        throw new Error("expression arrow at " + marker);
    }
    const uniq = (a) => a.filter((x, i) => a.indexOf(x) === i);
    const refInitialTags = (stashScene, scene, config) =>
        run(["stashScene", "scene", "config", "uniq"], "const f = " + arrowIn(ssr, "const getInitialTags = useCallback(") + ";", "return f();", [
            stashScene,
            scene,
            config,
            uniq,
        ]);
    const perfMemo = ssr.match(/const performers = useMemo\(\s*\(\) =>([\s\S]*?),\s*\[scene, performerGenders\]/)[1];
    const refPerformers = (scene, config) =>
        run(["scene", "performerGenders", "stringToGender"], "const f = () => " + perfMemo + ";", "return f();", [
            scene,
            config.performerGenders || [
                GQL.GenderEnum.Female,
                GQL.GenderEnum.Male,
                GQL.GenderEnum.TransgenderFemale,
                GQL.GenderEnum.TransgenderMale,
                GQL.GenderEnum.Intersex,
                GQL.GenderEnum.NonBinary,
            ],
            ref.stringToGender,
        ]);
    const refInitialPerformers = (performers) =>
        run(["performers"], "const f = " + arrowIn(ssr, "const getInitialPerformers = useCallback(") + ";", "return f();", [performers]);
    const refInitialStudio = (stashScene, scene) =>
        run(["stashScene", "scene"], "const f = " + arrowIn(ssr, "const getInitialStudio = useCallback(") + ";", "return f();", [stashScene, scene]);

    /* ---------- samples ---------- */
    const EP = "https://stashdb.org/graphql";
    const EP2 = "https://pmvstash.org/graphql";
    const PH1 = "a1b2c3d4e5f60718";
    const PH1near = "a1b2c3d4e5f60719"; // 1 bit off
    const PH2 = "ffffffff00000000";
    const local = (o) => ({
        id: "100",
        title: null,
        code: null,
        details: null,
        director: null,
        urls: [],
        date: null,
        files: [],
        studio: null,
        tags: [],
        performers: [],
        stash_ids: [],
        ...o,
    });
    const locals = [
        local({
            files: [
                { path: "C:\\Media\\Studio X\\2021.03.04 Mia Skye - Hot Day 1080p.mp4", duration: 1800, fingerprints: [{ type: "phash", value: PH1 }, { type: "oshash", value: "os1" }] },
                { path: "C:\Media\extra.mp4", duration: 1787.6, fingerprints: [{ type: "phash", value: "0000000000000000" }] },
            ],
        }),
        local({
            id: "101",
            title: "Existing Title",
            code: "ABC-123",
            details: "Mine.",
            director: "Me",
            urls: ["https://mine.example/1", "https://shared.example/x"],
            date: "2020-01-01",
            studio: { id: "5", name: "Studio X" },
            tags: [{ id: "1", name: "A" }, { id: "2", name: "B" }],
            performers: [{ id: "7", name: "Mia Skye" }],
            stash_ids: [
                { endpoint: EP2, stash_id: "other", updated_at: "2024-01-01T00:00:00Z" },
                { endpoint: EP, stash_id: "old", updated_at: "2023-01-01T00:00:00Z" },
            ],
            files: [
                { path: "/mnt/porn/Studio X/[KTR] mia.skye.21.03.04.hot.day.XXX.720p.mkv", duration: 1795, fingerprints: [{ type: "md5", value: "md5a" }] },
                { path: "/mnt/porn/dupe.mp4", duration: 1200, fingerprints: [{ type: "phash", value: PH2 }] },
            ],
        }),
        local({ id: "102", files: [{ path: "\\\\nas\\share\\JAV\\ABP-123z Something.mp4", duration: 0, fingerprints: [] }] }),
        local({ id: "103", date: "2022-02-02", studio: { id: "9", name: "Brand" }, performers: [{ id: "1", name: "Ann" }, { id: "2", name: "Bo" }], title: "Ti-tle: Part #2!", files: [] }),
        local({ id: "104", files: [{ path: "Dec 5, 2019 thing.mp4", duration: 60, fingerprints: [] }] }),
        local({ id: "105", files: [{ path: "/a/b/../c/5 March 2018.mov", duration: 61, fingerprints: [] }] }),
    ];
    const scraped = [
        {
            title: "Hot Day",
            code: "HD-1",
            details: "Theirs.",
            director: "Them",
            urls: ["https://shared.example/x", "https://theirs.example/2"],
            date: "2021-03-04",
            image: "https://img.example/cover.jpg",
            remote_site_id: "scene-1",
            studio: { stored_id: "5", name: "Studio X", remote_site_id: "st-1", parent: { stored_id: null, name: "Network", remote_site_id: "net-1" } },
            tags: [
                { stored_id: "2", name: "B" },
                { stored_id: "3", name: "C" },
                { stored_id: null, name: "New Tag", remote_site_id: "t-9" },
                { stored_id: null, name: "Bare" },
            ],
            performers: [
                { stored_id: "7", name: "Mia Skye", gender: "FEMALE", remote_site_id: "p-1" },
                { stored_id: null, name: "Guy", gender: "MALE", remote_site_id: "p-2" },
                { stored_id: null, name: "Anon" },
                { stored_id: "8", name: "Tess", gender: "transgender female", remote_site_id: "p-3" },
            ],
            fingerprints: [
                { hash: PH1near, algorithm: "PHASH", duration: 1801 },
                { hash: "os1", algorithm: "OSHASH", duration: 1799 },
                { hash: "md5a", algorithm: "MD5", duration: 1700 },
                { hash: PH2, algorithm: "PHASH", duration: 1200 },
                { hash: "a1b2c3d4e5f607e7", algorithm: "PHASH", duration: 1793.4 },
                { hash: "a1b2c3d4e5f606e7", algorithm: "PHASH", duration: 1811.9 },
            ],
            resolved: true,
        },
        { title: null, urls: null, date: null, remote_site_id: null, studio: null, tags: null, performers: null, fingerprints: [], image: null, resolved: true },
        {
            title: "Other",
            details: null,
            code: null,
            urls: [],
            remote_site_id: "scene-2",
            image: "https://img.example/small.jpg",
            duration: 1802,
            studio: { stored_id: null, name: "Fresh", remote_site_id: "st-2", parent: null },
            tags: [{ stored_id: "1", name: "A" }],
            performers: [{ stored_id: null, name: "Mia Skye", gender: "Female", remote_site_id: "p-1" }],
            fingerprints: [{ hash: "zz", algorithm: "OSHASH", duration: 50 }],
            resolved: true,
        },
        { title: "No prints", urls: ["https://u"], remote_site_id: "scene-3", fingerprints: null, tags: [], performers: [], resolved: true },
        { title: "Edge", remote_site_id: "scene-4", fingerprints: [{ hash: "a1b2c3d4e5f607e7", algorithm: "PHASH", duration: 1800 }], resolved: true },
        { title: "Near", remote_site_id: "scene-5", fingerprints: [{ hash: PH1near, algorithm: "PHASH", duration: 1500 }], resolved: true },
    ];
    const configs = [
        { blacklist: ["\\sXXX\\s", "1080p", "720p", "2160p", "KTR", "RARBG", "\\scom\\s", "\\[", "\\]"], mode: "auto", setCoverImage: true, setTags: true, tagOperation: "merge", fingerprintQueue: {}, markSceneAsOrganizedOnSave: false },
        { blacklist: ["[", "1080p"], mode: "filename", setCoverImage: false, setTags: true, tagOperation: "overwrite", fingerprintQueue: { [EP]: ["9"] }, markSceneAsOrganizedOnSave: true, performerGenders: ["FEMALE", "TRANSGENDER_FEMALE"] },
        { blacklist: [], mode: "path", setCoverImage: true, setTags: false, tagOperation: "merge", fingerprintQueue: {}, performerGenders: [] },
        { blacklist: ["\\."], mode: "dir", setCoverImage: true, setTags: true, tagOperation: "merge", fingerprintQueue: {} },
        { blacklist: [], mode: "metadata", setCoverImage: true, setTags: true, tagOperation: "merge", fingerprintQueue: {} },
    ];

    /* ---------- query, sort, evidence ---------- */
    for (const [li, l] of locals.entries()) {
        const p = U.parsePath(U.objectPath(l));
        check(`parsePath s${li}`, p, S.parsePath(S.objectPath(l)));
        check(`objectTitle s${li}`, objectTitle(l), S.objectTitle(l));
        for (const [ci, c] of configs.entries()) {
            check(`query s${li} c${ci}`, U.prepareQueryString(l, p.paths, p.file, c.mode, c.blacklist), S.defaultQuery(l, c));
        }
        const order = (cmp) =>
            scraped
                .map((s, i) => ({ s, i }))
                .slice()
                .sort((a, b) => cmp(l, a.s, b.s))
                .map((x) => x.i);
        check(`sort s${li}`, order(U.compareScenesForSort), order(S.compareScenesForSort));
        for (const [si, s] of scraped.entries()) {
            for (const f of l.files.concat([{ duration: 0 }, { duration: 1803 }])) {
                const msgs = messages(evidence.getDurationStatus(s, f.duration));
                const st = S.durationStatus(s, f.duration);
                const want =
                    st === null
                        ? []
                        : st.kind === "matches"
                          ? [{ id: "component_tagger.results.fp_matches_multi", values: { matchCount: st.matchCount, durationsLength: st.durationsLength } }]
                          : st.kind === "match"
                            ? [{ id: "component_tagger.results.fp_matches", values: {} }]
                            : [{ id: "component_tagger.results.duration_off", values: { number: st.number } }];
                check(`duration s${li} r${si} d${f.duration}`, msgs, want);
            }
            const fmsgs = messages(evidence.getFingerprintStatus(s, l)).filter((m) => m.id !== "media_info.phash" && m.id !== "media_info.md5");
            const fs = S.fingerprintStatus(s, l);
            const fwant = [];
            if (fs.phashMatches.length > 1) fwant.push({ id: "component_tagger.results.phash_matches", values: { count: fs.phashMatches.length } });
            else if (fs.phashMatches.length === 1) fwant.push({ id: "component_tagger.results.hash_matches", values: { hash_type: "media_info.phash" } });
            if (fs.checksumMatch) fwant.push({ id: "component_tagger.results.hash_matches", values: { hash_type: "media_info.md5" } });
            check(`fingerprints s${li} r${si}`, fmsgs, fwant);
            const allPh = l.files.reduce((pv, cv) => pv.concat(cv.fingerprints.filter((x) => x.type === "phash")), []);
            check(`matchPhashes s${li} r${si}`, evidence.matchPhashes(allPh, s.fingerprints ?? []), S.matchPhashes(allPh, s.fingerprints ?? []));
        }
    }

    /* ---------- the save ---------- */
    const refHandleSave = (closure) =>
        run(
            ["excludedFields", "config", "scene", "stashScene", "performerIDs", "studioID", "tagIDs", "currentSource", "saveScene", "uniq", "fetch", "blobToBase64", "Date"],
            slice(ssr, "async function handleSave() {"),
            "return handleSave;",
            closure
        );
    const fetchOf = (size, status) => async () => ({ status, blob: async () => ({ size }) });
    const b64 = async (b) => "data:image/jpeg;base64,SIZE" + b.size;
    const exclusions = [
        {},
        { title: true, url: true },
        { stash_ids: true, cover_image: true },
        { date: true, details: true, code: true, director: true, url: false },
    ];
    let saves = 0;
    for (const [li, l] of locals.entries()) {
        for (const [si, s] of scraped.entries()) {
            for (const [ci, c] of configs.entries()) {
                const perfs = refPerformers(s, c);
                check(`performers s${li} r${si} c${ci}`, perfs, S.filterPerformers(s, c, GQL.GenderEnum));
                let tagsA = null;
                let tagsB = null;
                try {
                    tagsA = refInitialTags(l, s, c);
                } catch (e) {
                    tagsA = "throws " + e.message;
                }
                try {
                    tagsB = S.initialTags(l, s, c);
                } catch (e) {
                    tagsB = "throws " + e.message;
                }
                check(`initialTags s${li} r${si} c${ci}`, tagsA, tagsB);
                const pids = refInitialPerformers(perfs);
                check(`initialPerformers s${li} r${si} c${ci}`, pids, S.initialPerformers(perfs));
                const sid = refInitialStudio(l, s);
                check(`initialStudio s${li} r${si}`, sid, S.initialStudio(l, s));
                if (typeof tagsA !== "object") continue;
                for (const [ei, ex] of exclusions.entries()) {
                    for (const [fi, fetchImpl] of [fetchOf(50000, 200), fetchOf(900, 200), fetchOf(50000, 404)].entries()) {
                        for (const ep of [EP, undefined]) {
                            /* A hand-edited performer list and studio, as the
                               author would leave them. */
                            for (const edit of [false, true]) {
                                const pIDs = edit ? pids.map((x, i) => (i === 1 ? "77" : x)) : pids;
                                const stID = edit ? undefined : sid;
                                let sent = null;
                                const save = refHandleSave([
                                    { ...ex },
                                    c,
                                    s,
                                    l,
                                    pIDs,
                                    stID,
                                    tagsA,
                                    { sourceInput: { stash_box_endpoint: ep } },
                                    async (input, q) => {
                                        sent = { input: JSON.parse(JSON.stringify({ ...input, organized: c?.markSceneAsOrganizedOnSave || undefined })), q };
                                    },
                                    uniq,
                                    fetchImpl,
                                    b64,
                                    FakeDate,
                                ]);
                                await save();
                                const img = await S.coverImageData(s, { ...ex }, c, fetchImpl, b64);
                                const out = S.sceneSaveInput(l, s, { ...ex }, img, pIDs, stID, tagsA, ep, NOW);
                                const got = { input: JSON.parse(JSON.stringify(S.saveSceneInput(out.input, c))), q: out.queueFingerprint };
                                check(`sceneSave s${li} r${si} c${ci} ex${ei} f${fi} ep${ep ? 1 : 0} e${+edit}`, sent, got);
                                saves++;
                            }
                        }
                    }
                }
            }
        }
    }

    /* ---------- context.tsx: queue, creates, links ---------- */
    const ctxNames = [
        "queueFingerprintSubmission",
        "clearSubmissionQueue",
        "saveScene",
        "mapResults",
        "createNewTag",
        "createNewPerformer",
        "linkPerformer",
        "createNewStudio",
        "updateExistingStudio",
        "linkStudio",
        "updateExistingTag",
    ];
    const ctxText = ctxNames
        .map((n) => {
            const m = n === "saveScene" || n.startsWith("create") || n.startsWith("link") || n.startsWith("updateExisting") ? "async function " + n + "(" : "function " + n + "(";
            return slice(ctx, m);
        })
        .join("\n");
    function makeCtx(state) {
        const calls = [];
        const mut = (key, id) => async (o) => {
            calls.push([key, JSON.parse(JSON.stringify(o.variables.input))]);
            if (state.fail === key) throw new Error("boom " + key);
            return { data: { [key]: { id: o.variables.input.id || id } } };
        };
        const env = {
            React,
            config: state.config,
            setConfig: (c) => calls.push(["setConfig", JSON.parse(JSON.stringify(c))]),
            currentSource: { sourceInput: { stash_box_endpoint: state.ep } },
            searchResults: state.searchResults,
            setSearchResults: (v) => {
                state.after = typeof v === "function" ? v(state.searchResults) : v;
                state.searchResults = state.after;
            },
            setLoading: () => {},
            Toast: { success: () => {}, error: (e) => calls.push(["toast", String(e && e.message ? e.message : e)]) },
            updateScene: mut("sceneUpdate", "s"),
            createTag: mut("tagCreate", "tag-new"),
            createPerformer: mut("performerCreate", "perf-new"),
            updatePerformer: mut("performerUpdate", "p"),
            createStudio: mut("studioCreate", "studio-new"),
            updateStudio: mut("studioUpdate", "st"),
            updateTag: mut("tagUpdate", "t"),
            queryFindPerformer: async (id) => ({ data: { findPerformer: { id, stash_ids: state.entityIds || [] } } }),
            queryFindStudio: async (id) => ({ data: { findStudio: { id, stash_ids: state.entityIds || [] } } }),
            mergeStudioStashIDs: async (id, ids) => ref.mergeStashIDs(state.entityIds || [], ids),
            clearSearchResults: (id) => calls.push(["clear", id]),
            Date: FakeDate,
        };
        const names = Object.keys(env);
        const fns = run(names, ctxText, "return {" + ctxNames.join(",") + "};", names.map((n) => env[n]));
        return { fns, calls, env };
    }
    const toMap = (sr) => {
        const o = {};
        Object.keys(sr).forEach((k) => (o[k] = sr[k].results));
        return o;
    };
    const pageResults = () => ({ "100": { results: JSON.parse(JSON.stringify(scraped)) }, "101": { results: JSON.parse(JSON.stringify(scraped.slice(0, 3))) } });

    for (const ep of [EP, undefined]) {
        for (const entityIds of [[], [{ endpoint: EP2, stash_id: "x", updated_at: "u" }, { endpoint: EP, stash_id: "y" }]]) {
            for (const config of configs.slice(0, 2)) {
                /* saveScene + queue */
                for (const fail of [null, "sceneUpdate"]) {
                    const st = { config, ep, searchResults: pageResults(), fail, entityIds };
                    const c = makeCtx(st);
                    const { input, queueFingerprint } = S.sceneSaveInput(locals[1], scraped[0], {}, undefined, ["7"], "5", ["1"], ep, NOW);
                    await c.fns.saveScene(input, queueFingerprint);
                    const mine = [];
                    try {
                        if (fail) throw new Error("boom sceneUpdate");
                        mine.push(["sceneUpdate", JSON.parse(JSON.stringify(S.saveSceneInput(input, config)))]);
                        if (queueFingerprint && ep) mine.push(["setConfig", JSON.parse(JSON.stringify(S.queueFingerprint(config, ep, input.id)))]);
                        mine.push(["clear", input.id]);
                    } catch (e) {
                        mine.push(["sceneUpdate", JSON.parse(JSON.stringify(S.saveSceneInput(input, config)))]);
                        mine.push(["toast", e.message]);
                    }
                    check(`ctx saveScene ep${ep ? 1 : 0} f${fail ? 1 : 0} ids${entityIds.length}`, c.calls, mine);
                }
                {
                    const st = { config, ep, searchResults: pageResults(), entityIds };
                    const c = makeCtx(st);
                    c.fns.clearSubmissionQueue();
                    check(`ctx clearQueue ep${ep ? 1 : 0}`, c.calls, ep ? [["setConfig", S.clearQueue(config, ep)]] : []);
                }
                /* creates and links, each against the whole page's results */
                const ops = [
                    ["createNewTag", (f) => f.createNewTag(scraped[0].tags[2], S.tagCreateInput(scraped[0].tags[2], ep)), (m) => S.afterTagCreate(m, scraped[0].tags[2], "tag-new"), [["tagCreate", S.tagCreateInput(scraped[0].tags[2], ep)]]],
                    ["createNewTag bare", (f) => f.createNewTag(scraped[0].tags[3], S.tagCreateInput(scraped[0].tags[3], ep)), (m) => S.afterTagCreate(m, scraped[0].tags[3], "tag-new"), [["tagCreate", S.tagCreateInput(scraped[0].tags[3], ep)]]],
                    ["createNewPerformer", (f) => f.createNewPerformer(scraped[0].performers[1], { name: "Guy" }), (m) => S.afterPerformerCreate(m, scraped[0].performers[1], "perf-new"), [["performerCreate", { name: "Guy" }]]],
                    ["createNewPerformer by name", (f) => f.createNewPerformer(scraped[0].performers[2], { name: "Anon" }), (m) => S.afterPerformerCreate(m, scraped[0].performers[2], "perf-new"), [["performerCreate", { name: "Anon" }]]],
                    [
                        "linkPerformer",
                        (f) => f.linkPerformer(scraped[0].performers[1], "42"),
                        (m) => (ep ? S.afterPerformerLink(m, scraped[0].performers[1], "42") : m),
                        ep ? [["performerUpdate", { id: "42", stash_ids: S.linkStashIds({ stash_ids: entityIds }, "p-2", ep, NOW) }]] : [],
                    ],
                    ["linkPerformer no remote", (f) => f.linkPerformer(scraped[0].performers[2], "42"), (m) => m, []],
                    ["createNewStudio", (f) => f.createNewStudio(scraped[2].studio, { name: "Fresh" }), (m) => S.afterStudioCreate(m, scraped[2].studio, "studio-new"), [["studioCreate", { name: "Fresh" }]]],
                    ["createNewStudio parent", (f) => f.createNewStudio(scraped[0].studio.parent, { name: "Network" }), (m) => S.afterStudioCreate(m, scraped[0].studio.parent, "studio-new"), [["studioCreate", { name: "Network" }]]],
                    [
                        "linkStudio",
                        (f) => f.linkStudio(scraped[2].studio, "55"),
                        (m) => (ep ? S.afterStudioLink(m, scraped[2].studio, "55") : m),
                        ep ? [["studioUpdate", { id: "55", stash_ids: S.linkStashIds({ stash_ids: entityIds }, "st-2", ep, NOW) }]] : [],
                    ],
                    [
                        "updateExistingStudio",
                        (f) => f.updateStudio({ id: "60", name: "Network", stash_ids: [{ endpoint: EP, stash_id: "scene-1" }] }),
                        (m) => S.afterStudioUpdate(m, { stash_ids: [{ endpoint: EP, stash_id: "scene-1" }] }, ep, "60"),
                        [["studioUpdate", { id: "60", name: "Network", stash_ids: [{ endpoint: EP, stash_id: "scene-1" }] }]],
                    ],
                    [
                        "updateExistingTag",
                        (f) => f.updateTag(scraped[0].tags[2], { id: "70", aliases: ["New Tag"] }),
                        (m) => S.afterTagUpdate(m, scraped[0].tags[2], { id: "70" }),
                        [["tagUpdate", { id: "70", aliases: ["New Tag"] }]],
                    ],
                    [
                        "updateExistingTag no remote",
                        (f) => f.updateTag(scraped[0].tags[3], { id: "71" }),
                        (m) => S.afterTagUpdate(m, scraped[0].tags[3], { id: "71" }),
                        [["tagUpdate", { id: "71" }]],
                    ],
                ];
                for (const [name, act, mine, sentMine] of ops) {
                    const st = { config, ep, searchResults: pageResults(), entityIds };
                    const before = toMap(st.searchResults);
                    const c = makeCtx(st);
                    if (name === "updateExistingStudio") c.fns.updateStudio = c.fns.updateExistingStudio;
                    if (name.startsWith("updateExistingTag")) c.fns.updateTag = c.fns.updateExistingTag;
                    await act(c.fns);
                    const after = st.after ? toMap(st.after) : before;
                    check(`ctx ${name} ep${ep ? 1 : 0} ids${entityIds.length} sent`, c.calls.filter((x) => x[0] !== "toast"), sentMine);
                    check(`ctx ${name} ep${ep ? 1 : 0} ids${entityIds.length} results`, after, mine(before));
                }
            }
        }
    }

    /* ---------- StashSearchResult: tag create, studio create sequence ---------- */
    const refOnCreateTag = (ep, tagIDs) => {
        const out = { created: null, tags: null };
        const fn = run(
            ["currentSource", "createNewTag", "setTagIDs", "tagIDs"],
            slice(ssr, "async function onCreateTag("),
            "return onCreateTag;",
            [{ sourceInput: { stash_box_endpoint: ep } }, async (t, input) => ((out.created = JSON.parse(JSON.stringify(input))), "nt"), (v) => (out.tags = v), tagIDs]
        );
        return { fn, out };
    };
    for (const ep of [EP, undefined]) {
        for (const t of scraped[0].tags) {
            for (const given of [undefined, { name: "Renamed", aliases: [t.name] }]) {
                const r = refOnCreateTag(ep, ["1"]);
                await r.fn(t, given ? { ...given } : undefined);
                check(`onCreateTag ${t.name} ep${ep ? 1 : 0} g${given ? 1 : 0}`, r.out, {
                    created: JSON.parse(JSON.stringify(S.tagCreateInput(t, ep, given ? { ...given } : undefined))),
                    tags: ["1", "nt"],
                });
            }
        }
    }
    const refStudioSeq = (calls) =>
        run(
            ["updateStudio", "createNewStudio"],
            slice(ssr, "async function studioModalCallback("),
            "return studioModalCallback;",
            [async (i) => calls.push(["update", JSON.parse(JSON.stringify(i))]), async (s, i) => (calls.push(["create", s.name, JSON.parse(JSON.stringify(i))]), "id-" + s.name)]
        );
    const studios = [scraped[0].studio, scraped[2].studio, { name: "Kid", parent: { stored_id: "88", name: "Dad" } }];
    for (const [i, st] of studios.entries()) {
        for (const toCreate of [undefined, { name: st.name }, { name: st.name, parent_id: "88" }]) {
            for (const parentInput of [undefined, { name: "P" }]) {
                const a = [];
                await refStudioSeq(a)(st, toCreate ? { ...toCreate } : undefined, parentInput);
                const b = [];
                await S.studioModalSequence(st, toCreate ? { ...toCreate } : undefined, parentInput, {
                    updateStudio: async (x) => void b.push(["update", JSON.parse(JSON.stringify(x))]),
                    createNewStudio: async (s, x) => (b.push(["create", s.name, JSON.parse(JSON.stringify(x))]), "id-" + s.name),
                });
                check(`studioModal st${i} c${toCreate ? Object.keys(toCreate).length : 0} p${parentInput ? 1 : 0}`, a, b);
            }
        }
    }

    /* ---------- CreateLinkTagDialog ---------- */
    const refLink = (state) => {
        let res = null;
        run(
            ["createNew", "name", "tag", "addAsAlias", "endpoint", "existingTag", "onClose"],
            slice(linkTag, "function handleTagSave() {"),
            "handleTagSave();",
            [state.createNew, state.name, state.tag, state.addAsAlias, state.endpoint, state.existingTag, (r) => (res = JSON.parse(JSON.stringify(r)))]
        );
        return res;
    };
    for (const tag of scraped[0].tags) {
        for (const ep of [EP, undefined]) {
            for (const createNew of [true, false]) {
                for (const name of [tag.name, "Other"]) {
                    for (const existingTag of [null, { id: "9", aliases: ["x"], stash_ids: [{ endpoint: EP2, stash_id: "q" }] }, { id: "10" }]) {
                        const addAsAlias = S.linkTagCanAddAlias(tag, createNew, name);
                        const st = { createNew, name, tag, addAsAlias, endpoint: ep, existingTag };
                        check(
                            `linkTag ${tag.name} ep${ep ? 1 : 0} n${+createNew} ${name} e${existingTag ? existingTag.id : 0}`,
                            refLink(st),
                            JSON.parse(JSON.stringify(S.linkTagDialogInputs(tag, ep, createNew, name, existingTag, addAsAlias)))
                        );
                    }
                }
            }
        }
    }

    return { saves };
}
