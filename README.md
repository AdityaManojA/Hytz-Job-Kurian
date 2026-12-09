# Job Kurian — website

The source of **www.jobkurian.com**. The site was first built in Framer and moved here on 2 December 2026;
it no longer depends on Framer: every page, image, font and script is in this repo and served from Firebase.

## What's here

| Path | What it is |
| --- | --- |
| `site/` | The website. Open-and-serve folder: `index.html`, `music.html`, `journey.html`, … |
| `site/_ext/` | All images, fonts and scripts that used to load from Framer's servers |
| `tools/serve.py` | Local preview server |
| `tools/check.py` | Checks that every file the pages reference is present |

Pages included: `/`, `/music`, `/journey`, `/jk-live`, `/connect`, `/about`, `/book-shows`,
`/explore-music`, `/explore-music-original`, `/explore-music-screen`, `/explore-music-live`.
`/support-us` was still a draft in Framer and was never published, so it isn't here.

## Compared with the old Framer site

| | Old Framer site | Now |
| --- | --- | --- |
| Page weight | Home about 19 MB, Explore Music about 34 MB, Journey about 69 MB | Home about 1.3 MB, Explore Music about 0.2 MB, Journey about 0.06 MB |
| Loading | Blank gaps while photos load | Shimmer placeholders, lazy loading below the first screen |
| Editing | Needs a Framer seat and the Framer editor | `/admin`: sign in with Google, edit a whole section at once, photo beside its caption |
| Running cost | Framer plan plus domains | Domains only (about $40 a year); Firebase stays on the free Spark plan |
| Polish | Arrows in the footer and menu | Footer streaming icons on hover, liquid-fill buttons, icon-only contact buttons |
| Security | Framer's defaults | Security headers, HSTS, an editor allowlist enforced by Firestore rules |

## Hosting: Firebase

`firebase.json` serves `site/` on Firebase Hosting (project `job-kurian-site`, free Spark plan) with
clean URLs (`/music` serves `music.html`), security headers and long caching for images and fonts.
`jobkurian.com` and `www.jobkurian.com` point at it; `jobkurianofficial.com` forwards there.

## Editing photos and text (CMS)

The site has no server of its own. Edits are stored in Firestore:

| Piece | What it does |
| --- | --- |
| `/admin` (`site/admin.html`, `site/cms/admin.js`) | Editor. Pick a page, edit a whole section, then **Save changes**. Logos, menus and buttons sit in a separate tab. Changes go live immediately. |
| `site/cms/cms.js` | Loaded by every page. Reads the edits and swaps them in, including after Framer's scripts re-render the page. Add `?cms=off` to any URL to see the original. |
| Firestore `cms/overrides` | One document holding every edit: words, which photos were replaced, links (changed, added or removed) and cards added or hidden. Public read; only editors can write. |
| Firestore `cms_images/{key}` | Each replacement photo, stored as WebP data. The editor shrinks photos in the browser to under 1 MB, and tells the uploader if one is still too big after several tries. |
| Firestore `admins/{email}` | Editor allowlist. One document per Google account email, lowercase, `role: "editor"`. |

Only Google sign-ins with a verified email that is on the allowlist can write. No Cloud Functions or
Cloud Storage are used, so nothing needs the paid Blaze plan.

Photos are matched by their original file, so replacing a photo changes it everywhere it is used.
Every link and button can be changed, removed, or (for a button with none) given a link. In a list of
cards (concerts, songs), **Add another like this** copies a card to fill in, and **Remove this card**
hides one until it is shown again. **+ Add a new one at the top** starts a new card above the first one, and
the **Move** handle on each card or photo drags it to a new place (or moves it with the arrow keys). Added cards are copies made in the browser, so they do not have
Framer's hover animation. The full song lists on the Explore Music pages come from Framer's song data
and are not editable here.
Captions on cards (Book shows, JK Live) are tied to their own card's photo; other text is matched by its
exact original wording.

### Speed

- Every photo has resized WebP copies (`KEY.w<width>.webp`) next to the original, and the pages point at
  them, so each screen downloads a file close to the size it shows. Originals stay for downloads,
  social previews and favicons.
- Images below the first screen load as you scroll (`loading="lazy"`), and `site/cms/skeleton.js` shows a
  shimmer where each photo or embed is still loading. It also corrects Framer's `sizes` hints so the
  browser never picks a file smaller than the space it fills.
- Framer's analytics script is removed. Google Analytics (`G-MQ3SNWSRSH`) stays.
- After adding new photos to `site/_ext/`, re-run the image step:
  `cd tools/optimize && npm install && cd ../.. && node tools/optimize/optimize-images.mjs site`

### After changing anything in `site/cms/`

Re-stamp the script links so browsers fetch the new version, then deploy:

```
python -I tools/stamp-cms.py site
firebase deploy --only hosting
```

### Adding an editor

In the Firebase console, open Firestore, collection `admins`, and add a document whose ID is the
person's Google email in lowercase, with the field `role` set to `editor`.

### Preview locally

```
python tools/serve.py site 8080
```

On `127.0.0.1`, add `?local` to try edits that are saved in that browser only, without touching the live site.

## Good to know

- The pages run the compiled code Framer produced (React, stored under `site/_ext/`). It never contacts
  Framer. Day-to-day photo and text changes go through `/admin`; new pages or layout changes mean editing
  the HTML here.
- The site has no forms; contact is by email, phone and WhatsApp links, which work as normal.
