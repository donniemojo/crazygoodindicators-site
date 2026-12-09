# Crazy Good Indicators — website

A plain static site (HTML, CSS, JavaScript — no build step) for GitHub Pages.
Checkout and file delivery are handled by Payhip.

## Edit prices, buy buttons and text

Everything product-related is in **`assets/products.js`**:

- `payhip` — the code from the product's Payhip link (`https://payhip.com/b/AbC12` → `"AbC12"`).
  While it's empty the page shows "Coming soon" instead of a buy button.
- `price` — e.g. `"$49"`; empty hides it.
- `image` — path to a real screenshot, e.g. `"assets/img/bands.png"` (put the file in `assets/img/`).
  While it's empty the site shows a built-in illustration.
- `CG_SITE.bundle` — fill in `payhip` to show the "Complete Collection" box on the home page.
- `CG_SITE.supportEmail` — shows a Support link in the footer.

You can edit the file directly on github.com (pencil icon) and the site updates within a minute.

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

- `index.html` — home page and product grid
- `indicator.html?id=<id>` — one page per indicator, built from `products.js`
- `install.html` — install guide for each platform

## After editing CSS or JavaScript

Browsers keep old copies of `assets/*.css` / `*.js` for a few minutes. When you change one of
those files, bump the `?v=` number on its `<link>` / `<script>` tag in every `.html` page
(e.g. `?v=3` → `?v=4`) so visitors get the new version straight away.
