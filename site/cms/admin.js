// Site editor: lists the photos and text on each page and saves replacements
// to Firestore (cms/overrides) and Cloud Storage (cms/images/...).
// Song-list pages (explore-music*) are left out: their cards come from Framer's song data.
const PAGES = [
  ["Book shows (events)", "/book-shows"],
  ["JK Live", "/jk-live"],
  ["Home", "/"],
  ["About", "/about"],
  ["Journey", "/journey"],
  ["Music", "/music"],
  ["Connect", "/connect"],
];
const IMG_RE = /\/(?:images|assets)\/([A-Za-z0-9_-]+)(?:\.w\d+)?\.(jpe?g|png|webp|gif|avif|svg)/i;
const MAX_EDGE = 2048;
const MAX_BYTES = 20 * 1024 * 1024;

const $ = (s) => document.querySelector(s);
const cfg = window.CMS_FIREBASE || {};
const configured = cfg.projectId && cfg.projectId !== "REPLACE_ME";
const isLocal = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);

let store; // { user, subscribe(cb), uploadImage(key, blob, name), save(patch), signOut }
let overrides = { images: {}, text: {}, links: {} };
let scanned = null; // { sections: [{ title, images, texts }], extras: { images, texts } }
let current = PAGES[0];
let view = "sections";

function toast(msg, isError) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.toggle("error", !!isError);
  t.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => (t.hidden = true), isError ? 10000 : 3000);
}
const norm = (s) => s.replace(/\s+/g, " ").trim();
async function textKey(s) {
  const buf = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(norm(s)));
  return [...new Uint8Array(buf)].slice(0, 10).map((b) => b.toString(16).padStart(2, "0")).join("");
}

const photoCache = new Map(); // "key@savedAt" -> data URL
const blobToDataUrl = (blob) => new Promise((res, rej) => {
  const fr = new FileReader();
  fr.onload = () => res(fr.result);
  fr.onerror = () => rej(new Error("The photo could not be read."));
  fr.readAsDataURL(blob);
});

// ---------- Firebase store ----------
async function firebaseStore() {
  const V = "11.10.0";
  const base = `https://www.gstatic.com/firebasejs/${V}`;
  const [{ initializeApp }, auth, fs] = await Promise.all([
    import(`${base}/firebase-app.js`),
    import(`${base}/firebase-auth.js`),
    import(`${base}/firebase-firestore.js`),
  ]);
  const app = initializeApp(cfg);
  const a = auth.getAuth(app);
  const db = fs.getFirestore(app);
  const ref = fs.doc(db, "cms", "overrides");

  const user = await new Promise((res) => {
    const off = auth.onAuthStateChanged(a, (u) => { off(); res(u); });
  });
  if (!user) {
    $("#signin").hidden = false;
    $("#signinBtn").onclick = async () => {
      $("#signinMsg").textContent = "";
      try {
        await auth.signInWithPopup(a, new auth.GoogleAuthProvider());
        location.reload();
      } catch (e) {
        $("#signinMsg").textContent = e.message;
      }
    };
    return null;
  }
  const adminDoc = await fs.getDoc(fs.doc(db, "admins", (user.email || "").toLowerCase())).catch(() => null);
  if (!adminDoc || !adminDoc.exists()) {
    $("#signin").hidden = false;
    $("#signinMsg").textContent = `${user.email} is not on the editor list. Ask the site owner to add it.`;
    $("#signinBtn").textContent = "Use a different account";
    $("#signinBtn").onclick = async () => {
      await auth.signOut(a);
      await auth.signInWithPopup(a, new auth.GoogleAuthProvider()).catch(() => {});
      location.reload();
    };
    return null;
  }
  const stamp = () => ({ at: new Date().toISOString(), by: user.email });
  return {
    user: user.email,
    // Photos live in the database (cms_images/{key}) so the free Spark plan is enough.
    subscribe: (cb) => fs.onSnapshot(ref, async (s) => {
      const data = s.exists() ? s.data() : {};
      for (const e of Object.values(data.images || {})) {
        if (!e?.doc) continue;
        const id = `${e.doc}@${e.at}`;
        if (!photoCache.has(id)) {
          const d = await fs.getDoc(fs.doc(db, "cms_images", e.doc)).catch(() => null);
          photoCache.set(id, d?.exists() ? d.data().data : "");
        }
        e.url = photoCache.get(id);
      }
      cb(data);
    }, (e) => toast(e.message, true)),
    async uploadImage(key, blob, name, size) {
      const data = await blobToDataUrl(blob);
      await fs.setDoc(fs.doc(db, "cms_images", key), {
        data, type: blob.type, width: size.width, height: size.height, bytes: blob.size, name: name.slice(0, 120), ...stamp(),
      });
      return { doc: key };
    },
    removeImage: (key) => fs.deleteDoc(fs.doc(db, "cms_images", key)).catch(() => {}),
    save(patch) {
      const out = {};
      for (const kind of ["images", "text", "links"]) {
        if (!patch[kind]) continue;
        out[kind] = {};
        for (const [k, v] of Object.entries(patch[kind])) out[kind][k] = v ? { ...v, ...stamp() } : fs.deleteField();
      }
      return fs.setDoc(ref, out, { merge: true });
    },
    signOut: async () => { await auth.signOut(a); location.reload(); },
  };
}

