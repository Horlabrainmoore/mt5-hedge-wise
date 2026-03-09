import { MartingaleSequence } from '@/lib/mockData';
import { AlertTriangle, CheckCircle, TrendingDown } from 'lucide-react';
import { format } from 'date-fns';

interface MartingalePanelProps {
  sequences: MartingaleSequence[];
}

const statusConfig = {
  active: { icon: AlertTriangle, color: 'text-warning', bg: 'bg-warning/10', label: 'ACTIVE' },
  recovered: { icon: CheckCircle, color: 'text-profit', bg: 'bg-profit/10', label: 'RECOVERED' },
  blown: { icon: TrendingDown, color: 'text-loss', bg: 'bg-loss/10', label: 'BLOWN' },
};

const MartingalePanel = ({ sequences }: MartingalePanelProps) => {
  return (
    <div className="panel-gradient rounded-lg border border-border p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-foreground">Martingale Sequences</h3>
        <span className="text-xs text-warning font-mono">
          {sequences.filter(s => s.status === 'active').length} active
        </span>
      </div>
      <div className="space-y-3">
        {sequences.map(seq => {
          const cfg = statusConfig[seq.status];
          const Icon = cfg.icon;
          return (
            <div key={seq.id} className="border border-border rounded-lg p-3 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm text-foreground">{seq.symbol}</span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold uppercase ${seq.direction === 'buy' ? 'bg-profit/15 text-profit' : 'bg-loss/15 text-loss'}`}>
                    {seq.direction}
                  </span>
                </div>
                <span className={`flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-bold ${cfg.bg} ${cfg.color}`}>
                  <Icon className="w-3 h-3" /> {cfg.label}
                </span>
              </div>

              {/* Timeline */}
              <div className="flex items-center gap-1">
                {seq.entries.map((entry, i) => (
                  <div key={i} className="flex items-center gap-1">
                    <div className="flex flex-col items-center">
                      <span className="text-[9px] text-muted-foreground font-mono">{entry.volume}</span>
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[9px] font-bold border ${
                        i === seq.entries.length - 1 && seq.status === 'active'
                          ? 'border-warning bg-warning/20 text-warning animate-pulse-glow'
                          : 'border-border bg-secondary text-muted-foreground'
                      }`}>
                        {i + 1}
                      </div>
                      <span className="text-[8px] text-muted-foreground">{format(entry.time, 'HH:mm')}</span>
                    </div>
                    {i < seq.entries.length - 1 && <div className="w-4 h-px bg-border mt-2" />}
                  </div>
                ))}
              </div>

              <div className="flex justify-between text-[11px] text-muted-foreground">
                <span>Vol: <span className="text-foreground font-mono">{seq.totalVolume.toFixed(2)}</span></span>
                <span>Avg: <span className="text-foreground font-mono">{seq.avgPrice.toFixed(seq.symbol.includes('JPY') || seq.symbol.includes('XAU') ? 2 : 5)}</span></span>
                <span>P/L: <span className={`font-mono font-semibold ${seq.unrealizedPnl >= 0 ? 'text-profit' : 'text-loss'}`}>
                  {seq.unrealizedPnl >= 0 ? '+' : ''}{seq.unrealizedPnl.toFixed(2)}
                </span></span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default MartingalePanel;
