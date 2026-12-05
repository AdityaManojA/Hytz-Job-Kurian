"""Add a content fingerprint to the /cms/*.js script tags in every page, so browsers fetch a
script again as soon as it changes. Run after editing anything in site/cms/:
    python -I tools/stamp-cms.py site
"""
import glob
import hashlib
import os
import re
import sys

site = sys.argv[1] if len(sys.argv) > 1 else "site"
stamps = {}
for path in glob.glob(os.path.join(site, "cms", "*.js")) + glob.glob(os.path.join(site, "cms", "*.css")):
    with open(path, "rb") as f:
        stamps[os.path.basename(path)] = hashlib.sha1(f.read()).hexdigest()[:10]

ref = re.compile(r'(/cms/([A-Za-z0-9_-]+\.(?:js|css)))(\?v=[0-9a-f]+)?"')
for page in glob.glob(os.path.join(site, "*.html")):
    with open(page, encoding="utf-8") as f:
        s = f.read()
    t = ref.sub(lambda m: f'{m.group(1)}?v={stamps[m.group(2)]}"' if m.group(2) in stamps else m.group(0), s)
    if t != s:
        with open(page, "w", encoding="utf-8", newline="") as f:
            f.write(t)
        print("stamped", os.path.basename(page))