// Local preview store: only on localhost before Firebase is connected. Saves to this browser.
function localStore() {
  const K = "cms-local-overrides";
  const read = () => ({ images: {}, text: {}, links: {}, ...JSON.parse(localStorage.getItem(K) || "{}") });
  let listener = () => {};
  const write = (fn) => { const d = read(); fn(d); localStorage.setItem(K, JSON.stringify(d)); listener(d); };
  return {
    user: "local preview (not saved online)",
    subscribe: (cb) => { listener = cb; cb(read()); },
    uploadImage: async (key, blob) => ({ url: await blobToDataUrl(blob) }),
    removeImage: async () => {},
    save: async (patch) => write((d) => {
      for (const kind of ["images", "text", "links"]) for (const [k, v] of Object.entries(patch[kind] || {})) {
        if (v) d[kind][k] = { ...v, at: new Date().toISOString() }; else delete d[kind][k];
      }
    }),
    signOut: async () => location.reload(),
  };
}

// ---------- Read a page into sections (hidden iframe, desktop width) ----------
// Scripts stay off in the frame (sandbox without allow-scripts): the editor only needs the page's
// layout, so Framer, analytics and the CMS overlay never run and a page reads in well under a second.
function readFrame(path, width, read) {
  return new Promise((resolve, reject) => {
    const frame = document.createElement("iframe");
    frame.className = "scanner";
    frame.style.width = `${width}px`;
    frame.setAttribute("sandbox", "allow-same-origin");
    frame.setAttribute("aria-hidden", "true");
    frame.tabIndex = -1;
    const done = (fn) => { clearTimeout(timeout); try { fn(); } finally { frame.remove(); } };
    const timeout = setTimeout(() => done(() => reject(new Error("The page took too long to load. Please try again."))), 20000);
    frame.onload = () => requestAnimationFrame(() => done(() => resolve(read(frame.contentDocument))));
    frame.src = `${path}${path.includes("?") ? "&" : "?"}scan=${width}-${Date.now()}`;
    document.body.appendChild(frame);
  });
}

