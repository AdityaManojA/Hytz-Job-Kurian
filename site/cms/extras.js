// Small touches on top of the Framer pages (CSS where possible, so they survive Framer re-rendering):
// - homepage Latest releases carousel: dark card edges, side covers dimmed, slim dots, and it moves on
//   by itself every 4 s (paused on hover, focus, off screen, or when the visitor prefers less motion);
// - homepage Accolades row: softer outlines, a gentle lift on hover;
// - band photos (JK Live, homepage): the photo zooms in slightly on hover;
// - JK Live "Upcoming shows": a soft stage spotlight follows the mouse;
// - footer EXPLORE MUSIC heading: Anton on every page.
(function () {
  var INK = "223, 213, 196";
  var CAR = 'section[aria-label="3D Carousel Card Stack"]';
  var ACC = '[data-framer-name="Accolades"]';
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Page name on <html>, so a rule can target one page when Framer reuses a layer name across pages.
  document.documentElement.setAttribute("data-jk-page", location.pathname.replace(/^\/|\.html$|\/$/g, "") || "home");
  var css =
    // About hero: one photo filling the box (it was tiled 450px wide, so it repeated).
    '[style*="M4qtE9vrt74kosPL0H2Ha5CgM"]{background-repeat:no-repeat!important;background-size:cover!important;background-position:center!important}' +
    // Phones: Framer's -6.5px letter-spacing (set for a bigger size) runs the About/Journey title letters together.
    '@media (max-width:809.98px){[data-framer-name="MUSIC JOurney"] p{letter-spacing:-.02em!important}}' +
    // Connect, phone layout up to 809px: the hero photo spans the width instead of a 390px strip with black bars.
    '@media (max-width:809.98px){[data-jk-page=connect] [data-framer-name=team]{width:100%!important}' +
    '[data-jk-page=connect] [data-framer-name=team] img{object-fit:cover!important;object-position:50% 25%!important}}' +
    // Homepage "Humbly kickstarting" text, 810-1199px: it ran to the screen edge (no right padding).
    '@media (min-width:810px) and (max-width:1199.98px){[data-jk-page=home] .framer-ciogfb{padding-right:43px!important}}' +
    // Book shows, phones/tablet: every poster whole (one was cropped) and the same width (one sat off-centre).
    '@media (max-width:809.98px){[data-framer-name="image 38"]{width:calc(100% - 40px)!important}' +
    '[data-framer-name="image 38"] img{object-fit:contain!important;object-position:50% 50%!important}}' +
    // Footer EXPLORE MUSIC heading in Anton on every page (size left to Framer's fit-to-width box).
    "@font-face{font-family:'Anton';font-weight:400;font-display:swap;src:url(/_ext/fonts.gstatic.com/jk/anton-latin.woff2) format('woff2')}" +
    'svg[data-framer-name="Explore Music"] foreignObject *{font-family:Anton,sans-serif!important;font-weight:400!important}' +
    // Anton is narrower than the box Framer sized; in the centred (phone-style) footer, centre the heading.
    '[data-framer-name="Mobile"] svg[data-framer-name="Explore Music"] foreignObject *{text-align:center!important}' +
    // Footer at tablet widths: the desktop layout's two columns are narrower than their links and clipped them
    // (YouTube, Music/Contact); the phone-style layout pushed its links to the right.
    ".framer-xv8loo,.framer-upnm34{overflow:visible!important}" +
    // Some pages use the footer's half-centred Tablet layout at 1024-1280px: lay it out like the Desktop one.
    '[data-framer-name="Tablet"] .framer-u9z0y4{flex-direction:row!important;justify-content:space-between!important;align-items:flex-start!important}' +
    '[data-framer-name="Tablet"] .framer-1rrmd5w,[data-framer-name="Tablet"] .framer-upnm34{width:auto!important;flex:none!important}' +
    '[data-framer-name="Tablet"] .framer-xv8loo,[data-framer-name="Tablet"] .framer-xv8loo *{align-items:flex-start!important}' +
    '[data-framer-name="Mobile"] .framer-upnm34{justify-content:center!important}' +
    CAR + ' [aria-label^="Release"]{background:#111!important}' +
    CAR + ' [aria-label^="Release"]:not([style*="translateX(0px)"]) img{filter:brightness(.5) saturate(.8)!important}' +
    CAR + ' [aria-label^="Release"][style*="translateX(0px)"]{box-shadow:0 30px 60px -20px rgba(0,0,0,.9),0 0 0 1px rgba(' + INK + ',.15)!important}' +
    CAR + ' [aria-label^="Release"]{transition:transform .7s cubic-bezier(.2,.7,.2,1),opacity .5s!important}' +
    CAR + ' [aria-label^="Go to slide"]{width:8px!important;height:8px!important;border-radius:4px!important;background:rgb(' + INK + ')!important;opacity:.28!important;box-shadow:none!important;transition:width .35s ease,opacity .35s ease!important}' +
    CAR + ' [aria-label^="Go to slide"][style*="rgb(255, 255, 255)"]{width:28px!important;opacity:1!important}' +
    CAR + ' button{color:rgb(' + INK + ')!important}' +
    ACC + ' [data-border="true"]::after{border-color:rgba(' + INK + ',.28)!important;transition:border-color .35s ease}' +
    ACC + ' [data-border="true"]{transition:transform .35s ease}' +
    ACC + ' [data-border="true"] img{transition:transform .6s ease}' +
    "@media (hover:hover) and (prefers-reduced-motion:no-preference){" + ACC + ' [data-border="true"]:hover{transform:translateY(-6px)}' +
    ACC + ' [data-border="true"]:hover::after{border-color:rgba(' + INK + ',.9)!important}' +
    ACC + ' [data-border="true"]:hover img{transform:scale(1.04)}' +
    "[data-jk-zoom]:hover img{transform:scale(1.06)}}" +
    "[data-jk-zoom]{overflow:hidden!important}[data-jk-zoom] img{transition:transform .7s cubic-bezier(.2,.7,.2,1)}" +
    "@media (prefers-reduced-motion:reduce){[data-jk-zoom] img," + ACC + " img," + ACC + " [data-border]{transition:none!important}}";
  var st = document.createElement("style");
  st.textContent = css;
  document.head.appendChild(st);

  // Carousel autoplay: press its own Next button, so its dots and state stay right.
  var timer = 0, hold = false, seen = false;
  function carousel() {
    var s = document.querySelector(CAR);
    if (!s || s.hasAttribute("data-jk-auto") || calm) return;
    s.setAttribute("data-jk-auto", "");
    hold = false; // a carousel left mid-hover (clicked a release) never got its pointerleave
    ["pointerenter", "focusin"].forEach(function (e) { s.addEventListener(e, function () { hold = true; }); });
    ["pointerleave", "focusout"].forEach(function (e) { s.addEventListener(e, function () { hold = false; }); });
    if ("IntersectionObserver" in window)
      new IntersectionObserver(function (es) { seen = es[0].isIntersecting; }).observe(s);
    else seen = true;
    clearInterval(timer);
    timer = setInterval(function () {
      var live = document.querySelector(CAR);
      if (hold || !seen || document.hidden || !live) return;
      var next = live.querySelector('button[aria-label="Next"]');
      if (next) next.click();
    }, 4000);
  }

  // Band photos: the box around each photo clips the zoom.
  function band() {
    var imgs = document.querySelectorAll('[data-framer-name="team"] img');
    for (var i = 0; i < imgs.length; i++) {
      var box = imgs[i].parentElement && imgs[i].parentElement.parentElement;
      if (box && !box.hasAttribute("data-jk-zoom")) box.setAttribute("data-jk-zoom", "");
    }
  }

  // Upcoming shows: a soft stage spotlight that follows the mouse with a slight lag (mouse only).
  function trail() {
    var sec = document.querySelector('[data-framer-name="Upcoming Shows"]');
    if (!sec || sec.querySelector("[data-jk-spot]") || calm || !matchMedia("(hover:hover) and (pointer:fine)").matches) return;
    var d = document.createElement("div");
    d.setAttribute("data-jk-spot", "");
    d.setAttribute("aria-hidden", "true");
    d.style.cssText = "position:absolute;inset:0;pointer-events:none;z-index:5;mix-blend-mode:screen;opacity:0;transition:opacity .6s ease;" +
      "background:radial-gradient(520px circle at var(--x,50%) var(--y,50%),rgba(255,196,128,.16),rgba(255,160,90,.06) 40%,transparent 70%)";
    if (getComputedStyle(sec).position === "static") sec.style.position = "relative";
    sec.appendChild(d); // on top, so the section's own backdrop does not hide it; it only adds light (screen blend)
    var x = 0, y = 0, tx = 0, ty = 0, on = false;
    function step() {
      x += (tx - x) * 0.12; y += (ty - y) * 0.12;
      d.style.setProperty("--x", x + "px"); d.style.setProperty("--y", y + "px");
      if (Math.abs(tx - x) + Math.abs(ty - y) > 0.5) requestAnimationFrame(step); else on = false;
    }
    sec.addEventListener("pointerenter", function (e) {
      var r = sec.getBoundingClientRect(); x = tx = e.clientX - r.left; y = ty = e.clientY - r.top;
      d.style.setProperty("--x", x + "px"); d.style.setProperty("--y", y + "px"); d.style.opacity = 1;
    });
    sec.addEventListener("pointerleave", function () { d.style.opacity = 0; });
    sec.addEventListener("pointermove", function (e) {
      var r = sec.getBoundingClientRect(); tx = e.clientX - r.left; ty = e.clientY - r.top;
      if (!on) { on = true; requestAnimationFrame(step); }
    });
  }

  var queued = false;
  function run() { queued = false; carousel(); band(); trail(); }
  new MutationObserver(function () { if (!queued) { queued = true; requestAnimationFrame(run); } })
    .observe(document.documentElement, { childList: true, subtree: true });
  addEventListener("load", run);
})();
