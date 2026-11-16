export interface BacktestStats {
  trades: number | null;
  netProfit: number | null;
  maxDrawdown: number | null;
  winRate: number | null;
}

const num = (s: string) => {
  const n = parseFloat(s.replace(/[,\s$]/g, ""));
  return Number.isFinite(n) ? n : null;
};

function findKV(text: string, keys: string[]): number | null {
  for (const k of keys) {
    const re = new RegExp(`${k}[^\\d\\-\\n]{0,20}(-?[\\d,]+(?:\\.\\d+)?)`, "i");
    const m = text.match(re);
    if (m) return num(m[1]);
  }
  return null;
}

/** Extract headline stats from pasted StrategyTune output (summary text, JSON, or CSV trade list). */
export function parseBacktest(text: string): BacktestStats {
  const stats: BacktestStats = { trades: null, netProfit: null, maxDrawdown: null, winRate: null };
  const t = text.trim();
  if (!t) return stats;

  // CSV trade list with a profit column
  const lines = t.split(/\r?\n/).filter(Boolean);
  if (lines.length > 1 && lines[0].includes(",")) {
    const header = lines[0].toLowerCase().split(",").map((h) => h.trim());
    const pi = header.findIndex((h) => h === "profit" || h === "pnl" || h === "p/l" || h === "net profit");
    if (pi >= 0) {
      const profits = lines.slice(1).map((l) => num(l.split(",")[pi] ?? "")).filter((n): n is number => n !== null);
      let eq = 0, peak = 0, dd = 0;
      for (const p of profits) { eq += p; peak = Math.max(peak, eq); dd = Math.max(dd, peak - eq); }
      return {
        trades: profits.length,
        netProfit: Math.round(eq * 100) / 100,
        maxDrawdown: Math.round(dd * 100) / 100,
        winRate: profits.length ? Math.round((profits.filter((p) => p > 0).length / profits.length) * 1000) / 10 : null,
      };
    }
  }

  stats.trades = findKV(t, ["total trades", "trades", "totalTrades", "num_trades"]);
  stats.netProfit = findKV(t, ["net profit", "netProfit", "net_profit", "total profit"]);
  stats.maxDrawdown = findKV(t, ["max drawdown", "maxDrawdown", "max_drawdown", "maximal drawdown"]);
  stats.winRate = findKV(t, ["win rate", "winRate", "win_rate", "profitable trades"]);
  return stats;
}
