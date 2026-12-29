import type { ModuleId } from "./engine";

export type BlockState = "trade" | "half" | "arm" | "manage" | "stand-down" | "closed";

export interface SessionBlock {
  id: string;
  start: number; // minutes from 00:00 UTC (Exness server time)
  end: number;
  title: string;
  state: BlockState;
  moduleId?: ModuleId;
  riskPct?: number;
  summary: string;
  actions: string[];
}

export const SESSION_BLOCKS: SessionBlock[] = [
  {
    id: "reopen",
    start: 0,
    end: 30,
    title: "After the reopen",
    state: "manage",
    summary: "First 30 minutes after the 23:00 UTC reopen. Spreads are still settling.",
    actions: [
      "Manage existing positions only — no new entries.",
      "Check spread: it must be back under the gate before module C arms at 00:30.",
      "Re-read the EA state: hedges are never carried through the reopen.",
    ],
  },
  {
    id: "asia",
    start: 30,
    end: 360,
    title: "Asia range fade",
    state: "trade",
    moduleId: "C",
    riskPct: 0.25,
    summary: "Thin liquidity, mean reversion between the 00:00–01:00 range edges and the 2σ VWAP bands.",
    actions: [
      "Trade only at a range edge or the ±2σ VWAP band, with an RSI(7) exhaustion reading.",
      "Single target at VWAP / range mid. Skip anything under 0.8R.",
      "Spread gate is tighter here: $0.20. Hedge engine stays off in module C.",
      "No entries if M1 closes 1.0 × ATR outside the range — the range is broken.",
    ],
  },
  {
    id: "prelondon",
    start: 360,
    end: 420,
    title: "Pre-London box forms",
    state: "arm",
    moduleId: "A",
    summary: "Module A arms: mark the 06:00–07:00 UTC high and low. No entries yet.",
    actions: [
      "Record box high / low and box width in ATR units.",
      "Cancel the module if the box is wider than 6 × ATR14 or a red-folder release lands in 07:00–08:00 UTC.",
      "Buy stop at box high + buffer, sell stop at box low − buffer; both expire at 10:30 UTC.",
    ],
  },
  {
    id: "london",
    start: 420,
    end: 630,
    title: "London open breakout",
    state: "trade",
    moduleId: "A",
    riskPct: 0.5,
    summary: "Liquidity returns; the 06:00–07:00 box breaks on an impulse. Most false breaks print early.",
    actions: [
      "Only a bar close beyond the box + buffer with volume ≥ 1.5× average triggers a fill.",
      "First target 1.0R (close half), runner to 1.8R; break-even after TP1 or +0.8R.",
      "Max two attempts per box. Scratch anything under +0.5R after 15 minutes.",
      "Hedge engine armed between −0.8R and the last 30 minutes of the window.",
    ],
  },
  {
    id: "lunch",
    start: 630,
    end: 750,
    title: "London lunch",
    state: "stand-down",
    summary: "Liquidity drops, ranges go ragged. No new entries.",
    actions: [
      "Cancel every unfilled order.",
      "Manage open runners only: TP2, trail, or close at break-even.",
      "No hedges initiated in this window.",
    ],
  },
  {
    id: "ny-overlap",
    start: 750,
    end: 990,
    title: "NY overlap trend pullback",
    state: "trade",
    moduleId: "B",
    riskPct: 0.5,
    summary: "London and New York trade together: the widest ranges and the cleanest trend continuations.",
    actions: [
      "Trade with EMA9 > EMA21 > EMA200 and VWAP on the same side; buy pullbacks into EMA21/VWAP.",
      "First target 1.0R (close half), runner to 2.0R trailed by 0.8 × ATR.",
      "News blackout: no entries from 15 minutes before to 10 minutes after high-impact USD releases.",
      "Hedge engine armed until 16:00 UTC only.",
    ],
  },
  {
    id: "ny-late",
    start: 990,
    end: 1140,
    title: "NY late drift",
    state: "half",
    moduleId: "B",
    riskPct: 0.25,
    summary: "Momentum fades. Module B only, half risk, no new hedges.",
    actions: [
      "Half the normal risk (0.25%); target TP1 only, then break-even.",
      "No new hedges after 16:00 UTC; open hedges must be released or closed by 16:30 UTC.",
      "Stop trading module B entirely at 19:00 UTC.",
    ],
  },
  {
    id: "flush",
    start: 1140,
    end: 1318,
    title: "Late New York",
    state: "stand-down",
    summary: "Book is thinning into the rollover. Flatten everything.",
    actions: [
      "Close all primaries and hedges; cancel all orders.",
      "Do not open new trades to 'recover' the day — the daily loss stop has the last word.",
      "EA must be flat before the 21:58 UTC daily break.",
    ],
  },
  {
    id: "break",
    start: 1318,
    end: 1380,
    title: "Daily break",
    state: "closed",
    summary: "XAUUSD is closed from 21:58 to 23:00 UTC.",
    actions: [
      "No positions, no orders, no pending orders may survive the break.",
      "Friday: the break becomes the weekly close; reopen is Sunday ~22:00–23:00 UTC.",
    ],
  },
  {
    id: "rollover",
    start: 1380,
    end: 1440,
    title: "Rollover reopen",
    state: "manage",
    summary: "Week opens with wide spreads and thin depth.",
    actions: [
      "Manage only until 00:00 UTC.",
      "Skip module C if the spread is still above $0.20 at 00:30 UTC.",
    ],
  },
];

