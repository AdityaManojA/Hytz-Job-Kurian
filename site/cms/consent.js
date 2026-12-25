// Cookie consent: Google Analytics loads only after the visitor taps Allow.
// The page ships the gtag script as type="text/plain" data-consent="analytics"; this file turns it on.
(function () {
  var KEY = "jk-consent";
  // shortcut: the choice is kept until the visitor changes it on /privacy; re-ask yearly if a lawyer wants that.
  function get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function set(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }

  function loadAnalytics() {
    var tags = document.querySelectorAll('script[type="text/plain"][data-consent="analytics"]');
    for (var i = 0; i < tags.length; i++) {
      var s = document.createElement("script");
      s.async = true;
      s.src = tags[i].getAttribute("data-src");
      tags[i].parentNode.replaceChild(s, tags[i]);
    }
    if (window.gtag) window.gtag("consent", "update", { analytics_storage: "granted" });
  }
  function clearAnalyticsCookies() {
    document.cookie.split(";").forEach(function (c) {
      var name = c.split("=")[0].trim();
      if (!/^_ga/.test(name)) return;
      ["", "; domain=.jobkurian.com", "; domain=" + location.hostname].forEach(function (d) {
        document.cookie = name + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/" + d;
      });
    });
  }

  var css =
    "#jk-consent{position:fixed;left:16px;right:16px;bottom:16px;z-index:2147483000;max-width:560px;margin:0 auto;" +
    "background:#111;color:#ddd1be;border:1px solid rgba(221,209,190,.25);border-radius:20px;padding:18px 20px;" +
    "box-shadow:0 10px 40px rgba(0,0,0,.45);font:400 15px/1.5 'Space Grotesk',system-ui,sans-serif}" +
    "#jk-consent p{margin:0 0 14px}#jk-consent a{color:#ddd1be;text-decoration:underline}" +
    "#jk-consent .jk-row{display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap}" +
    "#jk-consent button{font:600 15px/1 'Space Grotesk',system-ui,sans-serif;padding:12px 20px;border-radius:999px;cursor:pointer;" +
    "border:1px solid #ddd1be;background:none;color:#ddd1be;min-height:44px}" +
    "#jk-consent button[data-v=yes]{background:#ddd1be;color:#111}" +
    "#jk-consent button:focus-visible,#jk-consent a:focus-visible{outline:2px solid #fff;outline-offset:3px}" +
    "#jk-privacy-link{display:block;text-align:center;padding:0 0 22px;background:#222;color:#b5ad9f;" +
    "font:400 13px/1.4 'Space Grotesk',system-ui,sans-serif;text-decoration:underline}";

  function banner() {
    if (document.getElementById("jk-consent")) return;
    var b = document.createElement("div");
    b.id = "jk-consent";
    b.setAttribute("role", "region");
    b.setAttribute("aria-label", "Cookie choice");
    b.innerHTML =
      "<p>Can we use Google Analytics cookies to see how people use this site? Nothing is tracked unless you allow it. " +
      '<a href="/privacy">Privacy policy</a></p>' +
      '<div class="jk-row"><button type="button" data-v="no">No thanks</button><button type="button" data-v="yes">Allow</button></div>';
    b.addEventListener("click", function (e) {
      var v = e.target.getAttribute && e.target.getAttribute("data-v");
      if (!v) return;
      set(v);
      b.remove();
      if (v === "yes") loadAnalytics(); else clearAnalyticsCookies();
    });
    document.body.appendChild(b);
  }

  function start() {
    var st = document.createElement("style");
    st.textContent = css;
    document.head.appendChild(st);
    var v = get();
    if (v === "yes") loadAnalytics();
    else if (v !== "no") banner();
    // "Cookie settings" on /privacy opens the choice again.
    document.addEventListener("click", function (e) {
      if (e.target.closest && e.target.closest("[data-jk-consent-open]")) { e.preventDefault(); banner(); }
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
