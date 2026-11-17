import { useMemo, useState } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { usePriceHistory } from "@/hooks/useBitcoin";
import { BitcoinApiError, type PriceRange } from "@/lib/bitcoin/api";
import { formatUsd } from "@/lib/bitcoin/format";

const RANGES: { value: PriceRange; label: string; tick: string }[] = [
  { value: "1d", label: "1D", tick: "HH:mm" },
  { value: "7d", label: "7D", tick: "MMM d" },
  { value: "30d", label: "30D", tick: "MMM d" },
  { value: "1y", label: "1Y", tick: "MMM yy" },
];

const BtcPriceChart = ({ currentUsd }: { currentUsd?: number }) => {
  const [range, setRange] = useState<PriceRange>("7d");
  const { data, isLoading, error } = usePriceHistory(range);
  const tick = RANGES.find((r) => r.value === range)!.tick;

  const points = useMemo(
    () => (data?.points ?? []).map((p) => ({ t: new Date(p.time).getTime(), usd: p.usd })),
    [data],
  );
  const first = points[0]?.usd;
  const last = currentUsd ?? points[points.length - 1]?.usd;
  const change = first && last ? ((last - first) / first) * 100 : null;
  const up = (change ?? 0) >= 0;
  const stroke = up ? "hsl(142, 70%, 45%)" : "hsl(0, 72%, 51%)";

  return (
    <section className="panel-gradient rounded-lg border border-border p-4" aria-label="Bitcoin price chart">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-foreground">BTC / USD</h3>
          <p className="text-xs text-muted-foreground">
            {last ? formatUsd(last) : "—"}
            {change !== null && (
              <span className={`ml-2 font-mono ${up ? "text-profit" : "text-loss"}`}>
                {up ? "+" : ""}{change.toFixed(2)}% ({range})
              </span>
            )}
          </p>
        </div>
        <div className="flex gap-1" role="group" aria-label="Price range">
          {RANGES.map((r) => (
            <Button key={r.value} type="button" size="sm" variant={r.value === range ? "default" : "outline"} className="h-7 px-2.5 text-xs" aria-pressed={r.value === range} onClick={() => setRange(r.value)}>
              {r.label}
            </Button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <Skeleton className="h-[280px] w-full" />
      ) : error ? (
        <div className="flex h-[280px] items-center justify-center px-6 text-center text-sm text-muted-foreground">
          {error instanceof BitcoinApiError && error.unavailable
            ? "Price data needs ALCHEMY_API_KEY set on the server. Wallet and explorer data still work."
            : "Could not load price history. Try again shortly."}
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={280}>
          <AreaChart data={points} margin={{ top: 5, right: 5, bottom: 0, left: 0 }}>
            <defs>
              <linearGradient id="btcGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={stroke} stopOpacity={0.3} />
                <stop offset="100%" stopColor={stroke} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(220, 16%, 16%)" />
            <XAxis dataKey="t" type="number" scale="time" domain={["dataMin", "dataMax"]} tickFormatter={(t) => format(t, tick)} tick={{ fill: "hsl(215, 15%, 50%)", fontSize: 10 }} axisLine={false} tickLine={false} minTickGap={40} />
            <YAxis domain={["auto", "auto"]} tickFormatter={(v) => `$${Math.round(v / 1000)}k`} tick={{ fill: "hsl(215, 15%, 50%)", fontSize: 10 }} axisLine={false} tickLine={false} width={44} />
            <Tooltip
              contentStyle={{ background: "hsl(220, 18%, 12%)", border: "1px solid hsl(220, 16%, 20%)", borderRadius: 8, fontSize: 12 }}
              labelStyle={{ color: "hsl(215, 15%, 50%)" }}
              labelFormatter={(t) => format(t as number, "MMM d, yyyy HH:mm")}
              formatter={(v: number) => [formatUsd(v), "BTC"]}
            />
            <Area type="monotone" dataKey="usd" stroke={stroke} fill="url(#btcGrad)" strokeWidth={2} dot={false} isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </section>
  );
};

export default BtcPriceChart;
