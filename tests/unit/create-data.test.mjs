// pages-create data.ts, the parts that need no Stash: how a failed read is
// put in words (plainError) and which links a scraper reads
// (linkScraped). The smoke checks scrape/edit-fill-errors and
// scrape/create-fill-errors run them against the fake stash-box and
// scraper.
import { test } from "node:test";
import assert from "node:assert/strict";
import { src } from "./lib/ts-hooks.mjs";

const D = await import(src("pages-create/src/create/data.ts"));

test("a stash-box's failure as Stash passes it on reads as words", () => {
    const net = (code, message) => JSON.stringify({ networkErrors: { code, message }, graphqlErrors: null });
    assert.equal(D.plainError(net(503, "Response body stash-box is down for maintenance")), "failed with error 503 (stash-box is down for maintenance)");
    assert.equal(D.plainError("GraphQL error: " + net(502, "Response body <html><body><h1>502 Bad Gateway</h1></body></html>")), "failed with error 502");
    assert.equal(D.plainError(net(500, "")), "failed with error 500");
    assert.equal(
        D.plainError(net(401, "Response body Unauthorized")),
        "failed with error 401 (Unauthorized); check its API key under Settings, Metadata providers"
    );
    const long = "x".repeat(400);
    assert.ok(D.plainError(net(503, "Response body " + long)).length < 200, "a long body is cut short");
    assert.equal(
        D.plainError(JSON.stringify({ networkErrors: null, graphqlErrors: [{ message: "Not authorized" }, { message: "Bad query" }] })),
        "Not authorized; Bad query"
    );
    assert.equal(D.plainError("stash-box: " + net(503, "Response body down")), "stash-box: failed with error 503 (down)", "what comes before the object stays");
});

test("anything else is left as Stash wrote it", () => {
    for (const m of ["could not unmarshal json from script output: EOF", "Smoke {broken", '{"other":1}', "", "plain words."]) {
        assert.equal(D.plainError(m), m);
    }
});

test("a link is scraped only when a scraper claims it, as Stash's own form decides", () => {
    const patterns = ["smoke-scraper.test", "freeones.com/"];
    assert.equal(D.linkScraped("https://smoke-scraper.test/models/vera", patterns), true);
    assert.equal(D.linkScraped("https://www.freeones.com/vera/bio", patterns), true);
    assert.equal(D.linkScraped("https://unknown.example.test/people/vera", patterns), false);
    assert.equal(D.linkScraped("https://unknown.example.test/", []), false);
    assert.equal(D.linkScraped("https://unknown.example.test/", ["", null]), false, "an empty pattern claims nothing");
});
