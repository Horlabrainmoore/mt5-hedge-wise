import { describe, it, expect } from 'vitest';
import { detectMartingale } from './mt5Bridge';
import type { TradePosition } from './mockData';

const pos = (ticket: number, type: 'buy' | 'sell', volume: number, price: number, t: number): TradePosition => ({
  ticket, symbol: 'XAUUSD', type, volume, openPrice: price, currentPrice: price, sl: 0, tp: 0,
  profit: -10, swap: 0, openTime: new Date(t), magic: 0, comment: '',
});

describe('detectMartingale', () => {
  it('groups same-direction entries and computes the lot multiplier', () => {
    const seqs = detectMartingale([pos(1, 'buy', 0.01, 2000, 1), pos(2, 'buy', 0.02, 1990, 2), pos(3, 'buy', 0.04, 1980, 3)]);
    expect(seqs).toHaveLength(1);
    expect(seqs[0].multiplier).toBe(2);
    expect(seqs[0].totalVolume).toBe(0.07);
  });
  it('ignores a single position per direction', () => {
    expect(detectMartingale([pos(1, 'buy', 0.01, 2000, 1), pos(2, 'sell', 0.01, 2000, 2)])).toHaveLength(0);
  });
});
