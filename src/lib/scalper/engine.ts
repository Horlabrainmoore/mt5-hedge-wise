// XAUUSD M1 scalper maths: auto TP/SL, lot sizing and bounded hedge planning.
// Conventions: "fill" is the position open price reported by MT5. With that
// convention a stop distance D always costs D in price for both directions, and
// the commission is the only cost on top of the price result.

export type Direction = "long" | "short";
export type ModuleId = "A" | "B" | "C";

export const XAUUSD = {
  contractSize: 100, // ounces per 1.00 lot
  commissionPerLotRoundTurn: 11, // Exness Zero: $5.50 per lot per side
  commissionInPrice: 0.11, // round turn expressed as USD of gold price
  minLot: 0.01,
  lotStep: 0.01,
  atrFloor: 0.25, // USD — never plan a stop on a dead ATR
  atrSpreadMultiple: 3,
  minStopBuffer: 0.1,
  beBuffer: 0.02,
  hedgeLockR: 0.8, // lock line: 0.8R adverse from the primary fill
  hedgeSlOffsetR: 0.05, // hedge SL: 0.05R through the primary fill (0.75R of hedge risk)
  hedgeTpOffsetR: 1.8, // hedge TP: 1.0R beyond the lock line (1.0R of hedge reward)
  spreadGate: 0.35, // absolute stand-down
  spreadGateAtrFraction: 0.25,
  commissionRWarning: 0.12,
} as const;

export interface ModuleSpec {
  id: ModuleId;
  code: string;
  name: string;
  window: string;
  riskPct: number;
  slAtr: number;
  maxSlAtr: number;
  tp1R: number;
  tp2R: number; // 0 = single target
  tp1Close: number; // fraction of lots closed at TP1
  timeStopMin: number;
  hedgeAllowed: boolean;
}

export const MODULES: Record<ModuleId, ModuleSpec> = {
  A: {
    id: "A",
    code: "LORB",
    name: "London Open Range Breakout",
    window: "07:00–10:30 UTC",
    riskPct: 0.5,
    slAtr: 1.2,
    maxSlAtr: 2.0,
    tp1R: 1.0,
    tp2R: 1.8,
    tp1Close: 0.5,
    timeStopMin: 15,
    hedgeAllowed: true,
  },
  B: {
    id: "B",
    code: "NYOP",
    name: "NY Overlap Trend Pullback",
    window: "12:30–16:30 UTC",
    riskPct: 0.5,
    slAtr: 1.0,
    maxSlAtr: 1.5,
    tp1R: 1.0,
    tp2R: 2.0,
    tp1Close: 0.5,
    timeStopMin: 20,
    hedgeAllowed: true,
  },
  C: {
    id: "C",
    code: "ASF",
    name: "Asia Range Fade",
    window: "00:30–06:00 UTC",
    riskPct: 0.25,
    slAtr: 1.2,
    maxSlAtr: 1.8,
    tp1R: 0.8,
    tp2R: 0,
    tp1Close: 1,
    timeStopMin: 8,
    hedgeAllowed: false,
  },
};

export const MODULE_IDS: ModuleId[] = ["A", "B", "C"];

export interface TradePlanInput {
  moduleId: ModuleId;
  direction: Direction;
  equity: number;
  entry: number;
  atr: number;
  spread: number;
  stopsLevelPrice?: number;
}

export interface TradePlan {
  module: ModuleSpec;
  direction: Direction;
  dir: 1 | -1;
  equity: number;
  entry: number;
  atrRaw: number;
  atrUsed: number;
  spread: number;
  riskPct: number;
  riskBudget: number;
  stopDistance: number;
  sl: number;
  tp1: number;
  tp2: number | null;
  bePrice: number;
  lockPrice: number;
  lots: number;
  lotsRaw: number;
  lossPerLot: number;
  riskAmount: number;
  riskActualPct: number;
  commission: number;
  commissionR: number;
  netIfTargets: number;
  netIfTp1ThenBe: number;
  netIfTargetsR: number;
  netIfTp1ThenBeR: number;
  warnings: string[];
}

const roundPrice = (value: number) => Math.round(value * 100) / 100;

const floorToLotStep = (value: number) => {
  const steps = Math.floor(value / XAUUSD.lotStep + 1e-9);
  return Math.round(steps * XAUUSD.lotStep * 100) / 100;
};

const positive = (value: number) => (Number.isFinite(value) && value > 0 ? value : 0);

