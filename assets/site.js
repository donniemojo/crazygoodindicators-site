// Shared header / footer, product cards, product page and Payhip buttons.
(function () {
  "use strict";

  var SITE = window.CG_SITE, PRODUCTS = window.CG_PRODUCTS, PLATFORMS = window.CG_PLATFORMS;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  var LOGO = '<img class="logo-img" src="assets/img/logo-header.png" width="180" height="48" alt="Crazy Good Indicators">';

  function header(active) {
    var a = function (href, key, label, cls) {
      var c = [active === key ? "active" : "", cls || ""].join(" ").trim();
      return '<a href="' + href + '"' + (c ? ' class="' + c + '"' : "") + ">" + label + "</a>";
    };
    return '<header class="site-header"><div class="wrap">' +
      '<a class="logo" href="index.html">' + LOGO + "</a>" +
      '<nav class="nav">' + a("index.html#indicators", "indicators", "Indicators") + a("free-guide.html", "guide", "Free guide", "nav-guide") +
      a("install.html", "install", "Install guide", "hide-sm") +
      a("index.html#faq", "faq", "FAQ", "hide-sm") + "</nav></div></header>";
  }

  function footer() {
    var year = new Date().getFullYear();
    return '<footer class="site-footer"><div class="wrap">' +
      '<div class="top"><a class="logo" href="index.html">' + LOGO + "</a>" +
      '<div class="links"><a href="index.html#indicators">Indicators</a><a href="free-guide.html">Free guide</a><a href="install.html">Install guide</a><a href="index.html#faq">FAQ</a>' +
      (SITE.supportEmail ? '<a href="mailto:' + esc(SITE.supportEmail) + '">Support</a>' : "") + "</div></div>" +
      '<p class="disclaimer"><strong>Risk disclaimer.</strong> Trading futures, forex, stocks and options involves substantial risk of loss and is not suitable for every investor. ' +
      "Indicators are analysis tools only; they do not give financial advice, and past performance is not indicative of future results. " +
      "You are solely responsible for your trading decisions.</p>" +
      '<p class="disclaimer">TradingView, NinjaTrader, thinkorswim, Quantower and Webull are trademarks of their respective owners. ' + esc(SITE.brand) +
      " is not affiliated with or endorsed by them.</p>" +
      '<p class="disclaimer">© ' + year + " " + esc(SITE.brand) + ". All rights reserved.</p>" +
      "</div></footer>";
  }

  function badges(p) {
    return '<div class="badges">' + p.platforms.map(function (k) {
      return '<span class="badge' + (PLATFORMS[k].isNew ? " badge-new" : "") + '" title="' + esc(PLATFORMS[k].name) + '">' + esc(PLATFORMS[k].short) + "</span>";
    }).join("") + "</div>";
  }

  function art(p, big) {
    return p.image
      ? '<img src="' + esc(p.image) + '" alt="' + esc(p.name) + ' on a chart" loading="lazy">'
      : '<canvas data-art="' + esc(p.art) + '" aria-label="' + esc(p.name) + ' illustration"></canvas>';
  }

  function buyButton(code, label) {
    if (!code) return '<span class="btn btn-disabled">Coming soon</span>';
    // a $0 Payhip product asks for an email address instead of payment
    return '<a href="https://payhip.com/b/' + esc(code) + '" class="btn btn-primary payhip-buy-button" data-theme="none" data-product="' +
      esc(code) + '">' + esc(label || "Buy now") + "</a>";
  }

  // Opens the Payhip product page itself, where the buyer picks a version (platform).
  function productPageButton(code, label) {
    if (!code) return '<span class="btn btn-disabled">Coming soon</span>';
    return '<a href="https://payhip.com/b/' + esc(code) + '" class="btn btn-primary" target="_blank" rel="noopener">' + esc(label) + "</a>";
  }

  function card(p) {
    var url = "indicator.html?id=" + encodeURIComponent(p.id);
    return '<article class="card"><a class="art" href="' + url + '">' + art(p) + "</a>" +
      '<div class="body"><h3><a href="' + url + '">' + esc(p.name) + "</a></h3><p>" + esc(p.summary) + "</p>" +
      '<div class="meta">' + badges(p) + (p.price ? '<span class="price">' + esc(p.price) + "</span>" : '<a href="' + url + '">Details →</a>') +
      "</div></div></article>";
  }

  // fills the last row of the grid
  function extraCard() {
    return '<article class="card card-cta"><div class="body"><div class="eyebrow">Every platform</div>' +
      "<h3>One purchase, every version</h3><p>Every indicator comes with all the platform versions listed on its page, plus free updates. " +
      "Chart on TradingView or Webull and trade from NinjaTrader or Quantower with the same tools.</p>" +
      '<div class="meta"><a class="btn btn-ghost" href="install.html">See the install guide</a></div></div></article>';
  }

  function loadPayhip() {
    if (document.querySelector(".payhip-buy-button") && !document.getElementById("payhip-js")) {
      var s = document.createElement("script");
      s.id = "payhip-js"; s.src = "https://payhip.com/payhip.js"; s.async = true;
      document.body.appendChild(s);
    }
  }

  function renderProductPage(root) {
    var id = new URLSearchParams(location.search).get("id");
    var p = PRODUCTS.filter(function (x) { return x.id === id; })[0];
    if (!p) {
      root.innerHTML = '<section><div class="wrap"><h1>Indicator not found</h1><p><a href="index.html#indicators">See all indicators →</a></p></div></section>';
      return;
    }
    document.title = p.name + " · " + SITE.brand;
    var desc = document.querySelector('meta[name="description"]');
    if (desc) desc.setAttribute("content", p.summary);

    var onePlatform = p.choosePlatform && !p.free; // paid versions are sold per platform
    var rows = Object.keys(PLATFORMS).map(function (k) {
      var ok = p.platforms.indexOf(k) >= 0;
      return '<div class="platform-row"><span>' + esc(PLATFORMS[k].name) + "</span>" +
        (ok ? '<span class="ok">' + (onePlatform ? "Available" : "Included") + "</span>" : '<span class="no">Not available</span>') + "</div>";
    }).join("");

    var others = PRODUCTS.filter(function (x) { return x.id !== p.id; }).slice(0, 3).map(card).join("");

    root.innerHTML =
      '<section class="product-hero"><div class="wrap">' +
      '<div class="crumbs"><a href="index.html#indicators">Indicators</a> / ' + esc(p.name) + "</div>" +
      '<div class="product-layout"><div class="product-art">' + art(p, true) + "</div>" +
      '<div class="product-info"><h1>' + esc(p.name) + '</h1><p class="summary">' + esc(p.summary) + "</p>" +
      badges(p) +
      '<div class="buybox" style="margin-top:22px">' + (p.price ? '<span class="price">' + esc(p.price) + "</span>" : "") +
      (p.choosePlatform ? productPageButton(p.payhip, p.free ? "Choose your platform · free" : "Choose your platform")
                        : buyButton(p.payhip, p.free ? "Download free" : "Buy now")) +
      (p.choosePlatform ? "<small>Opens Payhip: pick your platform's version, then " + (p.free ? "enter your email for the download" : "check out") + "</small></div>"
       : p.free ? "<small>Free · enter your email and Payhip sends the download</small></div>"
              : "<small>All " + p.platforms.length + " platform versions included · instant download · secure payment by Payhip</small></div>") +
      "</div></div></div></section>" +
      '<section><div class="wrap two-col"><div><div class="eyebrow">What it does</div><h2 style="font-size:28px;margin:10px 0 20px">Features</h2>' +
      '<ul class="features">' + p.features.map(function (f) { return "<li>" + esc(f) + "</li>"; }).join("") + "</ul>" +
      (p.note ? '<div class="note">' + esc(p.note) + "</div>" : "") +
      (p.credit ? '<p class="credit">' + esc(p.credit.text) + ' <a href="' + esc(p.credit.url) + '" target="_blank" rel="noopener">See the original</a>. Shared for non-commercial use under <a href="' + esc(p.credit.licenseUrl) + '" target="_blank" rel="noopener">' + esc(p.credit.license) + "</a>.</p>" : "") +
      (p.webull ? '<div class="note note-webull"><strong>New: on Webull Desktop.</strong> ' + esc(p.webull) + "</div>" : "") + "</div>" +
      '<div><div class="eyebrow">Platforms</div><h2 style="font-size:28px;margin:10px 0 20px">What you get</h2>' +
      '<div class="platform-list">' + rows + "</div>" +
      '<p style="color:var(--muted);margin-top:18px">' + (p.free ? "Free for every platform listed." : onePlatform ? "Each purchase is for the one platform you choose." : "One purchase includes every platform version listed, plus free updates.") +
      ' See the <a href="install.html">install guide</a>.</p>' +
      "</div></div></section>" +
      '<section class="alt"><div class="wrap"><div class="section-head"><div class="eyebrow">More tools</div><h2>You might also like</h2></div>' +
      '<div class="grid">' + others + "</div></div></section>";
  }

  // Home page section listing the products that run on Webull
  function renderWebull(root) {
    var list = PRODUCTS.filter(function (p) { return p.platforms.indexOf("webull") >= 0; });
    root.innerHTML = list.map(function (p) {
      return '<a class="webull-item" href="indicator.html?id=' + encodeURIComponent(p.id) + '"><strong>' + esc(p.name) + "</strong><span>" +
        esc(p.price || "Details") + " →</span></a>";
    }).join("");
  }

  function renderBundle(root) {
    var b = SITE.bundle;
    if (!b || (!b.payhip && !b.price)) { var sec = document.getElementById("bundle-section"); (sec || root).parentNode.removeChild(sec || root); return; }
    root.innerHTML = '<div class="bundle"><div><div class="eyebrow">Best value</div><h2>' + esc(b.name) + "</h2><p>" + esc(b.blurb) + "</p>" +
      (b.bonus && b.bonus.length ? '<p class="bonus"><strong>' + b.bonus.length + " bonus indicators, only in this collection:</strong> " + esc(b.bonus.join(", ")) + "</p>" : "") + "</div>" +
      '<div class="buy">' + (b.price ? '<span class="price">' + esc(b.price) + "</span>" : "") + buyButton(b.payhip, "Get the bundle") + "</div></div>";
  }

  document.addEventListener("DOMContentLoaded", function () {
    var body = document.body, page = body.getAttribute("data-page");
    body.insertAdjacentHTML("afterbegin", header(page));
    body.insertAdjacentHTML("beforeend", footer());

    // products with free: true go in the free grid, the rest in the premium grid
    var premium = PRODUCTS.filter(function (p) { return !p.free; }), free = PRODUCTS.filter(function (p) { return p.free; });
    var premiumGrid = document.getElementById("premium-grid"), freeGrid = document.getElementById("free-grid");
    if (premiumGrid) premiumGrid.innerHTML = premium.map(card).join("") + (premium.length % 3 ? extraCard() : "");
    if (freeGrid) freeGrid.innerHTML = free.map(card).join("");

    var webull = document.getElementById("webull-list");
    if (webull) renderWebull(webull);

    var bundle = document.getElementById("bundle");
    if (bundle) renderBundle(bundle);

    var prod = document.getElementById("product");
    if (prod) renderProductPage(prod);

    var guideCode = (SITE.freeGuide && SITE.freeGuide.payhip) || "";
    Array.prototype.forEach.call(document.querySelectorAll("[data-guide-cta]"), function (el) {
      el.innerHTML = buyButton(guideCode, el.getAttribute("data-guide-cta"));
    });

    var tag = document.getElementById("tagline");
    if (tag) tag.textContent = SITE.tagline;

    if (window.CGArt) window.CGArt.drawAll();
    loadPayhip();
  });
})();
