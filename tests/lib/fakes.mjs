// A fake performer scraper and a fake stash-box for the throwaway Stash, so
// the pages that fill a performer from one (the New performer page and the
// Edit page) are driven end to end without the internet.
//
// Both are answered by one small HTTP server this process runs on
// 127.0.0.1:
//   - the scraper is a script scraper (a YAML file in the run's scrapers
//     folder) whose script, fixtures/refract-smoke-scraper/relay.mjs,
//     posts what Stash hands it to /scrape/<name|fragment|url> here and
//     prints the answer. Its URL pattern is a .test host nobody fetches.
//   - the stash-box is /graphql here, answering the two queries Stash's
//     stash-box client sends for performers (SearchPerformer and
//     FindPerformerByID, pkg/stashbox) for the one dummy key only.
//   - the pictures both name are /img/<key>.png here: small plain PNGs,
//     each a size and colour of its own, so a saved picture can be told
//     apart by its bytes.
// The run's Stash also gets a proxy that goes nowhere (127.0.0.1:9), so
// any request it makes past this machine (the built-in Freeones scraper,
// say) fails instead of leaving; Go never sends 127.0.0.1 through a proxy.
//
// The data is awkward on purpose: partial dates, a height and a weight as
// text, a country by name, aliases that repeat the name and an alias the
// performer has in other capitals, tags the library has (one in other
// capitals) and tags it does not, several pictures, empty and missing
// fields, one result whose read fails, a search that fails and searches
// with no results.
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import zlib from "node:zlib";
import crypto from "node:crypto";
import { freePort } from "./proc.mjs";
import { FIXTURES } from "./install.mjs";
import { assertScratch } from "./stash.mjs";

export const SCRAPER_ID = "refract-smoke-scraper";
export const SCRAPER_NAME = "Smoke Scraper";
export const BOX_NAME = "Smoke Box";
export const BOX_KEY = "smoke-box-dummy-key";
// The scraper's own site: its URL pattern. Never fetched by anything.
export const SITE = "https://smoke-scraper.test";

// ── pictures ─────────────────────────────────────────────────────────────

function chunk(type, data) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type, "latin1"), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(zlib.crc32(body) >>> 0);
    return Buffer.concat([len, body, crc]);
}

// A plain w x h PNG of one colour.
export function plainPng(w, h, [r, g, b]) {
    const row = Buffer.alloc(1 + w * 3);
    for (let x = 0; x < w; x++) row.set([r, g, b], 1 + x * 3);
    const raw = Buffer.concat(Array.from({ length: h }, () => row));
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(w, 0);
    ihdr.writeUInt32BE(h, 4);
    ihdr.set([8, 2, 0, 0, 0], 8);
    return Buffer.concat([
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
        chunk("IHDR", ihdr),
        chunk("IDAT", zlib.deflateSync(raw)),
        chunk("IEND", Buffer.alloc(0)),
    ]);
}

const PICTURES = {
    "vera-1": [60, 90, [196, 64, 64]],
    "vera-2": [64, 96, [40, 140, 150]],
    "vera-3": [72, 96, [200, 170, 60]],
    "vera-link": [66, 88, [120, 80, 170]],
    "box-vera-1": [80, 120, [60, 160, 90]],
    "box-vera-2": [90, 120, [210, 120, 40]],
    "box-lindgren-1": [70, 105, [90, 90, 200]],
};

export const sha = (buf) => crypto.createHash("sha256").update(buf).digest("hex");

// ── the records ──────────────────────────────────────────────────────────

