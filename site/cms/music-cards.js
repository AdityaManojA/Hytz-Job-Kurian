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
    // Touch screens have no hover, so a song's Spotify/YouTube/Apple buttons stay shown there.
    "@media (hover:none){[data-jk-songs] div:has(>div>a[href]){opacity:1!important;pointer-events:auto!important}}" +
    "@keyframes jk-drift{to{translate:var(--jk-step) 0}}" +
    "[data-jk-drift]{animation:jk-drift 40s linear infinite}" +
    "[data-jk-drift]:hover,[data-jk-drift]:active{animation-play-state:paused}" +
    "@media (prefers-reduced-motion:reduce){[data-jk-drift]{animation:none}}" +
    // Explore Music song grid (class names differ per page, so go by Framer's layer names).
    // Phones/tablet: Framer put the filter and search below the grid, in a box fixed at 4800px.
    "[data-framer-name='Frame 632805']>div:has(input){order:0!important;overflow:visible!important}" +
    "div:has(>[class*=-container]>[data-framer-name='Music Libraries']){height:auto!important;grid-template-rows:none!important;grid-auto-rows:auto!important}" +
    "[data-framer-name='Music Libraries']{height:auto!important}" +
    // Load More sits under the last row instead of on top of it.
    "[data-framer-name='Music Libraries']>[class*=-container]:has(>button){position:relative!important;inset:auto!important;transform:none!important;grid-column:1/-1;justify-self:center}" +
    // Song platform buttons with no link do nothing: hide them.
    "[data-framer-name='Music Libraries'] a:not([href]){display:none!important}" +
    // Titles: up to two lines, then an ellipsis, instead of being cut mid-letter.
    "[data-framer-name='Music Libraries'] div:has(>[data-framer-name=Title]){flex:1 1 0!important;min-width:0!important;width:auto!important}" +
    "[data-framer-name='Music Libraries'] div:has(>[data-framer-name=Year]){flex:none!important;width:auto!important}" +
    "[data-framer-name='Music Libraries'] [data-framer-name=Title]{width:100%!important;white-space:normal!important}" +
    "[data-framer-name='Music Libraries'] [data-framer-name=Title] p{white-space:normal!important;display:-webkit-box!important;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden!important}" +
    // Phones: the platform buttons fit inside the card.
    "@media (max-width:809.98px){[data-framer-name='Music Libraries'] div:has(>a[href]){zoom:.78;max-width:100%}}";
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

  // Explore Music search: say so when nothing matches, instead of leaving a blank area.
  var gridBox = null; // Framer removes the grid itself when nothing matches, so remember the box around it
  function empty() {
    var list = document.querySelector("[data-framer-name='Music Libraries']"), inp = document.querySelector("input");
    if (list && list.parentElement) gridBox = list.parentElement.parentElement;
    if (!gridBox || !gridBox.isConnected || !inp) return;
    var box = gridBox, msg = box.querySelector("[data-jk-empty]");
    var none = inp.value.trim() && !(list && list.querySelector("[data-framer-name=Title]"));
    if (none && !msg) {
      msg = document.createElement("p");
      msg.setAttribute("data-jk-empty", ""); msg.setAttribute("role", "status");
      msg.style.cssText = "margin:24px 0;text-align:center;font:500 16px/1.4 'Space Grotesk',sans-serif;color:#666";
      msg.textContent = "No songs found. Try another name, or pick ALL above.";
      box.appendChild(msg);
    } else if (!none && msg) msg.remove();
  }
  document.addEventListener("input", function () { setTimeout(empty, 300); }, true);

  var queued = false;
  function later() { if (!queued) { queued = true; requestAnimationFrame(function () { queued = false; fonts(); cards(); empty(); }); } }
  new MutationObserver(later).observe(document.documentElement, { childList: true, subtree: true });
  addEventListener("load", later);
  document.addEventListener("DOMContentLoaded", later);
})();
