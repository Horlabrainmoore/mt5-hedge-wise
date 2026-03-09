import { useMemo } from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { EquityMetrics } from '@/lib/mockData';
import { format } from 'date-fns';

interface EquityChartProps {
  data: EquityMetrics[];
}

const EquityChart = ({ data }: EquityChartProps) => {
  const chartData = useMemo(() =>
    data.map(d => ({
      time: format(d.timestamp, 'HH:mm'),
      equity: d.equity,
      balance: d.balance,
    })), [data]);

  return (
    <div className="panel-gradient rounded-lg border border-border p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-foreground">Equity vs Balance</h3>
        <div className="flex items-center gap-4 text-xs">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-0.5 rounded-full bg-profit" /> Equity
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-0.5 rounded-full bg-info" /> Balance
          </span>
        </div>
      </div>
      <ResponsiveContainer width="100%" height={260}>
        <AreaChart data={chartData} margin={{ top: 5, right: 5, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id="eqGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="hsl(142, 70%, 45%)" stopOpacity={0.3} />
              <stop offset="100%" stopColor="hsl(142, 70%, 45%)" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="balGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="hsl(207, 90%, 54%)" stopOpacity={0.2} />
              <stop offset="100%" stopColor="hsl(207, 90%, 54%)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(220, 16%, 16%)" />
          <XAxis dataKey="time" tick={{ fill: 'hsl(215, 15%, 50%)', fontSize: 10 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fill: 'hsl(215, 15%, 50%)', fontSize: 10 }} axisLine={false} tickLine={false} domain={['auto', 'auto']} />
          <Tooltip
            contentStyle={{ background: 'hsl(220, 18%, 12%)', border: '1px solid hsl(220, 16%, 20%)', borderRadius: 8, fontSize: 12 }}
            labelStyle={{ color: 'hsl(215, 15%, 50%)' }}
          />
          <Area type="monotone" dataKey="balance" stroke="hsl(207, 90%, 54%)" fill="url(#balGrad)" strokeWidth={1.5} dot={false} />
          <Area type="monotone" dataKey="equity" stroke="hsl(142, 70%, 45%)" fill="url(#eqGrad)" strokeWidth={2} dot={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

export default EquityChart;
