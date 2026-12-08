# SNDAutoworks: website preview

Static one-page site for SNDAutoworks, London Rd, Barking IG11 8DD. No build step, no framework.

```
index.html            page content, meta/Open Graph tags, schema.org data
assets/css/styles.css all styles (mobile-first)
assets/js/main.js     live open/closed status, WhatsApp quote helper, mobile action bar
favicon.svg
```

## Publish on GitHub Pages

1. Push these files to the root of a GitHub repository.
2. In the repository, go to **Settings → Pages**, set **Source** to *Deploy from a branch*, pick `main` and `/ (root)`, then save.
3. The site appears at `https://<username>.github.io/<repo>/` after a minute or so.

## Editing

- **Opening hours** are in three places: the `HOURS` object at the top of `main.js` (drives the live "Open now" status), the hours markup in `index.html` (hero card, timeline, contact block, FAQ), and the JSON-LD block in the `<head>`.
- **Timeline bars** use `--s` / `--e` = hours after 08:00 (so 16:30 is `8.5` and 01:00 is `17`).
- **Phone / WhatsApp**: search for `447919504710`.
- **Quote helper jobs**: each radio in the form has `data-label` (text in the WhatsApp message) and `data-ph` (example placeholder).

## Before going live

- Add an `og:image` (1200×630 JPG/PNG, absolute URL) and `og:url` once the final domain is known, so WhatsApp shows a picture in link previews.
- Remove "Website preview." from the footer.
