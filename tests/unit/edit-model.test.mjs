// pages-create model.ts, the Edit page's half: the performer as the sheet
// holds it (draftFromPerformer), what counts as a change (changedFields),
// the custom fields as a write (customDiff: partial and remove, never
// full, never the card pictures' keys), the save itself (toUpdateInput:
// the id and the changed fields only) and a scraped record laid over the
// sheet (fillFromScraped). The smoke check edit/* runs the same rules
// against a real Stash; this file covers the corners.
import { test } from "node:test";
import assert from "node:assert/strict";
import { src } from "./lib/ts-hooks.mjs";

const M = await import(src("pages-create/src/create/model.ts"));

const PERFORMER = {
    id: "7",
    name: "Ada Example",
    disambiguation: "",
    urls: ["https://example.test/ada"],
    gender: "FEMALE",
    birthdate: "1990-04-02",
    ethnicity: null,
    country: "GB",
    eye_color: "Green",
    height_cm: 170,
    measurements: "34C-26-36",
    fake_tits: "",
    penis_length: null,
    circumcised: null,
    career_start: "2012",
    career_end: null,
    tattoos: "",
    piercings: "Navel",
    alias_list: ["Ada E", "A. Example"],
    ignore_auto_tag: false,
    image_path: "http://stash.local/performer/7/image",
    tags: [{ id: 3, name: "Blonde" }, { id: "11", name: "Tall" }],
    stash_ids: [{ endpoint: "https://box.test/graphql", stash_id: "abc", updated_at: "2026-01-01T00:00:00Z" }],
    details: "Some words.",
    death_date: null,
    hair_color: "Blonde",
    weight: 55,
    custom_fields: {
        refract_front: { url: "x", crop: [0, 0, 1, 1] },
        refract_back: "y",
        otherplugin_key: "kept",
        count: 5,
        flags: { a: 1, b: [1, 2] },
    },
};

const base = () => M.draftFromPerformer(PERFORMER);
const edit = (f) => {
    const d = base();
    f(d);
    return d;
};

// ── draftFromPerformer ───────────────────────────────────────────────────

test("the sheet holds the performer as text, with the card pictures' keys left out", () => {
    const d = base();
    assert.equal(d.name, "Ada Example");
    assert.equal(d.height_cm, "170");
    assert.equal(d.weight, "55");
    assert.equal(d.penis_length, "");
    assert.equal(d.ethnicity, "");
    assert.equal(d.career_end, "");
    assert.deepEqual(d.tags, [{ id: "3", name: "Blonde" }, { id: "11", name: "Tall" }]);
    assert.deepEqual(d.stash_ids, [{ endpoint: "https://box.test/graphql", stash_id: "abc", updated_at: "2026-01-01T00:00:00Z" }]);
    assert.deepEqual(Object.keys(d.custom_fields).sort(), ["count", "flags", "otherplugin_key"]);
    assert.equal(d.custom_fields.count, 5, "a number goes in as itself");
    assert.equal(d.custom_fields.flags, '{"a":1,"b":[1,2]}', "an object goes in as its JSON text");
    assert.equal(M.isCardPictureField("refract_front"), true);
    assert.equal(M.isCardPictureField("refract_frontx"), false);
});

test("a performer with nothing set opens as an empty sheet", () => {
    const d = M.draftFromPerformer({ id: 1, name: "Bare", custom_fields: null, tags: null, stash_ids: null, urls: null, alias_list: null });
    assert.deepEqual(d, M.emptyDraft("Bare"));
    assert.deepEqual(M.changedFields(d, M.emptyDraft("Bare")), []);
});

// ── changedFields ────────────────────────────────────────────────────────

test("nothing touched is no change; spaces, empty rows and tag order are not changes", () => {
    assert.deepEqual(M.changedFields(base(), base()), []);
    const same = edit((d) => {
        d.name = " Ada Example ";
        d.alias_list = ["Ada E", "", " A. Example "];
        d.urls = ["https://example.test/ada", "  "];
        d.tags = [d.tags[1], d.tags[0]];
        d.height_cm = "0170";
        d.stash_ids = [{ ...d.stash_ids[0], stash_id: " abc " }, { endpoint: "", stash_id: "" }];
    });
    assert.deepEqual(M.changedFields(base(), same), []);
});

