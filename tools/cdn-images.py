"""Serve the site's images from jsDelivr (free, from this public GitHub repo at a pinned commit)
instead of Firebase Hosting, whose free plan caps data per month. Fonts and code stay on Firebase.
Rewrites /_ext/framerusercontent.com/{images,assets}/... image links in pages, scripts and cms/*.js.
Safe to run again; pass a newer pushed commit to re-pin (needed after adding or changing images):
    python3 -I tools/cdn-images.py site <commit>
The commit must already be on GitHub and contain every linked file.
"""
import os
import re
import subprocess
import sys

site = sys.argv[1] if len(sys.argv) > 1 else "site"
pin = subprocess.check_output(["git", "rev-parse", sys.argv[2] if len(sys.argv) > 2 else "HEAD"], text=True).strip()
cdn = f"https://cdn.jsdelivr.net/gh/AdityaManojA/Hytz-Job-Kurian@{pin}/site"
tracked = set(subprocess.check_output(
    ["git", "ls-tree", "-r", "--name-only", pin, "--", "site/_ext/framerusercontent.com/"], text=True).split())
LIMIT = 20 * 1024 * 1024  # jsDelivr refuses GitHub files over 20 MB

link = re.compile(
    r"(?<![\w./:-])(?:https://cdn\.jsdelivr\.net/gh/AdityaManojA/Hytz-Job-Kurian@[0-9a-f]+/site)?"
    r"(/_ext/framerusercontent\.com/(?:images/[^\s\"'`()<>\\,?#]*"
    r"|assets/[^\s\"'`()<>\\,?#]+\.(?:webp|jpe?g|png|gif|avif|svg)))")
kept = set()


def swap(m):
    path = m.group(1)
    if path.endswith("/"):  # bare folder prefix used by cms/skeleton.js
        return cdn + path
    rel = "site" + path
    if rel in tracked and os.path.getsize(os.path.join(site, path[1:])) < LIMIT:
        return cdn + path
    kept.add(path)
    return path


changed = 0
for d, _, fs in os.walk(site):
    for f in fs:
        p = os.path.join(d, f)
        if not (f.endswith((".html", ".mjs")) or (os.path.basename(d) == "cms" and f.endswith(".js"))):
            continue
        with open(p, encoding="utf-8", newline="") as fh:
            s = fh.read()
        t = link.sub(swap, s)
        if t != s:
            with open(p, "w", encoding="utf-8", newline="") as fh:
                fh.write(t)
            changed += 1
print(f"pinned {pin[:8]}, {changed} files changed; kept on Firebase: {sorted(kept) or 'none'}")
