// Shared code for the trade journal and the admin dashboard.
(function () {
  "use strict";
  var CFG = window.CG_JOURNAL;

  var sb = window.supabase.createClient(CFG.supabaseUrl, CFG.publishableKey, {
    auth: { flowType: "pkce", detectSessionInUrl: true, persistSession: true, autoRefreshToken: true }
  });

  // Dollar value of one point per contract, for instruments the indicator didn't report a value for.
  var POINT = {
    ES: 50, MES: 5, NQ: 20, MNQ: 2, YM: 5, MYM: 0.5, RTY: 50, M2K: 5,
    CL: 1000, MCL: 100, QM: 500, NG: 10000, GC: 100, MGC: 10, SI: 5000, SIL: 1000, HG: 25000,
    ZB: 1000, ZN: 1000, ZF: 1000, ZT: 2000, UB: 1000,
    "6E": 125000, "6J": 12500000, "6B": 62500, "6A": 100000, "6C": 100000, M6E: 12500
  };

  function pointValue(instrument, details) {
    if (details && details.pointValue) return details.pointValue;
    var root = String(instrument || "").split(" ")[0];
    return POINT[root] || 1;
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function money(v) {
    if (v == null || isNaN(v)) return "–";
    var s = Math.abs(v).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return (v < 0 ? "-$" : "$") + s;
  }

  function moneyCls(v) { return v > 0 ? "pos" : v < 0 ? "neg" : "muted"; }

  function price(p) {
    if (p == null) return "–";
    return Number(p).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 5 });
  }

  function when(t) {
    if (!t) return "–";
    var d = new Date(t);
    var today = new Date();
    var sameDay = d.toDateString() === today.toDateString();
    return sameDay
      ? d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit", second: "2-digit" })
      : d.toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  }

  function ago(t) {
    if (!t) return "never";
    var s = Math.max(0, (Date.now() - new Date(t).getTime()) / 1000);
    if (s < 60) return Math.round(s) + "s ago";
    if (s < 3600) return Math.round(s / 60) + "m ago";
    if (s < 86400) return Math.round(s / 3600) + "h ago";
    return Math.round(s / 86400) + "d ago";
  }

  function duration(ms) {
    var s = Math.round(ms / 1000);
    if (s < 60) return s + "s";
    if (s < 3600) return Math.floor(s / 60) + "m " + (s % 60) + "s";
    return Math.floor(s / 3600) + "h " + Math.floor((s % 3600) / 60) + "m";
  }

  // A device counts as online if it sent a heartbeat in the last 3 minutes (it sends one every minute).
  function online(lastSeen) { return lastSeen && (Date.now() - new Date(lastSeen).getTime()) < 180000; }

  function isBuy(action) { return action === "Buy" || action === "BuyToCover"; }

  // Turn fills into round-trip trades (flat -> position -> flat), FIFO, per account + instrument.
  function buildTrades(events) {
    // Option fills are tracked in the Options section (options_positions), not as futures trades.
    var fills = events.filter(function (e) {
      return e.event_type === "fill" && e.quantity > 0 && e.price != null && !(e.details && e.details.assetType === "option");
    })
      .sort(function (a, b) { return new Date(a.occurred_at) - new Date(b.occurred_at) || a.id - b.id; });

    var books = {}, trades = [];
    fills.forEach(function (f) {
      var key = f.user_id + "|" + f.account + "|" + f.instrument;
      var bk = books[key] || (books[key] = { pos: 0, lots: [], trade: null });
      var dir = isBuy(f.action) ? 1 : -1;
      var qty = f.quantity, pv = pointValue(f.instrument, f.details);

      // The indicator reports the position just before each fill. If that differs from what the
      // journal has seen (e.g. the position was opened before reporting started), rebuild it.
      var before = f.details && typeof f.details.posBefore === "number" ? f.details.posBefore : null;
      if (before !== null && before !== bk.pos) {
        bk.lots = []; bk.trade = null; bk.pos = 0;
        if (before !== 0) {
          var bdir = before > 0 ? 1 : -1, bq = Math.abs(before), bp = f.details.avgBefore || f.price;
          bk.trade = {
            user_id: f.user_id, account: f.account, instrument: f.instrument,
            side: bdir > 0 ? "Long" : "Short", dir: bdir, opened: null, closed: null,
            entryQty: bq, entryValue: bq * bp, exitQty: 0, exitValue: 0, maxQty: bq, pnl: 0, fills: 0, open: true,
            preexisting: true   // entry happened before the journal was connected
          };
          bk.lots.push({ q: bq, p: bp });
          bk.pos = before;
        }
      }

      while (qty > 0) {
        if (bk.pos === 0 || Math.sign(bk.pos) === dir) {
          if (bk.pos === 0) {
            bk.trade = {
              user_id: f.user_id, account: f.account, instrument: f.instrument,
              side: dir > 0 ? "Long" : "Short", dir: dir, opened: f.occurred_at, closed: null,
              entryQty: 0, entryValue: 0, exitQty: 0, exitValue: 0, maxQty: 0, pnl: 0, fills: 0, open: true
            };
          }
          bk.lots.push({ q: qty, p: f.price });
          bk.trade.entryQty += qty; bk.trade.entryValue += qty * f.price;
          bk.pos += dir * qty;
          bk.trade.maxQty = Math.max(bk.trade.maxQty, Math.abs(bk.pos));
          bk.trade.fills++;
          qty = 0;
        } else {
          var lot = bk.lots[0], take = Math.min(lot.q, qty), t = bk.trade;
          t.pnl += (f.price - lot.p) * take * t.dir * pv;
          t.exitQty += take; t.exitValue += take * f.price;
          lot.q -= take; qty -= take; bk.pos += dir * take;
          if (lot.q === 0) bk.lots.shift();
          if (bk.pos === 0) {
            t.fills++; t.closed = f.occurred_at; t.open = false;
            trades.push(t); bk.trade = null; bk.lots = [];
          }
          // any quantity left over reverses the position and opens a new trade on the next loop
        }
      }
    });

    Object.keys(books).forEach(function (k) { if (books[k].trade) trades.push(books[k].trade); });
    trades.forEach(function (t) {
      t.entry = t.entryQty ? t.entryValue / t.entryQty : null;
      t.exit = t.exitQty ? t.exitValue / t.exitQty : null;
    });
    return trades.sort(function (a, b) { return new Date(b.closed || b.opened) - new Date(a.closed || a.opened); });
  }

  function stats(trades) {
    var today = new Date().toDateString(), closed = trades.filter(function (t) { return !t.open; });
    var todays = closed.filter(function (t) { return new Date(t.closed).toDateString() === today; });
    var wins = closed.filter(function (t) { return t.pnl > 0; }).length;
    return {
      todayPnl: todays.reduce(function (s, t) { return s + t.pnl; }, 0),
      todayCount: todays.length,
      netPnl: closed.reduce(function (s, t) { return s + t.pnl; }, 0),
      winRate: closed.length ? Math.round(100 * wins / closed.length) : null,
      count: closed.length
    };
  }

  // Positions with contracts that no live stop protects.
  function unprotected(p) {
    if (!p || p.side === "flat" || !p.quantity) return 0;
    var covered = (p.brackets || []).reduce(function (s, b) { return s + (b.stopLive ? (b.qty || 0) : 0); }, 0);
    return Math.max(0, p.quantity - covered);
  }

  function bracketsHtml(p) {
    if (!p.brackets || !p.brackets.length) return '<span class="faint">none</span>';
    return p.brackets.map(function (b) {
      return '<span class="bk">#' + b.n + " ×" + b.qty + " · SL <b>" + (b.stop != null ? price(b.stop) : "–") + "</b>" +
        (b.stop != null && !b.stopLive ? " (on fill)" : "") + " · TP <b>" + (b.target != null ? price(b.target) : "–") + "</b>" +
        (b.target != null && !b.targetLive ? " (on fill)" : "") + "</span>";
    }).join("");
  }

  function sideHtml(side) {
    var s = String(side || "").toLowerCase();
    return '<span class="pill ' + (s === "long" ? "long" : s === "short" ? "short" : "") + '">' + esc(side) + "</span>";
  }

  var EVENT_LABEL = {
    fill: "Fill", order_submitted: "Order placed", order_changed: "Order moved", order_cancelled: "Order cancelled",
    order_rejected: "Order rejected", position: "Position", error: "Error", connected: "Connected", disconnected: "Disconnected"
  };

  // Orders the journal placed (NinjaTrader names them CGJournal; older versions CGHedge / CGJournalEntry).
  function orderName(n) {
    if (!n) return "";
    if (/^CGJournalTrade$/i.test(n)) return "Journal trade";
    return /^(CGJournal|CGJournalEntry|CGHedge)$/i.test(n) || /^CGJournal-/i.test(n) ? "Hedge" : n;
  }

  function eventRow(e, emailFor) {
    var px = e.event_type === "fill" ? e.price : (e.stop_price != null ? e.stop_price : e.limit_price);
    var label = EVENT_LABEL[e.event_type] || e.event_type;
    var cls = e.event_type === "order_rejected" || e.event_type === "error" ? "pill bad" : e.event_type === "fill" ? "pill long" : "pill";
    var comment = e.details && e.details.comment ? '<span class="bk neg">' + esc(e.details.comment) + "</span>" : "";
    return "<tr>" +
      "<td>" + esc(when(e.occurred_at)) + "</td>" +
      (emailFor ? "<td>" + esc(emailFor(e.user_id)) + "</td>" : "") +
      '<td><span class="' + cls + '">' + esc(label) + "</span>" + comment + "</td>" +
      "<td>" + esc(e.instrument) + '<span class="bk">' + esc(e.account) + "</span></td>" +
      "<td>" + esc(orderName(e.order_name)) + '<span class="bk">' + esc([e.action, e.order_type].filter(Boolean).join(" ")) + "</span></td>" +
      '<td class="num">' + (e.quantity != null ? esc(e.quantity) : "–") + "</td>" +
      '<td class="num">' + price(px) + "</td></tr>";
  }

  // Shows the email sign-in form until there is a session, then calls onReady(session).
  // The email has a link and a code. The code is for the Home Screen app on iPhone, which can't
  // receive the link (links open in Safari, which keeps a separate sign-in).
  function requireSession(root, onReady) {
    function form() {
      root.innerHTML =
        '<form class="jr-box jr-signin" id="jr-signin">' +
        '<h2 style="margin:0 0 6px">Sign in</h2>' +
        '<p class="muted" style="margin:0 0 10px">Use the email you connected NinjaTrader with. We\'ll email you a sign-in link and code.</p>' +
        '<input type="email" id="jr-email" required autocomplete="email" placeholder="you@example.com">' +
        '<button class="btn btn-primary" type="submit" id="jr-send">Email me a sign-in code</button>' +
        '<div id="jr-codebox" hidden>' +
          '<input type="text" id="jr-code" inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="Code from the email">' +
          '<button class="btn btn-primary" type="button" id="jr-verify">Sign in</button>' +
        "</div>" +
        '<div id="jr-msg" class="jr-msg" hidden></div>' +
        '<p class="faint" style="font-size:14px;margin:14px 0 0">Type the code here, or open the link in this same browser. New here? Click <b>Journal: Connect</b> on a chart with CrazyGoodDragBracket first.</p>' +
        "</form>";
      var f = document.getElementById("jr-signin"), msg = document.getElementById("jr-msg"), btn = document.getElementById("jr-send");
      var codebox = document.getElementById("jr-codebox"), code = document.getElementById("jr-code"), verify = document.getElementById("jr-verify");
      function say(cls, text) { msg.hidden = false; msg.className = "jr-msg " + cls; msg.textContent = text; }
      f.addEventListener("submit", function (ev) {
        ev.preventDefault();
        var email = document.getElementById("jr-email").value.trim();
        btn.disabled = true; btn.textContent = "Sending…";
        sb.auth.signInWithOtp({ email: email, options: { emailRedirectTo: location.origin + location.pathname, shouldCreateUser: false } })
          .then(function (r) {
            if (r.error) {
              say("err", /signups not allowed|not found/i.test(r.error.message)
                ? "No journal found for that email. Connect NinjaTrader first from the chart."
                : r.error.status === 429 ? "Too many sign-in emails were sent recently. Please wait a few minutes." : r.error.message);
              btn.disabled = false; btn.textContent = "Email me a sign-in code";
            } else {
              say("ok", "Check your inbox. Type the code below (or open the link in this browser).");
              btn.textContent = "Sent · send again"; btn.disabled = false;
              codebox.hidden = false; code.focus();
            }
          });
      });
      function doVerify() {
        var email = document.getElementById("jr-email").value.trim(), token = code.value.replace(/\D/g, "");
        if (token.length < 6) { say("err", "Enter the code from the email."); return; }
        verify.disabled = true; verify.textContent = "Signing in…";
        sb.auth.verifyOtp({ email: email, token: token, type: "email" }).then(function (r) {
          verify.disabled = false; verify.textContent = "Sign in";
          if (r.error) say("err", /expired|invalid/i.test(r.error.message)
            ? "That code didn't work or has expired. Send a new one." : r.error.message);
        });
      }
      verify.addEventListener("click", doVerify);
      code.addEventListener("keydown", function (ev) { if (ev.key === "Enter") { ev.preventDefault(); doVerify(); } });
    }

    var started = false;
    function go(session) {
      if (session && !started) { started = true; onReady(session); }
      if (!session) { started = false; form(); }
    }
    sb.auth.getSession().then(function (r) { go(r.data.session); });
    sb.auth.onAuthStateChange(function (evt, session) {
      if (evt === "SIGNED_IN" || evt === "SIGNED_OUT") go(session);
    });
  }

  // ---------- Push notifications ----------
  function b64ToBytes(b64) {
    var pad = "=".repeat((4 - b64.length % 4) % 4), raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
    var out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }
  function pushCall(body) {
    return sb.auth.getSession().then(function (r) {
      var s = r.data && r.data.session;
      return fetch(CFG.supabaseUrl + "/functions/v1/push", { method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + (s ? s.access_token : "") },
        body: JSON.stringify(body) }).then(function (x) { return x.json(); });
    });
  }
  // Adds an "Alerts" button to el: turn notifications on/off for this device, and send a test.
  function notifyButton(el) {
    var ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    var standalone = window.navigator.standalone || (window.matchMedia && matchMedia("(display-mode: standalone)").matches);
    var b = document.createElement("button");
    b.type = "button"; b.id = "notify-btn";
    el.insertBefore(b, el.querySelector("#signout"));
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
      if (ios && !standalone) { b.textContent = "Alerts"; b.onclick = function () { alert("To get alerts on iPhone, add the journal to your Home Screen first (Share → Add to Home Screen), then open it from there."); }; }
      else b.remove();
      return;
    }
    function current() {
      return navigator.serviceWorker.ready.then(function (reg) { return reg.pushManager.getSubscription(); });
    }
    function show(sub) { b.textContent = sub ? "Alerts on · test" : "Turn on alerts"; b.dataset.on = sub ? "1" : ""; }
    current().then(show);
    b.onclick = function () {
      if (b.dataset.on) {
        b.textContent = "Sending test…";
        pushCall({ action: "test" }).then(function (r) {
          b.textContent = r && r.sent ? "Test sent ✓" : "Test failed";
          setTimeout(function () { current().then(show); }, 2500);
        });
        return;
      }
      b.textContent = "Turning on…";
      Notification.requestPermission().then(function (perm) {
        if (perm !== "granted") { b.textContent = "Alerts blocked"; return; }
        return fetch(CFG.supabaseUrl + "/functions/v1/push").then(function (x) { return x.json(); }).then(function (k) {
          return navigator.serviceWorker.ready.then(function (reg) {
            return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(k.publicKey) });
          });
        }).then(function (sub) {
          return pushCall({ action: "subscribe", subscription: sub.toJSON() }).then(function () {
            show(sub);
            return pushCall({ action: "test" });
          });
        });
      }).catch(function (e) { b.textContent = "Couldn't turn on alerts"; console.log(e); });
    };
    // Long-press / right-click to turn alerts off on this device.
    b.oncontextmenu = function (ev) {
      ev.preventDefault();
      current().then(function (sub) {
        if (!sub) return;
        pushCall({ action: "unsubscribe", endpoint: sub.endpoint }).then(function () { return sub.unsubscribe(); }).then(function () { show(null); });
      });
    };
  }

  // On iPhone Safari (not yet installed), a one-time tip to add the journal to the Home Screen.
  function installHint(root) {
    var ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    var standalone = window.navigator.standalone || (window.matchMedia && matchMedia("(display-mode: standalone)").matches);
    var dismissed = false;
    try { dismissed = localStorage.getItem("cg-install-hint") === "1"; } catch (e) {}
    if (!ios || standalone || dismissed) return;
    var d = document.createElement("div");
    d.className = "jr-install";
    d.innerHTML = '<img src="assets/img/apple-touch-icon.png" alt=""><div><b>Get the journal app</b><br>' +
      'Tap <b>Share</b> <span aria-hidden="true">⬆︎</span> then <b>Add to Home Screen</b>.</div><button type="button" aria-label="Dismiss">✕</button>';
    d.querySelector("button").onclick = function () {
      d.remove();
      try { localStorage.setItem("cg-install-hint", "1"); } catch (e) {}
    };
    root.insertBefore(d, root.firstChild);
  }

  function signOutButton(el) {
    el.addEventListener("click", function () { sb.auth.signOut().then(function () { location.reload(); }); });
  }

  // Re-run fn shortly after any change to the given tables (debounced).
  function live(channelName, tables, fn) {
    var timer = null, ch = sb.channel(channelName);
    tables.forEach(function (t) {
      ch.on("postgres_changes", { event: "*", schema: "public", table: t }, function () {
        clearTimeout(timer); timer = setTimeout(fn, 600);
      });
    });
    ch.subscribe();
    setInterval(fn, 60000);   // also refresh "online" dots and times every minute
  }

  window.CGJ = {
    functionsUrl: CFG.supabaseUrl + "/functions/v1",
    sb: sb, esc: esc, money: money, moneyCls: moneyCls, price: price, when: when, ago: ago, duration: duration,
    online: online, buildTrades: buildTrades, stats: stats, unprotected: unprotected, bracketsHtml: bracketsHtml,
    sideHtml: sideHtml, eventRow: eventRow, requireSession: requireSession, signOutButton: signOutButton, installHint: installHint, notifyButton: notifyButton, live: live
  };
})();
