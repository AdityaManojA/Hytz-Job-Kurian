// Music page: the three category sections (Original, Screen, Live) are dark rounded cards in the site's
// own colours that scroll normally (Framer's sticky stacking is turned off), with a smaller photo and
// smaller song covers. Each card keeps its old colour as the heading accent. The Featured songs rows
// drift sideways on their own (paused on hover, or when the visitor prefers less motion).
// Music and Explore Music pages: big text (40px and up) is set in Anton, served from this site.
(function () {
  var INK = "rgb(223, 213, 196)";
  var BG = ["#1a1a1a", "#1f1f1f", "#242424"];
  // Anton's @font-face is in extras.js, which every page loads.
  // shortcut: Anton is Latin-only; a Malayalam heading would fall back to a plain font, add a Malayalam face if one appears.
  var css = "[data-jk-font=d],[data-jk-font=d] *{font-family:'Anton',sans-serif!important;font-weight:400!important;letter-spacing:.01em!important;" +
    "font-size:min(6vw,76px)!important;line-height:1.05!important}" +
    // Framer's tight letter-spacing was set for the wider old font; on Anton it crushes the letters together.
    "[data-jk-font=f],[data-jk-font=f] *{font-family:'Anton',sans-serif!important;font-weight:400!important;letter-spacing:.01em!important}" +
    "@media (max-width:809.98px){[data-jk-font=d],[data-jk-font=d] *{font-size:min(13vw,56px)!important}}" +
    "[data-jk-card]{position:relative!important;top:auto!important;background:var(--jk-bg)!important;border-radius:28px!important;" +
    "border:1px solid rgba(223,213,196,.12)!important;width:calc(100% - 32px)!important;margin:0 auto 16px!important;overflow:hidden!important}" +
    "[data-jk-card] .framer-text,[data-jk-card] [style*='font-family']{color:" + INK + "!important;--framer-text-color:" + INK + "!important}" +
    "[data-jk-card] [style*='color: rgb(102, 102, 102)']{color:rgba(223,213,196,.55)!important}" +
    "[data-jk-card] [data-jk-font=d],[data-jk-card] [data-jk-font=d] *{color:var(--jk-accent)!important;--framer-text-color:var(--jk-accent)!important}" +
    "[data-jk-card] [data-jk-btn]{border-color:rgba(223,213,196,.6)!important;--jk-fill:" + INK + "!important;--jk-on:#111!important}" +
    "[data-jk-card] [style*='to right, transparent']{background:linear-gradient(to right,transparent,var(--jk-bg))!important}" +
    "@media (min-width:810px){[data-jk-pic]{width:340px!important;height:230px!important;flex:none!important}}" +
    "[data-jk-songs]{zoom:.78}" +
    "@keyframes jk-drift{to{translate:var(--jk-step) 0}}" +
    "[data-jk-drift]{animation:jk-drift 40s linear infinite}" +
    "[data-jk-drift]:hover,[data-jk-drift]:active{animation-play-state:paused}" +
    "@media (prefers-reduced-motion:reduce){[data-jk-drift]{animation:none}}";
  var st = document.createElement("style");
  st.textContent = css;
  document.head.appendChild(st);

  var checked = new WeakSet();
  function fonts() {
    if (!/^\/(music|explore-music[\w-]*)(\.html)?\/?$/.test(location.pathname)) return;
    var els = document.querySelectorAll(".framer-text, [style*='font-family']");
    for (var i = 0; i < els.length; i++) {
      if (checked.has(els[i]) || !els[i].textContent.trim()) continue;
      checked.add(els[i]); // measure each element once: Framer changes the page constantly
      if (!els[i].hasAttribute("data-jk-font") && parseFloat(getComputedStyle(els[i]).fontSize) >= 40)
        // Text drawn inside an SVG (Framer's fit-to-width text) sits in a fixed box: change the font only, not its size.
        els[i].setAttribute("data-jk-font", els[i].closest("svg") ? "f" : "d");
    }
  }

  function cards() {
    if (!/^\/music(\.html)?\/?$/.test(location.pathname)) return;
    var secs = document.querySelectorAll('[data-framer-name="Main"] > [data-framer-name="Main → Section"]');
    for (var i = 0; i < secs.length; i++) {
      var s = secs[i];
      if (!s.hasAttribute("data-jk-card")) {
        s.style.setProperty("--jk-accent", getComputedStyle(s).backgroundColor);
        s.style.setProperty("--jk-bg", BG[i % BG.length]);
        s.setAttribute("data-jk-card", i);
      }
      // The photo beside the heading: the first row's child that holds an image but no words.
      var row = s.firstElementChild;
      if (row) for (var k = 0; k < row.children.length; k++) {
        var c = row.children[k];
        if (c.querySelector("img") && !c.textContent.trim() && !c.hasAttribute("data-jk-pic")) c.setAttribute("data-jk-pic", "");
      }
      // Song row: Framer's drag carousel already repeats the songs three times, so sliding the strip
      // left by one set and starting over looks seamless.
      var track = s.querySelector('[data-code-component-plugin-id] div[draggable="false"]');
      if (track && !track.hasAttribute("data-jk-drift") && track.children.length >= 6 && track.children.length % 3 === 0) {
        var gap = parseFloat(getComputedStyle(track).columnGap) || 0;
        var step = (track.scrollWidth + gap) / 3;
        track.style.setProperty("--jk-step", -step + "px");
        track.setAttribute("data-jk-drift", "");
        var box = track.closest("[data-code-component-plugin-id]").parentElement;
        if (box) box.setAttribute("data-jk-songs", "");
      }
    }
  }

  var queued = false;
  function later() { if (!queued) { queued = true; requestAnimationFrame(function () { queued = false; fonts(); cards(); }); } }
  new MutationObserver(later).observe(document.documentElement, { childList: true, subtree: true });
  addEventListener("load", later);
  document.addEventListener("DOMContentLoaded", later);
})();
