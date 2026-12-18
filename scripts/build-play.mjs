// Copy the playable static game into dist/. Relative paths only, so it works
// from a GitHub Pages subpath. No dependencies. Excludes tests, screenshots,
// node_modules, contracts and dev tooling.
import { cp, mkdir, readdir, readFile, rm, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
const EXT = /\.(html|css|js|png|svg|webp|gif|jpg|jpeg|ico|woff2?|ttf|otf|webmanifest)$/i;
const SKIP_DIR = new Set(["node_modules", "tests", "screenshots", "contracts", "agent", "dist", "web3"]);
const ROOT_FILES = ["index.html", "style.css", "sw.js", "manifest.webmanifest", "kana.js", "companion.js", "game.js"];
const DIRS = ["js", "icons", "fonts", "images", "img"];

async function copyRel(rel) {
  const to = path.join(dist, rel);
  await mkdir(path.dirname(to), { recursive: true });
  await cp(path.join(root, rel), to);
}

async function walk(rel) {
  let entries;
  try { entries = await readdir(path.join(root, rel), { withFileTypes: true }); }
  catch (e) { return; }
  for (const e of entries) {
    if (e.name.startsWith(".")) continue;
    if (SKIP_DIR.has(e.name)) continue;
    const child = path.join(rel, e.name);
    if (e.isDirectory()) await walk(child);
    else if (e.isFile() && EXT.test(e.name) && !e.name.endsWith(".test.js")) await copyRel(child);
  }
}

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
for (const f of ROOT_FILES) await copyRel(f);
for (const dir of DIRS) await walk(dir);

for (const banned of ["tests", "screenshots", "node_modules", "contracts"]) {
  try {
    await stat(path.join(dist, banned));
    console.error(banned + " leaked into dist/");
    process.exit(1);
  } catch (e) { /* not copied, good */ }
}

const html = await readFile(path.join(dist, "index.html"), "utf8");
const refs = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(function (m) { return m[1]; })
  .filter(function (u) { return u && !/^[a-z]+:/i.test(u) && !u.startsWith("#"); });
const missing = [];
for (const r of refs) {
  const rel = r.split("?")[0].replace(/^\.\//, "");
  try { await stat(path.join(dist, rel)); }
  catch (e) { missing.push(r); }
}
if (missing.length) {
  console.error("broken relative refs: " + missing.join(", "));
  process.exit(1);
}
const sw = await readFile(path.join(dist, "sw.js"), "utf8");
if (!/kana-arcade-v\d+/.test(sw)) {
  console.error("dist/sw.js has no cache version");
  process.exit(1);
}
console.log("dist/ ready (" + refs.length + " page refs ok)");
