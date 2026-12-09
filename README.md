# electricfieldon — Writing Portfolio

A mobile-friendly writing portfolio made from an Instagram export, presented as a book. The pages are plain HTML, CSS and JavaScript. Netlify runs a small build (`npm run build`) on every change, which turns `content/posts.json` into the site's `data.js`, makes grid thumbnails, and publishes only the site's own files from `_site/`.

## Adding a post (no code)

Go to `/admin` on the live site (for example `https://<your-site>.netlify.app/admin/`), log in with GitHub, open **Book → All posts**, press **Add post**, fill in the date, images, caption and chapters, then **Publish**. The post is saved to `content/posts.json`, its images to `assets/media/`, and Netlify rebuilds the site in about a minute.

One-time setup for the login:
1. GitHub → Settings → Developer settings → OAuth Apps → New OAuth App. Homepage URL: your site's address. Authorization callback URL: `https://api.netlify.com/auth/done`. Create it, then generate a client secret.
2. Netlify → your site → Site configuration → Access & security → OAuth → Install provider → GitHub, and paste the Client ID and Client secret.

## Visitor counts

The site uses GoatCounter (free, no cookies). Put your code in `site-config.js` as `goatcounterCode: 'yourcode'`; leave it empty to switch counting off. Besides page visits it records: opening the book, each chapter opened, each piece opened (`piece-<id>`), and Share / Copy link presses. Counting is skipped on localhost.

## Sharing

Each piece has **Share as image** (a 1080×1920 story card with the artwork, title, page number and handle, sent to the phone's share sheet or downloaded on desktop) and **Copy link** (a link straight to that piece).

## How the site is laid out

The site is a book.

- `index.html` opens on an ink-blue cloth **cover** with the emblem set into it and a red ribbon bookmark. Tapping it opens the book to the **Contents**: the left page holds the author portrait (`assets/brand/electricfieldon-logo.jpg`) with the Instagram handle, and the right page lists the Index first, then the **chapters**. Each chapter is one mood from `site-config.js`.
- A chapter (`index.html#chapter-quiet-thoughts`) shows its pieces as plates, newest first, with the page number under each.
- `archive.html` is the **Index**: every piece grouped by month, with search, chapter chips, and language, form and order filters. Old `archive.html?collection=…` links still work.
- Opening any piece shows it as an open book: artwork on the left, caption on the right. Arrow keys or swiping go through the images and then on to the next piece in the same chapter.

Page numbers come from post dates (oldest is p. 1), so adding posts never renumbers older ones. The cover is skipped for the rest of a visit once opened, and whenever someone arrives by a direct link.

To give a piece a proper title instead of one taken from its caption, add `"title": "..."` to that post in `data.js`.

## Run locally

Open `index.html` in a modern browser. Open `archive.html` to view the complete archive.

## Customise links and featured posts

Edit `site-config.js`:

- `instagram` controls the external profile link label and URL.
- `goatcounterCode` switches visitor counting on (see above).
- `featuredPostIds` is not shown on the site right now; it's kept in case a featured spot comes back.
- `collections` are the chapters, in book order. Names must match the collection names in `data.js` post tags.
- `coverLine` is the line printed on the cover. The "Volume I, since …" year comes from the oldest post.
- To change the emblem or portrait, replace `assets/brand/electricfieldon-logo.jpg` (square image, dark background).

To choose a featured post, use its `id` from `data.js` (or `posts.json`) and add it to `featuredPostIds`. The post artwork is never rewritten by the featured selection.

## Files

- `index.html` — cover, contents and chapters
- `archive.html` — the index of all pieces
- `styles.css` — visual styling and responsive layout
- `app.js` — the cover, contents, chapters, index and reader
- `site-config.js` — simple customisation settings
- `data.js` — post metadata used by the static website
- `posts.json`, `posts.csv`, `asset-integrity.json` — inventory/manifests (not used by the site; blocked from the live site in `netlify.toml`)
- `assets/media/` — original artwork, shown untouched in the viewer
- `assets/thumbs/` — smaller copies of each post's first image, used only on grid cards
- `tools/make-thumbs.py` — regenerates thumbnails
- `404.html` — not-found page
- `netlify.toml` — static Netlify configuration

## Adding new posts

1. Update `data.js` (and copy the new images into `assets/media/`).
2. Regenerate thumbnails: `pip install pillow && python3 tools/make-thumbs.py`. If a thumbnail is missing, the card falls back to the original image, so nothing breaks, it's just heavier.
3. Piece numbers are computed from post dates (oldest = 001), so existing numbers never change.

## Linking to a single piece

Each opened piece gets a shareable URL such as `archive.html#piece-18131672362827668`. The viewer's **Copy link** button copies it. If a post has a `source_url` in `data.js`, "Visit Instagram" opens that post instead of the profile.

## Deploy to Netlify

This is a static site. No build command is required. Use the repository root (`.`) as the publish directory. If Git is connected to Netlify, pushing a commit to the production branch triggers a deployment.

Do not upload the original Instagram export ZIP or unrelated personal information to the code repository.

## Files the build uses

- `content/posts.json` — every post; edited by `/admin`. This is the source of truth now; the root `data.js` is only an old copy and is not published.
- `tools/build.js` — writes `_site/` (run locally with `npm install && npm run build`).
- `admin/` — the editing page and its settings (`config.yml`).
