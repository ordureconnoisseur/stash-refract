// The Scene code item's placement (grid-scenes/src/scenecode.ts), which both
// canvas scene cards read: the /scenes grid and the home page rows.
import { test } from "node:test";
import assert from "node:assert/strict";
import { src } from "./lib/ts-hooks.mjs";

const S = await import(src("grid-scenes/src/scenecode.ts"));

const cfg = (place, over = {}) => ({ showCode: true, codePlace: place, hideTitle: false, ...over });
const OFF = { showCode: false, codePlace: "before", hideTitle: false };

test("the body classes give the item and its place, off and before by default", () => {
    const read = (...on) => S.readCodeConfig((c) => on.includes(c));
    assert.deepEqual(read("refract-sc-hide-code"), { showCode: false, codePlace: "before" });
    assert.deepEqual(read(), { showCode: true, codePlace: "before" });
    assert.deepEqual(read("refract-sc-code-pill"), { showCode: true, codePlace: "pill" });
    assert.deepEqual(read("refract-sc-code-instead"), { showCode: true, codePlace: "instead" });
    assert.deepEqual(read("refract-sc-hide-code", "refract-sc-code-instead"), { showCode: false, codePlace: "instead" });
});

test("a code is drawn in its one place only, and only when the item is on", () => {
    for (const place of ["before", "pill", "instead"]) {
        for (const at of ["before", "pill", "instead"]) {
            assert.equal(S.codeAt("SSIS-482", cfg(place), at), place === at ? "SSIS-482" : "", `${place} at ${at}`);
        }
        assert.equal(S.codeAt("SSIS-482", { ...OFF, codePlace: place }, place), "", `off, ${place}`);
    }
});

test("a scene with no code draws nothing anywhere", () => {
    for (const place of ["before", "pill", "instead"]) {
        for (const code of [null, undefined, "", "   "]) assert.equal(S.codeAt(code, cfg(place), place), "");
    }
    assert.equal(S.codeAt("  NLF-0110 ", cfg("pill"), "pill"), "NLF-0110", "trimmed");
});

test("a hidden title takes the title-line places with it, not the pill", () => {
    assert.equal(S.codeAt("A-1", cfg("before", { hideTitle: true }), "before"), "");
    assert.equal(S.codeAt("A-1", cfg("instead", { hideTitle: true }), "instead"), "");
    assert.equal(S.codeAt("A-1", cfg("pill", { hideTitle: true }), "pill"), "A-1");
});

test("the heading and the link name read what the card draws", () => {
    assert.equal(S.headingText("Blue Hour", "SSIS-482", OFF), "Blue Hour");
    assert.equal(S.headingText("Blue Hour", "SSIS-482", cfg("before")), "SSIS-482 Blue Hour");
    assert.equal(S.headingText("Blue Hour", "SSIS-482", cfg("instead")), "SSIS-482");
    assert.equal(S.headingText("Field Notes", null, cfg("instead")), "Field Notes", "no code keeps the title");
    assert.equal(S.headingText("Blue Hour", "SSIS-482", cfg("pill")), "Blue Hour");
    assert.equal(S.cardLabel("Blue Hour", "SSIS-482", cfg("pill")), "Blue Hour, SSIS-482");
    assert.equal(S.cardLabel("Blue Hour", "SSIS-482", cfg("before")), "SSIS-482 Blue Hour");
    assert.equal(S.cardLabel("Field Notes", "", cfg("pill")), "Field Notes");
    assert.equal(S.cardLabel("Blue Hour", "SSIS-482", cfg("instead", { hideTitle: true })), "Blue Hour");
});

test("before the title, the code keeps its width and the title gets the rest", () => {
    assert.deepEqual(S.codeLine(10, 250, 60, 6), { codeX: 10, codeW: 60, titleX: 76, titleRoom: 184 });
    // a code as wide as the line leaves the title nothing, never a negative room
    assert.deepEqual(S.codeLine(10, 250, 400, 6), { codeX: 10, codeW: 250, titleX: 266, titleRoom: 0 });
    assert.deepEqual(S.codeLine(10, 250, 247, 6).titleRoom, 0);
    assert.deepEqual(S.codeLine(0, 100, 0, 6), { codeX: 0, codeW: 0, titleX: 6, titleRoom: 94 });
});

test("the circles' right edge counts at most five faces and the overflow chip", () => {
    // 26px faces every 17px, the chip 32px wide in the sixth slot
    assert.equal(S.avatarRowRight(9, 0, 17, 26, 5, 32), 9);
    assert.equal(S.avatarRowRight(9, 1, 17, 26, 5, 32), 35);
    assert.equal(S.avatarRowRight(9, 5, 17, 26, 5, 32), 9 + 4 * 17 + 26);
    assert.equal(S.avatarRowRight(9, 6, 17, 26, 5, 32), 9 + 5 * 17 + 32);
    // the home rows draw no chip: five faces however many there are
    assert.equal(S.avatarRowRight(9, 9, 17, 26, 5, 0), 9 + 4 * 17 + 26);
});

test("the code pill sits before the counts, capped at 110px, and shortens for the circles", () => {
    // room to spare: its own width, a gap before the first count
    assert.deepEqual(S.codePillSlot(200, true, 7, 60, 50, 20), { x: 143, w: 50 });
    // no other pills: it ends at the counts' right edge
    assert.deepEqual(S.codePillSlot(270, false, 7, 60, 50, 20), { x: 220, w: 50 });
    // a long code stops at the cap
    assert.equal(S.CODE_PILL_MAX, 110);
    assert.deepEqual(S.codePillSlot(270, false, 7, 0, 180, 20), { x: 160, w: 110 });
    // the circles leave less room: it shortens to what is left
    assert.deepEqual(S.codePillSlot(200, true, 7, 150, 90, 20), { x: 150, w: 43 });
    // not even an ellipsis fits: no pill rather than one over a face
    assert.equal(S.codePillSlot(200, true, 7, 180, 90, 20), null);
    assert.equal(S.codePillSlot(200, true, 7, 220, 90, 20), null);
});