// What the scraper's site holds for Vera Lind, as its scraper returns it:
// strings throughout, the way scraped performers come.
function veraScraped(img) {
    return {
        name: "Vera Lind",
        // "Vera Lind" is her name again; "vera l" is an alias a performer
        // may hold as "Vera L".
        aliases: "V. Lind, vera l, Verushka, Vera Lind",
        gender: "female",
        // A month, no day.
        birthdate: "1994-07",
        // A country by name: Stash turns it into SE.
        country: "Sweden",
        ethnicity: "Caucasian",
        hair_color: "Blonde",
        // Empty: leaves the field alone.
        eye_color: "",
        // Text, the way a site shows it: 5 ft 7 in is 170 cm.
        height: "5' 7\"",
        // 121 lb is 55 kg.
        weight: "121 lbs",
        measurements: "34B-25-35",
        piercings: "Navel",
        // Stash makes career_start 2014 and career_end 2019 of it.
        career_length: "2014 - 2019",
        details: "Swedish model and photographer.",
        urls: [SITE + "/model/vera-lind", "https://social.smoke.test/veralind"],
        // Two the library has (one in other capitals), two it does not.
        tags: [{ name: "Landscape" }, { name: "night" }, { name: "Glitter" }, { name: "Stage Smoke" }],
        images: [img("vera-1"), img("vera-2"), img("vera-3")],
        // tattoos, disambiguation, death_date and the rest: missing.
    };
}

// Vera Lind read off her page by link: the same record, with one picture
// by the old single `image` field (Stash fetches it and hands it on as a
// data URL) and plain numbers.
function veraByLink(img) {
    const r = veraScraped(img);
    delete r.images;
    r.image = img("vera-link");
    r.height = "170 cm";
    r.weight = "55 kg";
    return r;
}

// The stash-box record, as stash-box sends it (stash-box's own types).
function boxVera(img) {
    return {
        id: "5b0c1e6a-7d1f-4c3e-9a51-0000000000a1",
        name: "Vera Lind",
        disambiguation: "Swedish",
        // The client drops an alias equal to the name.
        aliases: ["Vera Lind", "V. Lind", "VERA L"],
        gender: "FEMALE",
        merged_ids: [],
        deleted: false,
        merged_into_id: null,
        urls: [
            { url: "https://twitter.com/veralind", type: "TWITTER" },
            { url: SITE + "/model/vera-lind", type: "HOME" },
        ],
        images: [
            { id: "i1", url: img("box-vera-1"), width: 80, height: 120 },
            { id: "i2", url: img("box-vera-2"), width: 90, height: 120 },
        ],
        birth_date: "1994-07-12",
        death_date: null,
        ethnicity: "CAUCASIAN",
        country: "SE",
        eye_color: "BLUE",
        hair_color: "BLONDE",
        height: 170,
        measurements: { band_size: 34, cup_size: "B", waist: 25, hip: 35 },
        breast_type: "NATURAL",
        career_start_year: 2014,
        career_end_year: null,
        tattoos: [{ location: "Left wrist", description: "Star" }],
        piercings: [],
    };
}

function boxLindgren(img) {
    return {
        id: "5b0c1e6a-7d1f-4c3e-9a51-0000000000b2",
        name: "Vera Lindgren",
        disambiguation: null,
        aliases: [],
        gender: "FEMALE",
        merged_ids: [],
        deleted: false,
        merged_into_id: null,
        urls: [],
        images: [{ id: "i3", url: img("box-lindgren-1"), width: 70, height: 105 }],
        birth_date: "1990",
        death_date: null,
        ethnicity: null,
        country: "NO",
        eye_color: null,
        hair_color: null,
        height: null,
        measurements: { band_size: null, cup_size: null, waist: null, hip: null },
        breast_type: null,
        career_start_year: null,
        career_end_year: null,
        tattoos: [],
        piercings: [],
    };
}

// Queries with something to say. Anything else finds nothing.
export const Q = {
    vera: "Vera Lind",
    none: "Nobody Here",
    // The scraper's site, and the stash-box, fail on this one.
    broken: "Broken Search",
};
export const LINKS = {
    vera: SITE + "/model/vera-lind",
    // A result whose read fails (the site answers 500).
    lindqvist: SITE + "/model/vera-lindqvist",
    // The page reads as nothing.
    nobody: SITE + "/model/nobody",
    broken: SITE + "/model/broken",
};

const norm = (s) => String(s || "").trim().toLowerCase();