export function buildTradePlan(input: TradePlanInput): TradePlan {
  const module = MODULES[input.moduleId] ?? MODULES.A;
  const dir: 1 | -1 = input.direction === "long" ? 1 : -1;
  const equity = positive(input.equity);
  const entry = positive(input.entry);
  const spread = Math.max(0, Number.isFinite(input.spread) ? input.spread : 0);
  const atrRaw = Math.max(0, Number.isFinite(input.atr) ? input.atr : 0);
  const stopsLevel = Math.max(0, input.stopsLevelPrice ?? 0);

  const atrUsed = Math.max(atrRaw, XAUUSD.atrSpreadMultiple * spread, XAUUSD.atrFloor);
  const minStop = spread + XAUUSD.commissionInPrice + stopsLevel + XAUUSD.minStopBuffer;
  const rawStop = module.slAtr * atrUsed;
  const cappedStop = Math.min(rawStop, module.maxSlAtr * atrUsed);
  const stopDistance = Math.max(cappedStop, minStop);

  const lossPerLot = stopDistance * XAUUSD.contractSize + XAUUSD.commissionPerLotRoundTurn;
  const riskPct = module.riskPct;
  const riskBudget = (equity * riskPct) / 100;
  const lotsRaw = lossPerLot > 0 ? riskBudget / lossPerLot : 0;
  const lots = equity > 0 && entry > 0 ? floorToLotStep(lotsRaw) : 0;
  const riskAmount = lots * lossPerLot;
  const commission = lots * XAUUSD.commissionPerLotRoundTurn;

  const sl = roundPrice(entry - dir * stopDistance);
  const tp1 = roundPrice(entry + dir * module.tp1R * stopDistance);
  const tp2 = module.tp2R > 0 ? roundPrice(entry + dir * module.tp2R * stopDistance) : null;
  const bePrice = roundPrice(entry + dir * (XAUUSD.commissionInPrice + XAUUSD.beBuffer));
  const lockPrice = roundPrice(entry - dir * XAUUSD.hedgeLockR * stopDistance);

  const tp1Lots = lots * module.tp1Close;
  const restLots = lots - tp1Lots;
  const tp1Gross = tp1Lots * module.tp1R * stopDistance * XAUUSD.contractSize;
  const tp2Gross = tp2 ? restLots * module.tp2R * stopDistance * XAUUSD.contractSize : 0;
  const beGross = restLots * (XAUUSD.commissionInPrice + XAUUSD.beBuffer) * XAUUSD.contractSize;

  const netIfTargets = tp1Gross + tp2Gross - commission;
  const netIfTp1ThenBe = tp1Gross + beGross - commission;

  const commissionR = riskAmount > 0 ? commission / riskAmount : 0;
  const netIfTargetsR = riskAmount > 0 ? netIfTargets / riskAmount : 0;
  const netIfTp1ThenBeR = riskAmount > 0 ? netIfTp1ThenBe / riskAmount : 0;

  const warnings: string[] = [];
  if (entry <= 0) warnings.push("Enter a valid fill price for XAUUSD.");
  if (spread > XAUUSD.spreadGate) {
    warnings.push(
      `Spread $${spread.toFixed(2)} is above the $${XAUUSD.spreadGate.toFixed(2)} stand-down gate — no new entries.`,
    );
  } else if (spread > XAUUSD.spreadGateAtrFraction * atrUsed) {
    warnings.push(
      `Spread is above ${Math.round(XAUUSD.spreadGateAtrFraction * 100)}% of ATR ($${(XAUUSD.spreadGateAtrFraction * atrUsed).toFixed(2)}) — skip new entries.`,
    );
  }
  if (atrRaw > 0 && atrRaw < XAUUSD.atrSpreadMultiple * spread) {
    warnings.push("ATR is below 3× spread — the stop was widened to the spread floor.");
  }
  if (equity > 0 && entry > 0 && lots < XAUUSD.minLot) {
    warnings.push("Risk budget is under the 0.01 lot minimum — raise equity or risk %, or skip the trade.");
  }
  if (lots >= XAUUSD.minLot && commissionR > XAUUSD.commissionRWarning) {
    warnings.push(
      `Commission is ${Math.round(commissionR * 100)}% of planned risk — the stop is too tight for a Zero account.`,
    );
  }

  return {
    module,
    direction: input.direction,
    dir,
    equity,
    entry,
    atrRaw,
    atrUsed,
    spread,
    riskPct,
    riskBudget,
    stopDistance,
    sl,
    tp1,
    tp2,
    bePrice,
    lockPrice,
    lots,
    lotsRaw,
    lossPerLot,
    riskAmount,
    riskActualPct: equity > 0 ? (riskAmount / equity) * 100 : 0,
    commission,
    commissionR,
    netIfTargets,
    netIfTp1ThenBe,
    netIfTargetsR,
    netIfTp1ThenBeR,
    warnings,
  };
}

export interface HedgeOutcome {
  key: "whipsaw" | "continuation" | "reversal" | "whipsawRunner";
  label: string;
  detail: string;
  noHedge: number; // R
  withHedge: number; // R
}

export interface HedgePlan {
  enabled: boolean;
  ratioRequested: number;
  ratioActual: number;
  side: Direction;
  lots: number;
  sl: number;
  tp: number;
  lockDistance: number;
  hedgeCommission: number;
  hedgeCommissionR: number;
  outcomes: HedgeOutcome[];
  worstCaseR: number;
}

