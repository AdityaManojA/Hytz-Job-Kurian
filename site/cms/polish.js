// Hover polish, applied on every page (CSS, so it survives Framer re-rendering parts of the page):
// - footer: the arrows after Spotify / Apple Music / YouTube are gone; hovering a name shows its
//   icon as a thin line in the site's text colour; on tablet and desktop the right-hand columns sit
//   flush with the page's right edge; the whole phone number opens WhatsApp;
// - pill buttons (Listen now, Know more, Get tickets, Coming soon, ...): hovering fills them like
//   rising liquid, and the words turn dark so they stay readable;
// - top menu: hovering a link grows it slightly; Framer's hover marker is hidden.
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
    LINKS + " a{gap:0!important}";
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
  css += ".jk-btn{position:relative;overflow:hidden!important;isolation:isolate;-webkit-mask-image:-webkit-radial-gradient(white,black)}" +
    ".jk-btn::before{content:'';position:absolute;left:-15%;right:-15%;bottom:-10%;height:0;z-index:-1;pointer-events:none;" +
    "background:var(--jk-fill," + INK + ");border-radius:50% 50% 0 0/40% 40% 0 0;" +
    "transition:height .6s cubic-bezier(.3,.7,.2,1),border-radius .6s cubic-bezier(.3,.7,.2,1)}" +
    ".jk-btn *{transition:color .35s ease,background-color .35s ease}" +
    ".jk-btn .jk-ico{background-color:var(--jk-fill," + INK + ")!important}" +
    "@media (hover:hover){.jk-btn:hover::before,.jk-btn:focus-visible::before{height:130%;border-radius:0}" +
    ".jk-btn:hover,.jk-btn:hover *,.jk-btn:focus-visible,.jk-btn:focus-visible *{color:var(--jk-on," + DARK + ")!important;--framer-text-color:var(--jk-on," + DARK + ")!important}" +
    ".jk-btn:hover .jk-ico,.jk-btn:focus-visible .jk-ico{background-color:var(--jk-on," + DARK + ")!important}}" +
    "@media (prefers-reduced-motion:reduce){.jk-btn::before{transition:none}}" +
    // Contact buttons (Connect page): icon only, centred; the words stay for screen readers.
    ".jk-icon-only{justify-content:center!important;gap:0!important}" +
    ".jk-icon-only > :not([data-framer-name='Logo']){position:absolute!important;width:1px!important;height:1px!important;overflow:hidden!important;clip:rect(0 0 0 0)!important;white-space:nowrap!important}";

  // Top menu: grow a little on hover; never show Framer's hover marker.
  css += "nav a.jk-nav > div:not(:first-child){display:none!important}" +
    "nav a.jk-nav > div:first-child{transition:transform .25s ease;transform-origin:center}" +
    "@media (hover:hover){nav a.jk-nav:hover > div:first-child{transform:scale(1.12)}}";
  // Homepage hero: a soft beige light that follows the cursor. The portrait has a black background
  // baked in, so the light sits over the photo in "lighten" mode: it lifts only the dark backdrop
  // and leaves the lighter subject as it is, which reads as light behind him.
  css += ".jk-hero-light{position:absolute;inset:0;pointer-events:none;z-index:1;mix-blend-mode:lighten;opacity:0;" +
    "transition:opacity .9s ease;background:radial-gradient(circle min(34vw,520px) at var(--hx,50%) var(--hy,40%)," +
    "rgba(223,213,196,.13),rgba(223,213,196,.05) 45%,transparent 72%)}" +
    ".jk-hero-on .jk-hero-light{opacity:1}" +
    "@media (hover:none){.jk-hero-light{display:none}}";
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
      if (a.classList.contains("jk-btn") || a.classList.contains("jk-nav")) continue;
      var text = (a.textContent || "").replace(/\s+/g, " ").trim();
      if (a.parentElement && a.parentElement.closest(".jk-btn")) continue;
      if (a.closest("nav")) {
        if (text && a.firstElementChild && !a.querySelector("img")) a.classList.add("jk-nav");
        continue;
      }
      if (!text || text.length > 30 || a.querySelector("img, video")) continue;
      var r = a.getBoundingClientRect();
      if (r.height < 28 || r.height > 90 || r.width < 60) continue;
      if (parseFloat(getComputedStyle(a).borderTopLeftRadius) < r.height / 2 - 1) continue;
      a.classList.add("jk-btn");
      var words = a.querySelector("p") || a;
      var ink = getComputedStyle(words).color;
      a.style.setProperty("--jk-fill", ink);
      a.style.setProperty("--jk-on", isLight(ink) ? DARK : INK);
      prepareIcons(a);
      if (/^(mailto:|tel:|https:\/\/wa\.me\/)/.test(a.getAttribute("href") || "") && a.querySelector('[data-framer-name="Logo"]')) {
        a.classList.add("jk-icon-only");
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
      if (mask && mask !== "none") { el.classList.add("jk-ico"); continue; }
      if (/^url\("data:image\/svg/.test(cs.backgroundImage)) {
        var img = cs.backgroundImage;
        el.style.webkitMaskImage = el.style.maskImage = img;
        el.style.webkitMaskSize = el.style.maskSize = "contain";
        el.style.webkitMaskRepeat = el.style.maskRepeat = "no-repeat";
        el.style.webkitMaskPosition = el.style.maskPosition = "center";
        el.style.backgroundImage = "none";
        el.classList.add("jk-ico");
      }
    }
  }

  var queued = false;
  // Add the light layer to every copy of the hero photo (Framer keeps one per screen size).
  function addHeroLight() {
    var imgs = document.querySelectorAll('[data-framer-name="Hero"] img');
    for (var i = 0; i < imgs.length; i++) {
      var wrap = imgs[i].parentElement;
      if (wrap && !wrap.querySelector(":scope > .jk-hero-light")) {
        var l = document.createElement("div");
        l.className = "jk-hero-light";
        l.setAttribute("aria-hidden", "true");
        wrap.appendChild(l);
      }
    }
  }

  // The light glides toward the cursor (eased each frame) rather than snapping to it.
  var hero = { x: 0, y: 0, tx: 0, ty: 0, el: null, raf: 0 };
  function heroFrame() {
    hero.x += (hero.tx - hero.x) * 0.08;
    hero.y += (hero.ty - hero.y) * 0.08;
    if (hero.el) {
      hero.el.style.setProperty("--hx", hero.x.toFixed(1) + "px");
      hero.el.style.setProperty("--hy", hero.y.toFixed(1) + "px");
    }
    hero.raf = Math.abs(hero.tx - hero.x) + Math.abs(hero.ty - hero.y) > 0.5 ? requestAnimationFrame(heroFrame) : 0;
  }
  document.addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse") return;
    var section = e.target.closest && e.target.closest('[data-framer-name="Hero"]');
    var lights = document.querySelectorAll(".jk-hero-on");
    for (var i = 0; i < lights.length; i++) if (lights[i] !== section) lights[i].classList.remove("jk-hero-on");
    if (!section) return;
    var r = section.getBoundingClientRect();
    if (hero.el !== section) { hero.el = section; hero.x = hero.tx = e.clientX - r.left; hero.y = hero.ty = e.clientY - r.top; }
    hero.tx = e.clientX - r.left;
    hero.ty = e.clientY - r.top;
    section.classList.add("jk-hero-on");
    if (!hero.raf) hero.raf = requestAnimationFrame(heroFrame);
  }, { passive: true });
  document.addEventListener("pointerleave", function () {
    var lights = document.querySelectorAll(".jk-hero-on");
    for (var i = 0; i < lights.length; i++) lights[i].classList.remove("jk-hero-on");
  });

  function run() { queued = false; fixPhone(); markButtons(); addHeroLight(); }
  new MutationObserver(function () {
    if (queued) return;
    queued = true;
    requestAnimationFrame(run);
  }).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener("DOMContentLoaded", run);
  window.addEventListener("load", run);
  window.addEventListener("resize", function () { if (!queued) { queued = true; requestAnimationFrame(run); } });
})();
