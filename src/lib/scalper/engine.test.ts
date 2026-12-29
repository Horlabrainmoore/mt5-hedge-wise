import { describe, expect, it } from "vitest";
import { buildHedgePlan, buildTradePlan, type TradePlanInput } from "./engine";

const base: TradePlanInput = {
  moduleId: "A",
  direction: "long",
  equity: 2000,
  entry: 4072.45,
  atr: 0.8,
  spread: 0.12,
};

describe("buildTradePlan", () => {
  it("sizes from ATR, commission and the 0.5% risk budget", () => {
    const plan = buildTradePlan(base);
    expect(plan.stopDistance).toBeCloseTo(0.96, 5);
    expect(plan.sl).toBe(4071.49);
    expect(plan.tp1).toBe(4073.41);
    expect(plan.tp2).toBe(4074.18);
    expect(plan.bePrice).toBe(4072.58);
    expect(plan.lockPrice).toBe(4071.68);
    expect(plan.lots).toBe(0.09);
    expect(plan.commission).toBeCloseTo(0.99, 5);
    expect(plan.riskAmount).toBeCloseTo(9.63, 5);
    expect(plan.warnings).toEqual([]);
  });

  it("nets the round-turn commission out of both target paths", () => {
    const plan = buildTradePlan(base);
    expect(plan.netIfTargets).toBeCloseTo(11.106, 3);
    expect(plan.netIfTp1ThenBe).toBeCloseTo(3.915, 3);
    expect(plan.netIfTargetsR).toBeGreaterThan(1);
  });

  it("mirrors prices for a short", () => {
    const plan = buildTradePlan({ ...base, direction: "short" });
    expect(plan.sl).toBe(4073.41);
    expect(plan.tp1).toBe(4071.49);
    expect(plan.tp2).toBe(4070.72);
    expect(plan.bePrice).toBe(4072.32);
    expect(plan.lockPrice).toBe(4073.22);
  });

  it("floors a dead ATR at 3× spread and warns", () => {
    const plan = buildTradePlan({ ...base, atr: 0.05, spread: 0.3 });
    expect(plan.atrUsed).toBeCloseTo(0.9, 5);
    expect(plan.stopDistance).toBeCloseTo(1.08, 5);
    expect(plan.warnings.some((w) => w.includes("spread floor"))).toBe(true);
  });

  it("keeps the stop outside the broker's minimum stop distance", () => {
    const plan = buildTradePlan({ ...base, atr: 0.2, spread: 0.05, stopsLevelPrice: 0.5 });
    expect(plan.stopDistance).toBeCloseTo(0.76, 5);
  });

  it("flags a spread above the stand-down gate", () => {
    const plan = buildTradePlan({ ...base, spread: 0.4 });
    expect(plan.warnings.some((w) => w.includes("stand-down gate"))).toBe(true);
  });

  it("flags a risk budget under the 0.01 lot minimum", () => {
    const plan = buildTradePlan({ ...base, equity: 5 });
    expect(plan.lots).toBe(0);
    expect(plan.warnings.some((w) => w.includes("0.01 lot minimum"))).toBe(true);
  });

  it("runs module C as a single target without the hedge engine", () => {
    const plan = buildTradePlan({ ...base, moduleId: "C" });
    expect(plan.tp2).toBeNull();
    expect(plan.lots).toBe(0.04);
    expect(plan.netIfTargets).toBeCloseTo(2.63, 2);
    expect(buildHedgePlan(plan, 0.5).enabled).toBe(false);
  });
});

describe("buildHedgePlan", () => {
  const plan = buildTradePlan(base);

  it("places the hedge on the opposite side with a 0.75R / 1.0R bracket", () => {
    const hedge = buildHedgePlan(plan, 0.5);
    expect(hedge.side).toBe("short");
    expect(hedge.lots).toBe(0.04);
    expect(hedge.ratioActual).toBeCloseTo(0.04 / 0.09, 5);
    expect(hedge.sl).toBe(4072.4);
    expect(hedge.tp).toBe(4070.72);
    expect(hedge.lockDistance).toBeCloseTo(0.768, 5);
  });

  it("cuts the continuation loss and caps the worst case at the original stop", () => {
    const half = buildHedgePlan(plan, 0.5);
    const full = buildHedgePlan(plan, 1.0);
    const byKey = (h: typeof half, key: string) => h.outcomes.find((o) => o.key === key)!;

    expect(byKey(half, "continuation").noHedge).toBeCloseTo(-1, 5);
    expect(byKey(half, "continuation").withHedge).toBeCloseTo(-0.65, 2);
    expect(byKey(full, "continuation").withHedge).toBeCloseTo(-0.21, 2);
    expect(byKey(half, "whipsaw").withHedge).toBeCloseTo(-0.49, 2);
    expect(byKey(full, "whipsaw").withHedge).toBeCloseTo(-0.92, 2);
    expect(byKey(full, "reversal").withHedge).toBeGreaterThan(-1);
    expect(full.worstCaseR).toBeGreaterThanOrEqual(-1);
  });

  it("keeps the whipsaw trade alive when the primary still reaches its target", () => {
    const hedge = buildHedgePlan(plan, 0.5);
    const runner = hedge.outcomes.find((o) => o.key === "whipsawRunner")!;
    expect(runner.withHedge).toBeGreaterThan(0.9);
  });
});