test("each edited field is listed once, in the sheet's order", () => {
    const d = edit((d) => {
        d.details = "Other words.";
        d.name = "Ada Two";
        d.ignore_auto_tag = true;
        d.tags = d.tags.slice(1);
    });
    assert.deepEqual(M.changedFields(base(), d), ["name", "details", "tags", "ignore_auto_tag"]);
});

// ── customDiff ───────────────────────────────────────────────────────────

test("custom fields: added and changed keys go in partial, deleted ones in remove, never a full map", () => {
    const b = base().custom_fields;
    const now = { ...b, count: "6", fresh: "new" };
    delete now.otherplugin_key;
    const cf = M.customDiff(b, now, PERFORMER.custom_fields);
    assert.deepEqual(cf, { partial: { count: "6", fresh: "new" }, remove: ["otherplugin_key"], keys: ["count", "fresh", "otherplugin_key"] });
    assert.equal("full" in cf, false);
});

test("custom fields: the editor's own rewrites are not changes", () => {
    const b = { n: 5, t: true, s: "x" };
    assert.deepEqual(M.customDiff(b, { n: "5", t: "true", s: "x" }, b).keys, []);
    assert.equal(M.sameCustomValue(5, "5"), true);
    assert.equal(M.sameCustomValue(null, ""), true);
    assert.equal(M.sameCustomValue("5", "6"), false);
});

test("custom fields: a JSON value edited as text goes back as an object, text typed over it stays text", () => {
    const b = base().custom_fields;
    const back = M.customDiff(b, { ...b, flags: '{"a":2,"b":[1,2]}' }, PERFORMER.custom_fields);
    assert.deepEqual(back.partial, { flags: { a: 2, b: [1, 2] } });
    const text = M.customDiff(b, { ...b, flags: "not json" }, PERFORMER.custom_fields);
    assert.deepEqual(text.partial, { flags: "not json" });
});

test("custom fields: the card pictures' keys are never written or removed, whatever the sheet holds", () => {
    const b = { ...base().custom_fields, refract_front: "a" };
    const now = { ...base().custom_fields, refract_back: "b" };
    const cf = M.customDiff(b, now, PERFORMER.custom_fields);
    assert.deepEqual(cf, { partial: {}, remove: [], keys: [] });
    // An empty key name is not written either.
    assert.deepEqual(M.customDiff({}, { " ": "x" }, {}).keys, []);
});

test("custom fields: a value of several lines goes to the sheet's own box and keeps every line end", () => {
    const review = "One.\nTwo.\n\nFour.";
    const cf = { stashScribe_review: review, plain: "x", n: 5, obj: '{"a":"b\\nc"}', crlf: "a\r\nb", refract_back: "x\ny" };
    // JSON text writes a break as \n, two characters: one line. The card
    // pictures' keys are never in the sheet at all.
    assert.deepEqual(M.multilineKeys(cf), ["crlf", "stashScribe_review"]);
    assert.equal(M.hasLineBreak("a\rb"), true);
    assert.equal(M.hasLineBreak(5), false);
    // Shown as the box will hand it back, so an untouched value is not a change.
    assert.equal(M.multilineShown(review), review);
    assert.equal(M.multilineShown("a\r\nb\rc"), "a\nb\nc");
    // Typed text keeps the stored value's line ends.
    assert.equal(M.multilineTyped(review, review + "!"), review + "!");
    assert.equal(M.multilineTyped("a\r\nb", "a\nb!\nc"), "a\r\nb!\r\nc");
    // One letter typed at the end is a partial write of the whole value, breaks and all.
    const d = M.customDiff(cf, { ...cf, stashScribe_review: M.multilineTyped(review, M.multilineShown(review) + "!") }, cf);
    assert.deepEqual(d, { partial: { stashScribe_review: review + "!" }, remove: [], keys: ["stashScribe_review"] });
    // A CRLF value shown and handed back untouched is no change.
    assert.deepEqual(M.customDiff(cf, { ...cf, crlf: M.multilineTyped(cf.crlf, M.multilineShown(cf.crlf)) }, cf).keys, []);
});

