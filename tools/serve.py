"""Preview the mirrored site locally: python -I tools/serve.py site 8080
Serves /music as music.html, like Netlify/Vercel/Cloudflare Pages do."""
import functools
import http.server
import os
import sys

root = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else "site")
port = int(sys.argv[2]) if len(sys.argv) > 2 else 8080


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
                      ".mjs": "text/javascript", ".js": "text/javascript"}

    def translate_path(self, path):
        p = os.path.normpath(super().translate_path(path))
        if os.name == "nt" and not p.startswith("\\\\?\\"):  # long-path support
            p = "\\\\?\\" + p
        if os.path.isdir(p) and os.path.exists(os.path.join(p, "index.html")):
            return os.path.join(p, "index.html")
        if not os.path.exists(p) and os.path.exists(p + ".html"):
            return p + ".html"
        return p


http.server.ThreadingHTTPServer(("127.0.0.1", port),
                                functools.partial(Handler, directory=root)).serve_forever()
