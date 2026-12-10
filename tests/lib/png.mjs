// Just enough PNG to read the browsers' own screenshots (8-bit RGB or RGBA,
// not interlaced), and the blank-page test built on it. No packages.
import zlib from "node:zlib";

export function decodePng(buf) {
    if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error("not a PNG");
    let off = 8;
    let w = 0, h = 0, depth = 0, type = 0, interlace = 0;
    const idat = [];
    while (off < buf.length) {
        const len = buf.readUInt32BE(off);
        const kind = buf.toString("latin1", off + 4, off + 8);
        const body = buf.subarray(off + 8, off + 8 + len);
        if (kind === "IHDR") {
            w = body.readUInt32BE(0);
            h = body.readUInt32BE(4);
            depth = body[8];
            type = body[9];
            interlace = body[12];
        } else if (kind === "IDAT") idat.push(body);
        else if (kind === "IEND") break;
        off += 12 + len;
    }
    const ch = { 2: 3, 6: 4 }[type];
    if (depth !== 8 || !ch || interlace) throw new Error(`PNG kind not read here (depth ${depth}, type ${type}, interlace ${interlace})`);
    const raw = zlib.inflateSync(Buffer.concat(idat));
    const stride = w * ch;
    const out = Buffer.alloc(stride * h);
    for (let y = 0; y < h; y++) {
        const f = raw[y * (stride + 1)];
        const src = y * (stride + 1) + 1;
        const row = y * stride;
        for (let x = 0; x < stride; x++) {
            const a = x >= ch ? out[row + x - ch] : 0;
            const b = y ? out[row - stride + x] : 0;
            const c = x >= ch && y ? out[row - stride + x - ch] : 0;
            let v = raw[src + x];
            if (f === 1) v += a;
            else if (f === 2) v += b;
            else if (f === 3) v += (a + b) >> 1;
            else if (f === 4) {
                const p = a + b - c;
                const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
                v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
            }
            out[row + x] = v & 255;
        }
    }
    return { w, h, ch, data: out };
}

// Is the picture one flat colour? It is cut into a grid of cells; each cell
// gets its mean colour and how far its pixels stray from it. Flat means
// every cell is (almost) a single colour and every cell is the same one: a
// page covered by an opaque layer, or one that drew nothing at all. A page
// with any text, picture or panel on it has cells that differ.
// width and height: look at the top-left part only (the page without its
// scrollbars, which no overlay covers).
export function flatness(png, { cols = 4, rows = 4, width = png.w, height = png.h } = {}) {
    const { ch, data } = png;
    const w = Math.max(cols, Math.min(png.w, width));
    const h = Math.max(rows, Math.min(png.h, height));
    const cells = [];
    // Every third pixel of a full screenshot, every pixel of a small one.
    const step = w * h > 400000 ? 3 : 1;
    for (let gy = 0; gy < rows; gy++) {
        for (let gx = 0; gx < cols; gx++) {
            const x0 = Math.floor((gx * w) / cols), x1 = Math.floor(((gx + 1) * w) / cols);
            const y0 = Math.floor((gy * h) / rows), y1 = Math.floor(((gy + 1) * h) / rows);
            const sum = [0, 0, 0], sq = [0, 0, 0];
            let n = 0;
            for (let y = y0; y < y1; y += step) {
                for (let x = x0; x < x1; x += step) {
                    const i = (y * png.w + x) * ch;
                    for (let k = 0; k < 3; k++) {
                        sum[k] += data[i + k];
                        sq[k] += data[i + k] * data[i + k];
                    }
                    n++;
                }
            }
            const mean = sum.map((s) => s / n);
            const spread = Math.max(...sq.map((s, k) => Math.sqrt(Math.max(0, s / n - mean[k] * mean[k]))));
            cells.push({ mean, spread });
        }
    }
    const first = cells[0].mean;
    const apart = Math.max(...cells.map((c) => Math.max(...c.mean.map((m, k) => Math.abs(m - first[k])))));
    const spread = Math.max(...cells.map((c) => c.spread));
    const hex = "#" + first.map((m) => Math.round(m).toString(16).padStart(2, "0")).join("");
    return { flat: spread < 2.5 && apart < 4, colour: hex, spread, apart };
}