// ── toUpdateInput ────────────────────────────────────────────────────────

test("no change sends the id alone", () => {
    assert.deepEqual(M.toUpdateInput("7", base(), base(), { kind: "keep" }, PERFORMER.custom_fields), { id: "7" });
});

test("only the changed fields are sent, each in the type Stash takes", () => {
    const d = edit((d) => {
        d.name = "Ada Two ";
        d.height_cm = "172";
        d.penis_length = "12.5";
        d.weight = "";
        d.birthdate = "1991";
        d.alias_list = ["Ada E", " ", "New"];
        d.tags = [{ id: "11", name: "Tall" }, { id: "20", name: "New" }];
        d.ignore_auto_tag = true;
        d.custom_fields = { ...d.custom_fields, count: "9" };
    });
    const input = M.toUpdateInput("7", base(), d, { kind: "keep" }, PERFORMER.custom_fields);
    assert.deepEqual(input, {
        id: "7",
        name: "Ada Two",
        alias_list: ["Ada E", "New"],
        birthdate: "1991",
        height_cm: 172,
        weight: null,
        penis_length: 12.5,
        tag_ids: ["11", "20"],
        ignore_auto_tag: true,
        custom_fields: { partial: { count: "9" } },
    });
    assert.equal("tags" in input, false, "tags go as tag_ids");
    assert.equal("image" in input, false, "the picture is left alone");
});

test("cleared fields: text as an empty string, dates, numbers and choices as null, lists empty", () => {
    const d = edit((d) => {
        d.disambiguation = "";
        d.details = "";
        d.gender = "";
        d.birthdate = "";
        d.career_start = " ";
        d.height_cm = "";
        d.urls = [];
        d.alias_list = [];
        d.tags = [];
        d.stash_ids = [];
        d.custom_fields = {};
    });
    const input = M.toUpdateInput("7", base(), d, { kind: "keep" }, PERFORMER.custom_fields);
    assert.deepEqual(input, {
        id: "7",
        alias_list: [],
        gender: null,
        birthdate: null,
        height_cm: null,
        details: "",
        career_start: null,
        urls: [],
        tag_ids: [],
        stash_ids: [],
        custom_fields: { remove: ["count", "flags", "otherplugin_key"] },
    });
    assert.doesNotMatch(JSON.stringify(input.custom_fields), /refract_(front|back)/, "the card pictures stay");
});

test("the picture: set from a link or a file, or removed", () => {
    assert.deepEqual(M.toUpdateInput("7", base(), base(), { kind: "set", src: "https://x.test/a.jpg" }, {}), { id: "7", image: "https://x.test/a.jpg" });
    assert.deepEqual(M.toUpdateInput("7", base(), base(), { kind: "set", src: "data:image/png;base64,AA==" }, {}), { id: "7", image: "data:image/png;base64,AA==" });
    assert.deepEqual(M.toUpdateInput("7", base(), base(), { kind: "remove" }, {}), { id: "7", image: null });
});

test("stash IDs: a changed id is sent whole, trimmed, blank rows dropped", () => {
    const d = edit((d) => {
        d.stash_ids = [{ endpoint: "https://box.test/graphql", stash_id: " def " }, { endpoint: "https://box.test/graphql", stash_id: "" }];
    });
    assert.deepEqual(M.toUpdateInput("7", base(), d, { kind: "keep" }, {}), {
        id: "7",
        stash_ids: [{ endpoint: "https://box.test/graphql", stash_id: "def" }],
    });
});

// ── fillFromScraped ──────────────────────────────────────────────────────

