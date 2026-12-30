// Options positions (bought calls/puts) for the trade journal.
// Entered by hand here; the Drag Bracket draws open ones on ES / NQ / RTY charts.
(function () {
  "use strict";
  var J = window.CGJ, sb = J.sb, esc = J.esc;
  var TICKERS = ["SPY", "QQQ", "SPX", "NDX", "IWM"];
  var CHART = { SPY: "ES / MES", SPX: "ES / MES", QQQ: "NQ / MNQ", NDX: "NQ / MNQ", IWM: "RTY / M2K" };

  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function localDate(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function localDateTime(d) { return localDate(d) + "T" + pad(d.getHours()) + ":" + pad(d.getMinutes()); }
  function expLabel(s) {
    var p = String(s).split("-");
    return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString([], { month: "short", day: "numeric" });
  }
  function dte(s) {
    var p = String(s).split("-"), e = new Date(+p[0], +p[1] - 1, +p[2]), t = new Date();
    t.setHours(0, 0, 0, 0);
    return Math.round((e - t) / 86400000);
  }
  function num(v) { return Number(v).toLocaleString(undefined, { maximumFractionDigits: 2 }); }
  function label(o) { return o.underlying + " " + num(o.strike) + o.opt_right; }
  function chartText(o) { return CHART[o.underlying] ? "on " + CHART[o.underlying] + " charts" : "no futures chart"; }
  function hedgeText(o) {
    if (o.hedge_instrument && o.hedge_closed_at && !o.closed_at && o.source === "robinhood")
      return " · hedge closed in NinjaTrader: sell this on Robinhood";
    if (!o.hedge_instrument || o.hedge_closed_at || !o.hedge_qty) return "";
    return " · hedge: " + (o.opt_right === "C" ? "short " : "long ") + o.hedge_qty + " " + String(o.hedge_instrument).split(" ")[0];
  }
  function srcBadge(o) {
    if (o.source === "quantower") return ' <span class="op-auto" title="Logged automatically from Quantower">auto</span>';
    if (o.source === "robinhood") return ' <span class="op-auto" title="Imported from your Robinhood email">auto · RH</span>';
    return "";
  }
  function pnl(o) { return o.exit_premium == null ? null : (o.exit_premium - o.premium) * 100 * o.contracts; }

  // onChange(closedRows, includeInTotals) runs after every load and when the toggle changes.
  // Underlying price at a moment (1-minute data, last ~30 days), via the price-at function.
  function lookupPrice(symbol, iso) {
    return sb.auth.getSession().then(function (r) {
      var s = r.data && r.data.session;
      if (!s) return null;
      return fetch(J.functionsUrl + "/price-at?symbol=" + encodeURIComponent(symbol) + "&at=" + encodeURIComponent(iso),
                   { headers: { Authorization: "Bearer " + s.access_token } })
        .then(function (x) { return x.ok ? x.json() : null; })
        .then(function (j) { return j && j.price ? j.price : null; });
    }).catch(function () { return null; });
  }

  function mount(box, uid, onChange) {
    box.innerHTML =
      '<h2>Options <span class="sub">bought calls &amp; puts · logged from Quantower, Robinhood emails, or by hand</span>' +
      '<label class="op-toggle" title="Count closed options trades in Today, Trades today, Win rate and Net P&amp;L at the top of the page">' +
        '<input type="checkbox" id="op-incl"> Include in totals</label>' +
      '<button class="jr-mini" id="op-rh-btn" type="button">Robinhood import</button>' +
      '<button class="jr-mini" id="op-add-btn" type="button">+ Add position</button></h2>' +
      '<div class="op-rh" id="op-rh" hidden></div>' +
      '<form class="op-form" id="op-form" hidden>' +
        '<label>Ticker<select id="op-und">' + TICKERS.map(function (t) { return "<option>" + t + "</option>"; }).join("") + "</select></label>" +
        '<label>Type<select id="op-right"><option value="C">Call</option><option value="P">Put</option></select></label>' +
        '<label>Strike<input id="op-strike" type="number" step="0.5" min="0" required></label>' +
        '<label>Expiration<input id="op-exp" type="date" required></label>' +
        '<label>Contracts<input id="op-qty" type="number" step="1" min="1" value="1" required></label>' +
        '<label>Price paid<input id="op-prem" type="number" step="0.01" min="0.01" placeholder="e.g. 1.25" required></label>' +
        '<label><span id="op-und-lbl">SPY</span> price when bought<input id="op-upx" type="number" step="0.01" min="0" required></label>' +
        '<label>Time bought<input id="op-time" type="datetime-local" required></label>' +
        '<div class="op-actions"><button class="btn btn-primary" type="submit" id="op-save">Save</button>' +
        '<button class="jr-mini" type="button" id="op-cancel">Cancel</button><span class="faint" id="op-chart"></span></div>' +
        '<div class="jr-msg err" id="op-err" hidden></div>' +
      "</form>" +
      '<div id="op-sum" class="op-sum"></div>' +
      '<div class="jr-scroll" id="op-open"></div>' +
      '<div class="jr-scroll" id="op-closed"></div>';

    var form = box.querySelector("#op-form"), err = box.querySelector("#op-err");
    var und = box.querySelector("#op-und");
    function syncUnd() {
      box.querySelector("#op-und-lbl").textContent = und.value;
      box.querySelector("#op-chart").textContent = "Shows on " + CHART[und.value] + " charts";
    }
    und.addEventListener("change", syncUnd);

    // Fill "price when bought" automatically from the ticker and time (still editable).
    var upx = box.querySelector("#op-upx"), upxAuto = true, lookupSeq = 0;
    upx.addEventListener("input", function () { upxAuto = upx.value === ""; });
    function autoPrice() {
      var tv = box.querySelector("#op-time").value;
      if (!upxAuto || !tv) return;
      var seq = ++lookupSeq;
      upx.placeholder = "looking up…";
      lookupPrice(und.value, new Date(tv).toISOString()).then(function (p) {
        if (seq !== lookupSeq || !upxAuto) return;
        upx.placeholder = p ? "" : "not found, type it";
        if (p) upx.value = p;
      });
    }
    und.addEventListener("change", autoPrice);
    box.querySelector("#op-time").addEventListener("change", autoPrice);
    und.addEventListener("input", syncUnd);
    form.addEventListener("reset", function () { setTimeout(syncUnd, 0); });

    // "Include in totals" is saved on the profile so it follows you to every device.
    var incl = box.querySelector("#op-incl"), include = false, lastClosed = [];
    function notify() { if (onChange) onChange(lastClosed, include); }
    sb.from("profiles").select("include_options_in_totals").eq("id", uid).single().then(function (r) {
      include = !!(r.data && r.data.include_options_in_totals);
      incl.checked = include; notify();
    });
    incl.addEventListener("change", function () {
      include = incl.checked; notify();
      sb.from("profiles").update({ include_options_in_totals: include }).eq("id", uid).then(function (r) {
        if (r.error) { include = !include; incl.checked = include; notify(); }
      });
    });

    // ---------- Robinhood import (Gmail script -> rh-import edge function) ----------
    var rh = box.querySelector("#op-rh");
    box.querySelector("#op-rh-btn").addEventListener("click", function () {
      if (!rh.hidden) { rh.hidden = true; return; }
      rh.hidden = false; showRh();
    });
    function showRh(newKey) {
      sb.from("import_keys").select("created_at,last_used_at").eq("user_id", uid).eq("label", "robinhood").maybeSingle().then(function (r) {
        var k = r.data;
        var status = !k ? "Not set up yet."
          : "Import key created " + esc(J.when(k.created_at)) + " · " +
            (k.last_used_at ? "last import " + esc(J.when(k.last_used_at)) : "no imports yet");
        rh.innerHTML =
          "<h3 class='op-h3'>Robinhood auto-import</h3>" +
          "<p class='faint'>A small script in your Google account checks Gmail every minute for Robinhood " +
          "“Option order executed” emails and logs them here (buys open, sells close). Nothing else in your mail is read or sent.</p>" +
          "<p>" + status + "</p>" +
          (newKey ? rhSteps(newKey) : "") +
          "<div class='op-actions'>" +
            '<button class="btn btn-primary" type="button" id="op-rh-new">' + (k ? "Replace key &amp; get new script" : "Set up") + "</button>" +
            (k ? '<button class="jr-mini" type="button" id="op-rh-off">Turn off</button>' : "") +
          "</div><div class='jr-msg err' id='op-rh-err' hidden></div>";
        rh.querySelector("#op-rh-new").onclick = createKey;
        var off = rh.querySelector("#op-rh-off");
        if (off) off.onclick = function () {
          if (off.textContent !== "Sure?") { off.textContent = "Sure?"; off.classList.add("danger"); return; }
          sb.from("import_keys").delete().eq("user_id", uid).eq("label", "robinhood").then(function () { showRh(); });
        };
        var copy = rh.querySelector("#op-rh-copy");
        if (copy) copy.onclick = function () {
          var ta = rh.querySelector("#op-rh-code");
          ta.select();
          (navigator.clipboard ? navigator.clipboard.writeText(ta.value) : Promise.reject()).then(
            function () { copy.textContent = "Copied"; }, function () { document.execCommand("copy"); copy.textContent = "Copied"; });
        };
      });
    }
    function createKey() {
      var bytes = new Uint8Array(32); crypto.getRandomValues(bytes);
      var key = "cgi_" + Array.from(bytes).map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
      crypto.subtle.digest("SHA-256", new TextEncoder().encode(key)).then(function (d) {
        var hash = Array.from(new Uint8Array(d)).map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
        return sb.from("import_keys").upsert({ user_id: uid, label: "robinhood", key_hash: hash, created_at: new Date().toISOString(), last_used_at: null },
                                             { onConflict: "user_id,label" });
      }).then(function (r) {
        if (r && r.error) { var e = rh.querySelector("#op-rh-err"); e.textContent = r.error.message; e.hidden = false; return; }
        showRh(key);
      });
    }
    function rhSteps(key) {
      return "<ol class='op-steps'>" +
        "<li>Open <a href='https://script.google.com/home/projects/create' target='_blank' rel='noopener'>script.google.com → New project</a> " +
          "while signed in to the Gmail account that gets your Robinhood emails.</li>" +
        "<li>Delete the sample code, paste the script below, and click <b>Save</b>.</li>" +
        "<li>Choose <b>setup</b> in the function menu at the top, click <b>Run</b>, and allow access when Google asks.</li>" +
        "</ol>" +
        "<p class='faint'>This key is shown only once and is inside the script. Anyone with the script could add trades to your journal, so don't share it. " +
        "Replacing the key stops the old script.</p>" +
        "<textarea class='op-code' id='op-rh-code' readonly spellcheck='false'>" + esc(rhScript(key)) + "</textarea>" +
        "<div class='op-actions'><button class='jr-mini' type='button' id='op-rh-copy'>Copy script</button></div>";
    }
    function rhScript(key) {
      return [
        "// Crazy Good journal: imports Robinhood option fills from Gmail every minute.",
        "// Only reads Robinhood 'Option order executed' emails. Run setup() once.",
        "var JOURNAL = '" + J.functionsUrl + "/rh-import';",
        "var KEY = '" + key + "';",
        "",
        "function setup() {",
        "  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });",
        "  ScriptApp.newTrigger('importRobinhood').timeBased().everyMinutes(1).create();",
        "  importRobinhood();",
        "}",
        "",
        "function importRobinhood() {",
        "  var props = PropertiesService.getScriptProperties();",
        "  var done = JSON.parse(props.getProperty('done') || '[]');",
        "  var threads = GmailApp.search('from:robinhood.com \"Option order executed\" newer_than:3d', 0, 30);",
        "  threads.forEach(function (th) {",
        "    th.getMessages().forEach(function (m) {",
        "      var id = m.getId();",
        "      if (done.indexOf(id) >= 0) return;",
        "      var r = UrlFetchApp.fetch(JOURNAL, { method: 'post', contentType: 'application/json', muteHttpExceptions: true,",
        "        payload: JSON.stringify({ key: KEY, id: id, text: m.getPlainBody() }) });",
        "      if (r.getResponseCode() === 200) done.push(id);",
        "      else console.log(r.getResponseCode() + ' ' + r.getContentText());",
        "    });",
        "  });",
        "  props.setProperty('done', JSON.stringify(done.slice(-300)));",
        "}"
      ].join("\n");
    }

    box.querySelector("#op-add-btn").addEventListener("click", function () {
      var now = new Date();
      box.querySelector("#op-exp").value = localDate(now);
      box.querySelector("#op-time").value = localDateTime(now);
      err.hidden = true; form.hidden = false; syncUnd();
      upxAuto = true; upx.value = ""; autoPrice();
      box.querySelector("#op-strike").focus();
    });
    box.querySelector("#op-cancel").addEventListener("click", function () { form.hidden = true; });

    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var v = function (id) { return box.querySelector(id).value; };
      var row = {
        user_id: uid, underlying: v("#op-und"), opt_right: v("#op-right"), strike: +v("#op-strike"),
        expiry: v("#op-exp"), contracts: +v("#op-qty"), premium: +v("#op-prem"),
        underlying_at_entry: +v("#op-upx"), opened_at: new Date(v("#op-time")).toISOString()
      };
      var save = box.querySelector("#op-save");
      save.disabled = true;
      sb.from("options_positions").insert(row).then(function (r) {
        save.disabled = false;
        if (r.error) { err.textContent = r.error.message; err.hidden = false; return; }
        form.reset(); form.hidden = true; load(true);
      });
    });

    function update(id, fields) {
      fields.updated_at = new Date().toISOString();
      return sb.from("options_positions").update(fields).eq("id", id).then(function (r) {
        if (r.error) alertRow(id, r.error.message); else load(true);
      });
    }
    function alertRow(id, msg) {
      var c = box.querySelector('[data-cell="' + id + '"]');
      if (c) c.innerHTML = '<span class="neg">' + esc(msg) + "</span>";
    }

    // Row buttons: Close (enter exit price), Expired (exit at 0), Delete (two clicks).
    box.addEventListener("click", function (ev) {
      var b = ev.target.closest("button[data-act]");
      if (!b) return;
      var id = +b.getAttribute("data-id"), act = b.getAttribute("data-act");
      var cell = box.querySelector('[data-cell="' + id + '"]');
      if (act === "close") {
        cell.innerHTML = '<input class="op-exit" type="number" step="0.01" min="0" placeholder="Sold at">' +
          '<button class="jr-mini" data-act="save-exit" data-id="' + id + '">Save</button>' +
          '<button class="jr-mini" data-act="cancel" data-id="' + id + '">✕</button>';
        cell.querySelector("input").focus();
      } else if (act === "save-exit") {
        var px = cell.querySelector("input").value;
        if (px === "" || isNaN(+px)) return;
        update(id, { exit_premium: +px, closed_at: new Date().toISOString() });
      } else if (act === "expired") {
        var o = byId[id], p = String(o.expiry).split("-");
        var close = new Date(+p[0], +p[1] - 1, +p[2], 16, 0);   // shown as expiry day close (local)
        update(id, { exit_premium: 0, closed_at: (close < new Date() ? close : new Date()).toISOString() });
      } else if (act === "delete") {
        b.setAttribute("data-act", "delete-yes"); b.textContent = "Delete?"; b.classList.add("danger");
      } else if (act === "delete-yes") {
        sb.from("options_positions").delete().eq("id", id).then(function (r) {
          if (r.error) alertRow(id, r.error.message); else load(true);
        });
      } else if (act === "reopen") {
        update(id, { exit_premium: null, closed_at: null });
      } else if (act === "und") {
        var ou = byId[id];
        cell.innerHTML = '<input class="op-exit" type="number" step="0.01" min="0" placeholder="looking up…">' +
          '<button class="jr-mini" data-act="save-und" data-id="' + id + '">Save</button>' +
          '<button class="jr-mini" data-act="cancel" data-id="' + id + '">✕</button>';
        var inp = cell.querySelector("input");
        inp.focus();
        lookupPrice(ou.underlying, ou.opened_at).then(function (p) {
          if (!inp.isConnected) return;
          if (p && inp.value === "") inp.value = p;
          inp.placeholder = p ? "" : esc(ou.underlying) + " price";
        });
      } else if (act === "save-und") {
        var ux = cell.querySelector("input").value;
        if (ux === "" || isNaN(+ux) || +ux <= 0) return;
        update(id, { underlying_at_entry: +ux, futures_ref_price: null, futures_root: null });
      } else if (act === "cancel") {
        load(true);
      }
    });

    var byId = {};
    function load(force) {
      // Don't wipe a half-typed exit price on a background refresh.
      if (force !== true && box.querySelector(".op-exit")) return;
      var since = new Date(Date.now() - 30 * 86400000).toISOString();
      sb.from("options_positions").select("*").eq("user_id", uid)
        .or("closed_at.is.null,closed_at.gte." + since)
        .order("opened_at", { ascending: false }).then(function (r) {
          var rows = r.data || [];
          byId = {}; rows.forEach(function (o) { byId[o.id] = o; });
          lastClosed = rows.filter(function (o) { return o.closed_at; });
          render(rows.filter(function (o) { return !o.closed_at; }), lastClosed.slice());
          notify();
        });
    }

    function render(open, closed) {
      var net = closed.reduce(function (s, o) { return s + pnl(o); }, 0);
      var wins = closed.filter(function (o) { return pnl(o) > 0; }).length;
      box.querySelector("#op-sum").innerHTML = closed.length
        ? 'Last 30 days: <b class="' + J.moneyCls(net) + '">' + J.money(net) + "</b> · " + closed.length +
          " closed · " + Math.round(100 * wins / closed.length) + "% winners"
        : "";

      var oel = box.querySelector("#op-open");
      oel.innerHTML = !open.length ? '<div class="empty">No open options. Add one after you buy it on Robinhood.</div>' :
        "<table><thead><tr><th>Option</th><th>Expires</th><th class=num>Qty</th><th class=num>Paid</th>" +
        "<th class=num>Cost</th><th class=num>Breakeven</th><th></th></tr></thead><tbody>" +
        open.map(function (o) {
          var d = dte(o.expiry), be = o.opt_right === "C" ? +o.strike + +o.premium : o.strike - o.premium;
          var expired = d < 0;
          return "<tr><td><b>" + esc(label(o)) + "</b>" + srcBadge(o) +
            '<span class="bk">' + (o.opt_right === "C" ? "Call" : "Put") + " · " + esc(chartText(o)) + esc(hedgeText(o)) + "</span></td>" +
            "<td>" + esc(expLabel(o.expiry)) + '<span class="bk">' + (expired ? '<span class="neg">expired</span>' : d === 0 ? "0DTE" : d + " DTE") + "</span></td>" +
            '<td class="num">' + o.contracts + '</td><td class="num">' + num(o.premium) + "</td>" +
            '<td class="num">' + J.money(o.premium * 100 * o.contracts) + '</td><td class="num">' + num(be) + "</td>" +
            '<td data-cell="' + o.id + '">' +
              (o.underlying_at_entry == null ? '<button class="jr-mini" data-act="und" data-id="' + o.id + '" title="Needed to place it on your futures chart">Add ' + esc(o.underlying) + ' price</button>' : "") +
              '<button class="jr-mini" data-act="close" data-id="' + o.id + '">Close</button>' +
              (d <= 0 ? '<button class="jr-mini" data-act="expired" data-id="' + o.id + '">Expired</button>' : "") +
              '<button class="jr-mini" data-act="delete" data-id="' + o.id + '">Delete</button></td></tr>';
        }).join("") + "</tbody></table>";

      var cel = box.querySelector("#op-closed");
      cel.innerHTML = !closed.length ? "" :
        '<h3 class="op-h3">Closed</h3><table><thead><tr><th>Closed</th><th>Option</th><th class=num>Qty</th><th class=num>Paid</th>' +
        "<th class=num>Sold</th><th class=num>P&amp;L</th><th></th></tr></thead><tbody>" +
        closed.sort(function (a, b) { return new Date(b.closed_at) - new Date(a.closed_at); }).map(function (o) {
          var p = pnl(o);
          return "<tr><td>" + esc(J.when(o.closed_at)) + "</td><td>" + esc(label(o)) + srcBadge(o) + '<span class="bk">exp ' + esc(expLabel(o.expiry)) + "</span></td>" +
            '<td class="num">' + o.contracts + '</td><td class="num">' + num(o.premium) + '</td><td class="num">' + num(o.exit_premium) + "</td>" +
            '<td class="num ' + J.moneyCls(p) + '">' + J.money(p) + "</td>" +
            '<td data-cell="' + o.id + '"><button class="jr-mini" data-act="reopen" data-id="' + o.id + '">Reopen</button>' +
            '<button class="jr-mini" data-act="delete" data-id="' + o.id + '">Delete</button></td></tr>';
        }).join("") + "</tbody></table>";
    }

    load();
    return load;
  }

  // Closed options rows as journal trades, so J.stats can total them with futures trades.
  function asTrades(rows) {
    return (rows || []).map(function (o) {
      return { open: false, opened: o.opened_at, closed: o.closed_at, pnl: pnl(o), instrument: label(o), options: true };
    });
  }

  window.CGO = { mount: mount, asTrades: asTrades };
})();
