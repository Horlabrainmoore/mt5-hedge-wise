import { TradePosition } from '@/lib/mockData';
import { useMemo } from 'react';

interface HedgeExposureMeterProps {
  positions: TradePosition[];
}

const HedgeExposureMeter = ({ positions }: HedgeExposureMeterProps) => {
  const exposure = useMemo(() => {
    const bySymbol: Record<string, { buy: number; sell: number }> = {};
    positions.forEach(p => {
      if (!bySymbol[p.symbol]) bySymbol[p.symbol] = { buy: 0, sell: 0 };
      bySymbol[p.symbol][p.type] += p.volume;
    });

    return Object.entries(bySymbol).map(([symbol, vol]) => {
      const net = vol.buy - vol.sell;
      const total = vol.buy + vol.sell;
      const hedgeRatio = total > 0 ? (Math.min(vol.buy, vol.sell) * 2) / total * 100 : 0;
      return { symbol, buyVol: vol.buy, sellVol: vol.sell, net, hedgeRatio };
    });
  }, [positions]);

  const totalHedge = exposure.length > 0
    ? exposure.reduce((s, e) => s + e.hedgeRatio, 0) / exposure.length
    : 0;

  return (
    <div className="panel-gradient rounded-lg border border-border p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-foreground">Hedged Exposure</h3>
        <span className="text-xs font-mono text-info">{totalHedge.toFixed(0)}% hedged</span>
      </div>

      <div className="space-y-3">
        {exposure.map(e => (
          <div key={e.symbol} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-foreground">{e.symbol}</span>
              <span className={`font-mono ${e.net > 0 ? 'text-profit' : e.net < 0 ? 'text-loss' : 'text-info'}`}>
                Net: {e.net > 0 ? '+' : ''}{e.net.toFixed(2)}
              </span>
            </div>
            <div className="flex h-3 rounded-full overflow-hidden bg-secondary">
              <div className="bg-profit/60 transition-all" style={{ width: `${(e.buyVol / (e.buyVol + e.sellVol + 0.001)) * 100}%` }} />
              <div className="bg-loss/60 transition-all" style={{ width: `${(e.sellVol / (e.buyVol + e.sellVol + 0.001)) * 100}%` }} />
            </div>
            <div className="flex justify-between text-[10px] text-muted-foreground">
              <span>Buy: {e.buyVol.toFixed(2)}</span>
              <span>{e.hedgeRatio.toFixed(0)}% hedged</span>
              <span>Sell: {e.sellVol.toFixed(2)}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default HedgeExposureMeter;