// Framer can show a different photo file for the same spot on wide screens, tablets and phones.
// Read the page at those sizes too and link each desktop photo to the one in its place elsewhere,
// so a new photo or caption shows on every device.
const OTHER_WIDTHS = [1700, 1024, 390];
function photoOrder(doc) {
  const w = doc.documentElement.clientWidth;
  return [...doc.querySelectorAll("img")].filter((i) => shown(i) && i.getBoundingClientRect().width >= Math.min(SMALL_IMG, w * 0.2))
    .map((i) => { const m = IMG_RE.exec(imgUrl(i) || ""); return m && m[2] !== "svg" ? m[1] : null; }).filter(Boolean);
}
function linkPhotos(main, other, alts) {
  // Longest common run of identical photos, then pair the differing photos between those anchors.
  const L = Array.from({ length: main.length + 1 }, () => new Array(other.length + 1).fill(0));
  for (let i = main.length - 1; i >= 0; i--) for (let j = other.length - 1; j >= 0; j--)
    L[i][j] = main[i] === other[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  let i = 0, j = 0, gapA = [], gapB = [];
  const flush = () => {
    // shortcut: unequal gaps are left unlinked; those photos then change on desktop only.
    if (gapA.length === gapB.length) gapA.forEach((k, n) => { if (k !== gapB[n]) (alts[k] ||= []).includes(gapB[n]) || alts[k].push(gapB[n]); });
    gapA = []; gapB = [];
  };
  while (i < main.length && j < other.length) {
    if (main[i] === other[j]) { flush(); i++; j++; }
    else if (L[i + 1][j] >= L[i][j + 1]) gapA.push(main[i++]);
    else gapB.push(other[j++]);
  }
  gapA.push(...main.slice(i)); gapB.push(...other.slice(j)); flush();
}

async function scan(path) {
  let mainOrder;
  const [result, ...others] = await Promise.all([
    readFrame(path, 1440, (doc) => { mainOrder = photoOrder(doc); return collect(doc); }),
    ...OTHER_WIDTHS.map((w) => readFrame(path, w, photoOrder).catch(() => [])),
  ]);
  result.alts = {};
  for (const o of others) linkPhotos(mainOrder, o, result.alts);
  return result;
}

// Each page is remembered (this browser) and shown at once next time, then quietly re-read.
const SCAN_VERSION = "v7"; // bump when collect() changes
const cacheKey = (path) => `jk-editor-${SCAN_VERSION}:${path}`;
const memory = new Map();
function cached(path) {
  if (memory.has(path)) return memory.get(path);
  try { const v = JSON.parse(localStorage.getItem(cacheKey(path)) || "null"); if (v) memory.set(path, v); return v; } catch { return null; }
}
const inflight = new Map();
const readThisVisit = new Set();
function fresh(path) {
  if (!inflight.has(path)) {
    inflight.set(path, scan(path).then((v) => {
      memory.set(path, v);
      readThisVisit.add(path);
      try { localStorage.setItem(cacheKey(path), JSON.stringify(v)); } catch {}
      return v;
    }).finally(() => inflight.delete(path)));
  }
  return inflight.get(path);
}
const hasUnsaved = () => !!document.querySelector(".sec .save:not([disabled])");

const SMALL_IMG = 120;   // narrower than this on the desktop page = logo or icon
const SHORT_LINK = 24;   // only short link text can be a button label
// Button wording; other link text (e.g. team members' names on linked cards) stays in its section.
const CTA = /^(listen|know|view|book|get|buy|read|see|watch|explore|learn|shop|order|contact|call|ring|e-?mail|whatsapp|subscribe|follow|play|more|tickets?)\b/i;
const GENERIC = /^(container|frame|section|main|variant|stack|body|div|wrapper|content|desktop|tablet|phone)\b/i;

const shown = (el) => el.getClientRects().length > 0 && el.getBoundingClientRect().width > 0;
const imgUrl = (img) => img.getAttribute("src") || (img.getAttribute("srcset") || "").trim().split(/[\s,]+/)[0];

function findSections(doc) {
  let el = doc.querySelector("#main") || doc.body;
  const kids = (e) => [...e.children].filter((c) => shown(c) && c.getBoundingClientRect().height > 40);
  for (let i = 0; i < 12; i++) { const k = kids(el); if (k.length === 1) el = k[0]; else break; }
  const out = [];
  for (const s of kids(el)) {
    // A tall block made only of text parts (the About page body) is split into those parts.
    // Blocks of photo cards (the show list) stay one section.
    let inner = s, k = kids(s);
    for (let i = 0; i < 6 && k.length === 1; i++) { inner = k[0]; k = kids(inner); }
    const textOnly = k.length > 1 && k.every((c) => !c.querySelector("img"));
    if (s.getBoundingClientRect().height > 1600 && textOnly) out.push(...k); else out.push(s);
  }
  return out;
}

function isChrome(sec) { // site header or footer: a short block holding the menu or the footer line
  if (/header|footer|navigation/i.test(sec.getAttribute("data-framer-name") || "")) return true;
  const marked = !!sec.querySelector("nav, footer") || /designed by hytz/i.test(sec.textContent);
  return marked && sec.getBoundingClientRect().height < 700;
}

function titleFor(sec, texts, i, hasImages) {
  const raw = (sec.getAttribute("data-framer-name") || "").trim();
  const name = raw && raw.length < 40 && !GENERIC.test(raw) && !raw.includes(".") ? raw : "";
  // Headings are often split over lines ("ORIGINAL" / "COMPOSITIONS"): join the first two when short.
  const lead = texts.slice(0, 2).filter((t) => t.length < 25 && !/[.!?]$/.test(t));
  const joined = lead.length === 2 && lead.join(" ").length <= 28 ? titleCase(lead.join(" ")) : "";
  if (name) return joined && joined.toLowerCase().startsWith(name.toLowerCase().split(" ")[0]) ? joined : name;
  if (joined) return joined;
  if (!texts.length && hasImages) return "Photo gallery";
  const first = texts.find((t) => t.length > 2 && t.length < 50);
  if (first) return titleCase(first);
  if (texts[0]) return texts[0].split(" ").slice(0, 6).join(" ") + "…";
  return `Section ${i + 1}`;
}

function titleCase(s) {
  return s.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase());
}