test("a scraped record fills what it carries and leaves the rest", () => {
    const rec = {
        name: "Ada Example",
        country: "FR",
        height: "171",
        weight: "",
        hair_color: null,
        aliases: "Ada E, Another",
        urls: ["https://example.test/ada", "https://other.test/ada"],
        tags: [{ stored_id: "11", name: "Tall" }, { stored_id: "30", name: "Brunette" }, { name: "Unknown tag" }],
        gender: "Female",
        remote_site_id: "zzz",
    };
    const got = M.fillFromScraped(base(), rec, { kind: "scraper", id: "s", name: "Site" });
    const d = got.draft;
    assert.equal(d.country, "FR");
    assert.equal(d.height_cm, "171");
    assert.equal(d.weight, "55", "an empty scraped value leaves the field");
    assert.equal(d.hair_color, "Blonde");
    assert.equal(d.gender, "FEMALE");
    assert.deepEqual(d.alias_list, ["Ada E", "A. Example", "Another"], "aliases are added to, not replaced");
    assert.deepEqual(d.urls, ["https://example.test/ada", "https://other.test/ada"]);
    assert.deepEqual(d.tags.map((t) => t.id), ["3", "11", "30"]);
    assert.deepEqual(got.unmatchedTags, ["Unknown tag"]);
    assert.deepEqual(d.stash_ids, base().stash_ids, "a site scraper does not touch stash IDs");
    assert.deepEqual(d.custom_fields, base().custom_fields);
    assert.deepEqual(M.changedFields(base(), d), ["alias_list", "country", "height_cm", "urls", "tags"]);
});

test("a stash-box record replaces only its own box's stash ID", () => {
    const start = edit((d) => {
        d.stash_ids = [...d.stash_ids, { endpoint: "https://other.test/graphql", stash_id: "keep" }];
    });
    const got = M.fillFromScraped(start, { name: "Ada Example", remote_site_id: "new-id" }, { kind: "box", endpoint: "https://box.test/graphql", name: "Box", index: 0 });
    assert.deepEqual(got.draft.stash_ids.map((s) => [s.endpoint, s.stash_id]), [
        ["https://other.test/graphql", "keep"],
        ["https://box.test/graphql", "new-id"],
    ]);
});

test("dates: the format is not enough, the day must be on the calendar", () => {
    const draft = (k, v) => ({ ...M.draftFromPerformer(PERFORMER), [k]: v });
    for (const v of ["1990-13-01", "1990-00", "2021-02-30", "2021-04-31", "1990-01-00", "2023-02-29"]) {
        assert.ok(M.validate(draft("birthdate", v)).birthdate, `${v} passed as a date`);
    }
    for (const v of ["1990", "1990-12", "2020-02-29", "2021-04-30", "1996-03-14"]) {
        assert.equal(M.validate(draft("career_start", v)).career_start, undefined, `${v} refused`);
    }
});

test("custom fields: a key Stash's request code would drop is refused, not saved as nothing", () => {
    /* Stash's request code copies the input into plain objects, where a
       key called __proto__ sets the prototype instead of a field: the
       value never leaves the page and Save would still say Saved. The
       other built-in names arrive as fields and stay allowed. */
    const d = M.draftFromPerformer(PERFORMER);
    d.custom_fields = JSON.parse('{"__proto__": "lost", "keep": "x"}');
    assert.ok(Object.keys(d.custom_fields).includes("__proto__"), "the test's draft holds the key as its own");
    assert.match(M.validate(d).custom_fields || "", /__proto__/, "a __proto__ key passed");
    for (const k of ["constructor", "toString", "hasOwnProperty"]) {
        const e = M.draftFromPerformer(PERFORMER);
        e.custom_fields = { [k]: "fine" };
        assert.equal(M.validate(e).custom_fields, undefined, `${k} refused`);
    }
});

test("undoing a fill takes back its values only: an edit made since stays", () => {
    const before = base();
    const rec = { country: "FR", ethnicity: "Fill ethnicity", eye_color: "Fill eyes", aliases: "Fill Alias" };
    const after = M.fillFromScraped(before, rec, { kind: "scraper", id: "s", name: "Site" }).draft;
    const now = { ...after, eye_color: "Corrected eyes", details: "typed since", alias_list: [...after.alias_list, "Mine"] };
    const d = M.unfill(before, after, now);
    assert.equal(d.country, before.country, "a fill value nobody touched goes back");
    assert.equal(d.ethnicity, before.ethnicity, "a fill value nobody touched goes back");
    assert.equal(d.eye_color, "Corrected eyes", "a fill value edited since stays as edited");
    assert.equal(d.details, "typed since", "a field the fill left alone keeps what was typed");
    assert.deepEqual(d.alias_list, now.alias_list, "a list the author added to since stays as it is");
    assert.deepEqual(M.unfill(before, after, after), before, "with nothing edited since, the sheet is as it was");
});

