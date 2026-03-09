import { useMemo } from 'react';

interface MarginGaugeProps {
  marginLevel: number;
  margin: number;
  freeMargin: number;
}

const MarginGauge = ({ marginLevel, margin, freeMargin }: MarginGaugeProps) => {
  const { color, label, riskClass } = useMemo(() => {
    if (marginLevel > 1000) return { color: 'text-profit', label: 'SAFE', riskClass: 'bg-profit' };
    if (marginLevel > 500) return { color: 'text-info', label: 'NORMAL', riskClass: 'bg-info' };
    if (marginLevel > 200) return { color: 'text-warning', label: 'CAUTION', riskClass: 'bg-warning' };
    return { color: 'text-loss', label: 'DANGER', riskClass: 'bg-loss' };
  }, [marginLevel]);

  const fillPct = Math.min(100, (marginLevel / 2000) * 100);

  return (
    <div className="panel-gradient rounded-lg border border-border p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-foreground">Margin Level</h3>
        <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${riskClass}/15 ${color}`}>{label}</span>
      </div>

      <div className={`text-3xl font-bold font-mono ${color} text-center mb-3`}>
        {marginLevel.toFixed(0)}%
      </div>

      <div className="w-full h-2 bg-secondary rounded-full overflow-hidden mb-4">
        <div
          className={`h-full rounded-full transition-all duration-500 ${riskClass}`}
          style={{ width: `${fillPct}%` }}
        />
      </div>

      <div className="grid grid-cols-2 gap-3 text-xs">
        <div>
          <p className="text-muted-foreground">Used Margin</p>
          <p className="font-mono font-semibold text-foreground">${margin.toLocaleString()}</p>
        </div>
        <div>
          <p className="text-muted-foreground">Free Margin</p>
          <p className="font-mono font-semibold text-foreground">${freeMargin.toLocaleString()}</p>
        </div>
      </div>
    </div>
  );
};

export default MarginGauge;
