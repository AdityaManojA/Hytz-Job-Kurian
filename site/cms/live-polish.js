// Scoped theme, layout, scroll, and typography polish for Book Shows, JK Live, and homepage band CTA.
// Uses CSS rules and data-jk-page scoping so it survives Framer React re-renders without modifying
// DOM structure, image filenames, or visible text strings that cms.js matches against.
(function () {
  var page = location.pathname.replace(/^\/|\.html$|\/$/g, "") || "home";
  if (!document.documentElement.hasAttribute("data-jk-page")) {
    document.documentElement.setAttribute("data-jk-page", page);
  }

  var BS = 'html[data-jk-page="book-shows"]';
  var JK = 'html[data-jk-page="jk-live"]';
  var HM = 'html[data-jk-page="home"]';
  var CARDS = BS + ' .framer-KX5pW .framer-1h4gabl';
  var CARD_MEDIA_WRAPS =
    CARDS + ' > * > .framer-1le6nne,' +
    CARDS + ' > * > [data-framer-name="Group 632805"]';

  var css =
    // Ensure Anton is available even if load order differs from extras.js.
    "@font-face{font-family:'Anton';font-weight:400;font-display:swap;src:url(/_ext/fonts.gstatic.com/jk/anton-latin.woff2) format('woff2')}" +

    // Default theme typography tokens (Anton + Space Grotesk).
    ":root{" +
      "--jk-font-display:'Anton',sans-serif;" +
      "--jk-font-display-weight:400;" +
      "--jk-font-display-track:0.01em;" +
      "--jk-font-display-lh:1.02;" +
      "--jk-font-display-size:clamp(54px,9.2vw,130px);" +
      "--jk-font-display-mobile:48px;" +
      "--jk-font-body:'Space Grotesk','Space Grotesk Placeholder',sans-serif;" +
      "--jk-font-body-weight:400;" +
    "}" +

    // Scroll & overflow hygiene: dark rubber-band overscroll, no horizontal scrollbar, clip keeps sticky nav working.
    BS + "," + BS + " body," + JK + "," + JK + " body{" +
      "background-color:#000!important;max-width:100%!important;overflow-x:clip!important;scroll-behavior:smooth" +
    "}" +
    HM + "," + HM + " body{background-color:#000;overflow-x:clip;scroll-behavior:smooth}" +
    "@media (prefers-reduced-motion:reduce){" +
      BS + "," + JK + "," + HM + "{scroll-behavior:auto!important}" +
    "}" +

    // Override Framer's fixed SSR root widths (1578 / 1423 / 810 / 390px) so narrower viewports never overflow.
    BS + " .framer-KX5pW.framer-sal8gg," +
    JK + " .framer-h6P80.framer-1256zrm{" +
      "width:100%!important;max-width:100%!important;overflow-x:clip!important" +
    "}" +

    // Switch sticky footer wrappers to normal flow so short viewports never trap the footer during scroll.
    BS + " .framer-KX5pW .framer-mzy7hd-container," +
    JK + " .framer-h6P80 .framer-obb8on-container{" +
      "position:relative!important;top:auto!important;bottom:auto!important" +
    "}" +

    // Homepage & JK Live band CTA affordance.
    '[data-framer-name="band"] [data-framer-name^="Link"]{cursor:pointer}' +

    // Cohesive display & body typography on Book Shows and JK Live.
    BS + " nav a," + JK + " nav a," +
    BS + " footer p," + BS + " footer a," + JK + " footer p," + JK + " footer a," +
    BS + " [data-jk-btn]," + BS + " [data-jk-btn] p," +
    JK + " [data-jk-btn]," + JK + " [data-jk-btn] p{" +
      "font-family:var(--jk-font-body)!important" +
    "}" +
    BS + ' svg[data-framer-name="Explore Music"] foreignObject *,' +
    JK + ' svg[data-framer-name="Explore Music"] foreignObject *{' +
      "font-family:var(--jk-font-display)!important;" +
      "font-weight:var(--jk-font-display-weight)!important;" +
      "letter-spacing:var(--jk-font-display-track)!important" +
    "}" +

    // --- Book Shows: heading & section spacing ---
    BS + " .framer-KX5pW .framer-l379ca{" +
      "padding:clamp(28px,5vw,56px) 16px 0!important;box-sizing:border-box!important;width:100%!important" +
    "}" +
    BS + " .framer-KX5pW .framer-1i8jidw{" +
      "padding-bottom:clamp(16px,2.5vw,28px)!important;align-items:center!important" +
    "}" +
    BS + " .framer-KX5pW div.framer-yjq33l{" +
      "width:100%!important;max-width:1020px!important;margin:0 auto!important;padding:0 16px!important;box-sizing:border-box!important" +
    "}" +
    BS + " .framer-KX5pW div.framer-yjq33l p{" +
      "font-family:var(--jk-font-display)!important;" +
      "font-weight:var(--jk-font-display-weight)!important;" +
      "font-size:var(--jk-font-display-size)!important;" +
      "letter-spacing:var(--jk-font-display-track)!important;" +
      "line-height:var(--jk-font-display-lh)!important;" +
      "text-align:center!important;text-transform:uppercase" +
    "}" +
    BS + " .framer-KX5pW svg.framer-yjq33l{" +
      "width:min(calc(100vw - 32px),340px)!important;max-width:100%!important;height:auto!important;margin:0 auto!important;display:block!important;overflow:visible!important" +
    "}" +
    BS + " .framer-KX5pW svg.framer-yjq33l foreignObject{" +
      "overflow:visible!important;transform:none!important" +
    "}" +
    BS + " .framer-KX5pW svg.framer-yjq33l foreignObject p{" +
      "font-family:var(--jk-font-display)!important;" +
      "font-weight:var(--jk-font-display-weight)!important;" +
      "font-size:var(--jk-font-display-mobile)!important;" +
      "letter-spacing:var(--jk-font-display-track)!important;" +
      "line-height:1.06!important;text-align:center!important;text-transform:uppercase" +
    "}" +

    // --- Book Shows: framed dark poster gallery grid ---
    BS + " .framer-KX5pW .framer-1eoo5ua{" +
      "width:100%!important;max-width:1280px!important;margin:0 auto!important;" +
      "padding:clamp(24px,4vw,56px) clamp(16px,4vw,48px) clamp(64px,8vw,112px)!important;" +
      "box-sizing:border-box!important;align-items:stretch!important;overflow:visible!important" +
    "}" +
    CARDS + "{" +
      "display:grid!important;" +
      "grid-template-columns:repeat(3,minmax(0,1fr))!important;" +
      "gap:clamp(20px,2.6vw,32px)!important;" +
      "width:100%!important;max-width:100%!important;" +
      "align-items:stretch!important;justify-items:stretch!important;" +
      "padding:0!important;overflow:visible!important" +
    "}" +
    "@media (max-width:1023.98px){" +
      CARDS + "{grid-template-columns:repeat(2,minmax(0,1fr))!important}" +
    "}" +
    "@media (max-width:639.98px){" +
      CARDS + "{grid-template-columns:minmax(0,1fr)!important;max-width:420px!important;margin:0 auto!important;gap:22px!important}" +
    "}" +
    CARDS + " > :not([data-jk-hidden]){" +
      "width:100%!important;max-width:none!important;height:auto!important;min-height:0!important;" +
      "display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:space-between!important;" +
      "gap:18px!important;padding:16px 16px 22px!important;box-sizing:border-box!important;" +
      "background:#141413!important;border:1px solid rgba(223,213,196,.14)!important;border-radius:16px!important;" +
      "box-shadow:0 18px 40px -24px rgba(0,0,0,.85)!important;" +
      "position:relative!important;top:auto!important;right:auto!important;bottom:auto!important;left:auto!important;" +
      "overflow:hidden!important;" +
      "transition:transform .3s ease,border-color .3s ease,box-shadow .3s ease!important" +
    "}" +
    "@media (hover:hover) and (prefers-reduced-motion:no-preference){" +
      CARDS + " > *:hover{" +
        "transform:translateY(-4px);" +
        "border-color:rgba(223,213,196,.42)!important;" +
        "box-shadow:0 24px 48px -20px rgba(0,0,0,.95),0 0 0 1px rgba(223,213,196,.12)!important" +
      "}" +
    "}" +
    "@media (prefers-reduced-motion:reduce){" +
      CARDS + " > *{transition:none!important}" +
    "}" +

    // Uniform 4:5 dark-matted poster frame so both 4:5 and A4 posters align with zero cropped text or QR codes.
    CARD_MEDIA_WRAPS + "{" +
      "position:relative!important;flex:none!important;width:100%!important;height:auto!important;" +
      "aspect-ratio:4/5!important;border-radius:10px!important;overflow:hidden!important;" +
      "background:#0a0a09!important;margin:0!important" +
    "}" +
    // Reset Framer mobile negative offsets (top:-10px, right:-15px) on nested image 38 wrappers.
    CARDS + ' [data-framer-name="Group 632805"] [data-framer-name="image 38"]{' +
      "position:absolute!important;top:0!important;right:0!important;bottom:0!important;left:0!important;" +
      "width:100%!important;height:100%!important;margin:0!important" +
    "}" +
    CARDS + ' [data-framer-name="image 38"] img{' +
      "object-fit:contain!important;object-position:50% 50%!important;" +
      "width:100%!important;height:100%!important;padding:4px!important;box-sizing:border-box!important" +
    "}" +

    // The "Coming Soon" variant is also used for BUY TICKETS set in /admin, so only cards without a link are muted.
    CARDS + ' > :not([data-jk-href]):not(a) [data-framer-name="Coming Soon"]{' +
      "opacity:.55!important;--border-style:dashed!important;cursor:default!important" +
    "}" +
    CARDS + ' > :not([data-jk-href]):not(a) [data-framer-name="Coming Soon"]::before{display:none!important}' +
    CARDS + ' > :not([data-jk-href]):not(a) [data-framer-name="Coming Soon"]:hover,' +
    CARDS + ' > :not([data-jk-href]):not(a) [data-framer-name="Coming Soon"]:hover *{' +
      "color:rgb(223,213,196)!important;--framer-text-color:rgb(223,213,196)!important" +
    "}" +
    CARDS + " > [data-jk-href] [data-jk-btn]{opacity:1!important}" +
    // Framer fixes the button at 380px, wider than a grid card.
    CARDS + ' > * > [data-framer-name="Container"],' +
    CARDS + ' > * > [data-framer-name="Container"] > [class*="-container"],' +
    CARDS + " > * [data-jk-btn]{width:100%!important;max-width:100%!important;min-width:0!important;box-sizing:border-box!important}" +
    CARDS + " [data-framer-name=\"GET TICKETS\"] p{" +
      "font-family:var(--jk-font-body)!important;font-weight:500!important;letter-spacing:.08em!important" +
    "}" +
    // Keep pill containers properly centered inside card footer area.
    CARDS + " > * > [class*=\"-container\"]{" +
      "margin-top:auto!important;flex:none!important;align-self:center!important" +
    "}" +

    // --- JK Live: theme background, Meet the team readability, flexible Upcoming Shows height ---
    JK + ' [data-framer-name="JK Live"],' +
    JK + ' [data-framer-name="JK Live inner mobile"]{' +
      "background-color:#2e2d29!important" +
    "}" +
    JK + ' .framer-HwULW .framer-abzleu{' +
      "gap:clamp(48px,6vw,84px)!important;padding:clamp(56px,7vw,96px) clamp(16px,4vw,48px)!important;box-sizing:border-box!important" +
    "}" +
    JK + " .framer-HwULW .framer-1xcgsr4{" +
      "width:100%!important;max-width:860px!important;padding:0 16px!important;box-sizing:border-box!important" +
    "}" +
    JK + " .framer-HwULW .framer-1xcgsr4 p{" +
      "font-family:var(--jk-font-display)!important;" +
      "font-weight:var(--jk-font-display-weight)!important;" +
      "letter-spacing:var(--jk-font-display-track)!important;" +
      "font-size:clamp(38px,5.2vw,64px)!important;line-height:1.05!important;text-align:center!important" +
    "}" +
    JK + " .framer-HwULW .framer-1krfu6j{" +
      "width:100%!important;max-width:72ch!important;margin:0 auto!important;padding:0 16px!important;box-sizing:border-box!important" +
    "}" +
    JK + " .framer-HwULW .framer-1krfu6j p{" +
      "font-family:var(--jk-font-body)!important;" +
      "--framer-text-alignment:center!important;text-align:center!important;" +
      "line-height:1.65!important;font-size:clamp(16px,1.5vw,18px)!important" +
    "}" +
    "@media (max-width:639.98px){" +
      JK + " .framer-HwULW .framer-1krfu6j p{--framer-text-alignment:left!important;text-align:left!important}" +
    "}" +
    // Replace rigid height: 100vh with fluid vertical breathing room.
    JK + " .framer-h6P80 .framer-o6e7w6{" +
      "height:auto!important;min-height:60vh!important;" +
      "padding:clamp(72px,10vw,120px) 24px!important;box-sizing:border-box!important" +
    "}" +
    JK + " .framer-h6P80 div.framer-1xbrwwx{" +
      "width:100%!important;max-width:1020px!important;margin:0 auto!important;padding:0 16px!important;box-sizing:border-box!important" +
    "}" +
    JK + " .framer-h6P80 div.framer-1xbrwwx p{" +
      "font-family:var(--jk-font-display)!important;" +
      "font-weight:var(--jk-font-display-weight)!important;" +
      "font-size:var(--jk-font-display-size)!important;" +
      "letter-spacing:var(--jk-font-display-track)!important;" +
      "line-height:var(--jk-font-display-lh)!important;" +
      "text-align:center!important;text-transform:uppercase" +
    "}" +
    JK + " .framer-h6P80 svg.framer-1xbrwwx{" +
      "width:min(calc(100vw - 32px),340px)!important;max-width:100%!important;height:auto!important;margin:0 auto!important;display:block!important;overflow:visible!important" +
    "}" +
    JK + " .framer-h6P80 svg.framer-1xbrwwx foreignObject{" +
      "overflow:visible!important;transform:none!important" +
    "}" +
    JK + " .framer-h6P80 svg.framer-1xbrwwx foreignObject p{" +
      "font-family:var(--jk-font-display)!important;" +
      "font-weight:var(--jk-font-display-weight)!important;" +
      "font-size:var(--jk-font-display-mobile)!important;" +
      "letter-spacing:var(--jk-font-display-track)!important;" +
      "line-height:1.06!important;text-align:center!important;text-transform:uppercase" +
    "}";

  var st = document.createElement("style");
  st.setAttribute("data-jk-live-polish", "");
  st.textContent = css;
  document.head.appendChild(st);
})();
