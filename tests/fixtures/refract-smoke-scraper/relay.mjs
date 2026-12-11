// The smoke suite's fake performer scraper (tests/lib/fakes.mjs). Stash
// runs this script the way it runs any script scraper: what it hands over
// on stdin goes, unchanged, to the suite's own server on 127.0.0.1, and the
// answer is printed for Stash to read. An answer the server refuses ends
// the script with an error, which is how a real scraper's failure reaches
// Stash. Nothing here reaches past this machine.
//
//   node relay.mjs <port> name|fragment|url
const [port, mode] = process.argv.slice(2);
let input = "";
for await (const chunk of process.stdin) input += chunk;
const r = await fetch(`http://127.0.0.1:${port}/scrape/${mode}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: input,
});
const text = await r.text();
if (!r.ok) {
    process.stderr.write(text + "\n");
    process.exit(1);
}
process.stdout.write(text);
