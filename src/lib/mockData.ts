// Mock data generators for MT5 dashboard simulation

export interface TradePosition {
  ticket: number;
  symbol: string;
  type: 'buy' | 'sell';
  volume: number;
  openPrice: number;
  currentPrice: number;
  sl: number;
  tp: number;
  profit: number;
  swap: number;
  openTime: Date;
  magic: number;
  comment: string;
}

export interface DealHistory {
  ticket: number;
  symbol: string;
  type: 'buy' | 'sell';
  volume: number;
  price: number;
  profit: number;
  commission: number;
  swap: number;
  time: Date;
  entry: 'in' | 'out';
}

export interface EquityMetrics {
  balance: number;
  equity: number;
  margin: number;
  freeMargin: number;
  marginLevel: number;
  drawdown: number;
  maxDrawdown: number;
  profit: number;
  timestamp: Date;
}

export interface MartingaleSequence {
  id: number;
  symbol: string;
  direction: 'buy' | 'sell';
  entries: { volume: number; price: number; time: Date; ticket: number }[];
  status: 'active' | 'recovered' | 'blown';
  totalVolume: number;
  avgPrice: number;
  unrealizedPnl: number;
  multiplier: number;
}

export interface LogEntry {
  timestamp: Date;
  level: 'info' | 'warning' | 'error' | 'success';
  source: string;
  message: string;
}

const symbols = ['EURUSD', 'GBPUSD', 'USDJPY', 'XAUUSD', 'GBPJPY', 'AUDUSD', 'USDCAD'];
const basePrices: Record<string, number> = {
  EURUSD: 1.0845, GBPUSD: 1.2710, USDJPY: 149.85, XAUUSD: 2340.50,
  GBPJPY: 190.45, AUDUSD: 0.6520, USDCAD: 1.3620
};

let equityBase = 50000;
let balanceBase = 50000;

export function generatePositions(): TradePosition[] {
  const count = 6 + Math.floor(Math.random() * 6);
  return Array.from({ length: count }, (_, i) => {
    const symbol = symbols[i % symbols.length];
    const type = Math.random() > 0.5 ? 'buy' : 'sell';
    const base = basePrices[symbol];
    const spread = base * 0.0005;
    const openPrice = base + (Math.random() - 0.5) * spread * 10;
    const currentPrice = base + (Math.random() - 0.5) * spread * 5;
    const volume = [0.01, 0.02, 0.04, 0.08, 0.16, 0.32][Math.floor(Math.random() * 6)];
    const pipValue = symbol.includes('JPY') ? 0.01 : 0.0001;
    const pips = (currentPrice - openPrice) / pipValue * (type === 'buy' ? 1 : -1);
    const profit = pips * volume * (symbol.includes('JPY') ? 100 : 10);

    return {
      ticket: 100000000 + i * 1337 + Math.floor(Math.random() * 1000),
      symbol, type, volume, openPrice, currentPrice,
      sl: type === 'buy' ? openPrice - spread * 20 : openPrice + spread * 20,
      tp: type === 'buy' ? openPrice + spread * 40 : openPrice - spread * 40,
      profit: Math.round(profit * 100) / 100,
      swap: Math.round((Math.random() - 0.5) * 5 * 100) / 100,
      openTime: new Date(Date.now() - Math.random() * 86400000 * 3),
      magic: 12345,
      comment: volume >= 0.08 ? 'MART_SEQ' : '',
    };
  });
}

export function generateEquityHistory(points = 200): EquityMetrics[] {
  const history: EquityMetrics[] = [];
  let bal = 48000;
  let eq = 48000;
  const now = Date.now();

  for (let i = 0; i < points; i++) {
    const change = (Math.random() - 0.48) * 200;
    eq += change;
    if (Math.random() > 0.85) bal += (Math.random() - 0.4) * 300;
    bal = Math.max(bal, 40000);
    eq = Math.max(eq, bal * 0.85);
    const margin = 2000 + Math.random() * 3000;

    history.push({
      balance: Math.round(bal * 100) / 100,
      equity: Math.round(eq * 100) / 100,
      margin: Math.round(margin * 100) / 100,
      freeMargin: Math.round((eq - margin) * 100) / 100,
      marginLevel: Math.round((eq / margin) * 10000) / 100,
      drawdown: Math.round(Math.max(0, (bal - eq) / bal * 100) * 100) / 100,
      maxDrawdown: 12.4,
      profit: Math.round((eq - 48000) * 100) / 100,
      timestamp: new Date(now - (points - i) * 60000 * 5),
    });
  }

  equityBase = history[history.length - 1].equity;
  balanceBase = history[history.length - 1].balance;
  return history;
}