// ── what scrapers send as text ───────────────────────────────────────────

test("a height or weight given as text with its unit is read in cm and kg", () => {
    const fill = (rec) => M.draftFromScraped({ name: "Ada Example", ...rec }, { kind: "scraper", id: "s", name: "Site" }).draft;
    const heights = [
        ["170", "170"], ["170 cm", "170"], ["170cm", "170"], ["1.70 m", "170"], ["1,70 m", "170"],
        ["5' 7\"", "170"], ["5'7", "170"], ["5 ft 7 in", "170"], ["5 feet 7 inches", "170"], ["5ft", "152"],
        ["67 in", "170"], ["5' 7\" (170 cm)", "170"], ["Tall", ""], ["", ""], ["0", ""],
    ];
    for (const [v, want] of heights) assert.equal(fill({ height: v }).height_cm, want, `height ${JSON.stringify(v)}`);
    const weights = [
        ["55", "55"], ["55 kg", "55"], ["55kg", "55"], ["121 lbs", "55"], ["121 lb", "55"], ["121 pounds", "55"],
        ["8 st 9 lb", "55"], ["8st", "51"], ["121 lbs (55 kg)", "55"], ["slim", ""],
    ];
    for (const [v, want] of weights) assert.equal(fill({ weight: v }).weight, want, `weight ${JSON.stringify(v)}`);
});

test("scraped aliases drop the name and repeats, ignoring capitals", () => {
    const got = M.draftFromScraped({ name: "Ada Example", aliases: "A. Example, ada example, Another, a. example, ANOTHER" }, null);
    assert.deepEqual(got.draft.alias_list, ["A. Example", "Another"]);
    const start = edit((d) => {
        d.alias_list = ["Ada E", "Zoe Other"];
    });
    const filled = M.fillFromScraped(start, { name: "Zoe Other", aliases: "zoe other, Ada E, New One" }, { kind: "scraper", id: "s", name: "Site" });
    assert.equal(filled.draft.name, "Zoe Other");
    assert.deepEqual(filled.draft.alias_list, ["Ada E", "New One"], "Stash refuses an alias equal to the name, so the fill drops it");
});

test("a matched tag shows the library's name, not the scraper's spelling", () => {
    const recs = [
        { name: "Ada Example", tags: [{ stored_id: "30", name: "night" }, { name: "Glitter" }, { stored_id: "11", name: "TALL" }] },
        { name: "Zoe Other", tags: [{ stored_id: "30", name: "Night" }] },
        { name: "No Tags" },
    ];
    assert.deepEqual(M.storedTagIds(recs), ["30", "11"]);
    const named = recs.map((r) => M.withLibraryTagNames(r, { 30: "Night", 11: "Tall" }));
    assert.deepEqual(named[0].tags, [{ stored_id: "30", name: "Night" }, { name: "Glitter" }, { stored_id: "11", name: "Tall" }]);
    assert.equal(named[2], recs[2], "a record without tags is left as it is");
    assert.deepEqual(M.withLibraryTagNames(recs[0], {}).tags, recs[0].tags, "a tag the lookup missed keeps the scraped name");
    const d = M.fillFromScraped(base(), named[0], { kind: "scraper", id: "s", name: "Site" }).draft;
    assert.ok(d.tags.some((t) => t.id === "30" && t.name === "Night"));
});

// The lists at save (rebaseLists): the author's own additions, removals
// and renames, made against the performer as the page opened it, laid
// over the server's lists as they are when the save goes out.
const opened = (over = {}) => M.draftFromPerformer({ ...PERFORMER, ...over });
const saveOf = (b, d, theirs) => M.rebaseLists(M.toUpdateInput("7", b, d, { kind: "keep" }, {}), b, d, { name: PERFORMER.name, ...theirs });

