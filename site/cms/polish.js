// Hover polish, applied on every page (CSS, so it survives Framer re-rendering parts of the page):
// - footer: the arrows after Spotify / Apple Music / YouTube are gone; hovering a name shows its
//   icon as a thin line in the site's text colour; on tablet and desktop the right-hand columns sit
//   flush with the page's right edge; the whole phone number opens WhatsApp;
// - pill buttons (Listen now, Know more, Get tickets, Coming soon, ...): hovering fills them like
//   rising liquid, and the words turn dark so they stay readable;
// - top menu: hovering a link grows it slightly; Framer's hover marker is hidden;
// - homepage: the YouTube showreel is swapped for our own silent looping cut.
(function () {
  var INK = "rgb(223, 213, 196)"; // the site's light text colour
  var DARK = "rgb(0, 0, 0)";      // the site's background colour, for words on a filled button
  var line = "fill='none' stroke='black' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'";
  var icons = {
    "spotify": "<circle cx='12' cy='12' r='10'/><path d='M7 9.6c3.4-1 7.2-.7 10.2.9M7.6 12.6c2.8-.8 5.8-.5 8.3.8M8.3 15.5c2.2-.6 4.4-.4 6.3.6'/>",
    "apple music": "<path d='M9 18V6l11-2v12'/><circle cx='6.5' cy='18' r='2.5'/><circle cx='17.5' cy='16' r='2.5'/>",
    "youtube": "<rect x='2' y='5' width='20' height='14' rx='4'/><path d='M10 9.2v5.6l4.8-2.8z' fill='black'/>"
  };
  var LINKS = '[data-framer-name="Frame 632800"]';
  var css = LINKS + ' [data-framer-name="Vector 2643"]{display:none!important}' +
    LINKS + " a{gap:0!important}" +
    // Framer hides focus on the search box and the release slides; keyboard users need to see where they are.
    // Search and filter sit on the beige page, release slides on black: each gets an outline that shows there.
    "select:focus-visible{outline:2px solid #111!important;outline-offset:2px!important}" +
    // The search box's rounded pill is three levels up; ring the pill, not the bare input inside it.
    "input:focus-visible{outline:none!important}div:has(>div>div>input:focus-visible){outline:2px solid #111!important;outline-offset:2px!important}" +
    "[tabindex]:not(a):not(input):not(select):focus-visible{outline:2px solid #ddd1be!important;outline-offset:2px!important}";
  Object.keys(icons).forEach(function (name) {
    var svg = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' " + line + ">" + icons[name] + "</svg>";
    var url = 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
    var label = LINKS + ' [data-framer-name="' + name + '"]';
    css += label + "{width:auto!important;overflow:visible!important;flex-direction:row!important;align-items:center!important}" +
      label + "::after{content:'';flex:none;width:0;height:16px;margin-left:0;opacity:0;background-color:" + INK + ";" +
      "-webkit-mask:" + url + " center/contain no-repeat;mask:" + url + " center/contain no-repeat;" +
      "transition:width .25s ease,margin-left .25s ease,opacity .2s ease}" +
      "@media (hover:hover){" + LINKS + " a:hover " + '[data-framer-name="' + name + '"]::after,' +
      LINKS + " a:focus-visible " + '[data-framer-name="' + name + '"]::after{width:16px;margin-left:8px;opacity:1}}';
  });
  var RIGHT = 'div:has(> div > [data-framer-name="Mail"])';
  css += "@media (min-width:810px){" +
    RIGHT + "{flex-direction:row!important;justify-content:flex-end!important;align-items:flex-start!important;gap:96px!important;width:100%!important}" +
    RIGHT + ' > [data-framer-name="Spacer"]{display:none!important}' +
    RIGHT + " > div{width:auto!important;flex:none!important}}" +
    "@media (prefers-reduced-motion:reduce){" + LINKS + " [data-framer-name]::after{transition:none}}";

  // Pill buttons: a layer in the button's own text colour rises from the bottom, its curved top
  // flattening as it fills; words and icons then switch to the opposite theme colour.
  // --jk-fill / --jk-on are set per button in markButtons() (light buttons fill light, dark fill dark).
  css += "[data-jk-btn]{position:relative;overflow:hidden!important;isolation:isolate;-webkit-mask-image:-webkit-radial-gradient(white,black)}" +
    "[data-jk-btn]::before{content:'';position:absolute;left:-15%;right:-15%;bottom:-10%;height:0;z-index:-1;pointer-events:none;" +
    "background:var(--jk-fill," + INK + ");border-radius:50% 50% 0 0/40% 40% 0 0;" +
    "transition:height .6s cubic-bezier(.3,.7,.2,1),border-radius .6s cubic-bezier(.3,.7,.2,1)}" +
    "[data-jk-btn] *{transition:color .35s ease,background-color .35s ease}" +
    "[data-jk-btn] [data-jk-ico]{background-color:var(--jk-fill," + INK + ")!important}" +
    "@media (hover:hover){[data-jk-btn]:hover::before,[data-jk-btn]:focus-visible::before{height:130%;border-radius:0}" +
    "[data-jk-btn]:hover,[data-jk-btn]:hover *,[data-jk-btn]:focus-visible,[data-jk-btn]:focus-visible *{color:var(--jk-on," + DARK + ")!important;--framer-text-color:var(--jk-on," + DARK + ")!important}" +
    "[data-jk-btn]:hover [data-jk-ico],[data-jk-btn]:focus-visible [data-jk-ico]{background-color:var(--jk-on," + DARK + ")!important}}" +
    "@media (prefers-reduced-motion:reduce){[data-jk-btn]::before{transition:none}}" +
    // Contact buttons (Connect page): icon only, centred; the words stay for screen readers.
    "[data-jk-icon-only]{justify-content:center!important;gap:0!important}" +
    "[data-jk-icon-only] > :not([data-framer-name='Logo']){position:absolute!important;width:1px!important;height:1px!important;overflow:hidden!important;clip:rect(0 0 0 0)!important;white-space:nowrap!important}";

  // Top menu: grow a little on hover; never show Framer's hover marker.
  css += "nav a[data-jk-nav] > div:not(:first-child){display:none!important}" +
    "nav a[data-jk-nav] > div:first-child{transition:transform .25s ease;transform-origin:center}" +
    "@media (hover:hover){nav a[data-jk-nav]:hover > div:first-child{transform:scale(1.12)}}";
  var style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);

  function fixPhone(root) {
    var ps = (root || document).querySelectorAll('[data-framer-name="Whatsapp"] p');
    for (var i = 0; i < ps.length; i++) {
      var a = ps[i].querySelector("a"), first = ps[i].firstChild;
      if (!a || !first || first.nodeType !== 3 || !/\d/.test(first.nodeValue)) continue;
      a.insertBefore(document.createTextNode(first.nodeValue), a.firstChild); // "+91 73563 " joins the link
      first.nodeValue = "";
    }
  }
  // Find the pill buttons and menu links. Framer gives them no shared class, so look at their shape:
  // a short, fully rounded link with words and no picture inside.
  function markButtons(root) {
    // Links, plus pill shapes inside a bigger link (e.g. "Book now" on the band photo).
    var links = (root || document).querySelectorAll('a, [data-border="true"]');
    for (var i = 0; i < links.length; i++) {
      var a = links[i];
      if (a.hasAttribute("data-jk-btn") || a.hasAttribute("data-jk-nav")) continue;
      var text = (a.textContent || "").replace(/\s+/g, " ").trim();
      if (a.parentElement && a.parentElement.closest("[data-jk-btn]")) continue;
      if (a.closest("nav")) {
        if (text && a.firstElementChild && !a.querySelector("img")) a.setAttribute("data-jk-nav", "");
        continue;
      }
      if (!text || text.length > 30 || a.querySelector("img, video")) continue;
      var r = a.getBoundingClientRect();
      if (r.height < 28 || r.height > 90 || r.width < 60) continue;
      if (parseFloat(getComputedStyle(a).borderTopLeftRadius) < r.height / 2 - 1) continue;
      a.setAttribute("data-jk-btn", "");
      var words = a.querySelector("p") || a;
      var ink = getComputedStyle(words).color;
      a.style.setProperty("--jk-fill", ink);
      a.style.setProperty("--jk-on", isLight(ink) ? DARK : INK);
      prepareIcons(a);
      if (/^(mailto:|tel:|https:\/\/wa\.me\/)/.test(a.getAttribute("href") || "") && a.querySelector('[data-framer-name="Logo"]')) {
        a.setAttribute("data-jk-icon-only", "");
        if (!a.hasAttribute("aria-label")) a.setAttribute("aria-label", text);
      }
    }
  }

  function isLight(color) {
    var m = color.match(/\d+(\.\d+)?/g);
    return !!m && (0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2]) > 140;
  }

  // Icons inside buttons: masked shapes already take a colour; a pictured icon (WhatsApp) is
  // turned into a mask too, so every icon can switch colour with the fill.
  function prepareIcons(a) {
    var logo = a.querySelector('[data-framer-name="Logo"]');
    if (!logo) return;
    var els = logo.querySelectorAll("*");
    for (var i = 0; i < els.length; i++) {
      var el = els[i], cs = getComputedStyle(el);
      var mask = cs.webkitMaskImage || cs.maskImage;
      if (mask && mask !== "none") { el.setAttribute("data-jk-ico", ""); continue; }
      if (/^url\("data:image\/svg/.test(cs.backgroundImage)) {
        var img = cs.backgroundImage;
        el.style.webkitMaskImage = el.style.maskImage = img;
        el.style.webkitMaskSize = el.style.maskSize = "contain";
        el.style.webkitMaskRepeat = el.style.maskRepeat = "no-repeat";
        el.style.webkitMaskPosition = el.style.maskPosition = "center";
        el.style.backgroundImage = "none";
        el.setAttribute("data-jk-ico", "");
      }
    }
  }

  // Rony George's Instagram moved; also covers visitors whose browser cached the old Framer script.
  function fixLinks() {
    var a = document.querySelectorAll('a[href^="https://www.instagram.com/itsronygeorge"]');
    for (var i = 0; i < a.length; i++) a[i].href = "https://www.instagram.com/itsrony.george/";
    // Top menu: JK LIVE opens Book shows directly (handles relative, root-relative, and trailing slash).
    var n = document.querySelectorAll('nav a[href$="jk-live"], nav a[href="/jk-live"], nav a[href$="jk-live/"]');
    for (i = 0; i < n.length; i++) n[i].setAttribute("href", "./book-shows");
    // Browsers holding the old Framer scripts (cached a year) still render these 21 Dec fixes the old way.
    a = document.querySelectorAll('a[href="https://wa.me/7356359884"],a[href="tel:7356359884"]');
    for (i = 0; i < a.length; i++) a[i].href = a[i].getAttribute("href").replace("wa.me/", "wa.me/91").replace("tel:", "tel:+91");
    a = document.querySelectorAll('a.framer-s1a8vy[href*="itsrony.george"]'); // Shikku's card on JK Live
    for (i = 0; i < a.length; i++) a[i].href = "https://www.instagram.com/shikkudanjacob";
    a = document.querySelectorAll('img[src*="x1IIM3IFaErw"]'); // old Cochin poster on Book shows
    for (i = 0; i < a.length; i++) { a[i].srcset = ""; a[i].src = "https://cdn.jsdelivr.net/gh/AdityaManojA/Hytz-Job-Kurian@7ca170b00ab01be238eefa0014f2639d7f441846/site/_ext/framerusercontent.com/images/iXq0NP0DszRowqTT66eVkpfVps.w1080.webp"; }
    if (/\/connect\/?$/.test(location.pathname) && document.title.indexOf("Book Shows") === 0) document.title = "Connect | Job Kurian | Official Website";
    a = document.querySelectorAll('a[download="file.txt"]'); // Journey photos saved as "file.txt"
    for (i = 0; i < a.length; i++) a[i].setAttribute("download", "");
    // Journey: a Download button with no file behind it.
    var d = document.querySelectorAll('a[title="Download File"]:not([href])');
    for (i = 0; i < d.length; i++) d[i].setAttribute("data-jk-hidden", "");
    // JK Live page: the band's KNOW MORE would only reload this page.
    if (/\/jk-live\/?$/.test(location.pathname)) {
      var k = document.querySelectorAll('[data-framer-name="band"] [data-framer-name^="Link"]');
      for (i = 0; i < k.length; i++) if (knowMore(k[i])) k[i].setAttribute("data-jk-hidden", "");
    }
  }
  // The footer's JOURNEY link used to open the home page. A browser still holding the old Framer script would
  // send the click there, so the browser follows the link itself.
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a.framer-styles-preset-v9a769");
    if (a && a.textContent.trim() === "JOURNEY") { a.setAttribute("href", "./journey"); e.stopPropagation(); }
    // Framer's router would still open /jk-live from the top menu, so the browser follows the link itself.
    var j = e.target.closest && e.target.closest("nav a");
    if (j && j.textContent.trim().toUpperCase() === "JK LIVE") { j.setAttribute("href", "./book-shows"); e.stopPropagation(); }
    // Homepage JK Live band: KNOW MORE (a Framer link span with no target) opens the JK Live page, now that the menu goes to Book shows.
    var k = knowMore(e.target);
    if (k) { e.preventDefault(); e.stopPropagation(); location.href = "./jk-live"; }
    // Band section BOOK NOW (a Framer link span with no target) opens Book shows directly.
    var b = bookNow(e.target);
    if (b && !b.hasAttribute("data-jk-href") && !b.hasAttribute("data-jk-nolink")) {
      e.preventDefault(); e.stopPropagation(); location.href = "./book-shows";
    }
  }, true);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Enter") {
      if (knowMore(e.target)) { e.preventDefault(); e.stopPropagation(); location.href = "./jk-live"; return; }
      var b = bookNow(e.target);
      if (b && !b.hasAttribute("data-jk-href") && !b.hasAttribute("data-jk-nolink")) {
        e.preventDefault(); e.stopPropagation(); location.href = "./book-shows";
      }
    }
  }, true);
  function bandLink(t, label) {
    var l = t && t.closest && t.closest('[data-framer-name="band"] [data-framer-name^="Link"]');
    return l && l.textContent.replace(/\s+/g, " ").trim().toUpperCase() === label ? l : null;
  }
  function knowMore(t) { return bandLink(t, "KNOW MORE"); }
  function bookNow(t) { return bandLink(t, "BOOK NOW"); }

  // Links and cards changed in /admin (cms.js marks them): tappable, removed or hidden.
  var st = document.createElement("style");
  st.textContent = "[data-jk-href]{cursor:pointer}[data-jk-nolink]{cursor:default}"
    + "[data-jk-nolink=icon],[data-jk-hidden]{display:none!important}";
  document.head.appendChild(st);

  // Homepage: the YouTube showreel player is replaced by our own 34 s cut, silent and looping
  // (browsers only autoplay muted video); a smaller file on phones, played only while on screen,
  // and a click opens the full video on YouTube. Re-applied if Framer re-renders the player.
  var REEL = "https://www.youtube.com/watch?v=SnIwI1dFyEQ";
  var CDN = "https://cdn.jsdelivr.net/gh/AdityaManojA/Hytz-Job-Kurian@0da6e1f5/site/_ext/media/";
  function fixReel() {
    var f = document.querySelector('iframe[src*="SnIwI1dFyEQ"]');
    if (!f) return;
    if (f.getAttribute("src") !== "about:blank") f.src = "about:blank"; // once: re-setting reloads the frame
    if (f.style.display !== "none") f.style.display = "none";
    var box = f.parentNode;
    if (box.querySelector("video[data-jk-reel]")) return;
    var wide = box.getBoundingClientRect().width * (window.devicePixelRatio || 1) > 900;
    var v = document.createElement("video");
    v.setAttribute("data-jk-reel", "");
    // Served by jsDelivr from the public GitHub repo (pinned commit) so it doesn't use the free
    // Firebase plan's daily data; the copy on this site is the backup if jsDelivr fails.
    var file = "home-reel-v4-" + (wide ? "720" : "480") + ".mp4";
    v.src = CDN + file;
    v.poster = CDN + "home-reel-v4.jpg";
    v.addEventListener("error", function () {
      if (v.src.indexOf(CDN) !== 0) return;
      v.src = "/_ext/media/" + file; v.poster = "/_ext/media/home-reel-v4.jpg"; v.load(); play();
    });
    v.muted = v.autoplay = v.loop = v.playsInline = true;
    v.preload = "metadata";
    v.setAttribute("muted", ""); v.setAttribute("playsinline", "");
    v.setAttribute("aria-label", "Job Kurian live: concerts and crowds. Opens the full video on YouTube");
    v.setAttribute("role", "link"); v.tabIndex = 0;
    v.style.cssText = "position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;cursor:pointer;transform:translateZ(0);backface-visibility:hidden";
    function open(e) { e.preventDefault(); e.stopPropagation(); window.open(REEL, "_blank", "noopener"); }
    v.addEventListener("click", open);
    v.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") open(e); });
    box.style.contain = "paint"; // scrolling repaints elsewhere on the page skip the video
    box.appendChild(v);
    function play() { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (en) { if (en.isIntersecting) { v.preload = "auto"; play(); } else v.pause(); });
      }, { rootMargin: "200px 0px" }).observe(v);
    } else play();
  }

  // Screen readers: icon-only links and the phone menu button get a name.
  var NAMES = [[/spotify/, "Spotify"], [/youtu\.?be|share\.google/, "YouTube"], [/music\.apple/, "Apple Music"],
    [/instagram/, "Instagram"], [/wa\.me/, "WhatsApp"], [/^tel:/, "Call"], [/^mailto:/, "Email"], [/^(\.\/|\/)$/, "Job Kurian, home"]];
  function labels() {
    var a = document.querySelectorAll("a[href]:not([aria-label])");
    for (var i = 0; i < a.length; i++) {
      if (a[i].textContent.trim() || a[i].querySelector("img[alt]:not([alt=''])")) continue;
      var h = a[i].getAttribute("href");
      for (var k = 0; k < NAMES.length; k++) if (NAMES[k][0].test(h)) { a[i].setAttribute("aria-label", NAMES[k][1]); break; }
    }
    // The carousel's invisible Prev/Next click zones repeat the real Previous/Next buttons: hide them from screen readers.
    var z = document.querySelectorAll('div[aria-label="Previous card"]:not([aria-hidden]),div[aria-label="Next card"]:not([aria-hidden])');
    for (i = 0; i < z.length; i++) { z[i].removeAttribute("aria-label"); z[i].setAttribute("aria-hidden", "true"); }
    var sel = document.querySelectorAll("select:not([aria-label])");
    for (i = 0; i < sel.length; i++) sel[i].setAttribute("aria-label", "Filter songs by category");
    var m = document.querySelectorAll('nav [data-framer-name="Icon"]:not([role])');
    for (i = 0; i < m.length; i++) { m[i].setAttribute("role", "button"); m[i].setAttribute("aria-label", "Menu"); }
  }

  var queued = false;
  function run() { queued = false; fixPhone(); fixLinks(); markButtons(); fixReel(); labels(); }
  new MutationObserver(function () {
    if (queued) return;
    queued = true;
    requestAnimationFrame(run);
  }).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener("DOMContentLoaded", run);
  window.addEventListener("load", run);
  window.addEventListener("resize", function () { if (!queued) { queued = true; requestAnimationFrame(run); } });
})();
