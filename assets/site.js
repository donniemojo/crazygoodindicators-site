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
      '<nav class="nav">' + a("index.html#indicators", "indicators", "Indicators") + a("index.html#free", "free", "Free tools", "hide-sm") +
      a("free-guide.html", "guide", "Free guide") + a("index.html#bundle-section", "bundle", "Bundle", "hide-sm") +
      a("install.html", "install", "Install guide", "hide-sm") +
      a("index.html#faq", "faq", "FAQ", "hide-sm") + "</nav></div></header>";
  }

  function footer() {
    var year = new Date().getFullYear();
    return '<footer class="site-footer"><div class="wrap">' +
      '<div class="top"><a class="logo" href="index.html">' + LOGO + "</a>" +
      '<div class="links"><a href="index.html#indicators">Indicators</a><a href="index.html#free">Free tools</a><a href="index.html#bundle-section">Bundle</a><a href="free-guide.html">Free guide</a><a href="install.html">Install guide</a><a href="index.html#faq">FAQ</a>' +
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

  function buyButton(code, label, cls) {
    cls = cls || "btn btn-primary";
    if (!code) return '<span class="' + (cls === "link-buy" ? "faint" : "btn btn-disabled") + '">Coming soon</span>';
    // a $0 Payhip product asks for an email address instead of payment
    return '<a href="https://payhip.com/b/' + esc(code) + '" class="' + cls + ' payhip-buy-button" data-theme="none" data-product="' +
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

  function pageUrl(p) { return "indicator.html?id=" + encodeURIComponent(p.id); }
  function shortName(p) { return p.name.replace(/^Crazy ?Good\s+/, ""); }
  function platformNames(p) { return p.platforms.map(function (k) { return PLATFORMS[k].name.replace(/ (8|Desktop)$/, ""); }).join(", "); }

  // Home page board: pick an indicator in the list, see its chart and buy button.
  // All panels are in the page from the start, so Payhip can attach to every buy button.
  function renderBoard(root) {
    var list = PRODUCTS.filter(function (p) { return !p.free; }), b = SITE.bundle;
    root.innerHTML = '<div class="board-list" role="group" aria-label="Choose an indicator">' + list.map(function (p, i) {
      return '<button type="button" class="board-row" aria-pressed="' + (i === 0) + '" aria-controls="panel-' + esc(p.id) + '"><span>' +
        esc(shortName(p)) + "</span><span>" + esc(p.price) + "</span></button>";
    }).join("") + (b && b.price ? '<a class="board-row is-bundle" href="#bundle-section"><span>' + esc(b.short || b.name) + "</span><span>" + esc(b.price) + "</span></a>" : "") +
      '</div><div class="board-view">' + list.map(function (p, i) {
      return '<div class="board-panel" id="panel-' + esc(p.id) + '"' + (i ? " hidden" : "") + '><canvas data-art="' + esc(p.art) + '" role="img" aria-label="' +
        esc(p.name) + ' drawn on a sample chart"></canvas><div class="board-info"><div><h2><a href="' + pageUrl(p) + '">' + esc(p.name) + "</a></h2><p>" +
        esc(p.short || p.summary) + '</p><p class="on">' + esc(platformNames(p)) + '. <a href="' + pageUrl(p) + '">All features</a></p></div>' +
        buyButton(p.payhip, p.price ? "Buy for " + p.price : "Buy now") + "</div></div>";
    }).join("") + "</div>";

    var rows = root.querySelectorAll("button.board-row"), panels = root.querySelectorAll(".board-panel"), strip = root.querySelector(".board-list");
    Array.prototype.forEach.call(rows, function (row, n) {
      row.addEventListener("click", function () {
        Array.prototype.forEach.call(rows, function (r, k) { r.setAttribute("aria-pressed", String(k === n)); panels[k].hidden = k !== n; });
        if (window.CGArt) window.CGArt.draw(panels[n].querySelector("canvas"));
        if (strip.scrollWidth > strip.clientWidth) strip.scrollLeft = row.offsetLeft - strip.offsetLeft - 20;   // phones: keep the choice in view
      });
    });
  }

  function renderFree(root) {
    root.innerHTML = PRODUCTS.filter(function (p) { return p.free; }).map(function (p) {
      return '<tr><th scope="row"><a href="' + pageUrl(p) + '">' + esc(shortName(p)) + "</a></th><td>" + esc(p.short || p.summary) + '</td><td class="on">' +
        esc(platformNames(p)) + "</td><td>" + buyButton(p.payhip, "Get it free", "link-buy") + "</td></tr>";
    }).join("");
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
      '<div class="product-layout"><div class="product-art">' + art(p, true) +
      (!p.image && !p.free && SITE.artColors !== "blue" ? '<p class="art-note">Illustration in our site colors. The default colors on your chart are different.</p>' : "") + "</div>" +
      '<div class="product-info"><h1>' + esc(p.name) + '</h1><p class="summary">' + esc(p.summary) + "</p>" +
      badges(p) +
      '<div class="buybox" style="margin-top:22px">' + (p.price ? '<span class="price">' + esc(p.price) + "</span>" : "") +
      (p.choosePlatform ? productPageButton(p.payhip, p.free ? "Choose your platform · free" : "Choose your platform")
                        : buyButton(p.payhip, p.free ? "Download free" : "Buy now")) +
      (p.choosePlatform ? "<small>Opens Payhip: pick your platform's version, then " + (p.free ? "enter your email for the download" : "check out") + "</small></div>"
       : p.free ? "<small>Free · enter your email and Payhip sends the download</small></div>"
              : "<small>All " + p.platforms.length + " platform versions included · instant download · secure payment by Payhip</small></div>") +
      "</div></div></div></section>" +
      '<section><div class="wrap two-col"><div><h2 style="font-size:32px;line-height:1.1;margin:0 0 20px">Features</h2>' +
      '<ul class="features">' + p.features.map(function (f) { return "<li>" + esc(f) + "</li>"; }).join("") + "</ul>" +
      (p.note ? '<div class="note">' + esc(p.note) + "</div>" : "") +
      (p.credit ? '<p class="credit">' + esc(p.credit.text) + ' <a href="' + esc(p.credit.url) + '" target="_blank" rel="noopener">See the original</a>. Shared for non-commercial use under <a href="' + esc(p.credit.licenseUrl) + '" target="_blank" rel="noopener">' + esc(p.credit.license) + "</a>.</p>" : "") +
      (p.webull ? '<div class="note note-webull"><strong>New: on Webull Desktop.</strong> ' + esc(p.webull) + "</div>" : "") + "</div>" +
      '<div><h2 style="font-size:32px;line-height:1.1;margin:0 0 20px">What you get</h2>' +
      '<div class="platform-list">' + rows + "</div>" +
      '<p style="color:var(--muted);margin-top:18px">' + (p.free ? "Free for every platform listed." : onePlatform ? "Each purchase is for the one platform you choose." : "One purchase includes every platform version listed, plus free updates.") +
      ' See the <a href="install.html">install guide</a>.</p>' +
      "</div></div></section>" +
      '<section class="alt"><div class="wrap"><div class="section-head"><h2>You might also like</h2></div>' +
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
    if (!b || (!b.payhip && !b.price)) { root.parentNode.removeChild(root); return; }
    var dollars = function (s) { return parseFloat(String(s).replace(/[^0-9.]/g, "")) || 0; };
    var apart = PRODUCTS.filter(function (p) { return (b.includes || []).indexOf(p.id) >= 0; }).reduce(function (sum, p) { return sum + dollars(p.price); }, 0);
    root.innerHTML = "<h2>" + esc(b.name) + (b.price ? ", " + esc(b.price) : "") + "</h2><p>" + esc(b.blurb) +
      (apart > dollars(b.price) ? " $" + apart + " if you buy them one by one." : "") + "</p>" +
      (b.bonus && b.bonus.length ? "<p><strong>Only in the bundle: " + esc(b.bonus.join(", ")) + ".</strong></p>" : "") + buyButton(b.payhip, "Get the bundle");
  }

  document.addEventListener("DOMContentLoaded", function () {
    var body = document.body, page = body.getAttribute("data-page");
    body.insertAdjacentHTML("afterbegin", header(page));
    body.insertAdjacentHTML("beforeend", footer());

    // products with free: true go in the free table, the rest on the board
    var board = document.getElementById("board"), free = document.getElementById("free-list");
    if (board) renderBoard(board);
    if (free) renderFree(free);

    var webull = document.getElementById("webull-list");
    if (webull) renderWebull(webull);

    var bundle = document.getElementById("bundle-section");
    if (bundle) renderBundle(bundle);

    var prod = document.getElementById("product");
    if (prod) renderProductPage(prod);

    var guideCode = (SITE.freeGuide && SITE.freeGuide.payhip) || "";
    Array.prototype.forEach.call(document.querySelectorAll("[data-guide-cta]"), function (el) {
      el.innerHTML = buyButton(guideCode, el.getAttribute("data-guide-cta"));
    });

    if (window.CGArt) window.CGArt.drawAll();
    loadPayhip();
    // the sections above are built after the page loads, so jump to #free, #bundle-section etc. again
    var target = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    if (target) target.scrollIntoView();
  });
})();
