"""Check that every /_ext/... reference in the mirrored site exists on disk."""
import os
import re
import sys

root = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else "site")
LP = "\\\\?\\" if os.name == "nt" else ""
refs, missing = set(), []
for d, _, fs in os.walk(LP + root):
    for f in fs:
        if f.endswith((".html", ".mjs", ".css", ".json")):
            with open(os.path.join(d, f), encoding="utf-8", errors="replace") as fh:
                refs |= set(re.findall(r"/_ext/[^\s\"'`()<>\\,?#]+", fh.read()))
for r in refs:
    if not os.path.exists(LP + root + r.replace("/", os.sep)):
        missing.append(r)
print(len(refs), "refs,", len(missing), "missing")
print("\n".join(sorted(missing)[:30]))
