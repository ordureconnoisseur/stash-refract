// A WebSocket client for the browser drivers (lib/browser.mjs), in place of
// the one Node ships.
//
// WHY NOT NODE'S. Node 22's WebSocket (undici 6.29.1) masks every frame it
// sends with 4 bytes from one random pool shared by the whole process, and
// the pool is 16386 bytes: not a multiple of 4, so its "used up, refill"
// test never matches. From the 4,097th frame on, the masks are read past the
// end of the pool, and Firefox's WebDriver BiDi server closes the connection
// (code 1006, no error on either side). Every connection the process opens
// after that is closed on its first command. Measured 2026-12-14: one Node
// process sending browsingContext.getTree in a loop lost Firefox after 4,098
// commands, and a new Firefox right after on its first. A full Firefox smoke
// run sends about that many, so the 1.28 suite died in its phone pass and
// 1.27.2's, a little smaller, did not. Chromium's server took the same frames.
//
// What this does: RFC 6455 client side only, text messages, no extensions.
// A fresh random mask for every frame. Answers pings, puts fragments back
// together, and reports close codes the way the browser API does (1006 when
// the socket ends without a close frame). The surface is the part of the
// browser API the drivers use: onopen, onmessage ({ data }), onerror,
// onclose ({ code, reason }), send(string), close().
import net from "node:net";
import crypto from "node:crypto";

const GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";

export class WS {
    constructor(url) {
        const u = new URL(url);
        if (u.protocol !== "ws:") throw new Error("only ws: URLs: " + url);
        this.onopen = null;
        this.onmessage = null;
        this.onerror = null;
        this.onclose = null;
        this.open = false;
        this.opened = false;
        this.closing = false;
        this.done = false;
        this.buf = Buffer.alloc(0);
        this.parts = [];
        this.closeCode = 1006;
        this.closeReason = "";
        const key = crypto.randomBytes(16).toString("base64");
        this.accept = crypto.createHash("sha1").update(key + GUID).digest("base64");
        this.sock = net.connect(+u.port || 80, u.hostname);
        this.sock.setNoDelay(true);
        this.sock.on("connect", () => {
            this.sock.write(
                `GET ${u.pathname}${u.search} HTTP/1.1\r\nHost: ${u.host}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n` +
                    `Sec-WebSocket-Key: ${key}\r\nSec-WebSocket-Version: 13\r\n\r\n`,
            );
        });
        this.sock.on("data", (d) => this.onData(d));
        this.sock.on("error", (e) => {
            if (this.onerror) this.onerror({ message: e.message, error: e });
        });
        this.sock.on("close", () => this.finish());
    }

    finish() {
        if (this.done) return;
        this.done = true;
        // Closed before the handshake finished: an error first, as the
        // browser API does, so a caller waiting on open or error hears.
        if (!this.opened && this.onerror) this.onerror({ message: "the connection closed before the WebSocket handshake finished" });
        this.open = false;
        if (this.onclose) this.onclose({ code: this.closeCode, reason: this.closeReason });
    }

    fail(message) {
        if (this.onerror) this.onerror({ message });
        this.sock.destroy();
    }

    onData(d) {
        this.buf = this.buf.length ? Buffer.concat([this.buf, d]) : d;
        if (!this.open) {
            const end = this.buf.indexOf("\r\n\r\n");
            if (end < 0) return;
            const head = this.buf.subarray(0, end).toString("latin1");
            this.buf = this.buf.subarray(end + 4);
            const ok = /^HTTP\/1\.1 101 /.test(head) && new RegExp(`^sec-websocket-accept:\\s*${this.accept.replace(/[+/=]/g, "\\$&")}\\s*$`, "im").test(head);
            if (!ok) return this.fail("the WebSocket handshake was refused: " + head.split("\r\n")[0]);
            this.open = true;
            this.opened = true;
            if (this.onopen) this.onopen({});
        }
        this.readFrames();
    }

    readFrames() {
        for (;;) {
            const b = this.buf;
            if (b.length < 2) return;
            const fin = (b[0] & 0x80) !== 0;
            const op = b[0] & 0x0f;
            if (b[1] & 0x80) return this.fail("the server masked a frame");
            let len = b[1] & 0x7f;
            let at = 2;
            if (len === 126) {
                if (b.length < 4) return;
                len = b.readUInt16BE(2);
                at = 4;
            } else if (len === 127) {
                if (b.length < 10) return;
                len = Number(b.readBigUInt64BE(2));
                at = 10;
            }
            if (b.length < at + len) return;
            const payload = b.subarray(at, at + len);
            this.buf = b.subarray(at + len);
            if (op === 0x8) {
                if (payload.length >= 2) {
                    this.closeCode = payload.readUInt16BE(0);
                    this.closeReason = payload.subarray(2).toString("utf8");
                } else {
                    this.closeCode = 1005;
                }
                // Our close answered, or theirs to answer.
                if (!this.closing) {
                    this.closing = true;
                    this.frame(0x8, payload.subarray(0, 2));
                }
                this.open = false;
                this.sock.end();
                return;
            }
            if (op === 0x9) {
                this.frame(0xa, payload);
                continue;
            }
            if (op === 0xa) continue;
            // 0x1 text, 0x2 binary, 0x0 a continuation of either.
            this.parts.push(Buffer.from(payload));
            if (!fin) continue;
            const data = Buffer.concat(this.parts).toString("utf8");
            this.parts = [];
            if (this.onmessage) this.onmessage({ data });
        }
    }

    frame(op, payload) {
        if (this.done || this.sock.destroyed || this.sock.writableEnded) return;
        const len = payload.length;
        const head = len < 126 ? 2 : len < 65536 ? 4 : 10;
        const out = Buffer.allocUnsafe(head + 4 + len);
        out[0] = 0x80 | op;
        if (len < 126) {
            out[1] = 0x80 | len;
        } else if (len < 65536) {
            out[1] = 0x80 | 126;
            out.writeUInt16BE(len, 2);
        } else {
            out[1] = 0x80 | 127;
            out.writeBigUInt64BE(BigInt(len), 2);
        }
        const mask = crypto.randomBytes(4);
        mask.copy(out, head);
        for (let i = 0; i < len; i++) out[head + 4 + i] = payload[i] ^ mask[i & 3];
        this.sock.write(out);
    }

    send(text) {
        if (!this.open) throw new Error("the WebSocket is not open");
        this.frame(0x1, Buffer.from(String(text), "utf8"));
    }

    close(code = 1000) {
        if (this.done) return;
        if (this.open && !this.closing) {
            this.closing = true;
            const p = Buffer.alloc(2);
            p.writeUInt16BE(code, 0);
            this.frame(0x8, p);
            // The server's close frame ends it; this is the fallback.
            setTimeout(() => this.sock.destroy(), 2000).unref();
        } else if (!this.open) {
            this.sock.destroy();
        }
    }
}
