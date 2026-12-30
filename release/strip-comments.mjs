// Takes the comments out of the copy of Refract that ships.
//
//   node release/strip-comments.mjs <folder holding refract.js and css/>
//
// The source keeps its comments; the publish workflow runs this on the
// published copy, and the smoke suite runs it on what it installs, so the
// files tested are the files users get. The page bundles have no comments
// already (their build drops them). Nothing here needs installing.
//
// It only ever removes: names, layout and every other character stay.
// tests/unit/strip-comments.test.mjs holds refract.js and every stylesheet
// to being the same program and the same rules afterwards.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const WORD = /[\w$\u0080-\uffff]/;
// A "/" after one of these words starts a regular expression, not a division.
const BEFORE_REGEX = new Set(["return", "typeof", "instanceof", "in", "of", "new", "delete", "void", "throw", "case", "do", "else", "yield", "await"]);
// A ")" that closes one of these is followed by a statement, so by a regex.
const HEADS = new Set(["if", "while", "for", "with"]);

function fail(text, at, what) {
    throw new Error(`strip-comments: ${what} at line ${text.slice(0, at).split("\n").length}`);
}

function endOfQuoted(text, at) {
    const q = text[at];
    for (let i = at + 1; i < text.length; i++) {
        if (text[i] === "\\") i++;
        else if (text[i] === q) return i + 1;
        else if (text[i] === "\n") break;
    }
    return fail(text, at, "a string that does not end");
}

function endOfBlock(text, at) {
    const e = text.indexOf("*/", at + 2);
    return e < 0 ? fail(text, at, "a comment that does not end") : e + 2;
}

function endOfRegex(text, at) {
    let set = false;
    for (let i = at + 1; i < text.length && text[i] !== "\n"; i++) {
        if (text[i] === "\\") i++;
        else if (text[i] === "[") set = true;
        else if (text[i] === "]") set = false;
        else if (text[i] === "/" && !set) {
            i++;
            while (i < text.length && WORD.test(text[i])) i++;
            return i;
        }
    }
    return fail(text, at, "a regular expression that does not end");
}

// Where the comments are in a script: [start, end) pairs, in order.
export function jsComments(text) {
    const found = [];
    const open = []; // what each open bracket is: "(" with the word before it, "{", "${"
    let last = ""; // the last piece of code read, to tell a regex from a division
    let head = ""; // for a ")", the word before its "("
    let i = 0;
    const template = (at) => {
        for (let k = at; k < text.length; k++) {
            if (text[k] === "\\") k++;
            else if (text[k] === "`") return [k + 1, false];
            else if (text[k] === "$" && text[k + 1] === "{") return [k + 2, true];
        }
        return fail(text, at, "a template that does not end");
    };
    while (i < text.length) {
        const c = text[i];
        if (/\s/.test(c)) { i++; continue; }
        if (c === "/" && text[i + 1] === "/") {
            const e = text.indexOf("\n", i);
            const end = e < 0 ? text.length : text[e - 1] === "\r" ? e - 1 : e;
            found.push([i, end]);
            i = end;
            continue;
        }
        if (c === "/" && text[i + 1] === "*") {
            const end = endOfBlock(text, i);
            found.push([i, end]);
            i = end;
            continue;
        }
        if (c === '"' || c === "'") { i = endOfQuoted(text, i); last = '"'; continue; }
        if (c === "`" || (c === "}" && open[open.length - 1] === "${")) {
            if (c === "}") open.pop();
            const [end, hole] = template(i + 1);
            if (hole) open.push("${");
            last = hole ? "{" : '"';
            i = end;
            continue;
        }
        if (c === "/") {
            const value = last === '"' || last === "]" || last === "}" || (last === ")" && !HEADS.has(head)) || (WORD.test(last[0] || " ") && !BEFORE_REGEX.has(last));
            if (!value) { i = endOfRegex(text, i); last = '"'; continue; }
        }
        if (WORD.test(c)) {
            let e = i + 1;
            while (e < text.length && WORD.test(text[e])) e++;
            // A property called "return" or "in" is a name, not the keyword.
            last = last === "." ? "a" : text.slice(i, e);
            i = e;
            continue;
        }
        if (c === "(") { open.push("(" + last); }
        else if (c === "{" || c === "[") open.push(c);
        else if (c === ")" || c === "}" || c === "]") {
            const was = open.pop() || fail(text, i, `a ${c} that closes nothing`);
            if (c === ")") head = was.slice(1);
        }
        last = c;
        i++;
    }
    if (open.length) fail(text, text.length, "a bracket still open");
    return found;
}

