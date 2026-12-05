// Makes resized WebP copies of every site image and points the pages at them.
// Originals stay in place (download links, social previews and the CMS still use them).
// Safe to re-run: already-rewritten references and existing variants are skipped.
//   node tools/optimize/optimize-images.mjs site
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

sharp.cache(false);
const SITE = path.resolve(process.argv[2] || "site");
const IMG_DIR = path.join(SITE, "_ext/framerusercontent.com/images");
const MAX_W = 3840;      // largest variant for responsive (srcset) images
const FALLBACK_W = 2048; // single-URL images (no srcset)
const URL_RE = /\/_ext\/framerusercontent\.com\/images\/([A-Za-z0-9_-]+)\.(jpe?g|png|webp)(\?[^\s,"'`)\\]*)?/g;
const PAIR_RE = new RegExp(URL_RE.source + "(\\s+)(\\d+)w", "g");
// Contexts where the original file must stay: icons, social previews, download links.
const KEEP_BEFORE = /(href=["']?|content=["']?|socialImage:`|srcFile:`|"socialImage":")$/;

async function walk(dir, out = []) {
  for (const e of await fs.readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) await walk(p, out);
    else if (/\.(html|mjs|js|json)$/.test(e.name)) out.push(p);
  }
  return out;
}

const files = (await walk(SITE)).filter((f) => !f.includes(`${path.sep}cms${path.sep}`) && !f.endsWith("admin.html"));
const texts = new Map();
for (const f of files) texts.set(f, await fs.readFile(f, "utf8"));

// 1. Which images are referenced, and at which widths.
const wanted = new Map(); // key -> { ext, widths:Set, bare:boolean }
const note = (key, ext) => {
  if (!wanted.has(key)) wanted.set(key, { ext, widths: new Set(), bare: false });
  return wanted.get(key);
};
for (const s of texts.values()) {
  for (const m of s.matchAll(PAIR_RE)) note(m[1], m[2]).widths.add(+m[5]);
  for (const m of s.matchAll(URL_RE)) {
    const after = s.slice(m.index + m[0].length, m.index + m[0].length + 12);
    if (/^\s+\d+w/.test(after)) continue;
    if (KEEP_BEFORE.test(s.slice(Math.max(0, m.index - 20), m.index))) continue;
    note(m[1], m[2]).bare = true;
  }
}

// 2. Source sizes.
const meta = new Map();
for (const [key, w] of wanted) {
  const file = path.join(IMG_DIR, `${key}.${w.ext}`);
  try {
    const md = await sharp(file, { limitInputPixels: false }).metadata();
    if ((md.pages || 1) > 1) continue; // animated: leave alone
    const width = (md.orientation || 1) >= 5 ? md.height : md.width;
    meta.set(key, { file, width, bytes: (await fs.stat(file)).size, png: w.ext === "png" });
  } catch (e) {
    console.warn("skip", key, e.message);
  }
}

const vw = (key, n) => Math.min(n, meta.get(key).width, MAX_W);
const fw = (key) => Math.min(meta.get(key).width, FALLBACK_W);
const variantUrl = (key, w) => `/_ext/framerusercontent.com/images/${key}.w${w}.webp`;

// 3. Encode variants.
const jobs = [];
for (const [key, w] of wanted) {
  if (!meta.has(key)) continue;
  const set = new Set([...w.widths].map((n) => vw(key, n)));
  if (w.bare) set.add(fw(key));
  for (const width of set) jobs.push({ key, width });
}
let made = 0, before = 0, after = 0;
for (const m of meta.values()) before += m.bytes;
const queue = [...jobs];
await Promise.all(Array.from({ length: 4 }, async () => {
  while (queue.length) {
    const { key, width } = queue.shift();
    const out = path.join(IMG_DIR, `${key}.w${width}.webp`);
    try { await fs.access(out); continue; } catch {}
    const m = meta.get(key);
    await sharp(m.file, { limitInputPixels: false })
      .rotate()
      .resize({ width, withoutEnlargement: true })
      .webp(m.png ? { quality: 90, alphaQuality: 100, effort: 5 } : { quality: 80, effort: 5 })
      .toFile(out);
    made++;
    if (made % 50 === 0) console.log(`encoded ${made}/${jobs.length}`);
  }
}));

// 4. Rewrite references.
const dedupeSrcset = (v) => {
  const seen = new Set();
  return v.split(",").map((x) => x.trim()).filter((c) => {
    const d = (c.match(/\s(\d+w)$/) || [])[1] || c;
    if (seen.has(d)) return false;
    seen.add(d);
    return true;
  }).join(",");
};
let changedFiles = 0;
for (const [f, s] of texts) {
  let t = s.replace(PAIR_RE, (all, key, ext, q, sp, n) =>
    meta.has(key) ? `${variantUrl(key, vw(key, +n))}${sp}${vw(key, +n)}w` : all);
  t = t.replace(URL_RE, (all, key, ext, q, offset, str) => {
    if (!meta.has(key)) return all;
    if (KEEP_BEFORE.test(str.slice(Math.max(0, offset - 20), offset))) return all;
    return variantUrl(key, fw(key));
  });
  if (f.endsWith(".html")) t = t.replace(/srcset="([^"]*)"/g, (a, v) => `srcset="${dedupeSrcset(v)}"`);
  if (t !== s) { await fs.writeFile(f, t); changedFiles++; }
}

// 5. List every variant on disk so skeleton.js can redirect image addresses that only
//    appear at runtime (Framer's CMS data still points at framerusercontent.com).
const variants = {};
for (const name of await fs.readdir(IMG_DIR)) {
  const m = /^([A-Za-z0-9_-]+)\.w(\d+)\.webp$/.exec(name);
  if (m) (variants[m[1]] ||= []).push(+m[2]);
}
for (const k in variants) variants[k].sort((a, b) => a - b);
await fs.writeFile(path.join(SITE, "cms/variants.js"),
  "// Generated by tools/optimize/optimize-images.mjs: resized WebP widths per image.\n" +
  `window.JK_VARIANTS=${JSON.stringify(variants)};\n`);

// 6. Report: bytes a browser would fetch for the largest variant vs the original.
for (const [key] of meta) {
  const w = wanted.get(key);
  const widths = [...new Set([...w.widths].map((n) => vw(key, n)))];
  if (w.bare) widths.push(fw(key));
  const largest = Math.max(...widths);
  after += (await fs.stat(path.join(IMG_DIR, `${key}.w${largest}.webp`))).size;
}
console.log(`images: ${meta.size}, variants encoded now: ${made}, files rewritten: ${changedFiles}`);
console.log(`originals ${(before / 1e6).toFixed(1)} MB -> largest variants ${(after / 1e6).toFixed(1)} MB`);