export class Fakes {
    constructor() {
        this.port = 0;
        this.server = null;
        // Every request answered: { at, path, op, input }.
        this.log = [];
        this.pics = {};
        for (const [k, [w, h, rgb]] of Object.entries(PICTURES)) {
            const buf = plainPng(w, h, rgb);
            this.pics[k] = { buf, sha: sha(buf), w, h };
        }
    }

    get base() {
        return `http://127.0.0.1:${this.port}`;
    }

    img(key) {
        if (!this.pics[key]) throw new Error(`no fake picture ${key}`);
        return `${this.base}/img/${key}.png`;
    }

    picture(key) {
        return { url: this.img(key), ...this.pics[key] };
    }

    // The records with this run's picture links.
    get records() {
        const img = (k) => this.img(k);
        return { vera: veraScraped(img), veraLink: veraByLink(img), boxVera: boxVera(img), boxLindgren: boxLindgren(img) };
    }

    // The requests since `mark` (a length of the log), of one kind.
    since(mark, kind) {
        return this.log.slice(mark).filter((e) => !kind || e.path.startsWith(kind));
    }

    async start() {
        this.port = await freePort();
        this.server = http.createServer((req, res) => this.answer(req, res));
        await new Promise((res, rej) => {
            this.server.once("error", rej);
            this.server.listen(this.port, "127.0.0.1", res);
        });
        return this;
    }

    async stop() {
        if (!this.server) return;
        this.server.closeAllConnections();
        await new Promise((r) => this.server.close(r));
        this.server = null;
    }

    // The scraper's YAML and script in the Stash's scrapers folder, and the
    // stash-box and the dead-end proxy in its config. Before Stash starts.
    install(stashDir) {
        const dir = assertScratch(stashDir);
        const at = path.join(dir, "scrapers", SCRAPER_ID);
        fs.mkdirSync(at, { recursive: true });
        fs.copyFileSync(path.join(FIXTURES, "refract-smoke-scraper", "relay.mjs"), path.join(at, "relay.mjs"));
        const script = (mode) => `    script:\n      - ${JSON.stringify(process.execPath)}\n      - relay.mjs\n      - "${this.port}"\n      - ${mode}\n`;
        const yml =
            `name: ${SCRAPER_NAME}\n` +
            `performerByName:\n    action: script\n${script("name")}` +
            `performerByFragment:\n    action: script\n${script("fragment")}` +
            `performerByURL:\n  - action: script\n    url:\n      - smoke-scraper.test\n${script("url")}`;
        fs.writeFileSync(path.join(at, `${SCRAPER_ID}.yml`), yml);
        const cfg = path.join(dir, "config.yml");
        fs.appendFileSync(
            cfg,
            `stash_boxes:\n    - endpoint: ${JSON.stringify(this.base + "/graphql")}\n      apikey: ${BOX_KEY}\n      name: ${BOX_NAME}\n` +
                `proxy: http://127.0.0.1:9\n`
        );
        return { endpoint: this.base + "/graphql" };
    }

    // Once Stash is up: the tagger settings a Stash keeps once it has a
    // stash-box. Stash's scene lists (a performer's Scenes tab, say) save
    // the stash-box they would tag from the first time they show one, a
    // write the suite's guard rightly refuses; a Stash in use already has
    // it. Stash's own defaults (ui/v2.5 Tagger/constants.ts) plus the box.
    async seed(stash) {
        const tagger = {
            blacklist: ["\\sXXX\\s", "1080p", "720p", "2160p", "KTR", "RARBG", "\\scom\\s", "\\[", "\\]"],
            mode: "auto",
            setCoverImage: true,
            setTags: true,
            tagOperation: "merge",
            fingerprintQueue: {},
            excludedPerformerFields: ["name"],
            markSceneAsOrganizedOnSave: false,
            excludedStudioFields: ["name"],
            excludedTagFields: ["name"],
            createParentStudios: true,
            createParentTags: true,
            selectedEndpoint: this.base + "/graphql",
        };
        await stash.gql('mutation($v: Any){ configureUISetting(key: "taggerConfig", value: $v) }', { v: tagger });
    }

