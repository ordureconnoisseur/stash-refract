// A performer's age (grid/src/age.ts), which the canvas card front, the card
// back and the profile page all read, and its ES5 twin in refract.js. Stash's
// own card stops the age at the death date; the canvas once did not, and a
// performer who died at 33 read 41 on the Performers page (forum #244).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { src } from "./lib/ts-hooks.mjs";

const A = await import(src("grid/src/age.ts"));
const NOW = new Date(2026, 11, 13); // 13 Dec 2026, local

test("the age counts whole years to today", () => {
    assert.equal(A.yearsOld("1985-06-01", null, NOW), 41);
    assert.equal(A.yearsOld("1985-12-13", null, NOW), 41, "birthday today");
    assert.equal(A.yearsOld("1985-12-14", null, NOW), 40, "birthday tomorrow");
});

test("a death date stops the age there", () => {
    assert.equal(A.yearsOld("1985-06-01", "2018-11-11", NOW), 33);
    assert.equal(A.yearsOld("1985-11-11", "2018-11-11", NOW), 33, "died on her birthday");
    assert.equal(A.yearsOld("1985-11-12", "2018-11-11", NOW), 32, "died the day before it");
    assert.equal(A.yearsOld("1985-06-01", "", NOW), 41, "an empty death date is no death date");
});

test("dates read as numbers, partial ones the way Stash reads them", () => {
    assert.equal(A.yearsOld("1985", "2018", NOW), 33, "years only: 1 Jan to 1 Jan");
    assert.equal(A.yearsOld("1985-06", "2018-05", NOW), 32, "month known, day taken as the 1st");
    assert.equal(A.yearsOld(" 1985-06-01 ", null, NOW), 41, "stray spaces");
});

test("nothing sensible means no age", () => {
    for (const b of [null, undefined, "", "unknown", "85-06-01"]) assert.equal(A.yearsOld(b, null, NOW), null, String(b));
    assert.equal(A.yearsOld("2026-12-01", null, NOW), null, "under one");
    assert.equal(A.yearsOld("1850-01-01", null, NOW), null, "130 or more");
    assert.equal(A.yearsOld("1990-01-01", "1980-01-01", NOW), null, "death before birth");
});

test("refract.js's twin answers the same", () => {
    const js = readFileSync(new URL("../../refract.js", import.meta.url), "utf8");
    const from = js.indexOf("    function refractDateParts(");
    const to = js.indexOf("    /* The same, as the text the flip's pills");
    assert.ok(from > 0 && to > from, "the twin is where the test expects it");
    const RealDate = Date;
    // eslint-disable-next-line no-new-func
    const make = new Function("Date", js.slice(from, to) + "\nreturn refractYearsOld;");
    class FixedDate extends RealDate { constructor(...a) { super(...(a.length ? a : [NOW.getTime()])); } }
    const twin = make(FixedDate);
    const cases = [
        ["1985-06-01", null], ["1985-12-13", null], ["1985-12-14", null],
        ["1985-06-01", "2018-11-11"], ["1985-11-12", "2018-11-11"], ["1985", "2018"],
        ["1985-06", "2018-05"], ["", null], ["unknown", null], ["1990-01-01", "1980-01-01"],
    ];
    for (const [b, d] of cases) assert.equal(twin(b, d), A.yearsOld(b, d, NOW), `${b} / ${d}`);
});
