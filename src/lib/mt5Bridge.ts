import type { TradePosition, DealHistory, EquityMetrics, MartingaleSequence } from './mockData';

export interface BridgeAccount {
  login: number; server: string; currency: string; leverage: number;
  balance: number; equity: number; margin: number; freeMargin: number;
  marginLevel: number; profit: number; drawdown: number; maxDrawdown: number; timestamp: number;
}

export interface BridgeSnapshot {
  type: 'snapshot';
  account: BridgeAccount;
  positions: Array<Omit<TradePosition, 'openTime'> & { openTime: number }>;
  deals: Array<Omit<DealHistory, 'time'> & { time: number }>;
}

export function toMetrics(a: BridgeAccount): EquityMetrics {
  return {
    balance: a.balance, equity: a.equity, margin: a.margin, freeMargin: a.freeMargin,
    marginLevel: a.marginLevel, drawdown: a.drawdown, maxDrawdown: a.maxDrawdown,
    profit: a.profit, timestamp: new Date(a.timestamp),
  };
}

export function toPositions(s: BridgeSnapshot): TradePosition[] {
  return s.positions.map(p => ({ ...p, openTime: new Date(p.openTime) }));
}

/** Group open positions by symbol+direction; 2+ entries with growing lots = Martingale ladder. */
export function detectMartingale(positions: TradePosition[]): MartingaleSequence[] {
  const groups = new Map<string, TradePosition[]>();
  for (const p of positions) {
    const k = `${p.symbol}|${p.type}`;
    groups.set(k, [...(groups.get(k) ?? []), p]);
  }
  const out: MartingaleSequence[] = [];
  let id = 1;
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    const sorted = [...list].sort((a, b) => a.openTime.getTime() - b.openTime.getTime());
    const totalVolume = sorted.reduce((s, p) => s + p.volume, 0);
    const avgPrice = sorted.reduce((s, p) => s + p.openPrice * p.volume, 0) / totalVolume;
    const ratios = sorted.slice(1).map((p, i) => p.volume / sorted[i].volume);
    const multiplier = ratios.reduce((s, r) => s + r, 0) / ratios.length;
    out.push({
      id: id++, symbol: sorted[0].symbol, direction: sorted[0].type,
      entries: sorted.map(p => ({ volume: p.volume, price: p.openPrice, time: p.openTime, ticket: p.ticket })),
      status: 'active', totalVolume: Math.round(totalVolume * 100) / 100,
      avgPrice, unrealizedPnl: sorted.reduce((s, p) => s + p.profit + p.swap, 0),
      multiplier: Math.round(multiplier * 100) / 100,
    });
  }
  return out;
}
