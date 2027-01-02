// Built-in chart illustrations, drawn on <canvas data-art="..."> elements.
// They are stand-ins until real screenshots are added (see products.js → image).
(function () {
  "use strict";

  // Four color sets: "royal" matches the site (royal blue and gray with lime highlights), "lime" has no blue, "zones" is the Quantum Pivots blue / gray on a light chart,
  // "blue" is the indicators' own default blue / gray on a dark chart.
  // Pick one with artColors in products.js.
  var SETS = {
    zones: {
      bg: "#ffffff", grid: "#e9edf8", up: "#2a3350", down: "#a3a9b8", upBody: "#2a3350", downBody: "#a3a9b8",
      blue1: "#b9cbff", blue2: "#8ba7f7", blue3: "#6585ee", gray3: "#a0a0a0", gray2: "#bdbdbd", gray1: "#d9d9d9",
      white: "#0d1320", gold: "#a86a00", red: "#d33a2c", lime: "#4f8500", magenta: "#b3267f", sky: "#55607d", orange: "#2346cd",
      fill: "#4169eb", fillLine: "#2346cd", onFill: "#ffffff", soft: "#8f8f8f", softLine: "#6f6f6f", onSoft: "#0d1320",
      line: "#2346cd", box: "rgba(65,105,235,0.18)", boxSoft: "rgba(160,160,160,0.25)", zone1: "#dbe5ff", zone2: "#e3e9fc",
      level: "#4169eb", trend: ["#2346cd", "#8ba7f7", "#a0a0a0", "#5f5f5f"], dot: "#0d1320", label: "rgba(255,255,255,0.92)", high: "#d33a2c",
      sand: "#9be22d", sup: "#8a8a8a", sup1: "#f1f1f1", sup2: "#e4e4e4", stop: "#8a8a8a", rule: "rgba(13,19,32,0.25)", pane: "rgba(65,105,235,0.06)",
      path: "rgba(13,19,32,0.55)", num: "#ffffff", onTag: "#ffffff", bubAlpha: 0.88, bubSoft: "#6f6f6f"
    },
    royal: {
      bg: "#0e130c", grid: "#1c2418", up: "#dfe5da", down: "#6d7768", upBody: "#dfe5da", downBody: "#6d7768",
      blue1: "#4169eb", blue2: "#3050b8", blue3: "#203780", gray3: "#2f352f", gray2: "#424a42", gray1: "#59645a",
      white: "#eef2ea", gold: "#ffcb05", red: "#ff7d6e", lime: "#a8f000", magenta: "#ffcb05", sky: "#dfe5da", orange: "#6e96ff",
      fill: "#4169eb", fillLine: "#8fadff", onFill: "#ffffff", soft: "#8c978a", softLine: "#c9d1c4", onSoft: "#0b1000",
      line: "#eef2ea", box: "rgba(65,105,235,0.42)", boxSoft: "rgba(160,170,155,0.24)", zone1: "#2c489f", zone2: "#1e3273",
      level: "#6e96ff", trend: ["#4169eb", "#8fadff", "#6d7768", "#c9d1c4"], dot: "#ffffff", label: "rgba(14,19,12,0.9)", high: "#ff7d6e",
      sand: "#a8f000", sup: "#a0a0a0", sup1: "rgba(160,160,160,0.14)", sup2: "rgba(225,225,225,0.18)", stop: "#c4c4c4", rule: "rgba(255,255,255,0.25)", pane: "rgba(255,255,255,0.04)",
      path: "rgba(255,255,255,0.55)", num: "#ffffff", bubAlpha: 0.9, bubSoft: "#616b60", onTag: "#000000"
    },
    lime: {
      bg: "#0e130c", grid: "#1c2418", up: "#dfe5da", down: "#6d7768", upBody: "#dfe5da", downBody: "#6d7768",
      blue1: "#5f9a00", blue2: "#477306", blue3: "#304d09", gray3: "#2f352f", gray2: "#424a42", gray1: "#59645a",
      white: "#eef2ea", gold: "#ffcb05", red: "#ff7d6e", lime: "#a8f000", magenta: "#ffcb05", sky: "#dfe5da", orange: "#a8f000",
      fill: "#a8f000", fillLine: "#d2ff6e", onFill: "#0b1000", soft: "#8c978a", softLine: "#c9d1c4", onSoft: "#0b1000",
      line: "#eef2ea", box: "rgba(168,240,0,0.16)", boxSoft: "rgba(160,170,155,0.24)", zone1: "rgba(168,240,0,0.20)", zone2: "rgba(168,240,0,0.10)",
      level: "#8fc92a", trend: ["#a8f000", "#5f9a00", "#6d7768", "#c9d1c4"], dot: "#ffffff", label: "rgba(14,19,12,0.9)", high: "#ff7d6e",
      sand: "#a8f000", sup: "#a0a0a0", sup1: "rgba(160,160,160,0.14)", sup2: "rgba(225,225,225,0.18)", stop: "#c4c4c4", rule: "rgba(255,255,255,0.25)", pane: "rgba(255,255,255,0.04)",
      path: "rgba(255,255,255,0.55)", num: "#ffffff", onTag: "#000000"
    },
    blue: {
      bg: "#0d1320", grid: "rgba(255,255,255,0.04)", up: "#6e96ff", down: "#a0a0a0", upBody: "#4169eb", downBody: "#5f5f5f",
      blue1: "rgba(110,150,255,0.55)", blue2: "rgba(65,105,235,0.6)", blue3: "rgba(35,70,205,0.65)",
      gray3: "rgba(95,95,95,0.6)", gray2: "rgba(160,160,160,0.5)", gray1: "rgba(225,225,225,0.4)",
      white: "#ffffff", gold: "#f5c542", red: "#ff5050", lime: "#3ee07a", magenta: "#ff4fd8", sky: "#3cc8ff", orange: "#ff9c3c",
      fill: "#4169eb", fillLine: "#6e96ff", onFill: "#ffffff", soft: "#a0a0a0", softLine: "#d0d0d0", onSoft: "#0d1320",
      line: "#1e90ff", box: "rgba(65,105,235,0.28)", boxSoft: "rgba(160,160,160,0.28)", zone1: "rgba(110,150,255,0.22)", zone2: "rgba(65,105,235,0.16)",
      level: "#6e96ff", trend: ["#6e96ff", "#3557c8", "#7a7a7a", "#d0d0d0"], dot: "#ffffff", label: "rgba(13,19,32,0.85)", high: "#ff4500",
      sand: "#3ee07a", sup: "#a0a0a0", sup1: "rgba(160,160,160,0.14)", sup2: "rgba(225,225,225,0.18)", stop: "#c4c4c4", rule: "rgba(255,255,255,0.25)", pane: "rgba(255,255,255,0.04)",
      path: "rgba(255,255,255,0.55)", num: "#ffffff", onTag: "#000000"
    }
  };
  var C = SETS[(window.CG_SITE || {}).artColors] || SETS.royal;

  // deterministic random numbers so the pictures are the same on every load
  function rng(seed) {
    var s = seed >>> 0;
    return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }

  // every picture uses the same price path, so visitors can compare what each indicator adds
  var PATH = [[0, 0], [0.09, 34], [0.2, -22], [0.31, 20], [0.46, -62], [0.57, -18], [0.66, -44], [0.85, 48], [0.93, 22], [1, 36]];

  function pathAt(t) {
    for (var k = 1; k < PATH.length; k++) {
      var a = PATH[k - 1], b = PATH[k];
      if (t <= b[0]) {
        var q = (t - a[0]) / (b[0] - a[0]); q = 0.5 * q + 0.25 * (1 - Math.cos(q * Math.PI));
        return a[1] + (b[1] - a[1]) * q;
      }
    }
    return PATH[PATH.length - 1][1];
  }

  function series(n, seed) {
    var r = rng(seed), bars = [], p = 100;
    for (var i = 0; i < n; i++) {
      var o = p, c = 100 + pathAt(i / (n - 1)) * 0.3 + (r() - 0.5) * 4.2;
      var h = Math.max(o, c) + 0.3 + r() * 1.8, l = Math.min(o, c) - 0.3 - r() * 1.8;
      bars.push({ o: o, h: h, l: l, c: c, v: r() });
      p = c;
    }
    return bars;
  }

  function centred(vals, half) {
    return vals.map(function (_, i) {
      var s = 0, w = 0;
      for (var j = -half; j <= half; j++) {
        var k = i + j; if (k < 0 || k >= vals.length) continue;
        var wt = half + 1 - Math.abs(j); s += vals[k] * wt; w += wt;
      }
      return s / w;
    });
  }

  function atr(bars, len) {
    var out = [], a = 0;
    bars.forEach(function (b, i) {
      var tr = i ? Math.max(b.h, bars[i - 1].c) - Math.min(b.l, bars[i - 1].c) : b.h - b.l;
      a = i ? (a * (len - 1) + tr) / len : tr; out.push(a);
    });
    return out;
  }

  function swings(bars, size) {
    var pts = [{ i: 0, p: bars[0].l, hi: false }], dir = 1, ext = bars[0].h, exti = 0;
    for (var i = 1; i < bars.length; i++) {
      var b = bars[i];
      if (dir === 1) {
        if (b.h > ext) { ext = b.h; exti = i; }
        else if (ext - b.l > size) { pts.push({ i: exti, p: ext, hi: true }); dir = -1; ext = b.l; exti = i; }
      } else {
        if (b.l < ext) { ext = b.l; exti = i; }
        else if (b.h - ext > size) { pts.push({ i: exti, p: ext, hi: false }); dir = 1; ext = b.h; exti = i; }
      }
    }
    pts.push({ i: exti, p: ext, hi: dir === 1 });
    return pts;
  }

  function setup(canvas) {
    var dpr = window.devicePixelRatio || 1, w = canvas.clientWidth || 600, h = canvas.clientHeight || 300;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    var g = canvas.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = C.bg; g.fillRect(0, 0, w, h);
    g.strokeStyle = C.grid; g.lineWidth = 1;
    for (var y = 0.5; y < h; y += h / 6) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    for (var x = 0.5; x < w; x += w / 8) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    return { g: g, w: w, h: h };
  }

  function scale(ctx, n, lo, hi, padTop, padBot) {
    padTop = padTop || 0.08; padBot = padBot || 0.08;
    var span = hi - lo || 1, top = ctx.h * padTop, bot = ctx.h * (1 - padBot), slot = ctx.w / n;
    return {
      slot: slot,
      x: function (i) { return (i + 0.5) * slot; },
      y: function (v) { return bot - (v - lo) / span * (bot - top); }
    };
  }

  function range(bars, extra) {
    var lo = Infinity, hi = -Infinity;
    bars.forEach(function (b) { lo = Math.min(lo, b.l); hi = Math.max(hi, b.h); });
    (extra || []).forEach(function (arr) { arr.forEach(function (v) { if (isFinite(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); } }); });
    return [lo, hi];
  }

  function candles(ctx, bars, s, opts) {
    opts = opts || {};
    var g = ctx.g, bw = Math.max(1.5, s.slot * 0.62);
    bars.forEach(function (b, i) {
      var up = b.c >= b.o, x = s.x(i);
      var col = opts.color ? opts.color(b, i) : (up ? C.up : C.down);
      g.globalAlpha = opts.alpha || 1;
      g.strokeStyle = col; g.lineWidth = 1;
      g.beginPath(); g.moveTo(x, s.y(b.h)); g.lineTo(x, s.y(b.l)); g.stroke();
      var y1 = s.y(Math.max(b.o, b.c)), y2 = s.y(Math.min(b.o, b.c));
      g.fillStyle = opts.body ? opts.body(b, i) : (up ? C.upBody : C.downBody);
      g.fillRect(x - bw / 2, y1, bw, Math.max(1, y2 - y1));
      g.globalAlpha = 1;
    });
  }

  function ribbon(ctx, s, a, b, color) {
    var g = ctx.g; g.fillStyle = color; g.beginPath();
    for (var i = 0; i < a.length; i++) g[i ? "lineTo" : "moveTo"](s.x(i), s.y(a[i]));
    for (var j = b.length - 1; j >= 0; j--) g.lineTo(s.x(j), s.y(b[j]));
    g.closePath(); g.fill();
  }

  function line(ctx, s, vals, color, width, dash) {
    var g = ctx.g; g.strokeStyle = color; g.lineWidth = width || 1.5; g.setLineDash(dash || []);
    g.beginPath(); vals.forEach(function (v, i) { g[i ? "lineTo" : "moveTo"](s.x(i), s.y(v)); }); g.stroke(); g.setLineDash([]);
  }

  function seg(ctx, x1, y1, x2, y2, color, width, dash) {
    var g = ctx.g; g.strokeStyle = color; g.lineWidth = width || 1; g.setLineDash(dash || []);
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.setLineDash([]);
  }

  function tag(ctx, text, x, y, fg, bg, above) {
    var g = ctx.g; g.font = '600 12px "IBM Plex Sans", system-ui, sans-serif';
    var w = g.measureText(text).width + 10, h = 17, top = above ? y - h - 6 : y + 6;
    if (bg) { g.fillStyle = bg; roundRect(g, x - w / 2, top, w, h, 4); g.fill(); }
    g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, x, top + h / 2 + 0.5);
  }

  function roundRect(g, x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }

  function bandSet(bars, half, mults) {
    var mid = centred(bars.map(function (b) { return b.c; }), half), a = atr(bars, 30);
    return mults.map(function (m) {
      return { up: mid.map(function (v, i) { return v + m * a[i]; }), lo: mid.map(function (v, i) { return v - m * a[i]; }) };
    }).concat([{ mid: mid }]);
  }

  function drawBands(ctx, bars, s, set) {
    ribbon(ctx, s, set[0].up, set[1].up, C.blue1); ribbon(ctx, s, set[1].up, set[2].up, C.blue2);
    ribbon(ctx, s, set[2].up, set[3].up, C.blue3); ribbon(ctx, s, set[3].lo, set[2].lo, C.gray3);
    ribbon(ctx, s, set[2].lo, set[1].lo, C.gray2); ribbon(ctx, s, set[1].lo, set[0].lo, C.gray1);
  }

  var ART = {
    bands: function (ctx) {
      var bars = series(90, 7), set = bandSet(bars, 10, [4.2, 3.5, 2.8, 2.1]);
      var r = range(bars, [set[0].up, set[0].lo]), s = scale(ctx, bars.length, r[0], r[1]);
      drawBands(ctx, bars, s, set);
      var mid = set[4].mid, g = ctx.g;
      for (var i = 1; i < mid.length; i++) {
        var d = mid[i] - mid[i - 1];
        seg(ctx, s.x(i - 1), s.y(mid[i - 1]), s.x(i), s.y(mid[i]), d > 0.12 ? C.lime : d < -0.12 ? C.red : C.white, 2.2);
      }
      candles(ctx, bars, s);
    },

    candles: function (ctx) {
      var bars = series(44, 9), ha = [], g = ctx.g;
      bars.forEach(function (b, i) {
        var c = (b.o + b.h + b.l + b.c) / 4, o = i ? (ha[i - 1].o + ha[i - 1].c) / 2 : b.o;
        ha.push({ o: o, c: c, h: Math.max(b.h, o, c), l: Math.min(b.l, o, c), real: b.c });
      });
      var r = range(ha), s = scale(ctx, ha.length, r[0], r[1]);
      var state = function (i) {
        var k = Math.max(0, i - 4), d = ha[i].c - ha[k].c;
        return d > 1.5 ? 2 : d > 0 ? 1 : d > -1.5 ? -1 : -2;
      };
      var cols = { "2": C.trend[0], "1": C.trend[1], "-1": C.trend[2], "-2": C.trend[3] };
      candles(ctx, ha, s, {
        color: function (b, i) { return cols[state(i)]; },
        body: function (b, i) { return cols[state(i)]; }
      });
      g.fillStyle = C.white;
      ha.forEach(function (b, i) { g.beginPath(); g.arc(s.x(i), s.y(b.real), Math.max(1.4, s.slot * 0.12), 0, 7); g.fill(); });
    },

    bubbles: function (ctx) {
      var bars = series(60, 33), r = range(bars), s = scale(ctx, bars.length, r[0], r[1]), g = ctx.g, rr = rng(99);
      candles(ctx, bars, s, { alpha: 0.75 });
      bars.forEach(function (b, i) {
        if (rr() > 0.32) return;
        var buy = rr() > 0.45, size = 5 + Math.pow(rr(), 1.6) * 17;
        var p = b.l + (b.h - b.l) * (buy ? 0.25 + rr() * 0.5 : 0.25 + rr() * 0.5);
        g.globalAlpha = C.bubAlpha || 0.6; g.fillStyle = buy ? C.fill : C.bubSoft || C.soft;
        g.beginPath(); g.arc(s.x(i), s.y(p), size, 0, 7); g.fill();
        g.globalAlpha = 0.9; g.strokeStyle = buy ? C.fillLine : C.softLine; g.lineWidth = 1; g.stroke();
        g.globalAlpha = 1;
        if (size > 15) {
          g.font = '700 11px "IBM Plex Sans", system-ui, sans-serif'; g.fillStyle = C.num; g.textAlign = "center"; g.textBaseline = "middle";
          g.fillText((buy ? "+" : "−") + Math.round(size * 41), s.x(i), s.y(p));
        }
      });
    },

    zigzag: function (ctx) {
      var bars = series(80, 12), r = range(bars), s = scale(ctx, bars.length, r[0], r[1], 0.14, 0.14), rr = rng(5);
      ctx.g.save(); ctx.g.translate(ctx.w * 0.04, 0); ctx.g.scale(0.92, 1);
      candles(ctx, bars, s, { alpha: 0.45 });
      var pts = swings(bars, 6.5);
      for (var i = 1; i < pts.length; i++) {
        var a = pts[i - 1], b = pts[i], up = b.p > a.p;
        seg(ctx, s.x(a.i), s.y(a.p), s.x(b.i), s.y(b.p), up ? C.fill : C.soft, 2.4);
        var d = Math.round((up ? 1 : -1) * (300 + rr() * 2200) * (rr() > 0.82 ? -0.3 : 1));
        tag(ctx, (d > 0 ? "+" : "") + (Math.abs(d) >= 1000 ? (d / 1000).toFixed(1) + "K" : d), s.x(b.i), s.y(b.p),
            d > 0 ? C.onFill : C.onSoft, d > 0 ? C.fill : C.soft, b.hi);
      }
      ctx.g.restore();
    },

    pesavento: function (ctx) {
      var bars = series(70, 44), r = range(bars), s = scale(ctx, bars.length, r[0], r[1], 0.14, 0.2);
      candles(ctx, bars, s, { alpha: 0.6 });
      var pts = swings(bars, 6.5), cols = [C.magenta, C.sky, C.orange, C.lime, C.red, C.gold], labels = [".618", ".5", ".886", "1.0", "1.272", ".786"];
      for (var i = 2; i < pts.length; i++) {
        var a = pts[i - 2], c = pts[i], k = i % cols.length;
        var x1 = s.x(a.i), y1 = s.y(a.p), x2 = s.x(c.i), y2 = s.y(c.p);
        seg(ctx, x1, y1, x2, y2, cols[k], 1.2, [2, 3]);
        tag(ctx, labels[k], (x1 + x2) / 2, (y1 + y2) / 2 + (c.hi ? 8 : -8), cols[k], C.label, c.hi);
      }
      for (var j = 1; j < pts.length; j++)
        seg(ctx, s.x(pts[j - 1].i), s.y(pts[j - 1].p), s.x(pts[j].i), s.y(pts[j].p), C.line, 2.2);
      var g = ctx.g;
      pts.forEach(function (p, n) {
        if (n < 2 || n % 2) return;
        var rad = 5 + (n % 3) * 2;
        g.fillStyle = p.hi ? C.high : C.lime; g.beginPath(); g.arc(s.x(p.i), s.y(p.p), rad, 0, 7); g.fill();
        tag(ctx, "x" + (2 + n % 3), s.x(p.i), s.y(p.p) + (p.hi ? -rad : rad), p.hi ? C.high : C.lime, null, p.hi);
      });
    },

    rsilevels: function (ctx) {
      var bars = series(90, 58), r = range(bars), s = scale(ctx, bars.length, r[0], r[1], 0.1, 0.1), g = ctx.g;
      // each level starts at a swing high or low and runs until a bar closes through it
      var lv = [
        { t0: 0.85, hi: true, c: C.red, w: 3, t: "4H Bear R" }, { t0: 0.31, hi: true, c: C.gold, w: 2, t: "15m Bear R" },
        { t0: 0.46, c: C.lime, w: 3, t: "4H Bull S" }, { t0: 0.66, c: C.level, w: 2, t: "15m H Bull S", dash: true }, { t0: 0.93, c: C.sky, w: 1.5, t: "5m Bull S" }
      ];
      lv.forEach(function (l) {
        var at = Math.round(l.t0 * (bars.length - 1)), k;
        l.i = at;
        for (k = at - 4; k <= Math.min(at + 4, bars.length - 1); k++) if (l.hi ? bars[k].h > bars[l.i].h : bars[k].l < bars[l.i].l) l.i = k;
        l.p = l.hi ? bars[l.i].h : bars[l.i].l;
        for (k = l.i + 1; k < bars.length && (l.hi ? bars[k].c <= l.p : bars[k].c >= l.p); k++);
        l.end = k < bars.length ? s.x(k) : ctx.w;
      });
      candles(ctx, bars, s, { alpha: 0.8 });
      lv.forEach(function (l) {
        var y = s.y(l.p); seg(ctx, s.x(l.i), y, l.end, y, l.c, l.w, l.dash ? [7, 5] : []);
        g.font = '600 12px "IBM Plex Sans", system-ui, sans-serif'; g.fillStyle = l.c; g.textAlign = "right"; g.textBaseline = "bottom";
        if (l.hi) g.fillText(l.t, l.end - (l.end < ctx.w ? 44 : 6), y - 4); else { g.textBaseline = "top"; g.fillText(l.t, l.end - 6, y + 5); }
      });
    },

    ergodic: function (ctx) {
      var n = 110, rr = rng(77), erg = [], v = 0, m = 0;
      for (var i = 0; i < n; i++) { m += (rr() - 0.5) * 3.2; m *= 0.93; v = v * 0.82 + m * 4; erg.push(v); }
      var sig = []; erg.forEach(function (x, i) { sig.push(i ? sig[i - 1] + (x - sig[i - 1]) / 3 : x); });
      var mid = centred(erg, 12), rt = 0, rtr = erg.map(function (x, i) { rt = i ? rt * 0.95 + Math.abs(x - erg[i - 1]) * 0.05 : 1; return rt; });
      var lay = [4.2, 3.5, 2.8, 2.1].map(function (k) {
        return { up: mid.map(function (x, i) { return x + k * rtr[i] * 2.2; }), lo: mid.map(function (x, i) { return x - k * rtr[i] * 2.2; }) };
      });
      var all = [erg]; lay.forEach(function (l) { all.push(l.up, l.lo); });
      var lo = Infinity, hi = -Infinity; all.forEach(function (a) { a.forEach(function (x) { lo = Math.min(lo, x); hi = Math.max(hi, x); }); });
      var s = scale(ctx, n, lo, hi);
      ribbon(ctx, s, lay[0].up, lay[1].up, C.blue1); ribbon(ctx, s, lay[1].up, lay[2].up, C.blue2); ribbon(ctx, s, lay[2].up, lay[3].up, C.blue3);
      ribbon(ctx, s, lay[3].lo, lay[2].lo, C.gray3); ribbon(ctx, s, lay[2].lo, lay[1].lo, C.gray2); ribbon(ctx, s, lay[1].lo, lay[0].lo, C.gray1);
      seg(ctx, 0, s.y(0), ctx.w, s.y(0), C.rule, 1, [4, 4]);
      line(ctx, s, sig, C.gold, 1.2);
      line(ctx, s, erg, C.white, 2);
      // a divergence and a couple of tags
      var a = 0, b = 0;
      for (var j = 20; j < 55; j++) if (erg[j] < erg[a] || !a) a = j;
      for (var k = 62; k < 100; k++) if (erg[k] < erg[b] || !b) b = k;
      seg(ctx, s.x(a), s.y(erg[a]), s.x(b), s.y(erg[b]), C.lime, 2);
      tag(ctx, "Bull", s.x(b), s.y(erg[b]) + 18, C.onTag, C.lime, false);
      tag(ctx, "EXH", s.x(a), s.y(erg[a]) + 18, C.onTag, C.gold, false);
    },

    quantum: function (ctx) {
      var bars = series(80, 64), r = range(bars), mid = (r[0] + r[1]) / 2, span = r[1] - r[0];
      var lv = { mr3: mid + span * 0.46, mr2: mid + span * 0.32, mr1: mid + span * 0.18,
                 ms1: mid - span * 0.18, ms2: mid - span * 0.32, ms3: mid - span * 0.46 };
      var s = scale(ctx, bars.length, lv.ms3 - span * 0.04, lv.mr3 + span * 0.04), g = ctx.g, x0 = s.x(8), x1 = ctx.w;
      var zone = function (a, b, c) { g.fillStyle = c; g.fillRect(x0, s.y(a), x1 - x0, s.y(b) - s.y(a)); };
      zone(lv.mr3, lv.mr2, C.zone1); zone(lv.mr2, lv.mr1, C.zone2);
      zone(lv.ms1, lv.ms2, C.sup1); zone(lv.ms2, lv.ms3, C.sup2);
      candles(ctx, bars, s, { alpha: 0.8 });
      [["MR3", lv.mr3, C.level], ["MR2", lv.mr2, C.level], ["MR1", lv.mr1, C.level],
       ["MS1", lv.ms1, C.sup], ["MS2", lv.ms2, C.sup], ["MS3", lv.ms3, C.sup]].forEach(function (l) {
        var y = s.y(l[1]); seg(ctx, x0, y, x1, y, l[2], 1.4);
        g.font = '600 12px "IBM Plex Sans", system-ui, sans-serif'; g.fillStyle = l[2]; g.textAlign = "right"; g.textBaseline = "bottom";
        g.strokeStyle = C.bg; g.lineWidth = 4; g.lineJoin = "round"; g.strokeText(l[0], ctx.w - 8, y - 3); g.fillText(l[0], ctx.w - 8, y - 3);
      });
      var ys = s.y(mid); seg(ctx, x0, ys, x1, ys, C.sand, 2.6);
      g.font = '700 12px "IBM Plex Sans", system-ui, sans-serif'; g.fillStyle = C.lime; g.textAlign = "right"; g.textBaseline = "bottom";
      g.fillText("SAND", ctx.w - 8, ys - 3);
    },

    autotune: function (ctx) {
      // two finished trades: entry, stop and four take profits
      var raw = [], p = 100, r = rng(5), i;
      for (i = 0; i < 66; i++) {
        var d = i < 9 ? -0.45 : i < 32 ? 0.62 : i < 40 ? 0.05 : i < 60 ? -0.6 : 0.1;
        var o = p, c = o + d + (r() - 0.5) * 1.5;
        raw.push({ o: o, c: c, h: Math.max(o, c) + r() * 0.7, l: Math.min(o, c) - r() * 0.7, v: r() }); p = c;
      }
      var lo = Math.min.apply(null, raw.map(function (b) { return b.l; })) - 3, hi = Math.max.apply(null, raw.map(function (b) { return b.h; })) + 3;
      var s = scale(ctx, raw.length, lo, hi), g = ctx.g;
      function trade(at, dir, risk, step) {
        var en = raw[at].c, st = en - dir * risk, last = en + dir * step * 4, end = at + 1;
        while (end < raw.length - 1 && dir * ((dir > 0 ? raw[end].h : raw[end].l) - last) < 0) end++;
        var x1 = s.x(at), x2 = s.x(end), box = function (a, b, col) { g.fillStyle = col; g.fillRect(x1, Math.min(s.y(a), s.y(b)), x2 - x1, Math.abs(s.y(a) - s.y(b))); };
        box(en, last, C.box); box(en, st, C.boxSoft);
        for (var k = 1; k <= 4; k++) seg(ctx, x1, s.y(en + dir * step * k), x2, s.y(en + dir * step * k), C.level, 1.2);
        seg(ctx, x1, s.y(st), x2, s.y(st), C.stop, 1.8); seg(ctx, x1, s.y(en), x2, s.y(en), C.lime, 1.6);
        return function () {
          tag(dir > 0 ? "BUY" : "SELL", x1, s.y(st) + dir * 14, C.white, C.bg); tag("Profit", x2, s.y(last) - dir * 14, C.fill, C.onFill);
        };
      }
      function tag(t, x, y, bg, fg) {
        g.font = '700 12px "IBM Plex Sans", system-ui, sans-serif'; var w = g.measureText(t).width + 14;
        g.fillStyle = bg; roundRect(g, x - w / 2, y - 9, w, 18, 5); g.fill();
        g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(t, x, y + 0.5);
      }
      var a = trade(12, 1, 2.6, 2.1), b = trade(42, -1, 2.6, 2.1);
      candles(ctx, raw, s);
      a(); b();
    },

    copier: function (ctx) {
      // master trades (top) copied to a follower (middle) and reversed on another (bottom)
      var g = ctx.g, w = ctx.w, h = ctx.h, n = 60, rows = 3, gap = h * 0.04, ph = (h - gap * (rows + 1)) / rows;
      var px = series(n, 21).map(function (b) { return b.c; });
      var lo = Math.min.apply(null, px), hi = Math.max.apply(null, px);
      var trades = [{ i: 9, long: true }, { i: 24, flat: true }, { i: 33, long: false }, { i: 47, flat: true }];
      var names = ["MASTER", "FOLLOWER  ×1", "FOLLOWER  ×−1"], cols = [C.white, C.fill, C.softLine];
      var xs = function (i) { return w * 0.06 + (i / (n - 1)) * w * 0.88; };
      for (var r = 0; r < rows; r++) {
        var top = gap + r * (ph + gap), ys = function (v) { return top + ph * 0.18 + (1 - (v - lo) / (hi - lo)) * ph * 0.7; };
        g.fillStyle = C.pane; roundRect(g, w * 0.03, top, w * 0.94, ph, 10); g.fill();
        g.font = '700 12px "IBM Plex Sans", system-ui, sans-serif'; g.fillStyle = cols[r]; g.textAlign = "left"; g.textBaseline = "top";
        g.fillText(names[r], w * 0.05, top + 8);
        g.strokeStyle = C.path; g.lineWidth = 1.6; g.beginPath();
        px.forEach(function (v, i) { g[i ? "lineTo" : "moveTo"](xs(i), ys(v)); }); g.stroke();
        trades.forEach(function (t) {
          var x = xs(t.i), y = ys(px[t.i]);
          if (t.flat) { g.fillStyle = C.white; g.fillRect(x - 4, y - 4, 8, 8); return; }
          var up = r === 2 ? !t.long : t.long;
          g.fillStyle = up ? C.fill : C.soft; g.beginPath();
          if (up) { g.moveTo(x, y + 4); g.lineTo(x - 7, y + 16); g.lineTo(x + 7, y + 16); }
          else    { g.moveTo(x, y - 4); g.lineTo(x - 7, y - 16); g.lineTo(x + 7, y - 16); }
          g.fill();
          if (r > 0) seg(ctx, x, top - gap, x, top + 4, C.level, 1.2, [3, 3]);
        });
      }
    }
  };

  function draw(canvas) {
    var fn = ART[canvas.getAttribute("data-art")];
    if (!fn || !canvas.clientWidth) return;   // hidden pictures are drawn when they are shown
    fn(setup(canvas));
  }

  function drawAll() {
    var list = document.querySelectorAll("canvas[data-art]");
    for (var i = 0; i < list.length; i++) draw(list[i]);
  }

  window.CGArt = { draw: draw, drawAll: drawAll };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawAll);
  var t;
  window.addEventListener("resize", function () { clearTimeout(t); t = setTimeout(drawAll, 120); });
})();
