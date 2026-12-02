"""Mirror a published Framer site into a self-contained static folder.

Usage: python -I tools/mirror.py <out_dir>
Downloads every sitemap page plus every asset referenced from framerusercontent.com /
framerstatic.com (images, fonts, JS modules, CSS), recursively through JS imports,
and rewrites the references to local root-relative paths under /_ext/<host>/...
"""
import os
import re
import subprocess
import sys
import time
import urllib.parse
import urllib.request
from collections import deque

SITE = "https://www.jobkurian.com"
PAGES = ["/", "/music", "/journey", "/jk-live", "/connect", "/about", "/book-shows",
         "/explore-music-original", "/explore-music-screen", "/explore-music-live",
         "/explore-music", "/support-us", "/404"]
ASSET_HOSTS = ("framerusercontent.com", "app.framerstatic.com", "framerstatic.com",
               "fonts.gstatic.com")
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) site-backup"
TEXT_EXT = (".html", ".mjs", ".js", ".css", ".json", ".svg", ".txt", ".xml")

ABS_RE = re.compile(r"https://(?:[a-z0-9-]+\.)*(?:framerusercontent\.com|framerstatic\.com|fonts\.gstatic\.com)/[^\s\"'`()<>\\,]*")
# relative module imports inside .mjs files: from"./x.mjs" import("./x.mjs")
REL_RE = re.compile(r"""(?:from\s*|import\s*\(\s*|import\s*)["'](\.{1,2}/[^"']+?)["']""")

out = sys.argv[1]
os.makedirs(out, exist_ok=True)
seen = {}          # remote url (no query) -> local path
queue = deque()
failed = []


def fetch(url):
    # curl uses the OS certificate store (Python's bundled one is stale on this machine)
    err = ""
    for attempt in range(3):
        p = subprocess.run(["curl", "-sSL", "--fail", "--max-time", "90", "-A", UA,
                            "-w", "\n__CTYPE__%{content_type}", url], capture_output=True)
        if p.returncode == 0:
            body, _, ctype = p.stdout.rpartition(b"\n__CTYPE__")
            return body, ctype.decode("ascii", "replace")
        err = p.stderr.decode("utf-8", "replace").strip()
        time.sleep(1 + attempt)
    failed.append(f"{url}  ({err})")
    return None, ""


def local_for(url):
    p = urllib.parse.urlsplit(url)
    path = urllib.parse.unquote(p.path) or "/index"
    if path.endswith("/"):
        path += "index"
    return f"/_ext/{p.netloc}{path}"


def clean(url):
    # drop query/fragment; Framer image variants (?scale-down-to=...) map to the original
    return url.split("#")[0].split("?")[0].rstrip(".")


def enqueue(url):
    url = clean(url)
    host = urllib.parse.urlsplit(url).netloc
    if not host.endswith(ASSET_HOSTS):
        return None
    if url not in seen:
        seen[url] = local_for(url)
        queue.append(url)
    return seen[url]


def rewrite(text, base_url=None):
    def sub_abs(m):
        raw = m.group(0)
        loc = enqueue(raw)
        if loc is None:
            return raw
        q = ""
        return loc + q

    text = ABS_RE.sub(sub_abs, text)
    if base_url and base_url.endswith((".mjs", ".js")):
        for rel in REL_RE.findall(text):
            enqueue(urllib.parse.urljoin(base_url, rel))  # same relative layout locally
    return text


def save(local, data):
    dest = os.path.join(out, local.lstrip("/").replace("/", os.sep))
    if os.name == "nt":  # bypass the 260-char MAX_PATH limit
        dest = "\\\\?\\" + os.path.abspath(dest)
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    with open(dest, "wb") as f:
        f.write(data)


# 1. pages
for page in PAGES:
    data, _ = fetch(SITE + page)
    if data is None:
        continue
    html = rewrite(data.decode("utf-8", "replace"))
    html = html.replace(SITE + "/", "/").replace(SITE, "/")
    name = "index.html" if page == "/" else page.strip("/") + ".html"
    if page == "/404":
        name = "404.html"
    save("/" + name, html.encode("utf-8"))
    print("page", page)

# 2. assets (recursive)
count = 0
while queue:
    url = queue.popleft()
    data, ctype = fetch(url)
    if data is None:
        continue
    local = seen[url]
    is_text = local.lower().endswith(TEXT_EXT) or any(t in ctype for t in ("javascript", "css", "json", "svg", "text/"))
    if is_text:
        try:
            data = rewrite(data.decode("utf-8"), url).encode("utf-8")
        except UnicodeDecodeError:
            pass
    save(local, data)
    count += 1
    if count % 50 == 0:
        print("assets", count, "queued", len(queue))

print(f"done: {count} assets, {len(failed)} failed")
with open(os.path.join(out, "_mirror_failed.txt"), "w", encoding="utf-8") as f:
    f.write("\n".join(failed))
