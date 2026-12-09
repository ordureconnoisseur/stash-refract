// A throwaway Stash: its config file, starting and stopping it, and talking
// to it over GraphQL from Node. Never the user's own Stash: every path is
// under a directory this suite made, and the port is one it picked.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { start, stop, waitHttp, sleep } from "./proc.mjs";

export const STASH_BIN = process.env.REFRACT_TEST_STASH || path.join(os.homedir(), ".local/bin/stash");

// The live Stash and anything under the user's own .stash are off limits.
export function assertScratch(dir) {
    const abs = path.resolve(dir);
    const home = os.homedir();
    if (abs === home || abs.startsWith(path.join(home, ".stash"))) throw new Error(`refusing to use ${abs}: that is the user's Stash`);
    if (!/refract-tests/.test(abs)) throw new Error(`refusing to use ${abs}: not a refract-tests scratch directory`);
    return abs;
}

const yq = (s) => JSON.stringify(String(s));

// What the home page shows: the same four rows the reference library had.
const FRONT_PAGE = `    frontPageContent:
        - __typename: CustomFilter
          direction: DESC
          message:
            id: recently_released_objects
            values:
                objects: Scenes
          mode: SCENES
          sortBy: date
        - __typename: CustomFilter
          direction: DESC
          message:
            id: recently_added_objects
            values:
                objects: Performers
          mode: PERFORMERS
          sortBy: created_at
        - __typename: CustomFilter
          direction: DESC
          message:
            id: recently_added_objects
            values:
                objects: Studios
          mode: STUDIOS
          sortBy: created_at
        - __typename: CustomFilter
          direction: DESC
          message:
            id: recently_released_objects
            values:
                objects: Groups
          mode: GROUPS
          sortBy: date`;

// config.yml for a Stash whose state lives in `dir`, reading media and
// generated files from the shared library.
export function writeConfig({ dir, port, lib }) {
    assertScratch(dir);
    for (const d of ["db", "cache", "metadata", "plugins", "scrapers"]) fs.mkdirSync(path.join(dir, d), { recursive: true });
    // Stash only makes these when it sets the folder up itself.
    for (const d of ["screenshots", "vtt", "markers", "transcodes", "interactive_heatmaps", "tmp", "thumbnails", "downloads", "clip_previews"]) {
        fs.mkdirSync(path.join(lib, "generated", d), { recursive: true });
    }
    fs.mkdirSync(path.join(lib, "blobs"), { recursive: true });
    const cfg = `host: 127.0.0.1
port: ${port}
nobrowser: true
database: ${yq(path.join(dir, "db/stash-go.sqlite"))}
generated: ${yq(path.join(lib, "generated"))}
blobs_path: ${yq(path.join(lib, "blobs"))}
blobs_storage: FILESYSTEM
cache: ${yq(path.join(dir, "cache"))}
metadata: ${yq(path.join(dir, "metadata"))}
plugins_path: ${yq(path.join(dir, "plugins"))}
scrapers_path: ${yq(path.join(dir, "scrapers"))}
ffmpeg_path: /usr/bin/ffmpeg
ffprobe_path: /usr/bin/ffprobe
calculate_md5: false
video_file_naming_algorithm: OSHASH
create_galleries_from_folders: true
parallel_tasks: 4
preview_segments: 4
preview_segment_duration: 0.75
preview_exclude_start: "0"
preview_exclude_end: "0"
preview_audio: false
sprite_interval: 2
use_custom_sprite_interval: true
minimum_sprites: 4
maximum_sprites: 40
write_image_thumbnails: true
notifications_enabled: false
show_one_time_moved_notification: false
theme_color: '#202b33'
stash:
    - path: ${yq(path.join(lib, "media"))}
      excludevideo: false
      excludeimage: false
ui:
${FRONT_PAGE}
    lastNoteSeen: 99999999
`;
    fs.writeFileSync(path.join(dir, "config.yml"), cfg);
    return path.join(dir, "config.yml");
}

export class Stash {
    constructor({ dir, port, log }) {
        this.dir = assertScratch(dir);
        this.port = port;
        this.base = `http://127.0.0.1:${port}`;
        this.log = log || path.join(dir, "stash.log");
        this.child = null;
    }

    async start() {
        this.child = start(STASH_BIN, ["--config", path.join(this.dir, "config.yml"), "--nobrowser"], { log: this.log });
        const died = new Promise((_, rej) => this.child.once("exit", (c) => rej(new Error(`stash exited ${c}; see ${this.log}`))));
        await Promise.race([waitHttp(this.base + "/", 60000), died]);
        // The GraphQL endpoint answers once the database is open.
        const t0 = Date.now();
        for (;;) {
            try {
                const r = await this.gql("{ systemStatus { status } }");
                if (r.systemStatus.status === "OK") break;
                throw new Error("status " + r.systemStatus.status);
            } catch (e) {
                if (Date.now() - t0 > 30000) throw new Error("stash not ready: " + e.message);
                await sleep(250);
            }
        }
        return this;
    }

    async stop() {
        await stop(this.child, 8000);
        this.child = null;
    }

    async gql(query, variables) {
        const r = await fetch(this.base + "/graphql", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ query, variables: variables || {} }),
        });
        const j = await r.json();
        if (j.errors && j.errors.length) throw new Error("graphql: " + JSON.stringify(j.errors).slice(0, 600));
        return j.data;
    }

    // Wait for every queued job (scan, generate) to finish.
    async idle(ms = 600000) {
        const t0 = Date.now();
        await sleep(500);
        for (;;) {
            const q = await this.gql("{ jobQueue { id status description progress } }");
            if (!q.jobQueue || q.jobQueue.length === 0) return;
            if (Date.now() - t0 > ms) throw new Error("jobs still running: " + JSON.stringify(q.jobQueue));
            await sleep(500);
        }
    }

    // Refract's settings as stored on the server, merged with `map`.
    async setRefract(map) {
        const cur = await this.gql("{ configuration { ui } }");
        const prev = (cur.configuration.ui && cur.configuration.ui.refract) || {};
        await this.gql('mutation($v: Any){ configureUISetting(key: "refract", value: $v) }', { v: { ...prev, ...map } });
    }

    async refract() {
        const cur = await this.gql("{ configuration { ui } }");
        return (cur.configuration.ui && cur.configuration.ui.refract) || {};
    }
}
