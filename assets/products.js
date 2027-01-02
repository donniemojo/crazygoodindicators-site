// ─────────────────────────────────────────────────────────────────────────────
//  EDIT THIS FILE to change prices, Payhip links and descriptions.
//
//  payhip:  the product code from your Payhip product link.
//           e.g. for https://payhip.com/b/AbC12 the code is "AbC12".
//           Leave it "" and the page shows "Coming soon" instead of a buy button.
//  price:   text shown on the page, e.g. "$49". Leave "" to hide it.
//  image:   optional screenshot path, e.g. "assets/img/bands.png".
//           Leave "" to show the built-in illustration.
//  platforms: any of "tradingview", "ninjatrader", "thinkorswim", "quantower", "webull".
//  webull:  one or two sentences on what differs on Webull; shown on the product page.
//  free:    true for a $0 Payhip product: shows "Free" and a "Download free" button.
//  choosePlatform: true when the Payhip product has a version per platform (variants). The button
//           then opens the Payhip product page so the buyer picks a version, instead of going
//           straight to checkout (which would use the first version). Not used now: every purchase
//           includes all versions.
// ─────────────────────────────────────────────────────────────────────────────

window.CG_SITE = {
  brand: "Crazy Good Indicators",
  artColors: "royal",        // chart pictures: "royal" (dark, royal blue and lime, matches the site), "lime" (dark, no blue), "blue" (dark, the indicators' default colors) or "zones" (light, Quantum Pivots blue / gray)
  supportEmail: "",          // e.g. "support@yourdomain.com" — shown in the footer when set
  freeGuide: {               // free PDF lead magnet (free-guide.html); a $0 Payhip product collects the email
    payhip: "7WsnK"          // from https://payhip.com/b/7WsnK — set to "" to show "Coming soon" instead
  },
  bundle: {                  // "everything" bundle; shown when it has a price or a payhip code
    name: "The Complete Collection",
    blurb: "Bands, Ergodic Bands, Pesavento Patterns, RSI Levels, Delta Bubbles, ZigZag Swing Delta and Adaptive Candles: every platform version of all seven, plus every future update.",
    bonus: ["VWAP", "RSI", "TRAMA", "RSI Zones"],   // extra indicators that only come with the bundle
    short: "Bundle, 7 + 4 bonus",                    // label in the home page list
    includes: ["bands", "ergodic-bands", "pesavento-patterns", "rsi-levels", "delta-bubbles", "zigzag-swing-delta", "adaptive-candles"],  // used to add up the separate prices
    price: "$299",
    payhip: "tJ03z"               // leave "" to show the bundle with a "Coming soon" button
  }
};

window.CG_PLATFORMS = {
  tradingview: { name: "TradingView", short: "TV" },
  ninjatrader: { name: "NinjaTrader 8", short: "NT8" },
  thinkorswim: { name: "thinkorswim", short: "TOS" },
  quantower:   { name: "Quantower", short: "QT" },
  webull:      { name: "Webull Desktop", short: "Webull", isNew: true }
};