export const STATE_META: Record<BlockState, { label: string; bar: string; chip: string; dot: string }> = {
  trade: {
    label: "Trade",
    bar: "bg-primary",
    chip: "border-primary/40 bg-primary/10 text-primary",
    dot: "bg-primary",
  },
  half: {
    label: "Half risk",
    bar: "bg-primary/50",
    chip: "border-primary/30 bg-primary/5 text-primary",
    dot: "bg-primary/60",
  },
  arm: {
    label: "Arm",
    bar: "bg-accent",
    chip: "border-accent/40 bg-accent/10 text-accent",
    dot: "bg-accent",
  },
  manage: {
    label: "Manage only",
    bar: "bg-info/70",
    chip: "border-info/40 bg-info/10 text-info",
    dot: "bg-info",
  },
  "stand-down": {
    label: "Stand down",
    bar: "bg-muted-foreground/35",
    chip: "border-border bg-secondary text-muted-foreground",
    dot: "bg-muted-foreground/50",
  },
  closed: {
    label: "Closed",
    bar: "bg-border",
    chip: "border-border bg-muted text-muted-foreground",
    dot: "bg-muted-foreground/30",
  },
};

export const hm = (minutes: number) => {
  const m = ((minutes % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};

export const blockRange = (block: SessionBlock) => `${hm(block.start)}–${hm(block.end)}`;

export function findSessionBlock(minutes: number): SessionBlock {
  const m = ((minutes % 1440) + 1440) % 1440;
  return (
    SESSION_BLOCKS.find((b) => m >= b.start && m < b.end) ?? SESSION_BLOCKS[SESSION_BLOCKS.length - 1]
  );
}

export interface SessionNow {
  minutes: number;
  block: SessionBlock;
  marketOpen: boolean;
  weekend: boolean;
}

/** Exness server time is UTC+0 all year, so the UTC clock is the chart clock. */
export function sessionNow(date: Date = new Date()): SessionNow {
  const minutes = date.getUTCHours() * 60 + date.getUTCMinutes();
  const day = date.getUTCDay(); // 0 Sun … 6 Sat
  const weeklyClosed =
    day === 6 || (day === 5 && minutes >= 1318) || (day === 0 && minutes < 1320);
  const block = findSessionBlock(minutes);
  return {
    minutes,
    block,
    marketOpen: !weeklyClosed && block.state !== "closed",
    weekend: weeklyClosed,
  };
}

// ── Module playbooks ─────────────────────────────────────────────────────────

export interface ModulePlaybook {
  setup: string[];
  entry: string[];
  invalidation: string[];
  management: string[];
}

export const MODULE_PLAYBOOK: Record<ModuleId, ModulePlaybook> = {
  A: {
    setup: [
      "Mark the 06:00–07:00 UTC high and low — the pre-London box. Nothing is traded before 07:00 UTC.",
      "Trade the box only if it is 2–6 × ATR14(M1): narrower is noise, wider is already extended.",
      "Skip the module when a high-impact USD release sits inside 07:00–08:00 UTC.",
    ],
    entry: [
      "Long: an M1 candle closes above box high + buffer, where buffer = max(spread, 0.15 × ATR14).",
      "The breakout candle's range is ≥ 1.2 × ATR and its tick volume is ≥ 1.5 × the 20-bar average.",
      "EMA9 > EMA21 on the signal bar. Short side mirrors every condition below the box.",
      "Fill at market on the signal close. Alternate: a limit at box high + buffer if price retests within 3 minutes and the first fill did not happen.",
    ],
    invalidation: [
      "M1 closes back inside the box by more than 0.5 × ATR before TP1 → exit the balance at market.",
      "Hard flat at 10:30 UTC: no London position is carried into the lunch lull.",
    ],
    management: [
      "Maximum two attempts per box; after a stop, wait for a fresh close beyond the box.",
      "No +0.5R within 15 minutes → scratch the trade.",
      "Optional false-break reversal (half risk): a breakout bar closing back inside the box within 2 bars → opposite side, stop beyond the failed spike ± 0.3 × ATR, target box mid.",
    ],
  },
  B: {
    setup: [
      "Trend filter on M1: EMA9 > EMA21 > EMA200 and price above the session VWAP for longs (mirror for shorts).",
      "Let price pull back into the EMA21–VWAP zone. No entry while EMA9 is on the wrong side of EMA21.",
      "News blackout: no entries from 15 minutes before to 10 minutes after a high-impact USD release (CPI, NFP, FOMC — typically 12:30, 14:00 or 18:00 UTC, one hour later outside US daylight time).",
    ],
    entry: [
      "Rejection candle closes back above EMA9 with a lower wick ≥ 35% of its range, a close above its open, and tick volume ≥ 1.2 × the 20-bar average.",
      "Buy stop at rejection high + spread buffer, valid 3 bars. Skip if the stop is more than 0.8 × ATR above the signal close — do not chase.",
      "Trade only with the filter. If price closes below EMA200, stand aside until a new trend forms.",
    ],
    invalidation: [
      "M1 closes below the pullback swing low or below EMA200 → cancel or exit before TP1.",
      "Full risk ends at 16:30 UTC. From 16:30 to 19:00 only half-risk trades, TP1 only, no new hedges.",
    ],
    management: [
      "No +0.5R within 20 minutes → scratch.",
      "After TP1 the runner trails 0.8 × ATR behind each new M1 high (low for shorts).",
      "One primary at a time; skip the first bar after a release even if the pattern is perfect.",
    ],
  },
  C: {
    setup: [
      "Define the 00:00–01:00 UTC range. No entries before 00:30 UTC.",
      "Stop the module for the day if price closes beyond either range edge by 1.0 × ATR.",
      "Trade only at a range edge or the ±2σ session-VWAP band, with RSI(7) > 75 (short) or < 25 (long) and the last three bodies < 0.5 × ATR.",
    ],
    entry: [
      "Short at the range high: rejection candle with an upper wick ≥ 50% of its range that closes back inside the range.",
      "Long at the range low mirrors it: lower wick ≥ 50% and close back inside the range.",
      "Fill at market on the rejection close. No entries while spread > $0.20 — 12 cents of spread swallows a 0.8R target.",
    ],
    invalidation: [
      "Any M1 close outside the range + 0.3 × ATR → cancel and stand down for 30 minutes.",
      "Module closes at 06:00 UTC; flat before the pre-London box starts forming.",
    ],
    management: [
      "Single target at VWAP / range mid. If it is less than 0.8R away, skip the trade.",
      "No +0.3R within 8 minutes → scratch.",
      "The hedge engine is always off in module C.",
    ],
  },
};

// ── Reference content used by the page sections ──────────────────────────────

export interface ExnessFact {
  label: string;
  value: string;
  note: string;
}

export const EXNESS_FACTS: ExnessFact[] = [
  {
    label: "Server clock",
    value: "UTC +0",
    note: "Exness MT5 runs on GMT+0 with no daylight saving. Every time on this page is server time.",
  },
  {
    label: "Commission",
    value: "$5.50 / side",
    note: "$11 per lot round turn = $0.11 of gold price. Every hedge leg pays it again.",
  },
  {
    label: "Contract",
    value: "100 oz / lot",
    note: "$1.00 of price = $100 per lot; 0.01 lot = 1 oz. Read SYMBOL_TRADE_CONTRACT_SIZE at init.",
  },
  {
    label: "Spread",
    value: "raw, from 0.0",
    note: "Not always zero: the gate is $0.35 hard, or 25% of ATR, and $0.20 for module C.",
  },
  {
    label: "Swap",
    value: "swap-free",
    note: "XAUUSD is swap-free by default — but a scalp is never carried overnight anyway.",
  },
  {
    label: "Hedged margin",
    value: "0%",
    note: "Fully hedged gold takes no margin; only the unhedged net lots do.",
  },
  {
    label: "Leverage in HMR",
    value: "1:200 – 1:1000",
    note: "Capped around news, the daily break and the weekend — be flat before those windows.",
  },
  {
    label: "Daily break",
    value: "21:58–23:00 UTC",
    note: "XAUUSD is closed. No position, order or hedge may survive it. Weekends close Friday ~21:58 UTC.",
  },
];

export interface RiskRule {
  rule: string;
  value: string;
  note: string;
}

export const RISK_RULES: RiskRule[] = [
  { rule: "Risk per trade", value: "0.5% · 0.25%", note: "0.5% for modules A and B, 0.25% for module C and the late-NY window." },
  { rule: "Max open risk", value: "1.0%", note: "Two primaries at most; never two primaries in the same module." },
  { rule: "Daily loss stop", value: "−3% equity", note: "Realised + floating. Close everything and disable entries until 00:00 UTC." },
  { rule: "Daily profit lock", value: "+2% (optional)", note: "Stop for the day once the target is banked — protects a good day from give-back." },
  { rule: "Loss streak", value: "2 → pause · 3 → stop", note: "Two consecutive losses pause entries for 30 minutes; a third ends the day." },
  { rule: "Trade caps", value: "6 · 2", note: "Maximum six primaries and two hedge legs per day." },
  { rule: "Weekly stop", value: "−6%", note: "Stop for the week, review the journal, re-test before resuming." },
  { rule: "Volatility gate", value: "0.6× – 3.0× ATR", note: "ATR14 outside 0.6–3.0 × its 60-bar median: skip entries; above 3× protect open profit at break-even." },
];

export const TP_SL_STATES: { trigger: string; action: string }[] = [
  { trigger: "+0.8R favourable, before TP1", action: "Move SL to break-even + cost: fill ± $0.13 ($0.11 commission + $0.02 buffer)." },
  { trigger: "TP1 filled (50% closed)", action: "Keep the stop at break-even + cost and arm the runner trail." },
  { trigger: "Each new M1 bar after TP1", action: "Trail the runner 0.8 × ATR behind the bar extreme (high for longs, low for shorts)." },
  { trigger: "Time stop", action: "Close if the trade is under +0.5R after 15 / 20 / 8 minutes (modules A / B / C)." },
  { trigger: "Session end", action: "Close everything at 10:30 / 16:30 / 06:00 UTC for A / B / C; all flat by 21:30 UTC." },
  { trigger: "ATR > 3 × 60-bar median", action: "No new entries for 10 minutes; move open profit to break-even." },
  { trigger: "Spread > $0.35 or > 25% of ATR", action: "No entries, no hedge fills — manage only." },
];

export const HEDGE_RULES: { step: string; title: string; body: string }[] = [
  {
    step: "01",
    title: "Arm",
    body: "Only in modules A and B, before the last 30 minutes of the window, spread ≤ $0.25 and no release inside the next 10 minutes. Module C never hedges.",
  },
  {
    step: "02",
    title: "Lock",
    body: "Primary at ≤ −0.8R, an M1 close beyond the lock line (fill ∓ 0.8 × D) and EMA9 crossed against the trade → open the opposite leg at market, lots = q × primary lots.",
  },
  {
    step: "03",
    title: "Bracket",
    body: "Hedge SL at fill ∓ 0.05 × D (0.75R of hedge risk), hedge TP at fill ∓ 1.80 × D (1.0R beyond the lock line). The bracket pays the primary stop with a full lock.",
  },
  {
    step: "04",
    title: "Release",
    body: "Hedge TP filled → close it, primary SL to break-even. M1 closes back on the primary side of the lock line → close the hedge, primary SL to break-even. Hedge SL filled → primary SL to break-even, no re-hedge on this trade.",
  },
  {
    step: "05",
    title: "Bounded",
    body: "If the primary stops while the hedge is open, the hedge stop moves to its own break-even at once. One hedge per primary, two hedge legs per day, never a hedge of a hedge. Flat at session end.",
  },
];

export const EA_STATES: { state: string; holds: string; exitsTo: string }[] = [
  { state: "OPEN", holds: "Primary with auto SL / TP1 / TP2.", exitsTo: "TP1 filled → RUNNER · +0.8R → BE · lock trigger → LOCKED · SL / time stop → CLOSED" },
  { state: "RUNNER", holds: "50% left, stop at break-even + cost, trailing 0.8 × ATR.", exitsTo: "TP2 filled / trailed out → CLOSED" },
  { state: "LOCKED", holds: "Primary + opposite hedge (q × lots), hedge bracket 0.75R each side.", exitsTo: "Hedge TP → RELEASED · reclaim of lock line → RELEASED · hedge SL → RELEASED · basket stop → CLOSED" },
  { state: "RELEASED", holds: "Hedge closed, primary stopped at break-even + cost.", exitsTo: "Primary stops at BE → CLOSED · runs to TP → RUNNER" },
  { state: "CLOSED", holds: "Nothing open; counters updated via OnTradeTransaction.", exitsTo: "Next valid signal" },
];

export const CHECKLIST: string[] = [
  "Server clock (UTC) inside an active module window?",
  "Spread under the gate ($0.35 hard, 25% of ATR, $0.20 in module C)?",
  "Economic calendar clear for the next 15 minutes?",
  "ATR14 between 0.6× and 3.0× its 60-bar median?",
  "Daily loss, profit lock and loss-streak limits not hit?",
  "Lots, SL, TP1, TP2 and break-even on the ticket before sending?",
  "No position or order left to run into the 21:58 UTC break?",
];

export const OVERVIEW_POINTS: { title: string; body: string }[] = [
  {
    title: "One instrument, one timeframe, three regimes",
    body: "XAUUSD on M1 only. Asia fades a range, London breaks a box, New York rides a trend. Each regime gets its own module, risk and exit plan — the session clock is the first filter.",
  },
  {
    title: "Risk is defined before the order is sent",
    body: "Every entry comes with an ATR-derived stop, two scaled targets and a break-even level. No signal means no order; no order means no stop hunting by hand.",
  },
  {
    title: "Costs are part of R",
    body: "On Zero the round turn is $11 per lot — $0.11 of gold price. On a 1-minute stop that is 8–12% of R, so sizing includes it and break-even is set above it.",
  },
  {
    title: "The hedge is bounded, not a martingale",
    body: "One hedge per primary, never a hedge of a hedge, and the hedge stop moves to break-even as soon as the primary stops. It reshapes the loss tail; it does not chase recovery.",
  },
];
