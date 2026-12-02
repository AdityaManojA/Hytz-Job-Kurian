# Job Kurian — website backup

A full static copy of **www.jobkurian.com**, taken on 2 December 2026 from the published Framer site.
It runs without Framer: every page, image, font and script is stored in this repo.

## What's here

| Path | What it is |
| --- | --- |
| `site/` | The website. Open-and-serve folder: `index.html`, `music.html`, `journey.html`, … |
| `site/_ext/` | All images, fonts and scripts that used to load from Framer's servers |
| `tools/mirror.py` | Script that made this copy (re-run it to refresh while the Framer site is still live) |
| `tools/serve.py` | Local preview server |
| `tools/check.py` | Checks that every file the pages reference is present |

Pages included: `/`, `/music`, `/journey`, `/jk-live`, `/connect`, `/about`, `/book-shows`,
`/explore-music`, `/explore-music-original`, `/explore-music-screen`, `/explore-music-live`.
`/support-us` was still a draft in Framer and was never published, so it isn't in the copy.

## Preview locally

```
python tools/serve.py site 8080
```

Then open http://127.0.0.1:8080.

## Host it for free

Any static host works. Point it at this repo and set the **publish / output directory to `site`**
(no build command):

- **Cloudflare Pages**, **Netlify** or **Vercel**: all serve `/music` from `music.html` automatically
  and support the custom domain `jobkurian.com` with free HTTPS.

## Known limits of this copy

- It is the *compiled* Framer site (React code bundled by Framer), not editable source. It's good as a
  backup and as a free host for the current site, but for future edits the plan is to rebuild it in a
  normal framework (Next.js / Astro) using this copy as the reference.
- **Forms** (e.g. booking/contact) were handled by Framer's servers and will not deliver submissions
  from this copy. Replace them with Formspree, Netlify Forms or similar.
- Google Analytics (`G-MQ3SNWSRSH`) is still embedded and keeps working.
- Framer's own analytics/search scripts may still try to contact Framer; they are not needed for the
  site to display.