export function generateNextEquityPoint(prev: EquityMetrics): EquityMetrics {
  const change = (Math.random() - 0.48) * 80;
  const newEq = Math.max(prev.balance * 0.85, prev.equity + change);
  const newBal = Math.random() > 0.92 ? prev.balance + (Math.random() - 0.4) * 150 : prev.balance;
  const margin = prev.margin + (Math.random() - 0.5) * 100;

  return {
    balance: Math.round(newBal * 100) / 100,
    equity: Math.round(newEq * 100) / 100,
    margin: Math.round(Math.max(1000, margin) * 100) / 100,
    freeMargin: Math.round((newEq - margin) * 100) / 100,
    marginLevel: Math.round((newEq / Math.max(1, margin)) * 10000) / 100,
    drawdown: Math.round(Math.max(0, (newBal - newEq) / newBal * 100) * 100) / 100,
    maxDrawdown: Math.max(prev.maxDrawdown, Math.max(0, (newBal - newEq) / newBal * 100)),
    profit: Math.round((newEq - 48000) * 100) / 100,
    timestamp: new Date(),
  };
}

export function generateMartingaleSequences(): MartingaleSequence[] {
  return [
    {
      id: 1, symbol: 'EURUSD', direction: 'buy', status: 'active',
      entries: [
        { volume: 0.01, price: 1.0830, time: new Date(Date.now() - 7200000), ticket: 100001 },
        { volume: 0.02, price: 1.0820, time: new Date(Date.now() - 5400000), ticket: 100002 },
        { volume: 0.04, price: 1.0810, time: new Date(Date.now() - 3600000), ticket: 100003 },
        { volume: 0.08, price: 1.0800, time: new Date(Date.now() - 1800000), ticket: 100004 },
      ],
      totalVolume: 0.15, avgPrice: 1.0812, unrealizedPnl: -45.20, multiplier: 2.0,
    },
    {
      id: 2, symbol: 'GBPUSD', direction: 'sell', status: 'recovered',
      entries: [
        { volume: 0.02, price: 1.2680, time: new Date(Date.now() - 86400000), ticket: 100010 },
        { volume: 0.04, price: 1.2700, time: new Date(Date.now() - 72000000), ticket: 100011 },
        { volume: 0.08, price: 1.2720, time: new Date(Date.now() - 43200000), ticket: 100012 },
      ],
      totalVolume: 0.14, avgPrice: 1.2707, unrealizedPnl: 32.50, multiplier: 2.0,
    },
    {
      id: 3, symbol: 'XAUUSD', direction: 'buy', status: 'active',
      entries: [
        { volume: 0.01, price: 2335.00, time: new Date(Date.now() - 14400000), ticket: 100020 },
        { volume: 0.02, price: 2330.00, time: new Date(Date.now() - 10800000), ticket: 100021 },
      ],
      totalVolume: 0.03, avgPrice: 2331.67, unrealizedPnl: -18.30, multiplier: 2.0,
    },
  ];
}

export function generateDealHistory(): DealHistory[] {
  const deals: DealHistory[] = [];
  const now = Date.now();

  for (let i = 0; i < 50; i++) {
    const symbol = symbols[Math.floor(Math.random() * symbols.length)];
    const type = Math.random() > 0.5 ? 'buy' : 'sell';
    const volume = [0.01, 0.02, 0.04, 0.08, 0.16][Math.floor(Math.random() * 5)];

    deals.push({
      ticket: 200000000 + i,
      symbol, type, volume,
      price: basePrices[symbol] + (Math.random() - 0.5) * basePrices[symbol] * 0.005,
      profit: Math.round((Math.random() - 0.45) * 200 * 100) / 100,
      commission: Math.round(-volume * 3.5 * 100) / 100,
      swap: Math.round((Math.random() - 0.5) * 3 * 100) / 100,
      time: new Date(now - i * 3600000 * (1 + Math.random() * 4)),
      entry: Math.random() > 0.5 ? 'in' : 'out',
    });
  }

  return deals.sort((a, b) => b.time.getTime() - a.time.getTime());
}

export function generateLogs(): LogEntry[] {
  const logs: LogEntry[] = [
    { timestamp: new Date(), level: 'success', source: 'MT5Bridge', message: 'Connected to Exness-MT5Real15' },
    { timestamp: new Date(Date.now() - 5000), level: 'info', source: 'DataStream', message: 'WebSocket stream active — 6 symbols subscribed' },
    { timestamp: new Date(Date.now() - 12000), level: 'info', source: 'Analytics', message: 'Martingale detector: 2 active sequences identified' },
    { timestamp: new Date(Date.now() - 30000), level: 'warning', source: 'MT5Bridge', message: 'Socket timeout — reconnecting (attempt 1/5)' },
    { timestamp: new Date(Date.now() - 31000), level: 'success', source: 'MT5Bridge', message: 'Reconnection successful' },
    { timestamp: new Date(Date.now() - 60000), level: 'info', source: 'RiskEngine', message: 'Margin level: 1245.67% — status SAFE' },
    { timestamp: new Date(Date.now() - 120000), level: 'warning', source: 'RiskEngine', message: 'Drawdown approaching 10% threshold' },
    { timestamp: new Date(Date.now() - 180000), level: 'error', source: 'MT5Bridge', message: 'ERR_NETWORK_TIMEOUT: Connection reset by peer' },
    { timestamp: new Date(Date.now() - 200000), level: 'info', source: 'DataStream', message: 'Historical deals sync: 50 records loaded' },
    { timestamp: new Date(Date.now() - 300000), level: 'success', source: 'Auth', message: 'User authenticated — session established' },
  ];
  return logs;
}
