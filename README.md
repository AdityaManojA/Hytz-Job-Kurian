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

## Hosting: Firebase

`firebase.json` serves `site/` on Firebase Hosting with clean URLs (`/music` serves `music.html`).
It also deploys the Firestore and Storage rules the editor needs.

## Editing photos and text (CMS)

The site has no backend of its own. Edits are stored in Firebase:

| Piece | What it does |
| --- | --- |
| `/admin` (`site/admin.html`, `site/cms/admin.js`) | Editor. Pick a page, then replace any photo or change any text. Changes go live immediately. |
| `site/cms/cms.js` | Loaded by every page. Reads the edits from Firestore and swaps them in, including after Framer's scripts re-render the page. Add `?cms=off` to any URL to see the original. |
| Firestore `cms/overrides` | One document holding every photo and text edit. Public read; only editors can write. |
| Storage `cms/images/...` | Uploaded replacement photos. The editor shrinks big photos to 2560 px before upload. |
| Firestore `admins/{email}` | Editor allowlist. One document per Google account email, lowercase, any content. |

Photos are matched by their original file, so replacing a photo changes it everywhere it is used.
Text is matched by its exact original wording, so changing "MUSIC" changes every "MUSIC" on the site.

### Speed

- Every photo has resized WebP copies (`KEY.w<width>.webp`) next to the original, and the pages point at
  them, so each screen downloads a file close to the size it shows. Originals stay for downloads,
  social previews and favicons.
- Images below the first screen load as you scroll (`loading="lazy"`), and `site/cms/skeleton.js` shows a
  shimmer where each photo or embed is still loading. It also corrects Framer's `sizes` hints so the
  browser never picks a file smaller than the space it fills.
- Framer's own analytics script is removed (the site is no longer on Framer). Google Analytics stays.
- After refreshing the copy with `tools/mirror.py`, re-run the image step:
  `cd tools/optimize && npm install && cd ../.. && node tools/optimize/optimize-images.mjs site`

### One-time setup

1. Create (or pick) a Firebase project. Cloud Storage needs the Blaze plan; normal traffic stays inside the free quota.
2. In the console: add a **Web app**, enable **Authentication > Google**, create a **Firestore** database and a **Storage** bucket.
3. Paste the web app's config into `site/cms/config.js` and the project ID into `.firebaserc`.
4. Under **Authentication > Settings > Authorized domains**, add `jobkurian.com` and `www.jobkurian.com`.
5. In Firestore, create a collection `admins` with a document whose ID is each editor's email (lowercase).
6. Deploy:

```
firebase login --reauth
firebase deploy
```

7. Connect `jobkurian.com` under **Hosting > Custom domains**.

### Preview locally

```
python tools/serve.py site 8080
```

Before `config.js` is filled in, `http://127.0.0.1:8080/admin` runs in local preview mode: edits are saved in
that browser only, so you can try the editor without Firebase.

## Known limits of this copy

- It is the *compiled* Framer site (React code bundled by Framer), not editable source. It's good as a
  backup and as a free host for the current site, but for future edits the plan is to rebuild it in a
  normal framework (Next.js / Astro) using this copy as the reference.
- **Forms** (e.g. booking/contact) were handled by Framer's servers and will not deliver submissions
  from this copy. Replace them with Formspree or a Firestore-backed form.
- Google Analytics (`G-MQ3SNWSRSH`) is still embedded and keeps working.
- Framer's own analytics/search scripts may still try to contact Framer; they are not needed for the
  site to display.
