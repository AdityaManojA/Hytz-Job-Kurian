// Public CMS overlay. Loads image and text overrides from Firestore and applies
// them to the page, including content Framer's React code re-renders later.
// Add ?cms=off to a page URL to see the original, unedited page.
(function () {
  if (/[?&]cms=off\b/.test(location.search)) return;
  var cfg = window.CMS_FIREBASE;
  var configured = cfg && cfg.projectId && cfg.projectId !== "REPLACE_ME";
  // Before Firebase is connected, localhost previews read edits saved by /admin in this browser.
  var onLocalhost = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  // On localhost, ?local shows edits saved by /admin?local in this browser (for testing the editor).
  var localPreview = onLocalhost && (!configured || /[?&]local\b/.test(location.search));
  if (!configured && !localPreview) return;

  var CACHE_KEY = "cms-overrides-v1";
  var BASE = configured ? "https://firestore.googleapis.com/v1/projects/" + encodeURIComponent(cfg.projectId) +
    "/databases/(default)/documents" : "";
  var images = {}; // image key -> replacement URL
  var texts = {};  // normalized original text -> replacement text (everywhere)
  var scoped = {}; // normalized original text -> { image key -> replacement } (only in that photo's card)
  // Links and cards changed in /admin; see the "Links and cards" part below.
  var cardLinks = {}, hrefText = {}, hrefAny = {}, btnLinks = {}, copies = [], hiddenCards = {}, orders = [], linkWork = false;
  // Photos may only come from this project's Firebase Storage (or this browser, in local preview).
  var SAFE_URL = /^https:\/\/firebasestorage\.googleapis\.com\/v0\/b\/[a-z0-9.-]+\/o\/cms%2Fimages%2F/;
  var IMG_RE = /\/(?:images|assets)\/([A-Za-z0-9_-]+)(?:\.w\d+)?\.(?:jpe?g|png|webp|gif|avif|svg)/i;

  var origText = new WeakMap(); // text node -> { raw original, applied replacement }

  function norm(s) { return s.replace(/\s+/g, " ").trim(); }
  function imageKey(url) { var m = url && IMG_RE.exec(url); return m ? m[1] : null; }

  // Photos saved in the database arrive as data URLs; only accept real WebP/JPEG/PNG photo data.
  var SAFE_DATA = /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/]+=*$/;
  var PHOTO_PREFIX = "cms-photo:";
  var wanted = {}; // database photo id -> { at, keys: [image keys showing it] }
  var need = {}; // image key -> database photo id still to fetch
  function photo(id, at) {
    try { var v = localStorage.getItem(PHOTO_PREFIX + id + "@" + at); return v && SAFE_DATA.test(v) ? v : null; } catch (e) { return null; }
  }
  function keepPhoto(id, at, data) {
    for (var tries = 0; tries < 2; tries++) {
      try {
        for (var i = localStorage.length - 1; i >= 0; i--) { // drop older copies of this photo
          var k = localStorage.key(i);
          if (k && k.indexOf(PHOTO_PREFIX + id + "@") === 0) localStorage.removeItem(k);
        }
        localStorage.setItem(PHOTO_PREFIX + id + "@" + at, data);
        return;
      } catch (e) { // storage full: clear all cached photos once and try again
        for (var j = localStorage.length - 1; j >= 0; j--) { var kk = localStorage.key(j); if (kk && kk.indexOf(PHOTO_PREFIX) === 0) localStorage.removeItem(kk); }
      }
    }
  }
  // Fetched only when an image that needs it is on the page, so one page never downloads another page's photos.
  function fetchPhoto(key) {
    var id = need[key], w = id && wanted[id];
    if (localPreview || !w) return;
    delete wanted[id];
    w.keys.forEach(function (k) { delete need[k]; });
    (function () {
      fetch(BASE + "/cms_images/" + encodeURIComponent(id) + "?key=" + encodeURIComponent(cfg.apiKey))
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          var data = d && d.fields && d.fields.data && d.fields.data.stringValue;
          if (!data || !SAFE_DATA.test(data)) return;
          keepPhoto(id, w.at, data);
          w.keys.forEach(function (k) { images[k] = data; });
          if (document.body) patchTree(document.body);
        })
        .catch(function () {});
    })();
  }

  function load(data) {
    images = {}; texts = {}; scoped = {}; wanted = {}; need = {};
    loadLinks(data || {});
    var im = (data && data.images) || {};
    for (var k in im) {
      var e0 = im[k] || {}, u = e0.url;
      if (typeof e0.doc === "string") { // photo stored in the database (cms_images/{doc})
        var have = photo(e0.doc, e0.at);
        if (have) images[k] = have; else { (wanted[e0.doc] = wanted[e0.doc] || { at: e0.at, keys: [] }).keys.push(k); need[k] = e0.doc; }
      } else if (typeof u === "string" && (SAFE_URL.test(u) || (localPreview && SAFE_DATA.test(u)))) images[k] = u;
    }
    var tx = (data && data.text) || {};
    for (var t in tx) {
      var e = tx[t];
      if (!e || typeof e.o !== "string" || typeof e.v !== "string") continue;
      if (e.img) {
        var by = scoped[norm(e.o)] = scoped[norm(e.o)] || {};
        // alt: the same card's photo files on other screen sizes
        [e.img].concat(Array.isArray(e.alt) ? e.alt : []).forEach(function (k) { if (typeof k === "string") by[k] = e.v; });
      }
      else texts[norm(e.o)] = e.v;
    }
  }

  function patchImg(el) {
    var key = el.getAttribute("data-cms-img") || imageKey(el.getAttribute("src")) || imageKey(el.getAttribute("srcset"));
    if (!key) return;
    if (!images[key]) { restoreImg(el); fetchPhoto(key); return; }
    if (!el.hasAttribute("data-cms-img")) {
      el.setAttribute("data-cms-img", key);
      el.setAttribute("data-cms-src", el.getAttribute("src") || "");
      if (el.hasAttribute("srcset")) el.setAttribute("data-cms-srcset", el.getAttribute("srcset"));
    }
    var url = images[key];
    if (el.getAttribute("src") !== url) el.setAttribute("src", url);
    if (el.hasAttribute("srcset") && el.getAttribute("srcset") !== url) el.setAttribute("srcset", url);
  }

  function restoreImg(el) {
    if (!el.hasAttribute("data-cms-img") || el.hasAttribute("data-jk-copy")) return; // an added card keeps its key
    el.setAttribute("src", el.getAttribute("data-cms-src"));
    if (el.hasAttribute("data-cms-srcset")) el.setAttribute("srcset", el.getAttribute("data-cms-srcset"));
    el.removeAttribute("data-cms-img"); el.removeAttribute("data-cms-src"); el.removeAttribute("data-cms-srcset");
  }

  function patchBg(el) {
    if (!el.style) return;
    var key = el.getAttribute("data-cms-img") || imageKey(el.style.backgroundImage);
    if (key && !images[key]) fetchPhoto(key);
    if (!key || !images[key]) return;
    if (!el.hasAttribute("data-cms-bg")) { el.setAttribute("data-cms-bg", el.style.backgroundImage); el.setAttribute("data-cms-img", key); }
    var want = 'url("' + images[key] + '")';
    if (el.style.backgroundImage !== want) el.style.backgroundImage = want;
  }

  function patchText(node) {
    var p = node.parentNode;
    if (!p || p.nodeName === "SCRIPT" || p.nodeName === "STYLE") return;
    var raw = node.nodeValue;
    if (origText.has(node)) {
      var o = origText.get(node);
      if (o.applied === raw) raw = o.raw; else origText.delete(node);
    }
    var n = norm(raw);
    var v = n ? cardValue(node, n) : undefined;
    if (v === undefined && n && Object.prototype.hasOwnProperty.call(texts, n)) v = texts[n];
    if (v === undefined) {
      if (raw !== node.nodeValue) { origText.delete(node); node.nodeValue = raw; }
      return;
    }
    var lead = raw.match(/^\s*/)[0], trail = raw.match(/\s*$/)[0];
    var next = lead + v + trail;
    origText.set(node, { raw: raw, applied: next });
    if (node.nodeValue !== next) node.nodeValue = next;
  }

  // A caption edited for one photo: climb from the words to the first block holding a photo, which is
  // their own card. Stop there: going higher reaches the grid, whose other cards' edits are not these words'.
  function cardValue(node, n) {
    var byImg = scoped[n];
    if (!byImg) return undefined;
    var el = node.parentElement;
    for (var i = 0; el && i < 12; i++, el = el.parentElement) {
      if (norm(el.textContent).split(n).length > 2) return undefined;
      var imgs = el.querySelectorAll(PHOTOS), seen = false;
      for (var j = 0; j < imgs.length; j++) {
        var key = keyOfImg(imgs[j]);
        if (!key) continue;
        if (Object.prototype.hasOwnProperty.call(byImg, key)) return byImg[key];
        seen = true;
      }
      if (seen) return undefined;
    }
    return undefined;
  }

  // ---------- Links and cards ----------
  // Link entries: { img, alt, href, v } a link inside one photo's card ("" href = the card had none),
  // { href, text, v } a link anywhere (text null = every link to that address), { btn, v } a button with no link.
  // v "" removes the link. Card entries: { of: [photo keys], after } adds a copy of that card,
  // { hide: true, key, alt } hides a card. { order: ["key alt …", …] } sets the order of a list of cards.
  var LINK_OK = /^(https?:\/\/[^\s"<>]+|mailto:[^\s"<>]+|tel:[^\s"<>]+|\.?\/[^\s"<>]*)?$/i;
  var SEP = "\u0001";
  var SOCIAL = /spotify|youtu|music\.apple|instagram|facebook|wa\.me|whatsapp|^mailto:|^tel:/i;
  var PHOTOS = "img, [style*='background-image'], [data-cms-bg]";
  function strs(a) { return Array.isArray(a) ? a.filter(function (x) { return typeof x === "string"; }) : []; }
  function loadLinks(data) {
    cardLinks = {}; hrefText = {}; hrefAny = {}; btnLinks = {}; copies = []; hiddenCards = {}; orders = []; linkWork = false;
    var ln = data.links || {};
    for (var l in ln) {
      var le = ln[l];
      if (!le || typeof le.v !== "string" || !LINK_OK.test(le.v)) continue;
      linkWork = true;
      if (typeof le.img === "string") {
        var h = typeof le.href === "string" ? le.href : "";
        [le.img].concat(strs(le.alt)).forEach(function (k) { (cardLinks[k] = cardLinks[k] || {})[h] = le.v; });
      } else if (typeof le.href === "string") {
        if (typeof le.text === "string") hrefText[le.href + SEP + norm(le.text)] = le.v; else hrefAny[le.href] = le.v;
      } else if (typeof le.btn === "string") btnLinks[norm(le.btn)] = le.v;
    }
    var cd = data.cards || {};
    for (var id in cd) {
      var ce = cd[id];
      if (!ce) continue;
      if (ce.hide === true && typeof ce.key === "string") {
        [ce.key].concat(strs(ce.alt)).forEach(function (k) { hiddenCards[k] = true; });
        linkWork = true;
      } else if (Array.isArray(ce.order)) {
        var rank = {};
        strs(ce.order).forEach(function (s, n) { s.split(" ").forEach(function (k) { if (k) rank[k] = n; }); });
        orders.push(rank);
        linkWork = true;
      } else if (/^[A-Za-z0-9_-]{1,64}$/.test(id) && strs(ce.of).length) {
        copies.push({ id: id, of: strs(ce.of), after: typeof ce.after === "string" ? ce.after : "", at: String(ce.at || "") });
        linkWork = true;
      }
    }
    copies.sort(function (a, b) { return a.at < b.at ? -1 : a.at > b.at ? 1 : 0; });
  }

  // A photo is an <img> or a block with a background picture (song covers); icons are SVG or small.
  function keyOfImg(el) {
    if (el.nodeName !== "IMG") return el.getAttribute("data-cms-img") || imageKey(el.getAttribute("data-cms-bg") || (el.style && el.style.backgroundImage));
    if (/\.svg(\?|$)/i.test(el.getAttribute("src") || "")) return null;
    return el.getAttribute("data-cms-img") || imageKey(el.getAttribute("src")) || imageKey(el.getAttribute("srcset"));
  }
  // Photos on screen now (copies for other screen sizes are skipped and handled when the size changes).
  function photosIn(root) {
    var out = [], all = root.querySelectorAll(PHOTOS);
    for (var i = 0; i < all.length; i++) if (all[i].getBoundingClientRect().width >= 120 && keyOfImg(all[i])) out.push(all[i]);
    return out;
  }
  function photoCount(el) {
    var seen = {}, n = 0, im = photosIn(el);
    for (var i = 0; i < im.length; i++) { var k = keyOfImg(im[i]); if (!seen[k]) { seen[k] = 1; n++; } }
    return n;
  }
  // The card around a photo: the largest block holding no other photo (the same rule /admin uses).
  function cardOf(img) {
    var c = img;
    for (var d = 0; d < 15 && c.parentElement && c.parentElement !== document.body && photoCount(c.parentElement) <= 1; d++) c = c.parentElement;
    return c;
  }
  // Words as first published, even after an edit replaced them.
  function origWords(el) {
    var out = "", w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), t;
    while ((t = w.nextNode())) { var o = origText.get(t); out += " " + (o && o.applied === t.nodeValue ? o.raw : t.nodeValue); }
    return norm(out);
  }
  function origHref(a) { return a.hasAttribute("data-jk-orig") ? a.getAttribute("data-jk-orig") : a.getAttribute("href"); }
  function setHref(a, v) {
    if (!a.hasAttribute("data-jk-orig")) a.setAttribute("data-jk-orig", a.getAttribute("href") || "");
    if (v === "") { // no link: words stay as plain words; an icon, or a music, social or contact link, is hidden
      var how = norm(a.textContent) && !SOCIAL.test(origHref(a) || "") ? "text" : "icon";
      if (a.hasAttribute("href")) a.removeAttribute("href");
      if (a.getAttribute("data-jk-nolink") !== how) a.setAttribute("data-jk-nolink", how);
      return;
    }
    if (a.hasAttribute("data-jk-nolink")) a.removeAttribute("data-jk-nolink");
    if (a.getAttribute("href") !== v) a.setAttribute("href", v);
    if (/^https?:/i.test(v) && v.indexOf(location.origin) !== 0) { a.target = "_blank"; a.rel = "noopener"; }
  }
  function setCardLink(el, url) { // a block with no link of its own ("COMING SOON" card or button)
    if (url) {
      if (el.getAttribute("data-jk-href") === url) return;
      el.setAttribute("data-jk-href", url); el.setAttribute("role", "link"); el.tabIndex = 0;
    } else if (el.hasAttribute("data-jk-href")) {
      el.removeAttribute("data-jk-href"); el.removeAttribute("role"); el.removeAttribute("tabindex");
    }
  }

  function sourceCards(keys) {
    var out = [], im = photosIn(document);
    for (var i = 0; i < im.length; i++) {
      if (keys.indexOf(keyOfImg(im[i])) < 0 || im[i].closest("[data-jk-card-copy]")) continue;
      var c = cardOf(im[i]);
      if (out.indexOf(c) < 0) out.push(c);
    }
    return out;
  }
  function makeCopy(src, c) {
    var copy = src.cloneNode(true);
    // Start the copy from the original card: its first words, photo and links.
    var wa = document.createTreeWalker(src, NodeFilter.SHOW_TEXT), wb = document.createTreeWalker(copy, NodeFilter.SHOW_TEXT), s, t;
    while ((s = wa.nextNode()) && (t = wb.nextNode())) { var o = origText.get(s); if (o && o.applied === s.nodeValue) t.nodeValue = o.raw; }
    var all = [copy].concat([].slice.call(copy.querySelectorAll("*")));
    for (var i = 0; i < all.length; i++) {
      var e = all[i];
      if (e.nodeName !== "IMG" && e.hasAttribute("data-cms-bg") && c.of.indexOf(keyOfImg(e)) >= 0) {
        e.style.backgroundImage = e.getAttribute("data-cms-bg");
        e.removeAttribute("data-cms-bg");
        e.setAttribute("data-cms-img", c.id); e.setAttribute("data-jk-copy", "");
      } else if (e.nodeName !== "IMG" && e.style && c.of.indexOf(imageKey(e.style.backgroundImage)) >= 0) {
        e.setAttribute("data-cms-img", c.id); e.setAttribute("data-jk-copy", "");
      }
      if (e.nodeName === "IMG" && c.of.indexOf(keyOfImg(e)) >= 0) {
        if (e.hasAttribute("data-cms-src")) {
          e.setAttribute("src", e.getAttribute("data-cms-src"));
          if (e.hasAttribute("data-cms-srcset")) e.setAttribute("srcset", e.getAttribute("data-cms-srcset"));
        } else {
          e.setAttribute("data-cms-src", e.getAttribute("src") || "");
          if (e.hasAttribute("srcset")) e.setAttribute("data-cms-srcset", e.getAttribute("srcset"));
        }
        e.setAttribute("data-cms-img", c.id);
        e.setAttribute("data-jk-copy", "");
      }
      if (e.hasAttribute("data-jk-orig")) {
        var oh = e.getAttribute("data-jk-orig");
        if (oh) e.setAttribute("href", oh); else e.removeAttribute("href");
        e.removeAttribute("data-jk-orig"); e.removeAttribute("data-jk-nolink");
      }
      e.removeAttribute("id"); e.removeAttribute("data-jk-hidden"); setCardLink(e, "");
    }
    copy.setAttribute("data-jk-card-copy", c.id);
    copy.__jkSrc = src;
    return copy;
  }
  function ensureCards() {
    for (var i = 0; i < copies.length; i++) {
      var c = copies[i], srcs = sourceCards(c.of);
      for (var j = 0; j < srcs.length; j++) {
        var src = srcs[j], box = src.parentElement, have = false, after = src;
        if (!box) continue;
        for (var k = 0; k < box.children.length; k++) {
          var kid = box.children[k];
          if (kid.__jkSrc !== src) continue;
          var id = kid.getAttribute("data-jk-card-copy");
          if (id === c.id) have = true;
          if (id === c.after) after = kid;
        }
        if (have) continue;
        var copy = makeCopy(src, c);
        box.insertBefore(copy, after.nextSibling);
        patchTree(copy);
      }
    }
    var im = photosIn(document);
    for (var m = 0; m < im.length; m++) {
      var key = keyOfImg(im[m]);
      if (key && hiddenCards[key]) { var card = cardOf(im[m]); if (!card.hasAttribute("data-jk-hidden")) card.setAttribute("data-jk-hidden", ""); }
    }
  }
  function patchLinks() {
    var want = new Map(); // link -> new address, decided once per pass so nothing flips back and forth
    var as = document.querySelectorAll("a[href], a[data-jk-orig]");
    for (var i = 0; i < as.length; i++) {
      var o = origHref(as[i]), v = hrefText[o + SEP + origWords(as[i])];
      if (v === undefined) v = hrefAny[o];
      if (v !== undefined) want.set(as[i], v);
    }
    var im = photosIn(document);
    for (var j = 0; j < im.length; j++) {
      var key = keyOfImg(im[j]), cl = key && cardLinks[key];
      if (!cl) continue;
      var card = cardOf(im[j]), up = card.closest("a[href], a[data-jk-orig]");
      var inner = [].slice.call(card.querySelectorAll("a[href], a[data-jk-orig]"));
      if (up) inner.unshift(up);
      for (var n = 0; n < inner.length; n++) { var h = origHref(inner[n]); if (h in cl) want.set(inner[n], cl[h]); }
      if ("" in cl && !inner.length) setCardLink(card, cl[""]);
    }
    want.forEach(function (v, a) { setHref(a, v); });
    var bs = document.querySelectorAll('[data-border="true"]');
    for (var b = 0; b < bs.length; b++) {
      if (bs[b].closest("a")) continue;
      var w = origWords(bs[b]);
      if (Object.prototype.hasOwnProperty.call(btnLinks, w)) setCardLink(bs[b], btnLinks[w]);
    }
  }
  // Put the cards of each list in the saved order; cards it does not name stay where they are.
  function orderCards() {
    var im = photosIn(document);
    for (var o = 0; o < orders.length; o++) {
      var rank = orders[o], boxes = new Map();
      for (var i = 0; i < im.length; i++) {
        var key = keyOfImg(im[i]), r = rank[key];
        if (r === undefined) continue;
        var card = cardOf(im[i]), box = card.parentElement;
        if (!box) continue;
        if (!boxes.has(box)) boxes.set(box, new Map());
        boxes.get(box).set(card, { r: r, key: key });
      }
      boxes.forEach(function (cards, box) {
        var now = [].filter.call(box.children, function (k) { return cards.has(k); }), seen = {};
        // A scrolling strip repeats its cards; each repeat is put in order on its own.
        now.forEach(function (k) { var c = cards.get(k); c.round = seen[c.key] = (seen[c.key] || 0) + 1; });
        var want = now.slice().sort(function (a, b) {
          var x = cards.get(a), y = cards.get(b);
          return x.round - y.round || x.r - y.r || now.indexOf(a) - now.indexOf(b);
        });
        if (want.every(function (k, n) { return k === now[n]; })) return; // already right: no change, so no loop
        var mark = document.createComment("");
        box.insertBefore(mark, now[0]);
        for (var w = 0; w < want.length; w++) box.insertBefore(want[w], mark);
        box.removeChild(mark);
      });
    }
  }
  function linkPass() { if (!linkWork) return; ensureCards(); orderCards(); patchLinks(); }
  function openCard(e) {
    var c = e.target.closest && e.target.closest("[data-jk-href]");
    if (!c || e.target.closest("a[href]") || (e.type === "keydown" && e.key !== "Enter")) return;
    var u = c.getAttribute("data-jk-href");
    if (/^\.?\//.test(u) || u.indexOf(location.origin + "/") === 0) location.href = u; else window.open(u, "_blank", "noopener");
  }
  document.addEventListener("click", openCard);
  document.addEventListener("keydown", openCard);
  document.addEventListener("click", function (e) {
    if (!e.target.closest) return;
    // A removed link does nothing, Framer's own page links included.
    if (e.target.closest("[data-jk-nolink]")) { e.preventDefault(); e.stopPropagation(); return; }
    // A changed link: Framer's page links would still go to the old page, so let the browser follow the new address.
    if (e.target.closest("a[data-jk-orig][href]")) e.stopPropagation();
  }, true);
  var linkQueued = false;
  function queueLinks() {
    if (linkQueued) return;
    linkQueued = true;
    // Before the next paint; the timer covers a page opened in the background, where paints wait.
    var done = false, go = function () { if (done) return; done = true; linkQueued = false; linkPass(); };
    requestAnimationFrame(go);
    setTimeout(go, 60);
  }
  window.addEventListener("resize", queueLinks);

  function patchTree(root) {
    if (!root) return;
    queueLinks();
    if (root.nodeType === 3) { patchText(root); return; }
    if (root.nodeType !== 1) return;
    if (root.nodeName === "IMG") patchImg(root);
    if (root.hasAttribute && root.hasAttribute("style")) patchBg(root);
    var imgs = root.querySelectorAll("img");
    for (var i = 0; i < imgs.length; i++) patchImg(imgs[i]);
    var styled = root.querySelectorAll("[style*='background-image']");
    for (var j = 0; j < styled.length; j++) patchBg(styled[j]);
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), t;
    while ((t = w.nextNode())) patchText(t);
  }

  function hasOverrides() {
    for (var a in images) return true;
    for (var n in need) return true;
    for (var b in texts) return true;
    for (var c in scoped) return true;
    if (linkWork) return true;
    return false;
  }

  var observer = new MutationObserver(function (records) {
    if (!hasOverrides()) return;
    for (var i = 0; i < records.length; i++) {
      var r = records[i];
      if (r.type === "childList") for (var j = 0; j < r.addedNodes.length; j++) patchTree(r.addedNodes[j]);
      else if (r.type === "characterData") patchText(r.target);
      else if (r.type === "attributes") {
        if (r.attributeName === "href") queueLinks();
        else if (r.target.nodeName === "IMG") patchImg(r.target); else patchBg(r.target);
      }
    }
  });
  observer.observe(document.documentElement, {
    childList: true, subtree: true, characterData: true,
    attributes: true, attributeFilter: ["src", "srcset", "style", "href"]
  });

  // Apply the last known overrides straight away so edited images swap in before the originals load.
  try { load(JSON.parse(localStorage.getItem(CACHE_KEY) || "null")); } catch (e) {}

  function fromFirestore(v) {
    if (!v) return null;
    if ("stringValue" in v) return v.stringValue;
    if ("integerValue" in v) return Number(v.integerValue);
    if ("doubleValue" in v) return v.doubleValue;
    if ("booleanValue" in v) return v.booleanValue;
    if ("timestampValue" in v) return v.timestampValue;
    if ("nullValue" in v) return null;
    if ("arrayValue" in v) return (v.arrayValue.values || []).map(fromFirestore);
    if ("mapValue" in v) {
      var out = {}, f = v.mapValue.fields || {};
      for (var k in f) out[k] = fromFirestore(f[k]);
      return out;
    }
    return null;
  }

  document.addEventListener("DOMContentLoaded", function () { patchTree(document.body); });

  if (localPreview) {
    try { load(JSON.parse(localStorage.getItem("cms-local-overrides") || "null")); } catch (e) {}
    return;
  }

  fetch(BASE + "/cms/overrides?key=" + encodeURIComponent(cfg.apiKey), { cache: "no-store" })
    .then(function (r) { return r.status === 404 ? { fields: {} } : r.json(); })
    .then(function (doc) {
      var data = fromFirestore({ mapValue: { fields: (doc && doc.fields) || {} } });
      try { localStorage.setItem(CACHE_KEY, JSON.stringify(data)); } catch (e) {}
      load(data);
      if (document.body) patchTree(document.body);
    })
    .catch(function () {});
})();