    send(res, status, body, type = "application/json") {
        res.writeHead(status, { "Content-Type": type, "Access-Control-Allow-Origin": "*" });
        res.end(typeof body === "string" || Buffer.isBuffer(body) ? body : JSON.stringify(body));
    }

    async answer(req, res) {
        const url = new URL(req.url, this.base);
        let body = "";
        for await (const c of req) body += c;
        const entry = { at: Date.now(), path: url.pathname, op: null, input: null };
        this.log.push(entry);
        try {
            const pic = /^\/img\/([\w-]+)\.png$/.exec(url.pathname);
            if (pic && req.method === "GET") {
                const p = this.pics[pic[1]];
                if (!p) return this.send(res, 404, "no such picture", "text/plain");
                return this.send(res, 200, p.buf, "image/png");
            }
            if (url.pathname === "/graphql" && req.method === "POST") return this.box(req, res, body, entry);
            const scrape = /^\/scrape\/(name|fragment|url)$/.exec(url.pathname);
            if (scrape && req.method === "POST") return this.scrape(res, scrape[1], body, entry);
            return this.send(res, 404, "not here", "text/plain");
        } catch (e) {
            return this.send(res, 500, "fake failed: " + e.message, "text/plain");
        }
    }

    // ── the scraper's site ──
    scrape(res, mode, body, entry) {
        let input = {};
        try {
            input = JSON.parse(body || "{}");
        } catch {
            // Stash writes the name into {"name": "..."} as it is.
            const m = /"name":\s*"(.*)"\s*}\s*$/.exec(body || "");
            input = { name: m ? m[1] : "" };
        }
        entry.op = mode;
        entry.input = input;
        const R = this.records;
        if (mode === "name") {
            const q = norm(input.name);
            if (q === norm(Q.broken)) return this.send(res, 500, "the site answered 500 Internal Server Error", "text/plain");
            if (q === norm(Q.vera)) {
                return this.send(res, 200, [
                    { name: "Vera Lind", urls: [LINKS.vera], birthdate: "1994-07", country: "Sweden" },
                    { name: "Vera Lindqvist", urls: [LINKS.lindqvist], country: "Finland" },
                ]);
            }
            return this.send(res, 200, []);
        }
        const link = mode === "url" ? input.url : (input.urls && input.urls[0]) || input.url;
        if (link === LINKS.lindqvist || link === LINKS.broken) return this.send(res, 500, "the site answered 500 Internal Server Error", "text/plain");
        if (link === LINKS.vera) return this.send(res, 200, mode === "url" ? R.veraLink : R.vera);
        return this.send(res, 200, "null");
    }

    // ── the stash-box ──
    box(req, res, body, entry) {
        let j = {};
        try {
            j = JSON.parse(body || "{}");
        } catch {
            return this.send(res, 400, { errors: [{ message: "not JSON" }] });
        }
        const q = String(j.query || "");
        const v = j.variables || {};
        entry.op = j.operationName || (/searchPerformer\s*\(/.test(q) ? "SearchPerformer" : /findPerformer\s*\(/.test(q) ? "FindPerformerByID" : "other");
        entry.input = v;
        entry.query = q;
        if (req.headers.apikey !== BOX_KEY) return this.send(res, 401, { errors: [{ message: "Unauthorized" }] });
        const R = this.records;
        if (/searchPerformer\s*\(/.test(q)) {
            const term = norm(v.term);
            if (term === norm(Q.broken)) return this.send(res, 503, "stash-box is down for maintenance", "text/plain");
            const list = term === norm(Q.vera) ? [R.boxVera, R.boxLindgren] : [];
            return this.send(res, 200, { data: { searchPerformer: list } });
        }
        if (/findPerformer\s*\(/.test(q)) {
            const hit = [R.boxVera, R.boxLindgren].find((p) => p.id === v.id) || null;
            return this.send(res, 200, { data: { findPerformer: hit } });
        }
        return this.send(res, 200, { errors: [{ message: "the fake stash-box answers performer searches and lookups only" }] });
    }
}
