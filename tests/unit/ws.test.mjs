// The browser drivers' WebSocket client (lib/ws.mjs), against a small server
// in this file. The first test is the reason the client exists: Node 22's own
// ran out of masks after 4,096 frames and Firefox closed the connection
// (see the top of lib/ws.mjs).
import { test } from "node:test";
import assert from "node:assert/strict";
import net from "node:net";
import crypto from "node:crypto";
import { WS } from "../lib/ws.mjs";

const GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";

function serverFrame(op, payload, fin = true) {
    const len = payload.length;
    const head = len < 126 ? 2 : len < 65536 ? 4 : 10;
    const out = Buffer.alloc(head + len);
    out[0] = (fin ? 0x80 : 0) | op;
    if (len < 126) out[1] = len;
    else if (len < 65536) { out[1] = 126; out.writeUInt16BE(len, 2); }
    else { out[1] = 127; out.writeBigUInt64BE(BigInt(len), 2); }
    payload.copy(out, head);
    return out;
}

// A server that reads the client's frames (they must be masked), records
// each mask, and hands each text message to `onText(sock, text)`.
function server(onText, onOpen = () => {}) {
    const seen = { masks: [], unmasked: 0, pongs: 0, closes: [] };
    const srv = net.createServer((sock) => {
        let buf = Buffer.alloc(0);
        let open = false;
        sock.on("error", () => {});
        sock.on("data", (d) => {
            buf = Buffer.concat([buf, d]);
            if (!open) {
                const end = buf.indexOf("\r\n\r\n");
                if (end < 0) return;
                const key = /Sec-WebSocket-Key: (.+)\r\n/i.exec(buf.subarray(0, end + 2).toString())[1].trim();
                buf = buf.subarray(end + 4);
                const acc = crypto.createHash("sha1").update(key + GUID).digest("base64");
                sock.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${acc}\r\n\r\n`);
                open = true;
                onOpen(sock);
            }
            for (;;) {
                if (buf.length < 2) return;
                const op = buf[0] & 0x0f;
                const masked = (buf[1] & 0x80) !== 0;
                let len = buf[1] & 0x7f;
                let at = 2;
                if (len === 126) { if (buf.length < 4) return; len = buf.readUInt16BE(2); at = 4; }
                else if (len === 127) { if (buf.length < 10) return; len = Number(buf.readBigUInt64BE(2)); at = 10; }
                if (!masked) seen.unmasked++;
                const need = at + (masked ? 4 : 0) + len;
                if (buf.length < need) return;
                const mask = masked ? buf.subarray(at, at + 4) : Buffer.alloc(4);
                const data = Buffer.from(buf.subarray(at + (masked ? 4 : 0), need));
                for (let i = 0; i < data.length; i++) data[i] ^= mask[i & 3];
                seen.masks.push(mask.toString("hex"));
                buf = buf.subarray(need);
                if (op === 0x1) onText(sock, data.toString("utf8"));
                else if (op === 0xa) seen.pongs++;
                else if (op === 0x8) { seen.closes.push(data.length >= 2 ? data.readUInt16BE(0) : 0); sock.write(serverFrame(0x8, data.subarray(0, 2))); sock.end(); }
            }
        });
    });
    return new Promise((r) => srv.listen(0, "127.0.0.1", () => r({ srv, seen, url: `ws://127.0.0.1:${srv.address().port}/session` })));
}

function opened(ws) {
    return new Promise((r, j) => { ws.onopen = r; ws.onerror = (e) => j(new Error(e.message)); });
}

test("past 4,096 frames every frame still has its own random mask, and every answer comes back", async () => {
    const { srv, seen, url } = await server((sock, text) => sock.write(serverFrame(0x1, Buffer.from("echo:" + text))));
    const ws = new WS(url);
    await opened(ws);
    const N = 5000;
    let got = 0;
    let wrong = 0;
    await new Promise((done) => {
        ws.onmessage = (m) => {
            if (m.data !== "echo:" + JSON.stringify({ id: got + 1 })) wrong++;
            got++;
            if (got < N) ws.send(JSON.stringify({ id: got + 1 }));
            else done();
        };
        ws.send(JSON.stringify({ id: 1 }));
    });
    assert.equal(wrong, 0);
    assert.equal(seen.unmasked, 0, "a frame went out unmasked");
    assert.equal(seen.masks.filter((m) => m === "00000000").length, 0, "a frame went out with an all-zero mask");
    assert.ok(new Set(seen.masks).size > N - 5, `only ${new Set(seen.masks).size} different masks in ${N} frames`);
    ws.close();
    srv.close();
});

test("a ping is answered, a message in pieces arrives whole, and a long one survives", async () => {
    const long = "x".repeat(200000) + "é";
    const { srv, seen, url } = await server(() => {}, (sock) => {
        sock.write(serverFrame(0x9, Buffer.from("hi")));
        sock.write(serverFrame(0x1, Buffer.from('{"a":'), false));
        sock.write(serverFrame(0x0, Buffer.from("1}"), true));
        sock.write(serverFrame(0x1, Buffer.from(long)));
    });
    const ws = new WS(url);
    const msgs = [];
    await new Promise((done, fail) => {
        ws.onerror = (e) => fail(new Error(e.message));
        ws.onmessage = (m) => { msgs.push(m.data); if (msgs.length === 2) done(); };
    });
    assert.equal(msgs[0], '{"a":1}');
    assert.equal(msgs[1], long);
    // The pong reaches the server on its own schedule.
    for (let i = 0; i < 50 && seen.pongs < 1; i++) await new Promise((r) => setTimeout(r, 20));
    assert.equal(seen.pongs, 1);
    ws.close();
    srv.close();
});

test("close codes: the server's own, 1006 when the socket just ends, and an error before a refused handshake", async () => {
    const a = await server(() => {}, (sock) => {
        const p = Buffer.alloc(2);
        p.writeUInt16BE(1001, 0);
        sock.write(serverFrame(0x8, p));
    });
    const ws1 = new WS(a.url);
    const c1 = await new Promise((r) => { ws1.onclose = r; });
    assert.equal(c1.code, 1001);
    a.srv.close();

    const b = await server(() => {}, (sock) => sock.destroy());
    const ws2 = new WS(b.url);
    const c2 = await new Promise((r) => { ws2.onclose = r; });
    assert.equal(c2.code, 1006);
    b.srv.close();

    const plain = net.createServer((sock) => { sock.on("error", () => {}); sock.once("data", () => { sock.end("HTTP/1.1 404 Not Found\r\n\r\n"); }); });
    await new Promise((r) => plain.listen(0, "127.0.0.1", r));
    const ws3 = new WS(`ws://127.0.0.1:${plain.address().port}/session`);
    await assert.rejects(opened(ws3), /handshake/);
    plain.close();
});

test("closing from this side sends one close frame and reports the server's answer", async () => {
    const { srv, seen, url } = await server(() => {});
    const ws = new WS(url);
    await opened(ws);
    let errors = 0;
    ws.onerror = () => errors++;
    const c = await new Promise((r) => { ws.onclose = r; ws.close(1000); });
    assert.equal(c.code, 1000);
    assert.deepEqual(seen.closes, [1000]);
    assert.equal(errors, 0);
    srv.close();
});
