import { TradePosition } from '@/lib/mockData';
import { format } from 'date-fns';

interface PositionsTableProps {
  positions: TradePosition[];
}

const PositionsTable = ({ positions }: PositionsTableProps) => {
  const totalProfit = positions.reduce((s, p) => s + p.profit, 0);

  return (
    <div className="panel-gradient rounded-lg border border-border p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-foreground">Open Positions</h3>
        <span className={`text-sm font-mono font-bold ${totalProfit >= 0 ? 'text-profit' : 'text-loss'}`}>
          {totalProfit >= 0 ? '+' : ''}{totalProfit.toFixed(2)} USD
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="text-muted-foreground border-b border-border">
              <th className="text-left py-2 font-medium">Ticket</th>
              <th className="text-left py-2 font-medium">Symbol</th>
              <th className="text-left py-2 font-medium">Type</th>
              <th className="text-right py-2 font-medium">Volume</th>
              <th className="text-right py-2 font-medium">Open</th>
              <th className="text-right py-2 font-medium">Current</th>
              <th className="text-right py-2 font-medium">P/L</th>
              <th className="text-right py-2 font-medium">Time</th>
            </tr>
          </thead>
          <tbody>
            {positions.map(pos => (
              <tr key={pos.ticket} className="border-b border-border/50 hover:bg-secondary/50 transition-colors">
                <td className="py-2 font-mono text-muted-foreground">{pos.ticket}</td>
                <td className="py-2 font-semibold text-foreground">{pos.symbol}</td>
                <td className="py-2">
                  <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${pos.type === 'buy' ? 'bg-profit/15 text-profit' : 'bg-loss/15 text-loss'}`}>
                    {pos.type}
                  </span>
                </td>
                <td className="py-2 text-right font-mono">{pos.volume.toFixed(2)}</td>
                <td className="py-2 text-right font-mono text-muted-foreground">{pos.openPrice.toFixed(pos.symbol.includes('JPY') ? 3 : 5)}</td>
                <td className="py-2 text-right font-mono">{pos.currentPrice.toFixed(pos.symbol.includes('JPY') ? 3 : 5)}</td>
                <td className={`py-2 text-right font-mono font-semibold ${pos.profit >= 0 ? 'text-profit' : 'text-loss'}`}>
                  {pos.profit >= 0 ? '+' : ''}{pos.profit.toFixed(2)}
                </td>
                <td className="py-2 text-right text-muted-foreground">{format(pos.openTime, 'MMM dd HH:mm')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default PositionsTable;
