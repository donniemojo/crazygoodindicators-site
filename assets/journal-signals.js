// Alert signals: trade alerts from a Discord channel (forwarded by MacroDroid on Android) and how
// each alert provider performs. The server grades open signals against market data every 2 minutes.
(function () {
  "use strict";
  var J = window.CGJ, sb = J.sb, esc = J.esc;
  var ENDPOINT = "https://zjsmkdsetvukxtpgrpvr.supabase.co/functions/v1/signal-import";
  var POINT_VALUE = { NQ: 20, MNQ: 2, ES: 50, MES: 5, RTY: 50, M2K: 5, YM: 5, MYM: 0.5, CL: 1000, MCL: 100,
                      GC: 100, MGC: 10, SI: 5000, SIL: 1000, NG: 10000, ZB: 1000, ZN: 1000, "6E": 125000, M6E: 12500 };
  var REASON = { target: "target hit", stop: "stopped", provider: "provider exit", expired: "expired (24 h)", manual: "closed by you" };

  function num(v) { return v == null ? "–" : Number(v).toLocaleString(undefined, { maximumFractionDigits: 2 }); }
  function pts(v) { return v == null ? "–" : (v > 0 ? "+" : "") + num(Math.round(v * 100) / 100); }
  function pv(sym) { return POINT_VALUE[sym] || 1; }   // stocks: $ per share
  function dollars(s) { return s.points == null ? null : s.points * pv(s.symbol); }
  function sideHtml(s) { return s ? J.sideHtml(s) : '<span class="faint">?</span>'; }
  function hex(bytes) { return Array.from(bytes).map(function (b) { return b.toString(16).padStart(2, "0"); }).join(""); }

  function stats(rows) {
    var by = {};
    rows.forEach(function (s) {
      var p = by[s.provider] || (by[s.provider] = { provider: s.provider, closed: 0, wins: 0, losses: 0, points: 0, usd: 0, open: 0, review: 0, best: null, worst: null, syms: {} });
      if (s.status === "open") p.open++;
      if (s.status === "review") p.review++;
      if (s.status !== "closed" || s.points == null) return;
      var d = dollars(s);
      p.closed++; p.points += +s.points; p.usd += d; p.syms[s.symbol] = 1;
      if (s.points > 0) p.wins++; else if (s.points < 0) p.losses++;
      if (p.best == null || d > p.best) p.best = d;
      if (p.worst == null || d < p.worst) p.worst = d;
    });
    return Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return b.closed - a.closed; });
  }

  function mount(box, uid) {
    var days = 30, rows = [], byId = {};
    box.innerHTML =
      '<h2>Alert signals <span class="sub">Discord alerts via MacroDroid · graded automatically</span>' +
        '<select class="jr-mini" id="sg-days"><option value="7">7 days</option><option value="30" selected>30 days</option>' +
        '<option value="90">90 days</option><option value="3650">All</option></select>' +
        '<button class="jr-mini" id="sg-setup-btn" type="button">MacroDroid setup</button></h2>' +
      '<div class="op-rh" id="sg-setup" hidden></div>' +
      '<div class="jr-scroll" id="sg-stats"></div>' +
      '<div class="jr-scroll" id="sg-review"></div>' +
      '<div class="jr-scroll" id="sg-open"></div>' +
      '<div class="jr-scroll" id="sg-closed"></div>';
    var setup = box.querySelector("#sg-setup");

    box.querySelector("#sg-days").addEventListener("change", function (e) { days = +e.target.value; load(); });
    box.querySelector("#sg-setup-btn").addEventListener("click", function () {
      if (!setup.hidden) { setup.hidden = true; return; }
      setup.hidden = false; showSetup();
    });

    // ---- MacroDroid setup ----
    function showSetup(newKey) {
      sb.from("import_keys").select("created_at,last_used_at").eq("user_id", uid).eq("label", "macrodroid").maybeSingle().then(function (r) {
        var k = r.data;
        setup.innerHTML =
          "<h3 class='op-h3'>Track a Discord alert channel</h3>" +
          "<p class='faint'>MacroDroid on your Android phone sends each Discord alert notification here. The journal reads the " +
          "side, symbol, entry, stop and target, then follows the market to see whether the stop or the first target is hit first. " +
          "Nothing is traded: this only measures the alerts.</p>" +
          "<p>" + (!k ? "Not set up yet." : "Key created " + esc(J.when(k.created_at)) + " · " +
            (k.last_used_at ? "last alert " + esc(J.when(k.last_used_at)) : "no alerts received yet")) + "</p>" +
          (newKey || k ? steps(newKey) : "") +
          "<div class='op-actions'><button class='btn btn-primary' type='button' id='sg-new'>" +
            (k ? "Replace key" : "Set up") + "</button>" +
            (k ? "<button class='jr-mini' type='button' id='sg-off'>Turn off</button>" : "") +
          "</div><div class='jr-msg err' id='sg-err' hidden></div>";
        setup.querySelector("#sg-new").onclick = createKey;
        var off = setup.querySelector("#sg-off");
        if (off) off.onclick = function () {
          if (off.textContent !== "Sure?") { off.textContent = "Sure?"; off.classList.add("danger"); return; }
          sb.from("import_keys").delete().eq("user_id", uid).eq("label", "macrodroid").then(function () { showSetup(); });
        };
        setup.querySelectorAll("[data-copy]").forEach(function (b) {
          b.onclick = function () {
            var v = b.getAttribute("data-copy");
            (navigator.clipboard ? navigator.clipboard.writeText(v) : Promise.reject()).then(
              function () { b.textContent = "Copied"; }, function () { b.textContent = "Select and copy it by hand"; });
          };
        });
      });
    }
    function createKey() {
      var bytes = new Uint8Array(32); crypto.getRandomValues(bytes);
      var key = "cgi_" + hex(bytes);
      crypto.subtle.digest("SHA-256", new TextEncoder().encode(key)).then(function (d) {
        return sb.from("import_keys").upsert({ user_id: uid, label: "macrodroid", key_hash: hex(new Uint8Array(d)),
          created_at: new Date().toISOString(), last_used_at: null }, { onConflict: "user_id,label" });
      }).then(function (r) {
        if (r && r.error) { var e = setup.querySelector("#sg-err"); e.textContent = r.error.message; e.hidden = false; return; }
        showSetup(key);
      });
    }
    function copyRow(label, value) {
      return "<div class='sg-copy'><span class='faint'>" + esc(label) + "</span><code>" + esc(value) + "</code>" +
        "<button class='jr-mini' type='button' data-copy='" + esc(value) + "'>Copy</button></div>";
    }
    function steps(key) {
      return (key ? "<p><b>Your key is shown only once.</b> If you lose it, replace it and update the macro.</p>" : "") +
        copyRow("URL", ENDPOINT) + (key ? copyRow("key", key) : "<p class='faint'>Your key was shown when you created it. Lost it? Tap <b>Replace key</b> and paste the new one into the macro.</p>") +
        "<ol class='sg-steps'>" +
        "<li>On the Android phone, install <b>MacroDroid</b> and the <b>Discord</b> app, sign in to Discord, and turn on " +
          "notifications for the alert channel (Notification Settings → All Messages).</li>" +
        "<li>In MacroDroid tap <b>Add Macro</b>. Trigger: <b>Notification → Notification Received</b>, app <b>Discord</b>. " +
          "Under text content you can add <i>Contains</i> with the channel or alert caller's name so other chats are skipped. " +
          "Grant MacroDroid notification access when asked.</li>" +
        "<li>Action: <b>Web Interactions → HTTP Request</b>. Method <b>POST</b>, URL above.</li>" +
        "<li>Open the <b>Query Parameters</b> tab and add four:<br>" +
          "<code>key</code> = your key above<br>" +
          "<code>provider</code> = a name for this alert service (e.g. <i>Discord Alerts</i>)<br>" +
          "<code>title</code> = <code>[not_title]</code> (magic text: <i>Notification title</i>)<br>" +
          "<code>text</code> = <code>[notification]</code> (magic text: <i>Notification text</i>)<br>" +
          "<span class='faint'>Magic text is MacroDroid's placeholders: they're replaced with the notification's own words when it runs. " +
          "Tap the … (or tag) button beside the value box and pick <i>Notification title</i> / <i>Notification text</i>, or type them exactly as shown.</span></li>" +
        "<li>Save the macro. In MacroDroid settings, exclude it from battery optimization so Android doesn't pause it.</li>" +
        "</ol>" +
        "<h3 class='op-h3'>More than one alert provider</h3>" +
        "<p>Each provider gets its own row in the stats above. To add one, long-press the macro in MacroDroid → <b>Clone</b>, then:</p>" +
        "<ul class='sg-steps'>" +
        "<li>Change the trigger's <i>Contains</i> filter to something only in that provider's alerts (their channel or name).</li>" +
        "<li>Change <code>provider</code> to the new name. Keep the same <code>key</code>: one key works for every provider.</li>" +
        "<li>Spell each provider name the same every time. It's how exit alerts (\u201cClosed MES\u201d, \u201cStopped out\u201d) find the right open trade, " +
          "and \u201cAlpha Trades\u201d and \u201calpha trades\u201d would count as two providers.</li>" +
        "<li>Make the filters distinct: a notification that matches two macros is counted for both providers.</li>" +
        "<li>If several callers post in one channel, use each caller's name as the filter so each gets credit for their own alerts.</li>" +
        "<li>MacroDroid's free version allows only a few macros; tracking many providers may need the paid version.</li>" +
        "</ul>" +
        "<p class='faint'>Alerts it can't read (no symbol or side) show up below under <b>Needs a look</b> so you can fill them in. " +
        "Index futures are graded with SPY / QQQ / IWM / DIA minute data scaled to futures prices, so the result can be off by a " +
        "tick or two, and moves between 8 PM and 4 AM ET aren't seen until the morning. If no stop or target is hit in 24 hours, " +
        "the signal closes at the last price.</p>";
    }

    // ---- data ----
    function load() {
      var since = new Date(Date.now() - days * 86400000).toISOString();
      sb.from("signals").select("*").eq("user_id", uid).neq("status", "ignored").gte("opened_at", since)
        .order("opened_at", { ascending: false }).limit(2000).then(function (r) {
          rows = r.data || []; byId = {};
          rows.forEach(function (s) { byId[s.id] = s; });
          render();
        });
    }

    function render() {
      var st = stats(rows), sEl = box.querySelector("#sg-stats");
      sEl.innerHTML = !rows.length ? '<div class="empty">No alerts yet. Open <b>MacroDroid setup</b> to connect a Discord alert channel.</div>' :
        "<table><thead><tr><th>Provider</th><th class=num>Graded</th><th class=num>Win rate</th><th class=num>W / L</th>" +
        "<th class=num>Points</th><th class=num>$ / 1 contract</th><th class=num>Avg $</th><th class=num>Best / worst</th><th class=num>Open</th></tr></thead><tbody>" +
        st.map(function (p) {
          var wr = p.closed ? Math.round(100 * p.wins / p.closed) + "%" : "–";
          return "<tr><td><b>" + esc(p.provider) + "</b>" + (p.review ? '<span class="bk warn">' + p.review + " need a look</span>" : "") + "</td>" +
            '<td class="num">' + p.closed + '</td><td class="num">' + wr + '</td><td class="num">' + p.wins + " / " + p.losses + "</td>" +
            (Object.keys(p.syms).length > 1 ? '<td class="num faint" title="Points across different symbols don\'t add up; see $">mixed</td>'
              : '<td class="num ' + J.moneyCls(p.points) + '">' + pts(p.points) + "</td>") +
            '<td class="num ' + J.moneyCls(p.usd) + '">' + (p.closed ? J.money(p.usd) : "–") + "</td>" +
            '<td class="num ' + J.moneyCls(p.usd) + '">' + (p.closed ? J.money(p.usd / p.closed) : "–") + "</td>" +
            '<td class="num">' + (p.closed ? J.money(p.best) + " / " + J.money(p.worst) : "–") + "</td>" +
            '<td class="num">' + p.open + "</td></tr>";
        }).join("") + "</tbody></table>" +
        '<div class="faint jr-note">$ per 1 contract (stocks: per share), before commissions and slippage. Win = closed with more than 0 points.</div>';

      var review = rows.filter(function (s) { return s.status === "review"; });
      box.querySelector("#sg-review").innerHTML = !review.length ? "" :
        '<h3 class="op-h3">Needs a look <span class="sub">alerts the journal couldn\'t fully read</span></h3>' +
        "<table><thead><tr><th>Received</th><th>Alert</th><th>Fix</th></tr></thead><tbody>" +
        review.map(function (s) {
          return "<tr><td>" + esc(J.when(s.opened_at)) + '<span class="bk">' + esc(s.provider) + "</span></td>" +
            '<td class="sg-raw">' + esc(s.raw_text) + "</td>" +
            '<td data-cell="' + s.id + '"><div class="sg-fix">' +
              '<select data-f="side"><option value="long"' + (s.side === "long" ? " selected" : "") + ">Long</option>" +
                '<option value="short"' + (s.side === "short" ? " selected" : "") + ">Short</option></select>" +
              '<input data-f="symbol" placeholder="Symbol" value="' + esc(s.symbol || "") + '" size="5">' +
              '<input data-f="entry" type="number" step="any" placeholder="Entry" value="' + esc(s.entry == null ? "" : s.entry) + '">' +
              '<input data-f="stop" type="number" step="any" placeholder="Stop" value="' + esc(s.stop == null ? "" : s.stop) + '">' +
              '<input data-f="target" type="number" step="any" placeholder="Target" value="' + esc(s.targets && s.targets.length ? s.targets[0] : "") + '">' +
              '<button class="jr-mini" data-act="track" data-id="' + s.id + '">Track</button>' +
              '<button class="jr-mini" data-act="ignore" data-id="' + s.id + '" title="Not a trade alert">Ignore</button></div></td></tr>';
        }).join("") + "</tbody></table>";

      var open = rows.filter(function (s) { return s.status === "open"; });
      box.querySelector("#sg-open").innerHTML = !open.length ? "" :
        '<h3 class="op-h3">Open signals</h3><table><thead><tr><th>Opened</th><th>Signal</th><th class=num>Entry</th>' +
        "<th class=num>Stop</th><th class=num>Target</th><th></th></tr></thead><tbody>" +
        open.map(function (s) {
          return "<tr><td>" + esc(J.when(s.opened_at)) + '<span class="bk">' + esc(s.provider) + "</span></td>" +
            "<td>" + sideHtml(s.side) + " <b>" + esc(s.symbol) + "</b>" + '<span class="bk faint" title="' + esc(s.raw_text) + '">' +
              esc(s.note || (s.raw_text || "").slice(0, 60)) + "</span></td>" +
            '<td class="num">' + num(s.entry) + '</td><td class="num">' + num(s.stop) + '</td><td class="num">' +
              (s.targets && s.targets.length ? s.targets.map(num).join(" / ") : "–") + "</td>" +
            '<td data-cell="' + s.id + '"><button class="jr-mini" data-act="close" data-id="' + s.id + '">Close</button>' +
              '<button class="jr-mini" data-act="delete" data-id="' + s.id + '">Delete</button></td></tr>';
        }).join("") + "</tbody></table>";

      var closed = rows.filter(function (s) { return s.status === "closed"; })
        .sort(function (a, b) { return new Date(b.closed_at) - new Date(a.closed_at); }).slice(0, 100);
      box.querySelector("#sg-closed").innerHTML = !closed.length ? "" :
        '<h3 class="op-h3">Graded</h3><table><thead><tr><th>Closed</th><th>Signal</th><th class=num>Entry</th><th class=num>Exit</th>' +
        "<th>Result</th><th class=num>Points</th><th class=num>$ / 1</th><th></th></tr></thead><tbody>" +
        closed.map(function (s) {
          var d = dollars(s);
          return "<tr><td>" + esc(J.when(s.closed_at)) + '<span class="bk">' + esc(s.provider) + "</span></td>" +
            "<td>" + sideHtml(s.side) + " <b>" + esc(s.symbol) + "</b>" +
              '<span class="bk">' + (s.closed_at && s.opened_at ? esc(J.duration(new Date(s.closed_at) - new Date(s.opened_at))) : "") + "</span></td>" +
            '<td class="num">' + num(s.entry) + '</td><td class="num">' + num(s.exit_price) + "</td>" +
            "<td>" + esc(REASON[s.exit_reason] || s.exit_reason || "") + "</td>" +
            '<td class="num ' + J.moneyCls(s.points) + '">' + pts(s.points) + "</td>" +
            '<td class="num ' + J.moneyCls(d) + '">' + (d == null ? "–" : J.money(d)) + "</td>" +
            '<td data-cell="' + s.id + '"><button class="jr-mini" data-act="reopen" data-id="' + s.id + '">Reopen</button>' +
              '<button class="jr-mini" data-act="delete" data-id="' + s.id + '">Delete</button></td></tr>';
        }).join("") + "</tbody></table>";
    }

    function update(id, fields) {
      fields.updated_at = new Date().toISOString();
      return sb.from("signals").update(fields).eq("id", id).eq("user_id", uid).then(function (r) {
        if (r.error) { alertCell(id, r.error.message); return; }
        load();
      });
    }
    function alertCell(id, msg) {
      var c = box.querySelector('[data-cell="' + id + '"]');
      if (c) c.insertAdjacentHTML("beforeend", '<span class="bk neg">' + esc(msg) + "</span>");
    }

    box.addEventListener("click", function (ev) {
      var b = ev.target.closest("[data-act]");
      if (!b) return;
      var id = +b.getAttribute("data-id"), s = byId[id], act = b.getAttribute("data-act"), cell = box.querySelector('[data-cell="' + id + '"]');
      if (!s) return;
      if (act === "delete") {
        if (b.textContent !== "Sure?") { b.textContent = "Sure?"; b.classList.add("danger"); return; }
        sb.from("signals").delete().eq("id", id).eq("user_id", uid).then(function () { load(); });
      } else if (act === "ignore") {
        update(id, { status: "ignored" });
      } else if (act === "reopen") {
        update(id, { status: "open", exit_price: null, exit_reason: null, closed_at: null, points: null });
      } else if (act === "close") {
        cell.innerHTML = '<input type="number" step="any" placeholder="Exit price" data-exit="' + id + '" style="width:7em">' +
          '<button class="jr-mini" data-act="save-close" data-id="' + id + '">Save</button>';
        cell.querySelector("input").focus();
      } else if (act === "save-close") {
        var x = parseFloat(cell.querySelector("[data-exit]").value);
        if (!isFinite(x)) return;
        update(id, { status: "closed", exit_price: x, exit_reason: "manual", closed_at: new Date().toISOString(),
                     points: s.side === "long" ? x - s.entry : s.entry - x });
      } else if (act === "track") {
        var f = function (n) { return cell.querySelector('[data-f="' + n + '"]').value.trim(); };
        var sym = f("symbol").toUpperCase().replace(/[^A-Z0-9.]/g, ""), entry = parseFloat(f("entry"));
        if (!sym || !isFinite(entry)) { alertCell(id, "Symbol and entry are needed"); return; }
        var stop = parseFloat(f("stop")), tgt = parseFloat(f("target"));
        update(id, { status: "open", side: f("side"), symbol: sym, entry: entry,
                     stop: isFinite(stop) ? stop : null, targets: isFinite(tgt) ? [tgt] : null });
      }
    });

    load();
    return load;
  }

  window.CGS = { mount: mount, stats: stats };
})();
