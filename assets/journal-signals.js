// Alert signals: trade alerts from a Discord channel (forwarded by iPhone Shortcuts or MacroDroid) and how
// each alert provider performs. The server grades open signals against market data every 2 minutes.
(function () {
  "use strict";
  var J = window.CGJ, sb = J.sb, esc = J.esc;
  var ENDPOINT = "https://zjsmkdsetvukxtpgrpvr.supabase.co/functions/v1/signal-import";
  var POINT_VALUE = { NQ: 20, MNQ: 2, ES: 50, MES: 5, RTY: 50, M2K: 5, YM: 5, MYM: 0.5, CL: 1000, MCL: 100,
                      GC: 100, MGC: 10, SI: 5000, SIL: 1000, NG: 10000, ZB: 1000, ZN: 1000, "6E": 125000, M6E: 12500 };
  var REASON = { target: "target hit", stop: "stopped", provider: "provider exit", expired: "expired", manual: "closed by you" };

  function num(v) {
    if (v == null) return "–";
    var n = Number(v), a = Math.abs(n);
    return a > 0 && a < 1 ? String(Number(n.toPrecision(5))) : n.toLocaleString(undefined, { maximumFractionDigits: 2 });
  }
  function pts(v) { return v == null ? "–" : (v > 0 ? "+" : "") + num(Math.abs(v) >= 1 ? Math.round(v * 100) / 100 : v); }
  function pctTxt(v) { return v == null ? "–" : (v > 0 ? "+" : "") + (Math.round(v * 100) / 100).toLocaleString() + "%"; }
  function assetOf(s) { return s.asset || (POINT_VALUE[s.symbol] ? "future" : /USDT$/.test(s.symbol || "") ? "crypto" : "stock"); }
  // $ for one contract: futures point value, options x100, stocks per share; crypto has no contract size, so % only.
  function dollars(s) {
    if (s.points == null) return null;
    var a = assetOf(s);
    return a === "crypto" ? null : s.points * (a === "future" ? POINT_VALUE[s.symbol] : a === "option" ? 100 : 1);
  }
  function movePct(s) { return s.points == null || !s.entry ? null : 100 * s.points / s.entry; }   // unleveraged % move
  function label(s) {
    var t = "<b>" + esc(s.symbol || "?") + "</b>";
    if (assetOf(s) === "option" && s.option_strike != null)
      t += " " + esc(num(s.option_strike) + (s.option_right || "")) + (s.option_expiry ? ' <span class="faint">' + esc(s.option_expiry.slice(5).replace("-", "/")) + "</span>" : "");
    if (s.leverage) t += ' <span class="bk">' + esc(num(s.leverage)) + "x</span>";
    return t;
  }
  function sideHtml(s) { return s ? J.sideHtml(s) : '<span class="faint">?</span>'; }
  function hex(bytes) { return Array.from(bytes).map(function (b) { return b.toString(16).padStart(2, "0"); }).join(""); }

  function stats(rows) {
    var by = {};
    rows.forEach(function (s) {
      var p = by[s.provider] || (by[s.provider] = { provider: s.provider, closed: 0, wins: 0, losses: 0, usd: 0, usdN: 0, pct: 0, pctN: 0,
        open: 0, review: 0, best: null, worst: null, claims: 0, claimSum: 0, measuredLev: 0, measuredN: 0, unalerted: 0 });
      if (s.status === "open") p.open++;
      if (s.status === "review") p.review++;
      if (s.status === "claimed") p.unalerted++;
      if (s.claimed_pct != null && s.status !== "claimed") {
        p.claims++; p.claimSum += +s.claimed_pct;
        var mp = movePct(s);
        if (s.status === "closed" && mp != null) { p.measuredLev += mp * (+s.leverage || 1); p.measuredN++; }
      }
      if (s.status !== "closed" || s.points == null) return;
      p.closed++;
      if (s.points > 0) p.wins++; else if (s.points < 0) p.losses++;
      var m = movePct(s);
      if (m != null) { p.pct += m; p.pctN++; if (p.best == null || m > p.best) p.best = m; if (p.worst == null || m < p.worst) p.worst = m; }
      var d = dollars(s);
      if (d != null) { p.usd += d; p.usdN++; }
    });
    return Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return b.closed - a.closed; });
  }

  function mount(box, uid) {
    var days = 30, rows = [], byId = {};
    box.innerHTML =
      '<h2>Alert signals <span class="sub">Discord alerts from your phone · futures, crypto &amp; options · graded automatically</span>' +
        '<select class="jr-mini" id="sg-days"><option value="7">7 days</option><option value="30" selected>30 days</option>' +
        '<option value="90">90 days</option><option value="3650">All</option></select>' +
        '<button class="jr-mini" id="sg-setup-btn" type="button">Phone setup</button></h2>' +
      '<div class="op-rh" id="sg-setup" hidden></div>' +
      '<div class="jr-scroll" id="sg-stats"></div>' +
      '<div class="jr-scroll" id="sg-review"></div>' +
      '<div class="jr-scroll" id="sg-open"></div>' +
      '<div class="jr-scroll" id="sg-closed"></div>' +
      '<div class="jr-scroll" id="sg-claimed"></div>';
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
          "<p class='faint'>Your phone (iPhone Shortcuts or Android MacroDroid) sends each Discord alert notification here. The journal reads the " +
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
      return (key ? "<p><b>Your key is shown only once.</b> If you lose it, replace it and update the macro or shortcut.</p>" : "") +
        copyRow("URL", ENDPOINT) + (key ? copyRow("key", key) : "<p class='faint'>Your key was shown when you created it. Lost it? Tap <b>Replace key</b> and paste the new one into your macro or shortcut.</p>") +
        "<p>Turn on Discord notifications for the alert channel on your phone (long-press the channel → Notification Settings → All Messages), then set up either phone:</p>" +
        "<details class='sg-det' open><summary><b>iPhone</b> (iOS 27 Shortcuts)</summary><ol class='sg-steps'>" +
        "<li><b>Shortcuts → Automation → +</b> → <b>Notification</b>, app <b>Discord</b>. Set it to <b>Run Immediately</b>.</li>" +
        "<li>Add an <b>If</b>: Notification <i>Title</i> or <i>Body</i> <b>contains</b> the channel or caller's name, so other chats are skipped. " +
          "Add both apostrophe styles if the name has one (Brayden\u2019s / Brayden's).</li>" +
        "<li>Inside the If, add <b>Get Contents of URL</b>: the URL above, Method <b>POST</b>, Request Body <b>JSON</b>, with four text fields: " +
          "<code>key</code> = your key, <code>provider</code> = a name for this service, <code>title</code> = the Notification's <i>Title</i>, " +
          "<code>text</code> = the Notification's <i>Body</i> (tap the field and pick the blue variable).</li>" +
        "<li>Don't test with the ▶ button: a manual run has no notification. Wait for a real alert, or have someone post one.</li>" +
        "<li>Discord must not be locked with the iPhone's <i>Require Face ID</i>, or iOS won't pass its notifications to Shortcuts.</li>" +
        "</ol></details>" +
        "<details class='sg-det'><summary><b>Android</b> (MacroDroid)</summary><ol class='sg-steps'>" +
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
        "</ol></details>" +
        "<details class='sg-det'><summary><b>Profit screenshots</b> (share an image to the journal)</summary>" +
        "<p class='faint'>Notifications carry only text, so images have to be shared by hand. The journal reads the result card and " +
          "shows the provider's claimed result next to the result it measured. A screenshot with no matching alert is listed as " +
          "<i>posted without an alert</i>, which is how you spot providers who only show their winners.</p><ol class='sg-steps'>" +
        "<li>iPhone: in Shortcuts make a new shortcut. In its settings turn on <b>Show in Share Sheet</b> and accept <b>Images</b>.</li>" +
        "<li>Add <b>Extract Text from Image</b> (input: Shortcut Input), then <b>Choose from List</b> with your provider names " +
          "(spelled exactly as in your automations).</li>" +
        "<li>Add <b>Get Contents of URL</b>: same URL, <b>POST</b>, <b>JSON</b>, fields <code>key</code> = your key, " +
          "<code>provider</code> = <i>Chosen Item</i>, <code>text</code> = <i>Text</i> (from Extract Text).</li>" +
        "<li>In Discord, long-press the screenshot → <b>Share</b> → your shortcut, and pick the provider.</li>" +
        "</ol></details>" +
        "<h3 class='op-h3'>More than one alert provider</h3>" +
        "<p>Each provider gets its own row in the stats above. To add one, duplicate the automation (iPhone) or clone the macro (Android), then:</p>" +
        "<ul class='sg-steps'>" +
        "<li>Change the filter to something only in that provider's alerts (their channel or name).</li>" +
        "<li>Change <code>provider</code> to the new name. Keep the same <code>key</code>: one key works for every provider.</li>" +
        "<li>Spell each provider name the same every time. It's how exit alerts (\u201cClosed MES\u201d, \u201cStopped out\u201d) and screenshots find the right trade, " +
          "and \u201cAlpha Trades\u201d and \u201calpha trades\u201d would count as two providers.</li>" +
        "<li>Make the filters distinct: a notification that matches two automations is counted for both providers.</li>" +
        "<li>If several callers post in one channel, use each caller's name as the filter so each gets credit for their own alerts.</li>" +
        "<li>MacroDroid's free version allows only a few macros; tracking many providers may need the paid version.</li>" +
        "</ul>" +
        "<h3 class='op-h3'>What gets graded</h3>" +
        "<ul class='sg-steps faint'>" +
        "<li><b>Futures</b> are graded with SPY / QQQ / IWM / DIA minute data scaled to futures prices, so results can be off by a tick or two, " +
          "and moves between 8 PM and 4 AM ET aren't seen until the morning. No stop or target in 24 hours: closes at the last price.</li>" +
        "<li><b>Crypto</b> pairs (TACUSDT, BTC/USDT…) are graded around the clock with Bitunix minute prices (Gate.io as a backup); " +
          "open signals close at the last price after 72 hours. Results are shown as % moves; with leverage the % is multiplied.</li>" +
        "<li><b>Options</b> (SPY 600C 1/2 @ 1.20) close on the provider's exit alert (STC … @ price). There's no free option price history " +
          "yet, so one with no exit closes ungraded a day after expiry.</li>" +
        "<li>Alerts it can't read show up under <b>Needs a look</b> so you can fill them in.</li></ul>";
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
      sEl.innerHTML = !rows.length ? '<div class="empty">No alerts yet. Open <b>Phone setup</b> to connect a Discord alert channel.</div>' :
        "<table><thead><tr><th>Provider</th><th class=num>Graded</th><th class=num>Win rate</th><th class=num>W / L</th>" +
        "<th class=num>Avg move</th><th class=num>Best / worst</th><th class=num>$ / 1 contract</th><th class=num>Claimed vs measured</th><th class=num>Open</th></tr></thead><tbody>" +
        st.map(function (p) {
          var wr = p.closed ? Math.round(100 * p.wins / p.closed) + "%" : "–";
          var avg = p.pctN ? p.pct / p.pctN : null;
          var cvm = p.claims ? pctTxt(p.claimSum / p.claims) + " vs " + (p.measuredN ? pctTxt(p.measuredLev / p.measuredN) : "–") : "–";
          return "<tr><td><b>" + esc(p.provider) + "</b>" + (p.review ? '<span class="bk warn">' + p.review + " need a look</span>" : "") +
              (p.unalerted ? '<span class="bk warn" title="Results this provider posted with no matching alert">' + p.unalerted + " posted without an alert</span>" : "") + "</td>" +
            '<td class="num">' + p.closed + '</td><td class="num">' + wr + '</td><td class="num">' + p.wins + " / " + p.losses + "</td>" +
            '<td class="num ' + J.moneyCls(avg) + '">' + pctTxt(avg) + "</td>" +
            '<td class="num">' + (p.pctN ? pctTxt(p.best) + " / " + pctTxt(p.worst) : "–") + "</td>" +
            '<td class="num ' + J.moneyCls(p.usd) + '">' + (p.usdN ? J.money(p.usd) : "–") + "</td>" +
            '<td class="num" title="Average result the provider posted (usually leveraged) vs what the journal measured at the same leverage">' + cvm + "</td>" +
            '<td class="num">' + p.open + "</td></tr>";
        }).join("") + "</tbody></table>" +
        '<div class="faint jr-note">Move = price change from entry to exit, before leverage, fees and slippage. $ per 1 contract covers futures, ' +
        'options (×100) and stocks (per share); crypto is shown in % only. Win = closed in profit.</div>';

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
            "<td>" + sideHtml(s.side) + " " + label(s) + '<span class="bk faint" title="' + esc(s.raw_text) + '">' +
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
        "<th>Result</th><th class=num>Move</th><th class=num>$ / 1</th><th class=num>Claimed</th><th></th></tr></thead><tbody>" +
        closed.map(function (s) {
          var d = dollars(s), m = movePct(s), lev = +s.leverage || 1;
          return "<tr><td>" + esc(J.when(s.closed_at)) + '<span class="bk">' + esc(s.provider) + "</span></td>" +
            "<td>" + sideHtml(s.side) + " " + label(s) +
              '<span class="bk">' + (s.closed_at && s.opened_at ? esc(J.duration(new Date(s.closed_at) - new Date(s.opened_at))) : "") + "</span></td>" +
            '<td class="num">' + num(s.entry) + '</td><td class="num">' + num(s.exit_price) + "</td>" +
            "<td>" + esc(REASON[s.exit_reason] || s.exit_reason || "") + "</td>" +
            '<td class="num ' + J.moneyCls(m) + '">' + pctTxt(m) + (lev > 1 && m != null ? '<span class="bk">' + pctTxt(m * lev) + " at " + num(lev) + "x</span>" : "") + "</td>" +
            '<td class="num ' + J.moneyCls(d) + '">' + (d == null ? "–" : J.money(d)) + "</td>" +
            '<td class="num">' + (s.claimed_pct != null ? '<span title="' + esc(s.claimed_text || "") + '">' + pctTxt(+s.claimed_pct) + "</span>" : "–") + "</td>" +
            '<td data-cell="' + s.id + '"><button class="jr-mini" data-act="reopen" data-id="' + s.id + '">Reopen</button>' +
              '<button class="jr-mini" data-act="delete" data-id="' + s.id + '">Delete</button></td></tr>';
        }).join("") + "</tbody></table>";

      var claimed = rows.filter(function (s) { return s.status === "claimed"; });
      box.querySelector("#sg-claimed").innerHTML = !claimed.length ? "" :
        '<h3 class="op-h3">Results posted without an alert <span class="sub">screenshots with no matching entry alert</span></h3>' +
        "<table><thead><tr><th>Posted</th><th>Trade</th><th class=num>Entry</th><th class=num>Claimed</th><th></th></tr></thead><tbody>" +
        claimed.map(function (s) {
          return "<tr><td>" + esc(J.when(s.claimed_at || s.created_at)) + '<span class="bk">' + esc(s.provider) + "</span></td>" +
            "<td>" + sideHtml(s.side) + " " + label(s) + "</td>" +
            '<td class="num">' + num(s.entry) + '</td><td class="num">' + pctTxt(+s.claimed_pct) + "</td>" +
            '<td data-cell="' + s.id + '"><button class="jr-mini" data-act="delete" data-id="' + s.id + '">Delete</button></td></tr>';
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
