import { describe, it, expect } from "vitest";
import { parseBacktest } from "./backtestParse";

describe("parseBacktest", () => {
  it("computes stats from a CSV trade list", () => {
    const csv = "time,symbol,profit\n1,EURUSD,100\n2,EURUSD,-150\n3,EURUSD,50\n4,EURUSD,200";
    expect(parseBacktest(csv)).toEqual({ trades: 4, netProfit: 200, maxDrawdown: 150, winRate: 75 });
  });

  it("reads summary key/values", () => {
    const s = parseBacktest("Total trades: 312\nNet profit: $4,250.50\nMax drawdown: 1,800\nWin rate: 61.5%");
    expect(s).toEqual({ trades: 312, netProfit: 4250.5, maxDrawdown: 1800, winRate: 61.5 });
  });

  it("reads JSON keys", () => {
    const s = parseBacktest('{"totalTrades": 50, "netProfit": -320, "maxDrawdown": 900}');
    expect(s.trades).toBe(50);
    expect(s.netProfit).toBe(-320);
    expect(s.maxDrawdown).toBe(900);
  });
});
