// Localhost-only font pairing switcher for Book Shows & JK Live.
// Exits immediately on production hostnames (zero UI, zero external font requests).
// Add ?fonts=off on localhost to hide the bar and simulate production behavior.
(function () {
  if (!/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) return;
  if (/[?&]fonts=off\b/.test(location.search)) return;

  var KEY = "jk-font-preview";
  var PRESETS = {
    anton: {
      label: "Anton ★",
      desc: "Poster Punch — Anton + Space Grotesk (recommended default, self-hosted)",
      vars: {
        "--jk-font-display": "'Anton', sans-serif",
        "--jk-font-display-weight": "400",
        "--jk-font-display-track": "0.01em",
        "--jk-font-display-lh": "1.02",
        "--jk-font-display-size": "clamp(54px, 9.2vw, 130px)",
        "--jk-font-display-mobile": "48px",
        "--jk-font-body": "'Space Grotesk', 'Space Grotesk Placeholder', sans-serif",
        "--jk-font-body-weight": "400"
      },
      href: null
    },
    syne: {
      label: "Syne",
      desc: "Indie Editorial — Syne + DM Sans (OFL-1.1, Google Fonts preview)",
      vars: {
        "--jk-font-display": "'Syne', sans-serif",
        "--jk-font-display-weight": "800",
        "--jk-font-display-track": "-0.025em",
        "--jk-font-display-lh": "1.02",
        "--jk-font-display-size": "clamp(40px, 7.2vw, 108px)",
        "--jk-font-display-mobile": "32px",
        "--jk-font-body": "'DM Sans', sans-serif",
        "--jk-font-body-weight": "400"
      },
      href: "https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700&family=Syne:wght@700;800&display=swap"
    },
    oswald: {
      label: "Oswald",
      desc: "Stage Classic — Oswald + Manrope (OFL-1.1, Google Fonts preview)",
      vars: {
        "--jk-font-display": "'Oswald', sans-serif",
        "--jk-font-display-weight": "600",
        "--jk-font-display-track": "0.02em",
        "--jk-font-display-lh": "1.02",
        "--jk-font-display-size": "clamp(50px, 8.8vw, 124px)",
        "--jk-font-display-mobile": "44px",
        "--jk-font-body": "'Manrope', sans-serif",
        "--jk-font-body-weight": "400"
      },
      href: "https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600&family=Oswald:wght@600;700&display=swap"
    },
    original: {
      label: "Original",
      desc: "Original Framer — Space Grotesk (tight tracking)",
      vars: {
        "--jk-font-display": "'Space Grotesk', 'Space Grotesk Placeholder', sans-serif",
        "--jk-font-display-weight": "400",
        "--jk-font-display-track": "-0.04em",
        "--jk-font-display-lh": "0.94",
        "--jk-font-display-size": "clamp(46px, 8.2vw, 120px)",
        "--jk-font-display-mobile": "38px",
        "--jk-font-body": "'Space Grotesk', 'Space Grotesk Placeholder', sans-serif",
        "--jk-font-body-weight": "400"
      },
      href: null
    }
  };

  var ORDER = ["anton", "syne", "oswald", "original"];
  var loadedLinks = {};

  function readSaved() {
    try {
      var v = localStorage.getItem(KEY);
      return v && PRESETS[v] ? v : "anton";
    } catch (e) {
      return "anton";
    }
  }

  function save(name) {
    try { localStorage.setItem(KEY, name); } catch (e) {}
  }

  function ensureFontLink(name) {
    var href = PRESETS[name] && PRESETS[name].href;
    if (!href || loadedLinks[name]) return;
    loadedLinks[name] = true;
    var link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    link.setAttribute("data-jk-font-preview-link", name);
    document.head.appendChild(link);
  }

  function apply(name, bar) {
    var preset = PRESETS[name] || PRESETS.anton;
    ensureFontLink(name);
    var rootStyle = document.documentElement.style;
    Object.keys(preset.vars).forEach(function (k) {
      rootStyle.setProperty(k, preset.vars[k]);
    });
    document.documentElement.setAttribute("data-jk-font-preset", name);
    save(name);
    if (!bar) return;
    var btns = bar.querySelectorAll("button[data-preset]");
    for (var i = 0; i < btns.length; i++) {
      var active = btns[i].getAttribute("data-preset") === name;
      btns[i].setAttribute("aria-pressed", active ? "true" : "false");
    }
    var info = bar.querySelector("[data-jk-fp-desc]");
    if (info) info.textContent = preset.desc;
  }

  var css =
    "#jk-font-preview{" +
      "position:fixed;right:14px;bottom:14px;z-index:99999;" +
      "max-width:calc(100vw - 28px);box-sizing:border-box;" +
      "font-family:'Space Grotesk',system-ui,sans-serif;color:#dfd5c4;" +
      "background:rgba(20,20,19,.94);border:1px solid rgba(223,213,196,.28);" +
      "border-radius:14px;padding:8px 10px;" +
      "box-shadow:0 12px 32px rgba(0,0,0,.65);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)" +
    "}" +
    "#jk-font-preview .jk-fp-row{" +
      "display:flex;align-items:center;gap:6px;flex-wrap:wrap" +
    "}" +
    "#jk-font-preview .jk-fp-lbl{" +
      "font-size:11px;letter-spacing:.08em;text-transform:uppercase;opacity:.7;margin-right:2px;user-select:none" +
    "}" +
    "#jk-font-preview button{" +
      "appearance:none;cursor:pointer;font-family:inherit;font-size:12px;font-weight:500;" +
      "color:#dfd5c4;background:transparent;border:1px solid rgba(223,213,196,.25);" +
      "border-radius:999px;padding:4px 10px;line-height:1.2;transition:background .15s,color .15s,border-color .15s" +
    "}" +
    "#jk-font-preview button:hover{border-color:rgba(223,213,196,.7)}" +
    "#jk-font-preview button[aria-pressed='true']{" +
      "background:#dfd5c4;color:#111;border-color:#dfd5c4" +
    "}" +
    "#jk-font-preview button.jk-fp-toggle{" +
      "padding:4px 8px;font-size:11px;opacity:.8;margin-left:auto" +
    "}" +
    "#jk-font-preview .jk-fp-desc{" +
      "font-size:11px;opacity:.72;margin-top:6px;line-height:1.35" +
    "}" +
    "#jk-font-preview[data-collapsed='true'] .jk-fp-body{display:none}" +
    "#jk-font-preview[data-collapsed='true']{padding:6px 8px}";

  function mount() {
    if (document.getElementById("jk-font-preview")) return;
    var st = document.createElement("style");
    st.setAttribute("data-jk-font-preview-style", "");
    st.textContent = css;
    document.head.appendChild(st);

    var bar = document.createElement("div");
    bar.id = "jk-font-preview";
    bar.setAttribute("role", "group");
    bar.setAttribute("aria-label", "Localhost font pairing preview");

    var row = document.createElement("div");
    row.className = "jk-fp-row";

    var lbl = document.createElement("span");
    lbl.className = "jk-fp-lbl";
    lbl.textContent = "Font:";
    row.appendChild(lbl);

    var body = document.createElement("span");
    body.className = "jk-fp-row jk-fp-body";
    ORDER.forEach(function (name) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.setAttribute("data-preset", name);
      btn.setAttribute("aria-pressed", "false");
      btn.textContent = PRESETS[name].label;
      btn.title = PRESETS[name].desc;
      btn.addEventListener("click", function () { apply(name, bar); });
      body.appendChild(btn);
    });
    row.appendChild(body);

    var toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "jk-fp-toggle";
    toggle.setAttribute("aria-label", "Collapse font preview");
    toggle.textContent = "×";
    toggle.addEventListener("click", function () {
      var collapsed = bar.getAttribute("data-collapsed") === "true";
      bar.setAttribute("data-collapsed", collapsed ? "false" : "true");
      toggle.textContent = collapsed ? "×" : "Aa";
      toggle.setAttribute("aria-label", collapsed ? "Collapse font preview" : "Expand font preview");
    });
    row.appendChild(toggle);

    var desc = document.createElement("div");
    desc.className = "jk-fp-desc jk-fp-body";
    desc.setAttribute("data-jk-fp-desc", "");

    bar.appendChild(row);
    bar.appendChild(desc);
    document.body.appendChild(bar);

    apply(readSaved(), bar);
  }

  // Apply saved preset immediately before paint, then mount the UI when body is ready.
  apply(readSaved(), null);
  if (document.body) mount();
  else document.addEventListener("DOMContentLoaded", mount);
})();