// The same for a stylesheet.
export function cssComments(text) {
    const found = [];
    for (let i = 0; i < text.length; ) {
        const c = text[i];
        if (c === "\\") i += 2;
        else if (c === '"' || c === "'") i = endOfQuoted(text, i);
        else if (c === "/" && text[i + 1] === "*") {
            const end = endOfBlock(text, i);
            found.push([i, end]);
            i = end;
        } else {
            // An address without quotes may hold // or /*, neither a comment.
            const url = c === "u" || c === "U" ? /^url\(\s*(?!["'\s])[^)]*\)/i.exec(text.slice(i, i + 65536)) : null;
            i += url ? url[0].length : 1;
        }
    }
    return found;
}

// How many spaces and tabs `s` ends with, before `to`.
function trailing(s, to = s.length) {
    let i = to;
    while (i > 0 && (s[i - 1] === " " || s[i - 1] === "\t")) i--;
    return to - i;
}

// `s` is empty or its last line is blank.
function endsBlank(s) {
    if (s === "") return true;
    let i = s.length - 1;
    if (s[i] !== "\n") return false;
    if (s[i - 1] === "\r") i--;
    i -= trailing(s, i);
    return i === 0 || s[i - 1] === "\n";
}

// `text` without the comments at `ranges`. A line that held only a comment
// goes with it, and the blank lines around one close up to a single one.
export function without(text, ranges) {
    const done = [];
    let out = ""; // from the last line start or so: enough to see what a comment follows
    let at = 0;
    for (const [s, e] of ranges) {
        out += text.slice(at, s);
        if (out.length > 65536) {
            const cut = out.lastIndexOf("\n", out.length - 32768);
            if (cut > 0) { done.push(out.slice(0, cut)); out = out.slice(cut); }
        }
        at = e;
        const lead = trailing(out);
        const lineStart = out.length === lead || out[out.length - lead - 1] === "\n";
        const rest = /^[ \t]*(\r?\n|$)/.exec(text.slice(at, at + 4096));
        if (rest) {
            out = out.slice(0, out.length - lead);
            if (!lineStart) continue;
            at += rest[0].length;
            if (endsBlank(out)) {
                const blank = /^(?:[ \t]*\r?\n)+/.exec(text.slice(at, at + 4096));
                if (blank) at += blank[0].length;
            }
        } else if (/[\r\n]/.test(text.slice(s, e))) {
            // A line break inside the comment counts as one to the code.
            if (!lineStart) out += "\n";
        } else if (lead || lineStart) {
            at += /^[ \t]*/.exec(text.slice(at, at + 4096))[0].length;
        } else if (!/\s/.test(text[at])) {
            // Touching code on both sides: a space would change a selector,
            // and nothing could join two words. Neither is worth guessing.
            if (/[\w$\-./*+%"'#]/.test(out[out.length - 1]) && /[\w$\-./*+%"'#(]/.test(text[at])) fail(text, s, "a comment with code touching both ends; put a space beside it");
        }
    }
    return done.join("") + out + text.slice(at);
}

export const stripJs = (text) => without(text, jsComments(text));
export const stripCss = (text) => without(text, cssComments(text));

// Strip refract.js and css/*.css in `dir`, in place.
export function stripFolder(dir) {
    const css = path.join(dir, "css");
    const files = ["refract.js", ...fs.readdirSync(css).filter((f) => f.endsWith(".css")).sort().map((f) => "css/" + f)];
    let before = 0;
    let after = 0;
    for (const f of files) {
        const file = path.join(dir, f);
        const text = fs.readFileSync(file, "utf8");
        const bare = f.endsWith(".css") ? stripCss(text) : stripJs(text);
        if (!bare.trim()) throw new Error(`strip-comments: nothing left of ${f}`);
        fs.writeFileSync(file, bare);
        before += Buffer.byteLength(text);
        after += Buffer.byteLength(bare);
    }
    return { files: files.length, before, after };
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
    if (!process.argv[2]) throw new Error("usage: node release/strip-comments.mjs <folder>");
    const r = stripFolder(process.argv[2]);
    console.log(`${r.files} files, ${r.before} bytes to ${r.after}`);
}