test("lists at save: an alias added elsewhere survives a rename of another alias", () => {
    const b = opened();
    const d = { ...b, alias_list: ["Ada E", "A. Exampel"] };
    const got = saveOf(b, d, { alias_list: ["Ada E", "A. Example", "Ada from elsewhere"] });
    assert.deepEqual(got.alias_list, ["Ada E", "A. Exampel", "Ada from elsewhere"]);
});

test("lists at save: removals and additions go onto the server's list; its own removals stay", () => {
    const b = opened();
    // Took out "Ada E", added "New one"; meanwhile "A. Example" was taken
    // out elsewhere and "Other" added.
    const d = { ...b, alias_list: ["A. Example", "New one"] };
    const got = saveOf(b, d, { alias_list: ["Ada E", "Other"] });
    assert.deepEqual(got.alias_list, ["Other", "New one"]);
});

test("lists at save: a change of capitals only is a rename, and a list nobody else touched goes as typed", () => {
    const b = opened();
    const d = { ...b, alias_list: ["ADA E", "A. Example"] };
    assert.deepEqual(saveOf(b, d, { alias_list: ["Ada E", "A. Example", "Z"] }).alias_list, ["ADA E", "A. Example", "Z"]);
    // Re-ordered, nothing else changed anywhere: sent in the new order.
    const r = { ...b, alias_list: ["A. Example", "Ada E"] };
    assert.deepEqual(saveOf(b, r, { alias_list: ["Ada E", "A. Example"] }).alias_list, ["A. Example", "Ada E"]);
});

test("lists at save: a list that comes out as the server holds it is not sent", () => {
    const b = opened();
    const d = { ...b, alias_list: ["Ada E", "A. Example", "Same"], urls: ["https://example.test/ada", "https://x.test/1"] };
    const got = saveOf(b, d, { alias_list: ["Ada E", "A. Example", "same"], urls: ["https://example.test/ada", "https://x.test/1"] });
    assert.equal("alias_list" in got, false);
    assert.equal("urls" in got, false);
    assert.deepEqual(Object.keys(got), ["id"]);
});

test("lists at save: an alias equal to the new name or a repeat is dropped, as Stash would refuse it", () => {
    const b = opened();
    const d = { ...b, name: "Other", alias_list: ["Ada E", "A. Example", "Mine"] };
    const got = saveOf(b, d, { alias_list: ["Ada E", "A. Example", "Other", "MINE"] });
    assert.deepEqual(got.alias_list, ["Ada E", "A. Example", "MINE"]);
});

test("lists at save: links, tags and stash IDs keep what was added elsewhere", () => {
    const b = opened();
    const d = {
        ...b,
        urls: ["https://example.test/ada-renamed"],
        tags: [{ id: "3", name: "Blonde" }, { id: "20", name: "Mine" }],
        stash_ids: [{ endpoint: "https://box.test/graphql", stash_id: "xyz" }],
    };
    const got = saveOf(b, d, {
        urls: ["https://example.test/ada", "https://elsewhere.test/ada"],
        tags: [{ id: "3", name: "Blonde" }, { id: "11", name: "Tall" }, { id: "30", name: "Theirs" }],
        stash_ids: [
            { endpoint: "https://box.test/graphql", stash_id: "abc", updated_at: "2026-01-01T00:00:00Z" },
            { endpoint: "https://other.test/graphql", stash_id: "o1", updated_at: "2026-02-02T00:00:00Z" },
        ],
    });
    assert.deepEqual(got.urls, ["https://example.test/ada-renamed", "https://elsewhere.test/ada"]);
    assert.deepEqual(got.tag_ids, ["3", "30", "20"]);
    assert.deepEqual(got.stash_ids, [
        { endpoint: "https://other.test/graphql", stash_id: "o1", updated_at: "2026-02-02T00:00:00Z" },
        { endpoint: "https://box.test/graphql", stash_id: "xyz" },
    ]);
});

test("lists at save: a list the author did not change is still not sent, whatever the server holds", () => {
    const b = opened();
    const d = { ...b, details: "Changed." };
    const got = saveOf(b, d, { alias_list: ["Something else"], tags: [] });
    assert.deepEqual(Object.keys(got).sort(), ["details", "id"]);
});