export function buildHedgePlan(plan: TradePlan, ratioRequested: number): HedgePlan {
  const { dir, entry, stopDistance: d, lots, module } = plan;
  const gross = (priceMove: number, size: number) => priceMove * XAUUSD.contractSize * size;
  const comm = (size: number) => size * XAUUSD.commissionPerLotRoundTurn;
  const toR = (value: number) => (plan.riskAmount > 0 ? value / plan.riskAmount : 0);

  const ratio = Math.min(1, Math.max(0, Number.isFinite(ratioRequested) ? ratioRequested : 0.5));
  const rawHedgeLots = lots * ratio;
  const hedgeLots =
    lots >= XAUUSD.minLot && ratio > 0
      ? Math.max(XAUUSD.minLot, floorToLotStep(rawHedgeLots))
      : 0;
  const ratioActual = lots > 0 && hedgeLots > 0 ? hedgeLots / lots : 0;

  const lockDistance = XAUUSD.hedgeLockR * d;
  const sl = roundPrice(entry - dir * XAUUSD.hedgeSlOffsetR * d);
  const tp = roundPrice(entry - dir * XAUUSD.hedgeTpOffsetR * d);

  const hedgeCommission = comm(hedgeLots);
  const totalComm = comm(lots) + hedgeCommission;

  // Price levels, measured as adverse move from the primary fill.
  const atHedgeSl = XAUUSD.hedgeSlOffsetR * d;
  const hedgeSlRisk = (XAUUSD.hedgeLockR - XAUUSD.hedgeSlOffsetR) * d;
  const hedgeTpGain = (XAUUSD.hedgeTpOffsetR - XAUUSD.hedgeLockR) * d;

  // Primary P&L (in price terms) if it is still open / already stopped.
  const primaryAtHedgeSl = -gross(atHedgeSl, lots);
  const primaryStopped = -gross(d, lots);

  const noHedgeWhipsaw = primaryAtHedgeSl - comm(lots);
  const noHedgeContinuation = primaryStopped - comm(lots);
  const noHedgeReversal = primaryStopped - comm(lots);

  const whipsaw = primaryAtHedgeSl - gross(hedgeSlRisk, hedgeLots) - totalComm;
  const continuation = primaryStopped + gross(hedgeTpGain, hedgeLots) - totalComm;
  // Primary stopped, hedge SL moved to its own break-even (+$0.13 then −$11 per lot).
  const beNetPerLot = (XAUUSD.commissionInPrice + XAUUSD.beBuffer) * XAUUSD.contractSize - XAUUSD.commissionPerLotRoundTurn;
  const reversal = primaryStopped + beNetPerLot * hedgeLots - comm(lots);

  const runnerTarget = module.tp2R > 0 ? module.tp2R : module.tp1R;
  const runnerGross = gross(runnerTarget * d, lots) - comm(lots);
  const whipsawRunner = whipsaw + runnerGross;

  const outcomes: HedgeOutcome[] = [
    {
      key: "whipsaw",
      label: "Whipsaw",
      detail: "Price hits the lock line, then reclaims the entry; the hedge stops out, the primary stays alive.",
      noHedge: toR(noHedgeWhipsaw),
      withHedge: toR(whipsaw),
    },
    {
      key: "continuation",
      label: "Continuation",
      detail: "Price runs through the primary stop to the hedge target; the primary is stopped, the hedge pays.",
      noHedge: toR(noHedgeContinuation),
      withHedge: toR(continuation),
    },
    {
      key: "reversal",
      label: "Stop, then reversal",
      detail: "Primary stops, the hedge stop moves to its own break-even, price reverses back above the entry.",
      noHedge: toR(noHedgeReversal),
      withHedge: toR(reversal),
    },
    {
      key: "whipsawRunner",
      label: "Whipsaw, then target",
      detail: "Hedge stops out, primary survives and still reaches its final target.",
      noHedge: toR(noHedgeWhipsaw + runnerGross),
      withHedge: toR(whipsawRunner),
    },
  ];

  const worstCaseR = hedgeLots > 0 ? Math.min(...outcomes.map((o) => o.withHedge)) : 0;

  return {
    enabled: module.hedgeAllowed,
    ratioRequested: ratio,
    ratioActual,
    side: dir === 1 ? "short" : "long",
    lots: hedgeLots,
    sl,
    tp,
    lockDistance,
    hedgeCommission,
    hedgeCommissionR: toR(hedgeCommission),
    outcomes,
    worstCaseR,
  };
}

// ── Formatting helpers shared by the playbook UI ─────────────────────────────

export const fmtPrice = (value: number) => value.toFixed(2);

export const fmtUsd = (value: number, digits = 2) => {
  const sign = value < 0 ? "-" : "";
  return `${sign}$${Math.abs(value).toFixed(digits)}`;
};

export const fmtSignedUsd = (value: number, digits = 2) => {
  const sign = value > 0 ? "+" : value < 0 ? "-" : "";
  return `${sign}$${Math.abs(value).toFixed(digits)}`;
};

export const fmtR = (value: number, digits = 2) => {
  const sign = value > 0 ? "+" : value < 0 ? "-" : "";
  return `${sign}${Math.abs(value).toFixed(digits)}R`;
};
