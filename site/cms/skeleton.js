// Skeleton loaders: a soft shimmer sits where each photo or embed will appear
// and is removed the moment it finishes loading. Covers content Framer adds later too.
(function () {
  // Image addresses from Framer's CMS data still point at Framer's servers. Send them to the
  // resized local copies instead (list in /cms/variants.js), picking the closest size.
  var V = window.JK_VARIANTS || {};
  var IMG = "https://cdn.jsdelivr.net/gh/AdityaManojA/Hytz-Job-Kurian@7ca170b00ab01be238eefa0014f2639d7f441846/site/_ext/framerusercontent.com/images/"; // tools/cdn-images.py points this at jsDelivr
  var REMOTE = /https:\/\/framerusercontent\.com\/images\/([A-Za-z0-9_-]+)\.(?:jpe?g|png|webp)(\?[^\s,"']*)?(\s+(\d+)w)?/g;
  function pick(list, want) {
    for (var i = 0; i < list.length; i++) if (list[i] >= want) return list[i];
    return list[list.length - 1];
  }
  function localImages(s) {
    if (typeof s !== "string" || s.indexOf("framerusercontent.com/images/") < 0) return s;
    return s.replace(REMOTE, function (all, key, query, desc, n) {
      var list = V[key];
      if (!list) return all;
      var q = query || "", sd = /scale-down-to=(\d+)/.exec(q), w = /[?&]width=(\d+)/.exec(q);
      var want = n ? +n : sd ? +sd[1] : w ? Math.min(+w[1], 2048) : 2048;
      var v = pick(list, want);
      return IMG + key + ".w" + v + ".webp" + (n ? desc.match(/^\s+/)[0] + v + "w" : "");
    });
  }
  window.__jkLocalImages = localImages;

  // If jsDelivr fails, fall back to the copy on this site (once per image).
  var CDN_SITE = IMG.slice(0, IMG.indexOf("/_ext/"));
  if (CDN_SITE) document.addEventListener("error", function (e) {
    var el = e.target, s = el.getAttribute && el.getAttribute("src");
    if (el.nodeName !== "IMG" || el.__jkFb || !s || (el.currentSrc || s).indexOf(CDN_SITE) !== 0) return;
    el.__jkFb = true;
    var ss = el.getAttribute("srcset");
    if (ss) el.setAttribute("srcset", ss.split(CDN_SITE).join(""));
    el.setAttribute("src", s.split(CDN_SITE).join(""));
  }, true);

  var css =
    "@keyframes jk-sk{0%{background-position:150% 0}100%{background-position:-50% 0}}" +
    "img[data-sk],iframe[data-sk]{background-color:rgba(120,120,120,.22);" +
    "background-image:linear-gradient(100deg,rgba(255,255,255,0) 35%,rgba(255,255,255,.22) 50%,rgba(255,255,255,0) 65%);" +
    "background-size:200% 100%;background-repeat:no-repeat;animation:jk-sk 1.3s ease-in-out infinite}" +
    "@media (prefers-reduced-motion:reduce){img[data-sk],iframe[data-sk]{animation:none}}";
  var style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);

  function done(e) { e.currentTarget.removeAttribute("data-sk"); }

  function track(el) {
    if (el.nodeName === "IMG") {
      var s1 = el.getAttribute("src"), s2 = el.getAttribute("srcset");
      if (s1 && s1 !== localImages(s1)) el.setAttribute("src", localImages(s1));
      if (s2 && s2 !== localImages(s2)) el.setAttribute("srcset", localImages(s2));
      if (ro && !el.__jkRo) { el.__jkRo = true; ro.observe(el); }
      if (el.complete && el.naturalWidth) { el.removeAttribute("data-sk"); return; }
      if (/\.svg(\?|$)/i.test(el.getAttribute("src") || "")) return;
    } else if (el.nodeName !== "IFRAME" || el.__jkSk) {
      return;
    }
    el.setAttribute("data-sk", "");
    if (el.__jkSk) return;
    el.__jkSk = true;
    el.addEventListener("load", done);
    el.addEventListener("error", done);
  }

  // Framer's "sizes" hints are often far smaller than the drawn size (e.g. 50px for a 424px card).
  // With real resized files that would pick a blurry one, so size each image from its laid-out width.
  var ro = window.ResizeObserver && new ResizeObserver(function (entries) {
    for (var i = 0; i < entries.length; i++) fitSizes(entries[i].target, entries[i].contentRect.width);
  });
  function fitSizes(img, w) {
    if (!w || !img.hasAttribute("srcset")) return;
    var v = Math.ceil(w) + "px";
    if (img.getAttribute("sizes") !== v) img.setAttribute("sizes", v);
  }

  function scan(root) {
    if (root.nodeType !== 1) return;
    if (root.nodeName === "IMG" || root.nodeName === "IFRAME") track(root);
    var list = root.querySelectorAll("img,iframe");
    for (var i = 0; i < list.length; i++) track(list[i]);
  }

  new MutationObserver(function (records) {
    for (var i = 0; i < records.length; i++) {
      var r = records[i];
      if (r.type === "attributes") {
        if (r.attributeName === "sizes") fitSizes(r.target, r.target.getBoundingClientRect().width);
        else track(r.target);
      }
      else for (var j = 0; j < r.addedNodes.length; j++) scan(r.addedNodes[j]);
    }
  }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["src", "srcset", "sizes"] });
})();