window.CG_PRODUCTS = [
  {
    id: "autotune",
    name: "CrazyGood AutoTune",
    art: "autotune",
    price: "$129",
    payhip: "298hv",         // https://payhip.com/b/298hv
    image: "",
    platforms: ["tradingview", "ninjatrader", "thinkorswim", "quantower", "webull"],
    webull: "On Webull it is an indicator: it draws the signals, stop, take profits, position size and backtest results, but doesn't place orders or send alerts. Automatic mode searches again when the chart reloads, so past trades can change.",
    short: "Buy and sell signals with the stop, take profits and position size worked out, tuned to your chart.",
    summary: "Buy and sell signals with the stop, up to four take profits and the position size already worked out, plus an automatic search that tunes the settings to your chart.",
    features: [
      "Five signal engines: EMA Cross, SuperTrend, UT Bot, Breakout and RSI Reversal",
      "Automatic mode tests setting combinations on recent candles and uses the best one; Manual mode keeps them fixed",
      "Stop and 1 to 4 take profits drawn on the chart, with an optional move to break-even",
      "Position size from your account balance and the risk you choose",
      "Dashboard with net profit, win rate, profit factor and drawdown of the backtest",
      "Simple 0 to 10 sliders for style, filter, win size and risk",
      "Blue / Gray, Ocean and Mono color palettes"
    ],
    note: "Automatic mode picks settings that worked best on past candles, so its backtest looks better than live trading is likely to be. On NinjaTrader it is a strategy that sends orders to the account you enable it on. On Quantower auto trading is off until you turn it on. The thinkorswim version can't place live orders, and its automatic mode tests 9 presets instead of the full search. Test on a simulation account first."
  },
  {
    id: "bands",
    name: "CrazyGood Bands",
    art: "bands",
    price: "$79",
    payhip: "hDptd",
    image: "",
    platforms: ["tradingview", "ninjatrader", "thinkorswim", "quantower", "webull"],
    webull: "Webull can't shade between bands on past bars, so the bands are drawn as colored lines instead of filled ribbons. The bands are centred and the newest bars keep adjusting; there is no non-repainting mode on Webull.",
    short: "Three layers of centred bands drawn as ribbons, so stretched price is obvious at a glance.",
    summary: "Three layers of centred TMA bands drawn as blue and gray ribbons, so stretched price is obvious at a glance.",
    features: [
      "Centred triangular moving average with three ATR band layers",
      "Filled ribbons, lines, or both — upper ribbons blue, lower ribbons gray",
      "Centre line coloured by slope: up, down or flat",
      "Optional non-repainting mode that uses closed bars only",
      "Draw behind the candles so price stays readable"
    ],
    note: "A centred average uses future bars, so by default the last bars keep adjusting until they are complete. Turn on Non-repainting for a version that never changes once a bar closes."
  },
  {
    id: "ergodic-bands",
    name: "CrazyGood Ergodic Bands",
    art: "ergodic",
    price: "$129",
    payhip: "zMwNv",
    image: "",
    platforms: ["tradingview", "ninjatrader", "thinkorswim", "quantower", "webull"],
    webull: "The bands are drawn as colored lines instead of filled ribbons, there is no non-repainting mode, and there are no alerts. Divergences, ratio lines, EXH and P+M tags are included.",
    short: "Blau's Ergodic oscillator wrapped in the band ribbons, with divergences and ratio patterns on the oscillator itself.",
    summary: "Blau's Ergodic oscillator wrapped in the Crazy Good band ribbons, with divergences and Pesavento ratio patterns on the oscillator itself.",
    features: [
      "Ergodic (double-smoothed TSI) with signal line in a lower panel",
      "Three TMA band layers around the oscillator to spot momentum extremes",
      "Regular and hidden divergences, on swing pivots or fixed pivots",
      "Pesavento Fibonacci ratio lines and confluence dots on the Ergodic",
      "EXH exhaustion tags and P+M tags where price and momentum confluence line up"
    ],
    note: ""
  },
  {
    id: "pesavento-patterns",
    name: "CrazyGood Pesavento Patterns",
    art: "pesavento",
    price: "$129",
    payhip: "hNt0Q",
    image: "",
    platforms: ["tradingview", "ninjatrader", "thinkorswim", "quantower", "webull"],
    webull: "Swings, ratio lines, confluence counts, swing labels and the Fibonacci forecast are included. The permission layer is not available on Webull.",
    short: "Swings, dotted Fibonacci ratio lines between peaks, and confluence where ratios stack up.",
    summary: "Modelled on Larry Pesavento's classic study: swings, dotted Fibonacci ratio lines between peaks, and confluence where ratios stack up.",
    features: [
      "Swing engine by size (points, ticks, percent or auto ATR) or Gann 1–5 bar",
      "Ratio lines .382 to 2.618, each with its own switch and colour",
      "Confluence dots that grow with the number of matching ratios",
      "Swing size ($) harmonics and HH / LH / HL / LL labels",
      "Fibonacci forecast levels and a permission layer for strategies"
    ],
    note: ""
  },
  {
    id: "rsi-levels",
    name: "CrazyGood RSI Levels",
    art: "rsilevels",
    price: "$99",
    payhip: "PNdVY",
    image: "",
    platforms: ["tradingview", "ninjatrader", "thinkorswim", "quantower", "webull"],
    webull: "Each timeframe is built from your chart's own candles, so it can't be shorter than the chart's timeframe, and 4-hour levels need enough history on the chart.",
    summary: "Static support and resistance from RSI divergences on the 4H, 15m and 5m, drawn on any chart you trade.",
    features: [
      "Regular and hidden RSI divergences on three timeframes at once",
      "A level at the exact high or low where each divergence formed",
      "Levels stay put and extend right until a bar closes through them",
      "Break confirmed on the level's own timeframe or on your chart bars",
      "Per-timeframe colours, widths and show / hide switches"
    ],
    note: ""
  },
  {
    id: "delta-bubbles",
    name: "CrazyGood Delta Bubbles",
    art: "bubbles",
    price: "$99",
    payhip: "pZXkY",
    image: "",
    platforms: ["tradingview", "ninjatrader", "thinkorswim", "quantower"],
    short: "Bubbles wherever large volume delta hits, so you see where aggressive buyers and sellers stepped in.",
    summary: "Bubbles on the chart wherever large volume delta hits — see exactly where aggressive buyers and sellers stepped in.",
    features: [
      "Delta per price level or per bar",
      "Bubble size scales with the size of the delta",
      "Auto threshold that adapts to the market, or a fixed size",
      "Blue for buying, gray for selling, adjustable opacity",
      "Uses true bid / ask data where the platform provides it"
    ],
    note: "Order-flow accuracy depends on the platform's data: NinjaTrader and Quantower use tick / volume-analysis data, TradingView and thinkorswim use the best estimate their data allows."
  },
  {
    id: "zigzag-swing-delta",
    name: "CrazyGood ZigZag Swing Delta",
    art: "zigzag",
    price: "$79",
    payhip: "3gI82",
    image: "",
    platforms: ["tradingview", "ninjatrader", "thinkorswim", "quantower"],
    short: "Market swings with the volume delta of each one labelled, so you see which moves had real participation.",
    summary: "A clean zigzag of market swings with the volume delta of every swing labelled, so you can see which moves had real participation.",
    features: [
      "Zigzag swings with a configurable reversal size",
      "Cumulative delta labelled on each swing",
      "Spot swings that move far on weak delta — and the reverse",
      "Compact label boxes that keep the chart clean",
      "Works on any chart type and timeframe"
    ],
    note: ""
  },
  {
    id: "adaptive-candles",
    name: "CrazyGood Adaptive Candles",
    art: "candles",
    price: "$59",
    payhip: "l6hoK",
    image: "",
    platforms: ["tradingview", "ninjatrader", "thinkorswim", "quantower"],
    short: "Smoothed, trend-adaptive candles that make the trend state unmistakable, with the real close still marked.",
    summary: "Smoothed, trend-adaptive candles that make the current trend state unmistakable, with the real close still marked.",
    features: [
      "Adaptive fast / slow trend engine drives the candle colours",
      "Draw adaptive candles, or colour your real candles",
      "Crazy Good blue / gray palette for clear trend states",
      "White real-close dot with adjustable size",
      "Optional debug readout of the fast and slow values"
    ],
    note: ""
  },
  {
    id: "volume-zones",
    name: "CrazyGood Volume Zones",
    art: "candles",
    free: true,
    price: "Free",
    payhip: "ZNEQc",         // https://payhip.com/b/ZNEQc ($0 product; non-commercial license, keep it free)
    credit: { text: "Based on “High Volume Pivot Support & Resistance Zones” by BigBeluga, adapted with an RSI read, a volume profile and versions for other platforms.", url: "https://www.tradingview.com/script/AFbHxgBM/", license: "CC BY-NC-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-nc-sa/4.0/" },
    image: "assets/img/volume-zones.jpg",
    platforms: ["tradingview", "ninjatrader", "thinkorswim", "quantower"],
    short: "Support and resistance from high-volume pivots, with an RSI read inside each zone.",
    summary: "Support and resistance zones from high-volume pivots, with an RSI read inside each zone and the session volume profile's high- and low-volume nodes behind them.",
    features: [
      "Zones drawn at pivot highs and lows that printed above-average volume",
      "Breakout, breakdown, retest and flipped-zone signals",
      "RSI with Bollinger Bands traced inside each active zone",
      "HVN and LVN zones found from a multi-session volume profile",
      "Optional profile with POC, value area and buy / sell delta",
      "Profile width setting so it stays readable on small screens"
    ],
    note: "The thinkorswim version draws the zones, signals and its built-in volume profile with POC and value area, with RSI and Bollinger Bands in a lower study; thinkorswim can't draw HVN / LVN zones, delta or the in-zone RSI."
  },
  {
    id: "quantum-pivots",
    name: "CrazyGood Quantum Pivots",
    art: "quantum",
    free: true,
    price: "Free",
    payhip: "g7etQ",         // https://payhip.com/b/g7etQ ($0 product)
    image: "",
    platforms: ["tradingview", "ninjatrader", "thinkorswim", "quantower", "webull"],
    webull: "The statistics panel is a second indicator that opens in its own pane, and there are no alerts. Analysis periods run from 15 minutes to 1 week.",
    short: "Statistical pivot zones showing how far price usually travels each period.",
    summary: "Statistical pivot zones around the SAND line, the previous period's volume point of control, showing how far price usually travels each period.",
    features: [
      "SAND line from the previous analysis period's volume point of control",
      "MR1–MR3 resistance and MS1–MS3 support from the average move plus standard deviations",
      "Shaded blue resistance zones and gray support zones, or plain lines",
      "Statistics panel: how often past periods touched or closed beyond each level",
      "Any analysis timeframe, from intraday sessions to weeks and months",
      "Alerts when price reaches a level, at most once per day per level"
    ],
    note: ""
  },
  {
    id: "drag-bracket",
    name: "CrazyGood Drag Bracket",
    art: "copier",
    free: true,
    price: "Free",
    payhip: "nqlJQ",         // https://payhip.com/b/nqlJQ ($0 product)
    image: "assets/img/drag-bracket.jpg",
    platforms: ["ninjatrader", "quantower"],
    short: "Drag your stop and targets straight out of the position line.",
    summary: "Click and drag your stop loss and take profits straight out of the position line, TradingView-style, with multiple ATM-style targets and live risk and reward on every line.",
    features: [
      "Drag a stop or target out of your position line, or out of a pending limit or stop entry",
      "Multiple targets, each paired with its own stop (OCO), with contracts split evenly between them",
      "Labels show price, ticks, dollar risk or reward and contracts as you drag",
      "Stops and targets set on a pending entry are sent automatically when it fills, partial fills included",
      "Stops at the same price move together; Shift+click a line to remove it",
      "Uses the account selected on each chart and follows it when you switch",
      "Leaves the platform's own order labels and cancel buttons clickable",
      "Optional trade journal: one click connects NinjaTrader and logs your fills, orders and positions"
    ],
    note: "Don't combine it with an ATM strategy (NinjaTrader) or the platform's own SL/TP (Quantower) on the same entry, or you'll get two sets of stops and targets. On Quantower the stop/target pairing is managed by the indicator, so keep Quantower running while brackets are working. Test on a simulation account first, and save it in your default chart template to have it on every chart."
  },
  {
    id: "trade-copier",
    name: "Crazy Good Trade Copier",
    art: "copier",
    free: true,
    price: "Free",
    payhip: "UC1L9",         // https://payhip.com/b/UC1L9 ($0 product)
    image: "",
    platforms: ["ninjatrader"],
    short: "Copy every trade from one master account to as many followers as you like.",
    summary: "Copy every trade from one master account to as many follower accounts as you like, with ratios, reverse copying and instrument mapping.",
    features: [
      "One master account, any number of follower accounts",
      "Ratio per follower, including negative ratios to copy in reverse",
      "Map instruments per follower, e.g. NQ on the master to MNQ on a follower",
      "Daily profit target and loss limit per follower, with auto-flatten",
      "Flatten All button, and protection against duplicate orders",
      "Hide closed or blown accounts; settings are saved automatically"
    ],
    note: "Copying always starts stopped after a restart: press Start Copying once your connections are up. Test in a Sim account first, and check your prop firm's rules on trade copiers before using one on funded accounts."
  }
];
