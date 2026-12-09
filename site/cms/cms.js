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
  var links = {};  // image key -> web address the card holding that photo opens (ticket links)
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
  function fetchPhotos() {
    if (localPreview) return;
    var list = wanted;
    wanted = {};
    Object.keys(list).forEach(function (id) {
      var w = list[id];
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
    });
  }

  function load(data) {
    images = {}; texts = {}; scoped = {}; wanted = {}; links = {};
    var ln = (data && data.links) || {};
    for (var l in ln) {
      var le = ln[l];
      if (!le || typeof le.v !== "string" || !/^https?:\/\/[^\s"<>]+$/i.test(le.v)) continue;
      [le.img].concat(Array.isArray(le.alt) ? le.alt : []).forEach(function (k) { if (typeof k === "string") links[k] = le.v; });
    }
    var im = (data && data.images) || {};
    for (var k in im) {
      var e0 = im[k] || {}, u = e0.url;
      if (typeof e0.doc === "string") { // photo stored in the database (cms_images/{doc})
        var have = photo(e0.doc, e0.at);
        if (have) images[k] = have; else (wanted[e0.doc] = wanted[e0.doc] || { at: e0.at, keys: [] }).keys.push(k);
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
    if (!images[key]) { restoreImg(el); return; }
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
    if (!el.hasAttribute("data-cms-img")) return;
    el.setAttribute("src", el.getAttribute("data-cms-src"));
    if (el.hasAttribute("data-cms-srcset")) el.setAttribute("srcset", el.getAttribute("data-cms-srcset"));
    el.removeAttribute("data-cms-img"); el.removeAttribute("data-cms-src"); el.removeAttribute("data-cms-srcset");
  }

  function patchBg(el) {
    var bg = el.style && el.style.backgroundImage;
    var key = imageKey(bg);
    if (key && images[key]) el.style.backgroundImage = 'url("' + images[key] + '")';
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

  // A caption edited for one photo: climb from the words to the block holding that photo. Stop once
  // the block holds the same words twice, i.e. we have left the card and reached the grid of cards.
  function cardValue(node, n) {
    var byImg = scoped[n];
    if (!byImg) return undefined;
    var el = node.parentElement;
    for (var i = 0; el && i < 12; i++, el = el.parentElement) {
      if (norm(el.textContent).split(n).length > 2) return undefined;
      var imgs = el.querySelectorAll("img");
      for (var j = 0; j < imgs.length; j++) {
        var key = imgs[j].getAttribute("data-cms-img") || imageKey(imgs[j].getAttribute("src")) || imageKey(imgs[j].getAttribute("srcset"));
        if (key && Object.prototype.hasOwnProperty.call(byImg, key)) return byImg[key];
      }
    }
    return undefined;
  }

  // The card around a photo: the largest block holding no other big photo (same rule as /admin).
  function bigImgs(el) {
    var n = 0, im = el.querySelectorAll("img");
    for (var i = 0; i < im.length; i++) if (im[i].getBoundingClientRect().width >= 120) n++;
    return n;
  }
  function patchLinks() {
    var any = false;
    for (var x in links) { any = true; break; }
    if (!any) return;
    var imgs = document.querySelectorAll("img");
    for (var i = 0; i < imgs.length; i++) {
      var img = imgs[i];
      var key = img.getAttribute("data-cms-img") || imageKey(img.getAttribute("src")) || imageKey(img.getAttribute("srcset"));
      var url = key && links[key];
      if (!url || img.getBoundingClientRect().width < 120) continue; // hidden copies for other screen sizes
      var card = img;
      for (var d = 0; d < 12 && card.parentElement && card.parentElement !== document.body && bigImgs(card.parentElement) <= 1; d++) card = card.parentElement;
      var a = card.closest("a[href]") || card.querySelector("a[href]");
      if (a) {
        if (a.getAttribute("href") !== url) a.setAttribute("href", url);
        a.target = "_blank"; a.rel = "noopener";
      } else if (card.getAttribute("data-jk-href") !== url) { // a card with no link yet ("Coming soon"): make it one
        card.setAttribute("data-jk-href", url);
        card.setAttribute("role", "link");
        card.tabIndex = 0;
      }
    }
  }
  function openCard(e) {
    var c = e.target.closest && e.target.closest("[data-jk-href]");
    if (!c || e.target.closest("a[href]") || (e.type === "keydown" && e.key !== "Enter")) return;
    window.open(c.getAttribute("data-jk-href"), "_blank", "noopener");
  }
  document.addEventListener("click", openCard);
  document.addEventListener("keydown", openCard);
  var linkQueued = false;
  function queueLinks() { if (!linkQueued) { linkQueued = true; requestAnimationFrame(function () { linkQueued = false; patchLinks(); }); } }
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
    for (var b in texts) return true;
    for (var c in scoped) return true;
    for (var d in links) return true;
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

  fetchPhotos(); // photos the cached edits need but this browser does not have yet
  fetch(BASE + "/cms/overrides?key=" + encodeURIComponent(cfg.apiKey), { cache: "no-store" })
    .then(function (r) { return r.status === 404 ? { fields: {} } : r.json(); })
    .then(function (doc) {
      var data = fromFirestore({ mapValue: { fields: (doc && doc.fields) || {} } });
      try { localStorage.setItem(CACHE_KEY, JSON.stringify(data)); } catch (e) {}
      load(data);
      fetchPhotos();
      if (document.body) patchTree(document.body);
    })
    .catch(function () {});
})();