// Which words belong to which photo: each photo's card is the largest block around it that holds
// no other big photo; the words inside that card are its caption. Returns { imageKey: [texts] }.
function captionsFor(doc, sec, into) {
  const bigImgs = [...sec.querySelectorAll("img")].filter((img) => {
    const m = shown(img) && IMG_RE.exec(imgUrl(img) || "");
    return m && into.images.has(m[1]) && img.getBoundingClientRect().width >= SMALL_IMG;
  });
  const keyOf = (img) => IMG_RE.exec(imgUrl(img))[1];
  const bigKeysIn = (el) => new Set(bigImgs.filter((x) => el.contains(x)).map(keyOf)).size;
  const cards = [];
  for (const img of bigImgs) {
    let c = img;
    while (c.parentElement && c.parentElement !== sec && bigKeysIn(c.parentElement) <= 1) c = c.parentElement;
    if (c !== img) cards.push({ key: keyOf(img), el: c });
  }
  // Cards that open a website or show a button ("BUY TICKETS", "COMING SOON") get a link box.
  into.links = {};
  for (const { key, el } of cards) {
    const a = el.closest("a[href]") || el.querySelector("a[href]");
    const href = a ? a.getAttribute("href") : "";
    if (/^https?:/i.test(href) || (!a && el.querySelector('[data-border="true"]'))) into.links[key] = href;
  }
  const out = {};
  const w = doc.createTreeWalker(sec, NodeFilter.SHOW_TEXT);
  let t;
  while ((t = w.nextNode())) {
    const n = norm(t.nodeValue);
    if (!(into.texts.has(n) || into.buttons?.has(n)) || !t.parentElement || !shown(t.parentElement)) continue;
    const card = cards.find((c) => c.el.contains(t));
    if (!card) continue;
    const list = (out[card.key] ||= []);
    if (!list.includes(n)) list.push(n); // the same words may sit on several cards ("COMING SOON")
  }
  return out;
}

