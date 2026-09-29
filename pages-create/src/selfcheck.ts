import { apolloClient, gqlDoc, pluginApi, warnOnce } from "./plugin-api";
import { markCreateUnavailable, ownCreatePageEnabled } from "./settings";

/*
   Does the side door still open? On /performers/new with the switch on,
   Stash's create form (`#performer-page.new-view`) appears first and the
   owned page mounts into it moments later through the ImageInput patch
   (measured well under a second on 0.31.1). If the form has stood alone
   for GRACE_MS, the door did not open: the page records that, with the
   Stash version, and leaves Stash's form exactly as it is. Nothing here
   touches Stash's DOM; it only looks for the host this bundle appends.

   It watches only while the create route is open (a short poll that
   stops the moment the page mounts, the record is written, or the route
   changes), so it costs nothing anywhere else.
*/

const GRACE_MS = 4000;
const CREATE_PATH = /\/performers\/new\/?$/;
const HOST_SELECTOR = "#performer-page.new-view > .refract-oc-host";

let poll = 0;
let formSeenAt = 0;
let settled = false;

function onRoute(): boolean {
    try {
        return CREATE_PATH.test(window.location.pathname);
    } catch {
        return false;
    }
}

function stop(): void {
    if (poll) window.clearInterval(poll);
    poll = 0;
}

async function stashVersion(): Promise<string> {
    try {
        const c = apolloClient();
        const q = gqlDoc("query RefractCreateVersion { version { version } }");
        if (!c || !q) return "unknown";
        const r = await c.query({ query: q, fetchPolicy: "cache-first" });
        const v = r && (r.data as { version?: { version?: string } } | undefined);
        return (v && v.version && v.version.version) || "unknown";
    } catch {
        return "unknown";
    }
}

function tick(): void {
    if (!onRoute() || !ownCreatePageEnabled()) {
        stop();
        return;
    }
    if (document.querySelector(HOST_SELECTOR)) {
        settled = true;
        stop();
        return;
    }
    if (!document.querySelector("#performer-page.new-view")) {
        formSeenAt = 0;
        return;
    }
    if (!formSeenAt) formSeenAt = Date.now();
    if (Date.now() - formSeenAt < GRACE_MS) return;
    settled = true;
    stop();
    stashVersion().then((v) => {
        markCreateUnavailable(v);
        warnOnce("Stash " + v + " did not hand /performers/new over (no ImageInput on its create form); Stash's own form is left as it is");
    });
}

function start(): void {
    stop();
    formSeenAt = 0;
    settled = false;
    if (!onRoute()) return;
    poll = window.setInterval(() => {
        if (!settled) tick();
    }, 250);
}

export function watchSideDoor(): void {
    start();
    const api = pluginApi();
    const ev = api && api.Event;
    if (!ev) {
        window.setTimeout(watchSideDoor, 200);
        return;
    }
    if (typeof ev.addEventListener === "function") {
        try {
            ev.addEventListener("stash:location", () => start());
        } catch {
            /* ignore */
        }
    }
}
