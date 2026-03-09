import { useMemo } from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine, CartesianGrid } from 'recharts';
import { EquityMetrics } from '@/lib/mockData';
import { format } from 'date-fns';

interface DrawdownChartProps {
  data: EquityMetrics[];
}

const DrawdownChart = ({ data }: DrawdownChartProps) => {
  const chartData = useMemo(() =>
    data.map(d => ({
      time: format(d.timestamp, 'HH:mm'),
      drawdown: -d.drawdown,
    })), [data]);

  return (
    <div className="panel-gradient rounded-lg border border-border p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-foreground">Drawdown %</h3>
        <span className="text-xs text-loss font-mono">
          Max: {data.length > 0 ? Math.max(...data.map(d => d.drawdown)).toFixed(2) : '0.00'}%
        </span>
      </div>
      <ResponsiveContainer width="100%" height={180}>
        <AreaChart data={chartData} margin={{ top: 5, right: 5, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id="ddGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="hsl(0, 72%, 51%)" stopOpacity={0.4} />
              <stop offset="100%" stopColor="hsl(0, 72%, 51%)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(220, 16%, 16%)" />
          <XAxis dataKey="time" tick={{ fill: 'hsl(215, 15%, 50%)', fontSize: 10 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fill: 'hsl(215, 15%, 50%)', fontSize: 10 }} axisLine={false} tickLine={false} />
          <Tooltip contentStyle={{ background: 'hsl(220, 18%, 12%)', border: '1px solid hsl(220, 16%, 20%)', borderRadius: 8, fontSize: 12 }} />
          <ReferenceLine y={-10} stroke="hsl(38, 92%, 50%)" strokeDasharray="4 4" label={{ value: '10% Warning', fill: 'hsl(38, 92%, 50%)', fontSize: 10 }} />
          <Area type="monotone" dataKey="drawdown" stroke="hsl(0, 72%, 51%)" fill="url(#ddGrad)" strokeWidth={1.5} dot={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

export default DrawdownChart;