function collect(doc) {
  const extras = { images: new Map(), texts: new Set() };
  const sections = [];

  const gather = (root, into, chrome, skip = () => false) => {
    root.querySelectorAll("img").forEach((img) => {
      if (!shown(img) || skip(img)) return;
      const url = imgUrl(img), m = url && IMG_RE.exec(url);
      if (!m) return;
      const small = img.getBoundingClientRect().width < SMALL_IMG || m[2] === "svg";
      const bucket = chrome || small ? extras.images : into.images;
      if (!bucket.has(m[1])) bucket.set(m[1], { key: m[1], src: url, alt: img.getAttribute("alt") || "" });
    });
    root.querySelectorAll("[style*='background-image']").forEach((el) => {
      const u = (el.style.backgroundImage.match(/url\(["']?([^"')]+)/) || [])[1], m = u && IMG_RE.exec(u);
      if (!m || !shown(el) || skip(el)) return;
      const bucket = chrome || el.getBoundingClientRect().width < SMALL_IMG ? extras.images : into.images;
      if (!bucket.has(m[1])) bucket.set(m[1], { key: m[1], src: u, alt: "" });
    });
    const w = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let t;
    while ((t = w.nextNode())) {
      const p = t.parentElement;
      if (!p || /^(SCRIPT|STYLE|NOSCRIPT|TITLE)$/i.test(p.nodeName) || p.closest("svg") || !shown(p) || skip(p)) continue;
      const n = norm(t.nodeValue);
      if (!n || /^[\s\p{P}\p{S}]+$/u.test(n)) continue;
      const button = !!p.closest("a, button") && n.length < SHORT_LINK && CTA.test(n);
      (chrome || button || p.closest("nav, footer") ? extras.texts : into.texts).add(n);
      if (button && into && into.buttons) into.buttons.add(n); // may still be a photo card's caption
    }
  };

  const secEls = findSections(doc);
  secEls.forEach((sec, i) => {
    if (isChrome(sec)) { gather(sec, null, true); return; }
    const into = { images: new Map(), texts: new Set(), buttons: new Set() };
    gather(sec, into, false);
    if (!into.images.size && !into.texts.size) return;
    const texts = [...into.texts];
    const captions = captionsFor(doc, sec, into);
    for (const t of Object.values(captions).flat()) if (!texts.includes(t)) texts.push(t);
    sections.push({ id: `s${i}`, title: titleFor(sec, [...into.texts], i, into.images.size > 0), images: [...into.images.values()], texts, captions, links: into.links });
  });
  // A heading on its own (e.g. "UPCOMING / CONCERTS") becomes the title of the section below it.
  for (let i = sections.length - 2; i >= 0; i--) {
    const h = sections[i];
    if (h.images.length || h.texts.length > 3 || h.texts.some((t) => t.length > 40)) continue;
    const next = sections[i + 1];
    next.title = titleCase(h.texts.join(" "));
    next.texts = [...h.texts, ...next.texts.filter((t) => !h.texts.includes(t))];
    sections.splice(i, 1);
  }
  // Big photos and text outside those blocks (the Home hero) become a "Top of the page" section;
  // small things there (menu, logo) were already sent to Logos & links by gather().
  const top = { images: new Map(), texts: new Set() };
  const inSec = (n) => secEls.some((s) => s.contains(n));
  const firstTop = secEls.length ? Math.min(...secEls.map((s) => s.getBoundingClientRect().top)) : Infinity;
  const below = (n) => n.getBoundingClientRect().top >= firstTop - 1;
  // The footer: the block around the "Designed by HYTZ" line, grown while it stays footer-sized.
  let footer = [...doc.querySelectorAll("body *")].find((e) => /designed by hytz/i.test(e.textContent) && !e.children.length && shown(e));
  const hOf = (e) => e.getBoundingClientRect().height;
  while (footer && footer.parentElement && hOf(footer.parentElement) < 700 && hOf(footer.parentElement) >= hOf(footer) - 4) footer = footer.parentElement;
  const inFooter = (n) => !!footer && footer.contains(n);
  gather(doc.body, top, false, (n) => inSec(n) || below(n));                    // above the sections: the hero
  gather(doc.body, null, true, (n) => inSec(n) || !below(n) || !inFooter(n));   // the footer
  const more = { images: new Map(), texts: new Set() };
  gather(doc.body, more, false, (n) => inSec(n) || !below(n) || inFooter(n));   // anything else further down
  const inSections = (key) => sections.some((s) => s.images.some((x) => x.key === key));
  for (const k of [...top.images.keys()]) if (inSections(k)) top.images.delete(k);
  for (const t of [...top.texts]) if (sections.some((s) => s.texts.includes(t))) top.texts.delete(t);
  if (top.images.size || top.texts.size) {
    sections.unshift({ id: "top", title: "Top of the page", images: [...top.images.values()], texts: [...top.texts] });
  }
  for (const k of [...more.images.keys()]) if (inSections(k)) more.images.delete(k);
  for (const t of [...more.texts]) if (sections.some((s) => s.texts.includes(t))) more.texts.delete(t);
  if (more.images.size || more.texts.size) {
    const texts = [...more.texts];
    sections.push({ id: "more", title: titleFor(doc.createElement("div"), texts, 0, more.images.size > 0), images: [...more.images.values()], texts });
  }

  return {
    sections,
    extras: { id: "extras", title: "Logos, icons, menus and buttons", images: [...extras.images.values()], texts: [...extras.texts] },
  };
}

// ---------- Image helper ----------
// Every photo becomes a WebP under TARGET_BYTES in this browser before it is saved: it is stored as
// text in the database (a third bigger), and one database record may hold at most 1 MB.
const TARGET_BYTES = 700 * 1024;
async function prepareImage(file) {
  if (!/^image\//.test(file.type)) throw new Error("Please choose a photo file.");
  if (file.size > MAX_BYTES) throw new Error("This photo is too big (over 20 MB). Please choose a smaller photo and try again.");
  if (!/^image\/(jpeg|png|webp|gif|avif|heic|heif)$/.test(file.type)) throw new Error("Please choose a JPG or PNG photo.");
  let bmp;
  try { bmp = await createImageBitmap(file, { imageOrientation: "from-image" }); }
  catch { throw new Error("This photo could not be opened. Please choose a JPG or PNG photo."); }
  const c = document.createElement("canvas"), ctx = c.getContext("2d");
  let edge = MAX_EDGE, quality = 0.86, blob = null;
  for (let tries = 0; tries < 12; tries++) {
    const scale = Math.min(1, edge / Math.max(bmp.width, bmp.height));
    c.width = Math.round(bmp.width * scale);
    c.height = Math.round(bmp.height * scale);
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.drawImage(bmp, 0, 0, c.width, c.height);
    blob = await new Promise((r) => c.toBlob(r, "image/webp", quality));
    if (!blob || blob.type !== "image/webp") blob = await new Promise((r) => c.toBlob(r, "image/jpeg", quality)); // no WebP in this browser
    if (blob && blob.size <= TARGET_BYTES) break;
    if (quality > 0.6) quality -= 0.1; else edge = Math.round(edge * 0.8); // lower quality first, then size
  }
  if (!blob || blob.size > TARGET_BYTES) {
    throw new Error("This photo is too big, even after shrinking it. Please choose a smaller photo, or crop it, and try again.");
  }
  return { blob, name: file.name.replace(/\.[^.]+$/, "") + (blob.type === "image/webp" ? ".webp" : ".jpg"), width: c.width, height: c.height };
}

// ---------- One card per section ----------
// [firestoreKey, entry] for words changed everywhere (img omitted) or only on one photo's card (img set).
const textOverride = (t, img) => Object.entries(overrides.text || {}).find(([, v]) => norm(v.o) === t && (v.img || null) === (img || null));
const currentText = (t, img) => (img && textOverride(t, img)?.[1].v) ?? textOverride(t)?.[1].v ?? t;
const openCards = new Set();

const altsOf = (key) => scanned?.alts?.[key] || [];
const linkOverride = (img) => Object.entries(overrides.links || {}).find(([, v]) => v.img === img);
const okUrl = (s) => { try { return /^https?:$/.test(new URL(s).protocol) && !/[\s"<>]/.test(s); } catch { return false; } };

function card(sec) {
  const el = document.createElement("section");
  el.className = "sec";
  const captions = sec.captions || {};
  const captioned = new Set(Object.values(captions).flat());
  const loose = sec.texts.filter((t) => !captioned.has(t)); // headings and other words not on a photo card
  const pairs = sec.images.map((im) => [im, captions[im.key] || []]);
  const edited = sec.images.some((im) => overrides.images?.[im.key])
    || loose.some((t) => textOverride(t))
    || pairs.some(([im, ts]) => ts.some((t) => textOverride(t, im.key) || textOverride(t)))
    || sec.images.some((im) => linkOverride(im.key));
  const counts = [sec.images.length && `${sec.images.length} photo${sec.images.length > 1 ? "s" : ""}`,
    sec.texts.length && `${sec.texts.length} piece${sec.texts.length > 1 ? "s" : ""} of text`].filter(Boolean).join(" · ");
  el.innerHTML = `
    <button class="sec-head" aria-expanded="false">
      <span class="sec-text"><span class="sec-title"></span><span class="sec-meta muted"></span></span>
      <span class="peek"></span>
      <span class="chev" aria-hidden="true"></span>
    </button>
    <div class="sec-body" hidden>
      <div class="texts"></div>
      <div class="items"></div>
      <div class="photos"></div>
      <div class="sec-actions">
        <button class="btn primary big save" disabled>Save changes</button>
        <button class="btn ghost cancel" hidden>Cancel</button>
        <span class="spacer"></span>
        <button class="btn ghost restore" ${edited ? "" : "hidden"}>Put back the original</button>
      </div>
    </div>`;
  el.querySelector(".sec-title").textContent = sec.title;
  el.querySelector(".sec-meta").textContent = counts + (edited ? " · edited" : "");
  for (const im of sec.images.slice(0, 4)) {
    const i = document.createElement("img");
    i.src = overrides.images?.[im.key]?.url || im.src; i.alt = ""; i.loading = "lazy";
    el.querySelector(".peek").appendChild(i);
  }

  const head = el.querySelector(".sec-head"), body = el.querySelector(".sec-body");
  const setOpen = (o) => {
    body.hidden = !o; head.setAttribute("aria-expanded", String(o));
    if (o) openCards.add(sec.id); else openCards.delete(sec.id);
  };
  head.onclick = () => setOpen(body.hidden);
  if (openCards.has(sec.id)) setOpen(true);

  // image key -> File; "img|original" -> { o, img, v } (img empty for words outside photo cards)
  const pending = { images: new Map(), texts: new Map(), links: new Map() };
  const save = el.querySelector(".save"), cancel = el.querySelector(".cancel");
  const bad = new Set(); // link boxes holding something that is not a web address
  const dirty = () => {
    const d = pending.images.size + pending.texts.size + pending.links.size > 0;
    save.disabled = !d || bad.size > 0; cancel.hidden = !d && !bad.size;
  };

  const textBox = (t, img) => {
    const cur = currentText(t, img);
    const ta = document.createElement("textarea");
    ta.value = cur;
    ta.rows = Math.max(1, Math.min(10, Math.ceil(cur.length / 60)));
    ta.setAttribute("aria-label", `Text: ${t.slice(0, 60)}`);
    const id = `${img || ""}|${t}`;
    ta.oninput = () => {
      if (ta.value === cur) pending.texts.delete(id); else pending.texts.set(id, { o: t, img, v: ta.value });
      ta.classList.toggle("changed", ta.value !== cur);
      dirty();
    };
    return ta;
  };
  const linkBox = (im) => {
    const orig = sec.links[im.key], cur = linkOverride(im.key)?.[1].v ?? orig;
    const wrap = document.createElement("label");
    wrap.className = "link-box";
    wrap.innerHTML = `<span class="link-label">Ticket link</span><input type="url" inputmode="url" placeholder="Paste the ticket page address (https://...)"><span class="link-hint muted"></span>`;
    const inp = wrap.querySelector("input"), hint = wrap.querySelector(".link-hint");
    inp.value = cur;
    inp.oninput = () => {
      const raw = inp.value.trim();
      const v = raw && !/^[a-z][a-z0-9+.-]*:/i.test(raw) ? `https://${raw}` : raw; // "tickets.com" works too
      const wrong = v !== "" && !okUrl(v);
      if (wrong) bad.add(im.key); else bad.delete(im.key);
      hint.textContent = wrong ? "This doesn't look like a web address. It should start with https://"
        : v === "" && orig ? "Left empty, the button goes back to its original link." : "";
      wrap.classList.toggle("wrong", wrong);
      if (wrong || v === cur) pending.links.delete(im.key); else pending.links.set(im.key, v);
      inp.classList.toggle("changed", v !== cur && !wrong);
      dirty();
    };
    return wrap;
  };
  const photoPicker = (im) => {
    const fig = document.createElement("label");
    fig.className = "photo";
    fig.innerHTML = `<img alt=""><span class="photo-btn">Change photo</span><input type="file" accept="image/*" hidden>`;
    const img = fig.querySelector("img");
    img.src = overrides.images?.[im.key]?.url || im.src;
    // Shrink the photo as soon as it is picked, so she knows straight away whether it will work.
    fig.querySelector("input").onchange = async (e) => {
      const f = e.target.files[0];
      e.target.value = "";
      if (!f) return;
      const btn = fig.querySelector(".photo-btn");
      fig.classList.remove("changed", "too-big");
      fig.classList.add("busy");
      btn.textContent = "Checking photo…";
      try {
        const ready = await prepareImage(f);
        pending.images.set(im.key, ready);
        img.src = URL.createObjectURL(ready.blob);
        fig.classList.add("changed");
        btn.textContent = "New photo ready";
      } catch (err) {
        pending.images.delete(im.key);
        fig.classList.add("too-big");
        btn.textContent = "Too big, choose another photo";
        toast(err.message, true);
      } finally {
        fig.classList.remove("busy");
        dirty();
      }
    };
    return fig;
  };

  const texts = el.querySelector(".texts");
  for (const t of loose) texts.appendChild(textBox(t, null));
  if (!loose.length) texts.remove();

  // A photo with its own words: shown side by side, so the caption is edited right next to it.
  const items = el.querySelector(".items"), photos = el.querySelector(".photos");
  for (const [im, ts] of pairs) {
    if (!ts.length) { photos.appendChild(photoPicker(im)); continue; }
    const row = document.createElement("div");
    row.className = "item";
    const words = document.createElement("div");
    words.className = "item-texts";
    for (const t of ts) words.appendChild(textBox(t, im.key));
    if (sec.links && im.key in sec.links) words.appendChild(linkBox(im));
    row.append(photoPicker(im), words);
    items.appendChild(row);
  }
  if (!items.children.length) items.remove();
  if (!photos.children.length) photos.remove();

  cancel.onclick = () => { pending.images.clear(); pending.texts.clear(); pending.links.clear(); bad.clear(); render(); };
  save.onclick = async () => {
    save.disabled = true; cancel.hidden = true;
    save.textContent = "Saving…";
    try {
      const patch = { images: {}, text: {}, links: {} };
      for (const [img, v] of pending.links) {
        const key = await textKey(`link|${img}`);
        patch.links[key] = v === "" || v === sec.links[img] ? null : { img, alt: altsOf(img), v };
      }
      for (const [key, { blob, name, width, height }] of pending.images) {
        const stored = await store.uploadImage(key, blob, name, { width, height });
        const entry = { ...stored, original: sec.images.find((x) => x.key === key).src };
        for (const k of [key, ...altsOf(key)]) patch.images[k] = entry; // same photo on every device
      }
      for (const { o, img, v } of pending.texts.values()) {
        const key = await textKey(img ? `${o}|${img}` : o);
        patch.text[key] = norm(v) === o ? null : img ? { o, v, img, alt: altsOf(img) } : { o, v };
      }
      pending.images.clear(); pending.texts.clear(); pending.links.clear();
      await store.save(patch);
      toast("Saved. The website now shows your changes.");
    } catch (e) {
      toast(e.message || String(e), true);
      save.textContent = "Save changes"; save.disabled = false; cancel.hidden = false;
    }
  };
  el.querySelector(".restore").onclick = async () => {
    if (!confirm(`Put back the original photos and words in "${sec.title}"?`)) return;
    const patch = { images: {}, text: {}, links: {} };
    for (const im of sec.images) {
      const lo = linkOverride(im.key); if (lo) patch.links[lo[0]] = null;
      for (const k of [im.key, ...altsOf(im.key)]) if (overrides.images?.[k]) patch.images[k] = null;
      if (overrides.images?.[im.key]?.doc) await store.removeImage(overrides.images[im.key].doc);
    }
    for (const t of loose) { const o = textOverride(t); if (o) patch.text[o[0]] = null; }
    for (const [im, ts] of pairs) for (const t of ts) {
      const o = textOverride(t, im.key); if (o) patch.text[o[0]] = null;
    }
    try { await store.save(patch); toast("The original is back."); } catch (e) { toast(e.message, true); }
  };
  return el;
}

function skeleton(box) {
  for (let i = 0; i < 4; i++) {
    const s = document.createElement("div");
    s.className = "sec sk-card";
    s.setAttribute("aria-hidden", "true");
    s.innerHTML = `<div class="sk-lines"><span class="sk sk-title"></span><span class="sk sk-meta"></span></div>
      <span class="sk sk-thumb"></span><span class="sk sk-thumb"></span><span class="sk sk-thumb"></span>`;
    box.appendChild(s);
  }
}

function render() {
  const box = $("#sections");
  box.textContent = "";
  if (!scanned) { skeleton(box); return; }
  if (view === "extras") {
    openCards.add("extras");
    box.appendChild(card(scanned.extras));
    $("#status").textContent = "Small things that rarely change: logos, icons, the menu, the footer and button labels.";
    return;
  }
  for (const s of scanned.sections) box.appendChild(card(s));
  $("#status").textContent = scanned.sections.length
    ? "Open a section to change its photos or words, then press Save changes."
    : "This page only has buttons and links. You can change their words under Logos & links.";
}

async function openPage(page) {
  current = page;
  $("#pageSelect").value = page[1];
  $("#openPage").href = page[1];
  openCards.clear();
  scanned = cached(page[1]);
  render();
  if (!scanned) $("#status").textContent = `Opening ${page[0]}…`;
  try {
    const result = await fresh(page[1]);
    if (current !== page) return;
    // Re-draw only if the page changed and nothing is being edited right now.
    if (!scanned || (JSON.stringify(result) !== JSON.stringify(scanned) && !hasUnsaved())) { scanned = result; render(); }
  } catch (e) {
    if (!scanned) $("#status").textContent = e.message;
  }
}

// After the first page shows, read the others one by one so switching is instant.
async function warmUp() {
  for (const p of PAGES) if (!readThisVisit.has(p[1])) await fresh(p[1]).catch(() => {});
}

// ---------- Start ----------
async function boot() {
  // On localhost, ?local tries the editor without signing in (changes stay in this browser).
  if (isLocal && (!configured || /[?&]local\b/.test(location.search))) store = localStore();
  else if (configured) store = await firebaseStore().catch((e) => { toast(e.message, true); return null; });
  else { $("#setup").hidden = false; return; }
  if (!store) return;

  $("#app").hidden = false;
  $("#who").textContent = store.user;
  $("#signoutBtn").onclick = () => store.signOut();

  const sel = $("#pageSelect");
  for (const p of PAGES) sel.add(new Option(p[0], p[1]));
  sel.onchange = () => openPage(PAGES.find((p) => p[1] === sel.value));
  document.querySelectorAll(".seg-btn").forEach((b) => (b.onclick = () => {
    view = b.dataset.view;
    document.querySelectorAll(".seg-btn").forEach((x) => x.classList.toggle("active", x === b));
    render();
  }));

  store.subscribe((data) => {
    overrides = { images: data.images || {}, text: data.text || {}, links: data.links || {} };
    if (!hasUnsaved()) render();
  });
  openPage(PAGES[0]).then(warmUp);
}
boot();
