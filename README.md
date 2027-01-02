# Crazy Good Indicators — website

A plain static site (HTML, CSS, JavaScript — no build step) for GitHub Pages.
Checkout and file delivery are handled by Payhip.

## Edit prices, buy buttons and text

Everything product-related is in **`assets/products.js`**:

- `payhip` — the code from the product's Payhip link (`https://payhip.com/b/AbC12` → `"AbC12"`).
  While it's empty the page shows "Coming soon" instead of a buy button.
- `price` — e.g. `"$49"`; empty hides it.
- `image` — path to a real screenshot, e.g. `"assets/img/bands.png"` (put the file in `assets/img/`).
  While it's empty the site shows a built-in illustration. (The home page board always uses the illustrations.)
- `short` — the one-line description on the home page; without it the page uses `summary`.
- `CG_SITE.artColors` — `"royal"` draws the illustrations on a dark chart in royal blue, gray and lime to match the site, `"zones"` the illustrations on a light chart in the Quantum Pivots blue and gray zone colors, `"lime"` on a dark chart in lime, `"blue"` on a dark chart in the indicators' default colors.
- `CG_SITE.bundle` — set `price` or `payhip` to show the "Complete Collection" offer on the home page; `includes` lists the products whose prices are added up for the "one by one" figure (no `payhip` → "Coming soon" button).
- `CG_SITE.supportEmail` — shows a Support link in the footer.

You can edit the file directly on github.com (pencil icon) and the site updates within a minute.

## Free guide (lead capture)

`free-guide.html` offers the free PDF course *The Crazy Good Trading System*. Payhip collects each
visitor's email and delivers the PDF, so there is no form or server to run.

1. In Payhip, create a new digital product, upload the guide PDF and set the price to **$0**
   (Payhip then asks for an email address instead of payment).
2. Turn on Payhip's email marketing so free downloads are added to your subscriber list.
3. Copy the product code from its link (`https://payhip.com/b/XyZ12` → `"XyZ12"`) into
   `CG_SITE.freeGuide.payhip` in `assets/products.js`.

While the code is empty, the guide page shows "Coming soon" instead of the download button.
The home page banner and the "Free guide" menu link point to `free-guide.html`.

## Free products (Trade Copier)

A product with `free: true` in `assets/products.js` goes in the **Free tools** table of
the home page (all others go on the indicator board at the top), and shows **Free** and a **Download free** button.
Create it in Payhip as a digital product with the price set to **$0** (Payhip then asks for an
email address instead of payment), and put its product code in that product's `payhip` field.

## Turn on GitHub Pages

1. Repository **Settings → General → Danger zone → Change visibility → Public**
   (free GitHub accounts can only publish Pages from public repositories; this repo
   contains only the website, never the indicator code).
2. **Settings → Pages → Build and deployment → Source: Deploy from a branch**,
   branch **main**, folder **/ (root)** → Save.
3. The site appears at `https://donniemojo.github.io/crazygoodindicators-site/` after a minute or two.

## Custom domain (optional)

In **Settings → Pages → Custom domain**, enter your domain and follow GitHub's DNS
instructions, then tick **Enforce HTTPS**.

## Pages

- `index.html` — home page: indicator board, free tools, bundle and FAQ
- `indicator.html?id=<id>` — one page per indicator, built from `products.js`
- `install.html` — install guide for each platform
- `free-guide.html` — free trading guide download page (lead capture via Payhip)

## After editing CSS or JavaScript

Browsers keep old copies of `assets/*.css` / `*.js` for a few minutes. When you change one of
those files, bump the `?v=` number on its `<link>` / `<script>` tag in every `.html` page
(e.g. `?v=3` → `?v=4`) so visitors get the new version straight away.
