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
  // Mini <-> micro contracts that trade at the same price, for "Take trade".
  var PAIR = { NQ: "MNQ", MNQ: "NQ", ES: "MES", MES: "ES", RTY: "M2K", M2K: "RTY", YM: "MYM", MYM: "YM",
               GC: "MGC", MGC: "GC", CL: "MCL", MCL: "CL", SI: "SIL", SIL: "SI", "6E": "M6E", M6E: "6E" };
  // Futures -> the ETF whose options hedge them.
  var HEDGE_ETF = { ES: "SPY", MES: "SPY", NQ: "QQQ", MNQ: "QQQ", RTY: "IWM", M2K: "IWM" };
  // Options alerts on these ETFs can be taken as the matching futures instead (micro first).
  var FUT_OF = { SPY: ["MES", "ES"], QQQ: ["MNQ", "NQ"], IWM: ["M2K", "RTY"] };
  // Index options alerts trade through the matching ETF's futures: SPX/XSP -> SPY, NDX/XND -> QQQ, RUT -> IWM.
  ["SPX", "SPXW", "XSP"].forEach(function (k) { FUT_OF[k] = FUT_OF.SPY; });
  ["NDX", "NDXP", "XND"].forEach(function (k) { FUT_OF[k] = FUT_OF.QQQ; });
  ["RUT", "RUTW"].forEach(function (k) { FUT_OF[k] = FUT_OF.IWM; });
  function takeSide(s) { // calls = long, puts = short (flipped if the alert sells the option)
    if (assetOf(s) !== "option") return s.side;
    var bull = s.option_right === "C"; if (s.side === "short") bull = !bull;
    return bull ? "long" : "short";
  }
  function canTake(s) { return assetOf(s) === "future" || (assetOf(s) === "option" && !!FUT_OF[s.symbol]); }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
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
    var days = 30, rows = [], byId = {}, trades = [], tradeById = {}, accounts = [];
    box.innerHTML =
      '<h2>Alert signals <span class="sub">Discord alerts from your phone · futures, crypto &amp; options · graded automatically</span>' +
        '<select class="jr-mini" id="sg-days"><option value="7">7 days</option><option value="30" selected>30 days</option>' +
        '<option value="90">90 days</option><option value="3650">All</option></select>' +
        '<button class="jr-mini" id="sg-ins-btn" type="button">Insurance</button>' +
        '<button class="jr-mini" id="sg-setup-btn" type="button">Phone setup</button></h2>' +
      '<div class="op-rh" id="sg-ins" hidden></div>' +
      '<div class="op-rh" id="sg-setup" hidden></div>' +
      '<div class="jr-scroll" id="sg-stats"></div>' +
      '<div class="jr-scroll" id="sg-trades"></div>' +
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

    // ---- insurance settings (options alerts on SPY / QQQ / IWM, used by the Discord buttons) ----
    var ins = box.querySelector("#sg-ins");
    box.querySelector("#sg-ins-btn").addEventListener("click", function () {
      if (!ins.hidden) { ins.hidden = true; return; }
      ins.hidden = false; showInsurance();
    });
    var INS_DEFAULT = { strength_pct: 50, size_mode: "fit", option_qty: 2, eval_cost: 100, max_loss: 1000, ins_expiry: "0dte", ins_strike: "atm",
      delta_lo: 0.35, delta_hi: 0.40, fut_sizing: "eval", fut_strength_pct: 100, max_options: 10 };
    function showInsurance() {
      sb.from("insurance_settings").select("*").eq("user_id", uid).maybeSingle().then(function (r) {
        var v = Object.assign({}, INS_DEFAULT, r.data || {});
        var opt = function (val, label, cur) { return '<option value="' + val + '"' + (String(cur) === val ? " selected" : "") + ">" + label + "</option>"; };
        ins.innerHTML =
          "<h3>Insurance &amp; hedges</h3>" +
          '<p class="faint">Every SPY / QQQ / IWM options alert and every ES / NQ / RTY (or micro) futures alert gets the same Discord menu: ' +
          "Take the micro or mini futures, or one of the insurance buttons below. Each insurance button shows the plan " +
          "with live prices first, and nothing is placed until you tap Confirm.</p>" +
          "<h4>Options trade + futures insurance</h4>" +
          '<p class="faint">Webull buys calls (for a long) or puts (for a short): the alert\'s own option if it names one, otherwise your pick below. NinjaTrader takes the other side in MES / MNQ / M2K, offsetting part of their move.</p>' +
          '<label>Insurance strength <input data-i="strength_pct" type="number" min="5" max="200" step="5" value="' + esc(v.strength_pct) + '" style="width:5em"> %</label>' +
          '<span class="faint"> 100% = delta neutral at entry; 25–50% keeps most of the upside.</span><br>' +
          '<label>Sizing <select data-i="size_mode">' + opt("fit", "match the hedge exactly (options count varies)", v.size_mode) +
            opt("keep", "always buy a set number of options (hedge rounds)", v.size_mode) + "</select></label> " +
          '<label id="sg-optqty"' + (v.size_mode === "keep" ? "" : " hidden") + '>options to buy <input data-i="option_qty" type="number" min="1" max="50" step="1" value="' + esc(v.option_qty) + '" style="width:4em"></label>' +
          "<h4>Futures trade + options</h4>" +
          '<p class="faint">NinjaTrader takes the futures trade (your usual size). Webull buys opposite options (puts under a long, calls under a short), sized one of two ways:</p>' +
          '<label><input type="radio" name="sg-fs" data-i="fut_sizing_eval" value="eval"' + (v.fut_sizing === "eval" ? " checked" : "") + '> <b>Eval insurance</b>: if the futures lose </label>' +
          '<label>$<input data-i="max_loss" type="number" min="1" step="1" value="' + esc(v.max_loss) + '" style="width:6em"></label>' +
          '<label>, the options gain $<input data-i="eval_cost" type="number" min="1" step="1" value="' + esc(v.eval_cost) + '" style="width:5em"> (the eval cost)</label><br>' +
          '<label><input type="radio" name="sg-fs" data-i="fut_sizing_strength" value="strength"' + (v.fut_sizing === "strength" ? " checked" : "") + '> <b>Options hedge</b>: offset </label>' +
          '<label><input data-i="fut_strength_pct" type="number" min="5" max="200" step="5" value="' + esc(v.fut_strength_pct) + '" style="width:5em"> % of the futures\' move (100% = delta neutral)</label>' +
          "<h4>Options the journal picks</h4>" +
          '<label>Expiry <select data-i="ins_expiry">' + opt("0dte", "0DTE", v.ins_expiry) + opt("next", "next expiry", v.ins_expiry) +
            opt("friday", "Friday", v.ins_expiry) + "</select></label> " +
          '<label>Strike <select data-i="ins_strike">' + opt("atm", "at the money", v.ins_strike) + opt("otm1", "1 strike out of the money", v.ins_strike) +
            opt("delta", "by target delta", v.ins_strike) + "</select></label> " +
          '<label>delta <input data-i="delta_lo" type="number" min="0.05" max="0.95" step="0.01" value="' + esc(v.delta_lo) + '" style="width:4.5em"></label>' +
          '<label> to <input data-i="delta_hi" type="number" min="0.05" max="0.95" step="0.01" value="' + esc(v.delta_hi) + '" style="width:4.5em"></label><br>' +
          '<span class="faint">By target delta, the journal checks the live deltas and buys the contract closest to the middle of your range (often 3–4 strikes out at 0.35–0.40).</span><br>' +
          '<label>Most options per trade <input data-i="max_options" type="number" min="1" max="50" step="1" value="' + esc(v.max_options) + '" style="width:4em"></label>' +
          '<p><button class="btn btn-primary" data-act="ins-save" type="button">Save</button> <span class="jr-msg" id="sg-ins-msg"></span></p>' +
          '<p class="faint">The options side has no stop, and the futures keep a futures alert\'s stop only when you take its own contract. Trim ½ / Close act on both.</p>';
        ins.querySelector('[data-i="size_mode"]').addEventListener("change", function (e) {
          ins.querySelector("#sg-optqty").hidden = e.target.value !== "keep";
        });
        ins.querySelector('[data-act="ins-save"]').addEventListener("click", function () {
          var g = function (k) { return ins.querySelector('[data-i="' + k + '"]').value; }, msg = ins.querySelector("#sg-ins-msg");
          var row = { user_id: uid, strength_pct: +g("strength_pct"), size_mode: g("size_mode"), option_qty: Math.min(50, Math.max(1, parseInt(g("option_qty"), 10) || 1)),
            eval_cost: +g("eval_cost"), max_loss: +g("max_loss"), ins_expiry: g("ins_expiry"), ins_strike: g("ins_strike"),
            delta_lo: +g("delta_lo"), delta_hi: +g("delta_hi"), fut_sizing: ins.querySelector('[data-i="fut_sizing_strength"]').checked ? "strength" : "eval",
            fut_strength_pct: +g("fut_strength_pct"), max_options: Math.min(50, Math.max(1, parseInt(g("max_options"), 10) || 10)), updated_at: new Date().toISOString() };
          if (!(row.delta_lo > 0 && row.delta_hi < 1 && row.delta_lo <= row.delta_hi)) { msg.textContent = "Delta range: low first, both between 0.05 and 0.95"; return; }
          if (!(row.strength_pct > 0 && row.strength_pct <= 200)) { msg.textContent = "Strength: 5 to 200%"; return; }
          if (!(row.eval_cost > 0 && row.max_loss > 0)) { msg.textContent = "Eval cost and max loss must be above $0"; return; }
          msg.textContent = "Saving…";
          sb.from("insurance_settings").upsert(row).then(function (r2) {
            msg.textContent = r2.error ? r2.error.message : "✓ Saved";
            // Clears after a few seconds, so the next Save shows its own confirmation.
            clearTimeout(ins._t); if (!r2.error) ins._t = setTimeout(function () { msg.textContent = ""; }, 3000);
          });
        });
      });
    }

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
      sb.from("trade_requests").select("*").eq("user_id", uid).gte("created_at", new Date(Date.now() - 3 * 86400000).toISOString())
        .order("id", { ascending: false }).limit(200).then(function (r) {
          trades = r.data || []; tradeById = {};
          trades.forEach(function (t) { tradeById[t.id] = t; });
          renderTrades();
        });
      if (!accounts.length)
        sb.from("trade_events").select("account").eq("user_id", uid).order("id", { ascending: false }).limit(500).then(function (r) {
          var seen = {};
          (r.data || []).forEach(function (e) { if (e.account && !seen[e.account]) { seen[e.account] = 1; accounts.push(e.account); } });
        });
    }

    // ---- journal trades (Take trade / Trim / Close, placed by NinjaTrader) ----
    var ST = { approved: "waiting for NinjaTrader", sent: "sent to NinjaTrader", working: "limit order working", filled: "filled",
               done: "done", rejected: "not placed", expired: "expired", cancelled: "cancelled" };
    function childOf(t, pred) { return trades.filter(function (c) { return c.parent_id === t.id && pred(c); }); }
    function statusTxt(t) {
      var st = t.status, txt = ST[st] || st, app = t.platform === "quantower" ? "Quantower" : t.platform === "webull" ? "Webull" : "NinjaTrader";
      txt = txt.replace("NinjaTrader", app);
      if (st === "approved" && Date.now() - new Date(t.approved_at) > 65000) txt = "expired: no " + app + " chart picked it up";
      if ((st === "filled" || st === "done") && t.fill_price != null) txt += " " + (t.filled_qty || "") + " @ " + num(t.fill_price);
      if (t.result && (st === "rejected" || st === "expired" || st === "cancelled" || st === "done")) txt += ": " + t.result;
      var cls = st === "filled" || st === "done" ? "pos" : st === "rejected" || st === "expired" ? "neg" : "faint";
      if (st === "approved" && Date.now() - new Date(t.approved_at) > 65000) cls = "neg";
      return '<span class="' + cls + '">' + esc(txt) + "</span>";
    }
    function renderTrades() {
      var el = box.querySelector("#sg-trades");
      var entries = trades.filter(function (t) { return t.action === "enter"; }).slice(0, 20);
      var optLabel = function (c) {
        return (c.broker_symbol || (c.instrument_root + " " + (c.option_right === "P" ? "put" : "call"))) + (c.qty ? " ×" + c.qty : "");
      };
      if (!entries.length) { el.innerHTML = ""; return; }
      el.innerHTML = '<h3 class="op-h3">Journal trades <span class="sub">trades you took from alerts · placed by NinjaTrader</span></h3>' +
        "<table><thead><tr><th>Sent</th><th>Trade</th><th class=num>Stop</th><th class=num>Target</th><th>Status</th><th></th></tr></thead><tbody>" +
        entries.map(function (t) {
          var sig = t.signal_id ? byId[t.signal_id] : null;
          var closing = childOf(t, function (c) { return c.action === "close" && /^(approved|sent|done|filled)$/.test(c.status); }).length > 0;
          var kids = childOf(t, function () { return true; }).map(function (c) {
            var what = c.action === "option_buy" ? "Option hedge (" + (c.platform === "webull" ? "Webull" : "Quantower") + "): buy " + optLabel(c)
              : c.action === "option_sell" ? (c.trim_fraction ? "Option: trim ½" : "Option: sell") + (c.broker_symbol ? " " + c.broker_symbol : "")
              : c.action === "trim" ? "Trim " + Math.round((c.trim_fraction || 0.5) * 100) + "%" : "Close";
            var kidsOf = childOf(c, function () { return true; }).map(function (k) {
              return '<div class="faint sg-kid">' + esc(k.trim_fraction ? "Option: trim ½" : "Option: sell") + " · " + statusTxt(k) + "</div>";
            }).join("");
            return '<div class="faint sg-kid">' + esc(what) + " · " + statusTxt(c) + "</div>" + kidsOf;
          }).join("");
          var btns = "";
          if (t.status === "approved" && Date.now() - new Date(t.approved_at) <= 65000)
            btns = '<button class="jr-mini" data-tact="cancel" data-tid="' + t.id + '">Cancel</button>';
          else if (!closing && (t.status === "filled"))
            btns = '<button class="jr-mini" data-tact="trim" data-tid="' + t.id + '">Trim ½</button>' +
                   '<button class="jr-mini" data-tact="close" data-tid="' + t.id + '">Close</button>';
          else if (!closing && (t.status === "working" || t.status === "sent"))
            btns = '<button class="jr-mini" data-tact="close" data-tid="' + t.id + '" title="Cancels the entry, or closes if it filled">Cancel entry</button>';
          return "<tr><td>" + esc(J.when(t.created_at)) + (sig ? '<span class="bk">' + esc(sig.provider) + "</span>" : "") + "</td>" +
            "<td>" + sideHtml(t.side) + " " + esc(t.qty) + " <b>" + esc(t.instrument || t.instrument_root) + "</b>" +
              '<span class="bk">' + esc(t.entry_type === "limit" ? "limit " + num(t.limit_price) : "market") + "</span>" +
              (t.account ? '<span class="bk faint">' + esc(t.account) + "</span>" : "") + "</td>" +
            '<td class="num">' + num(t.stop) + '</td><td class="num">' + num(t.target) + "</td>" +
            "<td>" + statusTxt(t) + kids + "</td>" +
            '<td data-tcell="' + t.id + '">' + btns + "</td></tr>";
        }).join("") + "</tbody></table>" +
        '<div class="faint jr-note">Each trade is placed by the Drag Bracket on a NinjaTrader chart of that instrument with ' +
        '<b>Accept trades from the journal</b> switched on, as a manual order you approved. Trim and Close act on that chart\'s whole position, and also trim / sell its option hedge. ' +
        'Option hedges are bought 9:30 AM to 4 PM ET: in Quantower by a chart with <b>Buy option hedges from the journal</b> on, ' +
        'or in Webull by the journal\'s server once your Webull API keys are set up.</div>';
    }
    function takeForm(s) {
      var opt = assetOf(s) === "option", root = opt ? FUT_OF[s.symbol][0] : s.symbol, alt = opt ? FUT_OF[s.symbol][1] : PAIR[root];
      var lastQty = store("cg-take-qty") || "1", lastAcct = store("cg-take-acct") || "";
      var tgt = s.targets && s.targets.length ? s.targets[0] : "";
      return '<tr class="sg-take"><td colspan="6"><div class="sg-fix" data-take="' + s.id + '">' +
        "<b>Take trade</b> " + sideHtml(takeSide(s)) + (opt ? ' <span class="faint">futures instead of the ' + esc(s.symbol) + " option</span>" : "") +
        '<select data-t="root"><option>' + esc(root) + "</option>" + (alt ? "<option>" + esc(alt) + "</option>" : "") + "</select>" +
        '<label class="faint">contracts <input data-t="qty" type="number" min="1" max="50" step="1" value="' + esc(lastQty) + '" style="width:4em"></label>' +
        '<select data-t="acct"><option value="">chart\'s account</option>' + accounts.map(function (a) {
          return "<option" + (a === lastAcct ? " selected" : "") + ">" + esc(a) + "</option>"; }).join("") + "</select>" +
        '<select data-t="type"><option value="market">market</option>' + (s.entry != null && !opt ? '<option value="limit">limit ' + esc(num(s.entry)) + "</option>" : "") + "</select>" +
        '<label class="faint">stop <input data-t="stop" type="number" step="any" value="' + esc(s.stop == null || opt ? "" : s.stop) + '" placeholder="none"></label>' +
        '<label class="faint">target <input data-t="target" type="number" step="any" value="' + esc(opt ? "" : tgt) + '" placeholder="none"></label>' +
        (!opt && (HEDGE_ETF[root] || HEDGE_ETF[alt]) ?
          '<label class="faint sg-hedge"><input type="checkbox" data-t="hedge"' + (store("cg-take-hedge") === "1" ? " checked" : "") + '> hedge with ' +
          esc(HEDGE_ETF[root] || HEDGE_ETF[alt]) + " " + (s.side === "long" ? "puts" : "calls") + " in</label>" +
          '<select data-t="hplat"><option value="quantower">Quantower</option><option value="webull"' +
            (store("cg-take-hplat") === "webull" ? " selected" : "") + ">Webull</option></select>" +
          '<select data-t="exp"><option value="0dte">0DTE</option><option value="next">next expiry</option><option value="friday">Friday</option></select>' : "") +
        '<button class="btn btn-primary" data-act="send-take" data-id="' + s.id + '">Send to NinjaTrader</button>' +
        '<button class="jr-mini" data-act="cancel-take" data-id="' + s.id + '">Cancel</button>' +
        '<span class="jr-msg err" data-t="err" hidden></span></div></td></tr>';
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
            '<td data-cell="' + s.id + '">' +
              (canTake(s) ? '<button class="btn btn-primary jr-take" data-act="take" data-id="' + s.id + '">Take trade</button>' : "") +
              '<button class="jr-mini" data-act="close" data-id="' + s.id + '" title="Stop grading this alert at a price you enter">Mark closed</button>' +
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
      var tb = ev.target.closest("[data-tact]");
      if (tb) { tradeAction(tb); return; }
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
      } else if (act === "take") {
        var row = b.closest("tr");
        if (row.nextElementSibling && row.nextElementSibling.classList.contains("sg-take")) return;
        row.insertAdjacentHTML("afterend", takeForm(s));
      } else if (act === "cancel-take") {
        var fr = b.closest("tr.sg-take"); if (fr) fr.remove();
      } else if (act === "send-take") {
        var form = b.closest("[data-take]"), g = function (n) { return form.querySelector('[data-t="' + n + '"]'); };
        var err = g("err"), qty = parseInt(g("qty").value, 10), stop = parseFloat(g("stop").value), tgt = parseFloat(g("target").value);
        var type = g("type").value, acctName = g("acct").value;
        var fail = function (m) { err.textContent = m; err.hidden = false; };
        if (!(qty >= 1 && qty <= 50)) return fail("Contracts: 1 to 50");
        var side = takeSide(s), ref = s.entry != null && assetOf(s) === "future" ? +s.entry : null; // an option's price isn't a futures price
        if (ref != null && isFinite(stop) && (side === "long" ? stop >= ref : stop <= ref)) return fail("Stop is on the wrong side of the entry");
        if (ref != null && isFinite(tgt) && (side === "long" ? tgt <= ref : tgt >= ref)) return fail("Target is on the wrong side of the entry");
        var rootSel = g("root").value, hedgeBox = g("hedge"), hedge = !!(hedgeBox && hedgeBox.checked);
        if (hedge && ref == null) return fail("The options hedge needs the alert's entry price");
        b.disabled = true; b.textContent = "Sending…";
        store("cg-take-qty", String(qty)); store("cg-take-acct", acctName); if (hedgeBox) store("cg-take-hedge", hedge ? "1" : "0");
        var hplat = g("hplat") ? g("hplat").value : "quantower"; if (g("hplat")) store("cg-take-hplat", hplat);
        sb.from("trade_requests").insert({ user_id: uid, signal_id: s.id, action: "enter", instrument_root: rootSel,
          account: acctName || null, side: side, qty: qty, entry_type: type, limit_price: type === "limit" ? ref : null,
          ref_price: ref, stop: isFinite(stop) ? stop : null, target: isFinite(tgt) ? tgt : null }).select().then(function (r) {
          if (r.error) { b.disabled = false; b.textContent = "Send to NinjaTrader"; return fail(r.error.message); }
          var parent = r.data && r.data[0];
          var done = function () { var fr2 = b.closest("tr.sg-take"); if (fr2) fr2.remove(); load(); };
          if (!hedge || !parent) return done();
          // Delta-neutral: the option's delta x 100 x shares should match the futures' dollar exposure.
          sb.from("trade_requests").insert({ user_id: uid, signal_id: s.id, parent_id: parent.id, action: "option_buy", platform: hplat,
            instrument_root: HEDGE_ETF[rootSel], option_right: s.side === "long" ? "P" : "C", expiry_mode: g("exp").value,
            hedge_dollars: Math.round(qty * POINT_VALUE[rootSel] * ref) }).then(function (r2) {
              if (r2.error) { b.textContent = "Futures sent · option hedge failed"; return fail(r2.error.message); }
              done();
            });
        });
      } else if (act === "track") {
        var f = function (n) { return cell.querySelector('[data-f="' + n + '"]').value.trim(); };
        var sym = f("symbol").toUpperCase().replace(/[^A-Z0-9.]/g, ""), entry = parseFloat(f("entry"));
        if (!sym || !isFinite(entry)) { alertCell(id, "Symbol and entry are needed"); return; }
        var stop = parseFloat(f("stop")), tgt = parseFloat(f("target"));
        update(id, { status: "open", side: f("side"), symbol: sym, entry: entry,
                     stop: isFinite(stop) ? stop : null, targets: isFinite(tgt) ? [tgt] : null });
      }
    });

    function tradeAction(tb) {
      var t = tradeById[+tb.getAttribute("data-tid")], act = tb.getAttribute("data-tact");
      if (!t) return;
      if (act === "cancel") {
        var ids = [t.id].concat(childOf(t, function (c) { return c.status === "approved"; }).map(function (c) { return c.id; }));
        sb.from("trade_requests").update({ status: "cancelled", result: "cancelled in the journal", updated_at: new Date().toISOString() })
          .in("id", ids).eq("status", "approved").then(load);
        return;
      }
      if (tb.textContent.indexOf("Sure?") < 0) { tb.textContent = (act === "trim" ? "Trim ½" : tb.textContent) + " · Sure?"; tb.classList.add("danger"); return; }
      tb.disabled = true;
      var rowsToAdd = [{ user_id: uid, signal_id: t.signal_id, parent_id: t.id, action: act,
        instrument_root: t.instrument_root, account: t.account, trim_fraction: act === "trim" ? 0.5 : null }];
      // A filled option hedge on this trade is trimmed / sold with it (in Quantower).
      childOf(t, function (c) { return c.action === "option_buy" && c.status === "filled" && c.broker_symbol; }).forEach(function (o) {
        var sold = childOf(o, function (k) { return !k.trim_fraction && /^(approved|sent|done)$/.test(k.status); }).length > 0;
        if (!sold) rowsToAdd.push({ user_id: uid, signal_id: t.signal_id, parent_id: o.id, action: "option_sell", platform: o.platform,
          instrument_root: o.instrument_root, account: o.account, broker_symbol: o.broker_symbol, trim_fraction: act === "trim" ? 0.5 : null });
      });
      sb.from("trade_requests").insert(rowsToAdd).then(function (r) {
          if (r.error) { tb.disabled = false; var c = box.querySelector('[data-tcell="' + t.id + '"]'); if (c) c.insertAdjacentHTML("beforeend", '<span class="bk neg">' + esc(r.error.message) + "</span>"); return; }
          load();
        });
    }

    // Keep "waiting for NinjaTrader" fresh so a missed request shows as expired.
    setInterval(function () { if (trades.some(function (t) { return t.status === "approved"; })) renderTrades(); }, 5000);

    load();
    return load;
  }

  window.CGS = { mount: mount, stats: stats };
})();
