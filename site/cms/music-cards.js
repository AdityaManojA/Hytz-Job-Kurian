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
    "[data-jk-card] [style*='color: rgb(102, 102, 102)']{color:rgba(223,213,196,.62)!important}" +
    // Explore Music card titles/years: Framer's #666 on the beige card is 3.8:1; #4d4d4d passes AA (5.6:1).
    "[data-framer-name='Music Libraries'] [data-framer-name=Title] p,[data-framer-name='Music Libraries'] [data-framer-name=Year] p{--framer-text-color:#4d4d4d!important}" +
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
    "@media (max-width:809.98px){[data-framer-name='Music Libraries'] div:has(>a[href]){zoom:.78;max-width:100%}}" +
    // Added songs: their platform panel shows on hover, or on tap/keyboard focus (the card is focusable), like Framer's own.
    "[data-jk-new] .framer-12u9cus{opacity:0;pointer-events:none;transition:opacity .2s}" +
    "[data-jk-new] [data-highlight]:hover .framer-12u9cus,[data-jk-new] [data-highlight]:focus-within .framer-12u9cus{opacity:1;pointer-events:auto}";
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

  // Before Framer starts, the page holds one grid per screen size; use the one on screen, so ours is there at first paint.
  function shownList() {
    var all = document.querySelectorAll("[data-framer-name='Music Libraries']");
    for (var i = 0; i < all.length; i++) if (all[i].offsetParent) return all[i];
    return all[0] || null;
  }

  // Explore Music search: say so when nothing matches, instead of leaving a blank area.
  var gridBox = null; // Framer removes the grid itself when nothing matches, so remember the box around it
  function empty() {
    var list = shownList(), inp = document.querySelector("input");
    if (list && list.parentElement) gridBox = list.parentElement.parentElement;
    if (!gridBox || !gridBox.isConnected || !inp) return;
    var box = gridBox, msg = box.querySelector("[data-jk-empty]");
    var none = inp.value.trim() && !(list && list.querySelector("[data-framer-name=Title]")) && !document.querySelector("[data-jk-new]");
    if (none && !msg) {
      msg = document.createElement("p");
      msg.setAttribute("data-jk-empty", ""); msg.setAttribute("role", "status");
      msg.style.cssText = "margin:24px 0;text-align:center;font:500 16px/1.4 'Space Grotesk',sans-serif;color:#666";
      msg.textContent = "No songs found. Try another name, or pick ALL above.";
      box.appendChild(msg);
    } else if (!none && msg) msg.remove();
  }
  document.addEventListener("input", function () { setTimeout(function () { newSongs(); empty(); }, 300); }, true);

  // Explore Music (ALL): songs added after the Framer export. Framer's song data is a binary file, so each
  // one is a copy of the first card with its own cover, title, year and links, kept first in the list.
  // shortcut: hand-listed here; when songs come often, move them into the editor (cms/overrides).
  var NEW_SONGS = [{ title: "Limitless", year: "2026", img: "/media/limitless.jpg",
    apple: "https://share.google/AuQVfYQw0tlBuMznU", spotify: "https://open.spotify.com/track/3x6qiEAPmBgsEotmAxzrQ9",
    youtube: "https://www.youtube.com/watch?v=HVxCuz4Stno" }];
  // The hover panel with the three platform buttons, as Framer draws it on a real card.
  var PANEL = "<div class=\"framer-12u9cus\" style=\"background-color: rgba(255, 255, 255, 0.65); box-shadow: rgba(0, 0, 0, 0.05) 0px 10px 20px 0px;\"><div class=\"framer-1bn7lwb\" style=\"background-color: rgb(255, 255, 255); border-radius: 45px;\"><a class=\"framer-i9nbej framer-id0eb7\" href=\"{apple}\" aria-label=\"Apple Music\"><div data-framer-component-type=\"SVG\" class=\"framer-pv8ha8\" aria-hidden=\"true\" style=\"image-rendering: pixelated; flex-shrink: 0; background-size: 100% 100%; background-image: url(&quot;data:image/svg+xml,&lt;svg xmlns=%22http://www.w3.org/2000/svg%22 xmlns:xlink=%22http://www.w3.org/1999/xlink%22 viewBox=%220 0 27 35%22 overflow=%22visible%22&gt;&lt;path d=%22M 11.572 20.485 L 11.572 0 L 27 0 L 27 5.834 L 15.429 5.834 L 15.429 27.223 C 15.428 30.743 13.082 33.824 9.71 34.735 C 6.337 35.645 2.779 34.158 1.033 31.11 C -0.712 28.061 -0.209 24.21 2.26 21.721 C 4.729 19.232 8.548 18.725 11.572 20.485 Z%22 fill=%22rgb(0,0,0)%22 opacity=%220.75%22&gt;&lt;/path&gt;&lt;/svg&gt;&quot;); opacity: 0.75;\"></div></a><a class=\"framer-14wq6u1 framer-id0eb7\" href=\"{spotify}\" aria-label=\"Spotify\"><div data-framer-component-type=\"SVG\" class=\"framer-14prhd8\" aria-hidden=\"true\" style=\"image-rendering: pixelated; flex-shrink: 0; background-size: 100% 100%; background-image: url(&quot;data:image/svg+xml,&lt;svg xmlns=%22http://www.w3.org/2000/svg%22 xmlns:xlink=%22http://www.w3.org/1999/xlink%22 viewBox=%220 0 40 40%22 overflow=%22visible%22&gt;&lt;path d=%22M 20 0 C 9 0 0 9 0 20 C 0 31 9 40 20 40 C 31 40 40 31 40 20 C 40 9 31.1 0 20 0 Z M 27.5 29.3 C 22.8 26.4 16.9 25.8 9.9 27.4 C 9.2 27.6 8.6 27.1 8.4 26.5 C 8.2 25.8 8.7 25.2 9.3 25 C 16.9 23.3 23.5 24 28.7 27.2 C 29.4 27.5 29.5 28.3 29.2 28.9 C 28.8 29.5 28.1 29.7 27.5 29.3 Z M 29.5 23.9 C 24.1 20.6 15.9 19.6 9.6 21.6 C 8.8 21.8 7.9 21.4 7.7 20.6 C 7.5 19.8 7.9 18.9 8.7 18.7 C 16 16.5 25 17.6 31.2 21.4 C 31.8 21.7 32.1 22.7 31.6 23.4 C 31.1 24.1 30.2 24.4 29.5 23.9 Z M 8.598 15.5 C 7.598 15.8 6.598 15.2 6.298 14.3 C 5.998 13.3 6.598 12.3 7.498 12 C 14.598 9.9 26.298 10.3 33.698 14.7 C 34.598 15.2 34.898 16.4 34.398 17.3 C 33.898 18 32.698 18.3 31.798 17.8 C 25.398 14 14.698 13.6 8.598 15.5 Z%22 fill=%22rgb(0,0,0)%22 opacity=%220.75%22&gt;&lt;/path&gt;&lt;/svg&gt;&quot;); opacity: 0.75;\"></div></a><a class=\"framer-3ce7f8 framer-id0eb7\" href=\"{youtube}\" aria-label=\"YouTube\"><div data-framer-component-type=\"SVG\" class=\"framer-it9bc0\" aria-hidden=\"true\" style=\"image-rendering: pixelated; flex-shrink: 0; background-size: 100% 100%; background-image: url(&quot;data:image/svg+xml,&lt;svg xmlns=%22http://www.w3.org/2000/svg%22 xmlns:xlink=%22http://www.w3.org/1999/xlink%22 viewBox=%220 0 47.667 39%22 overflow=%22visible%22&gt;&lt;path d=%22M 36.833 0 C 42.816 0 47.667 4.85 47.667 10.833 L 47.667 28.167 C 47.667 34.15 42.816 39 36.833 39 L 10.833 39 C 4.85 39 0 34.15 0 28.167 L 0 10.833 C 0 4.85 4.85 0 10.833 0 Z M 17.333 13 L 17.333 26 C 17.334 26.78 17.754 27.5 18.433 27.884 C 19.112 28.268 19.945 28.258 20.614 27.857 L 31.447 21.357 C 32.099 20.965 32.497 20.26 32.497 19.5 C 32.497 18.74 32.099 18.035 31.447 17.643 L 20.614 11.143 C 19.945 10.742 19.112 10.732 18.433 11.116 C 17.754 11.5 17.334 12.22 17.333 13 Z%22 fill=%22rgb(0,0,0)%22 opacity=%220.75%22&gt;&lt;/path&gt;&lt;/svg&gt;&quot;); opacity: 0.75;\"></div></a></div></div>";
  var made = [], cardWidth = 0; // built cards, kept so they can come back after Framer drops them
  function newSongs() {
    if (!/^\/explore-music(\.html)?\/?$/.test(location.pathname)) return;
    var list = shownList();
    var q = ((document.querySelector("input") || {}).value || "").trim().toLowerCase();
    // Framer removes the whole grid when none of its own songs match: hold ours in a box of the same size.
    var holder = document.querySelector("[data-jk-holder]");
    if (list && holder) holder.remove();
    var host = list;
    if (!list) {
      if (!gridBox || !gridBox.isConnected || !made.length) return;
      if (!holder) {
        holder = document.createElement("div");
        holder.setAttribute("data-jk-holder", "");
        holder.style.cssText = "display:grid;grid-template-columns:repeat(auto-fill," + (cardWidth || 280) + "px);gap:20px;justify-content:center";
        gridBox.prepend(holder);
      }
      host = holder;
    }
    for (var i = NEW_SONGS.length - 1; i >= 0; i--) {
      var s = NEW_SONGS[i], mine = made[i];
      if (q && s.title.toLowerCase().indexOf(q) < 0) { if (mine) mine.remove(); continue; }
      if (!mine) {
        var src = list && list.querySelector(":scope > div:not([data-jk-new])");
        if (!src || !src.querySelector("[data-framer-name=Title]")) return;
        cardWidth = src.getBoundingClientRect().width;
        mine = made[i] = build(src, s, i);
      }
      if (mine.parentElement !== host || (i === 0 && host.firstElementChild !== mine)) host.prepend(mine);
    }
    if (holder && !holder.children.length) holder.remove();
  }
  function build(src, s, i) {
    var c = src.cloneNode(true);
    c.removeAttribute("id");
    var ids = c.querySelectorAll("[id]");
    for (var k = 0; k < ids.length; k++) ids[k].removeAttribute("id");
    c.setAttribute("data-jk-new", i);
    var img = c.querySelector("img");
    if (img) { img.removeAttribute("srcset"); img.removeAttribute("sizes"); img.src = s.img; img.alt = s.title + " cover"; img.style.objectPosition = "50% 50%"; }
    c.querySelector("[data-framer-name=Title] p").textContent = s.title;
    var y = c.querySelector("[data-framer-name=Year] p");
    if (y) y.textContent = s.year;
    var card = c.querySelector("[data-highlight]");
    if (card) {
      card.classList.remove("hover");
      var old = card.querySelector(".framer-12u9cus");
      if (old) old.remove();
      card.insertAdjacentHTML("beforeend", PANEL.replace("{apple}", s.apple).replace("{spotify}", s.spotify).replace("{youtube}", s.youtube));
      var as = card.querySelectorAll("a");
      for (var a = 0; a < as.length; a++) { as[a].target = "_blank"; as[a].rel = "noopener"; }
    }
    return c;
  }

  // Covers lazy-load (the card component was patched for that), except the first row, which is on screen at load.
  function firstRow() {
    var list = shownList();
    if (!list) return;
    var imgs = list.querySelectorAll("img");
    for (var i = 0; i < imgs.length && i < 4; i++) if (imgs[i].loading !== "eager") imgs[i].loading = "eager";
  }

  var queued = false;
  // The server-drawn grids list all ~140 songs until Framer starts up and cuts them to 12; hide the rest
  // until then so their covers don't download for nothing.
  var pre = null;
  if (/^\/explore-music[\w-]*(\.html)?\/?$/.test(location.pathname)) {
    pre = document.createElement("style");
    pre.textContent = "[data-framer-name='Music Libraries']>:nth-child(n+13){display:none!important}";
    document.head.appendChild(pre);
    addEventListener("load", function () { setTimeout(unhide, 5000); }); // Framer never started: show them all
  }
  function unhide() { if (pre) { pre.remove(); pre = null; } }
  function started() {
    var l = pre && document.querySelector("[data-framer-name='Music Libraries']");
    if (l && l.children.length < 100) unhide();
  }

  function later() { if (!queued) { queued = true; requestAnimationFrame(function () { queued = false; started(); fonts(); cards(); newSongs(); firstRow(); empty(); }); } }
  new MutationObserver(later).observe(document.documentElement, { childList: true, subtree: true });
  addEventListener("load", later);
  document.addEventListener("DOMContentLoaded", later);
})();
