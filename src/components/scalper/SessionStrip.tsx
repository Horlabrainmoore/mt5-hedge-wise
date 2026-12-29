import { useEffect, useMemo, useState } from "react";
import { Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import { SESSION_BLOCKS, STATE_META, blockRange, hm, sessionNow } from "@/lib/scalper/playbook";
import { Panel } from "./primitives";

const HOUR_TICKS = ["00", "03", "06", "09", "12", "15", "18", "21", "24"];

function useUtcNow(intervalMs = 15000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}

const SessionStrip = () => {
  const now = useUtcNow();
  const state = useMemo(() => sessionNow(now), [now]);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const selected = SESSION_BLOCKS.find((b) => b.id === (pickedId ?? state.block.id)) ?? state.block;

  const liveChip = state.weekend
    ? STATE_META.closed
    : state.block.state === "closed"
      ? STATE_META.closed
      : STATE_META[state.block.state];

  return (
    <Panel className="panel-gradient p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-1.5">
            <Clock className="h-3 w-3 text-muted-foreground" aria-hidden="true" />
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
              Session clock · server time = UTC
            </span>
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-semibold tabular-nums text-foreground">{hm(state.minutes)}</span>
            <span className="font-mono text-xs text-muted-foreground">UTC</span>
          </div>
        </div>
        <div className="text-right">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider",
              liveChip.chip,
            )}
          >
            <span
              className={cn(
                "h-1.5 w-1.5 rounded-full",
                state.marketOpen ? liveChip.dot : "bg-muted-foreground/40",
                state.marketOpen && (state.block.state === "trade" || state.block.state === "half") && "animate-pulse",
              )}
              aria-hidden="true"
            />
            {state.weekend
              ? "Weekend · closed"
              : state.block.state === "closed"
                ? "Daily break"
                : `Now · ${state.block.title}`}
          </span>
          <div className="mt-1 font-mono text-[10px] text-muted-foreground">
            {state.weekend
              ? "Reopens Sunday ~22:00 UTC"
              : state.block.end >= 1440
                ? "until 24:00 UTC"
                : `until ${hm(state.block.end)} UTC`}
          </div>
        </div>
      </div>

      <div className="mt-5">
        <div className="relative pt-5" aria-hidden="true">
          <div
            className="absolute top-0 flex -translate-x-1/2 flex-col items-center"
            style={{ left: `${Math.min(99, Math.max(1, (state.minutes / 1440) * 100))}%` }}
          >
            <span className="rounded-sm bg-foreground px-1 font-mono text-[9px] leading-4 text-background">
              {hm(state.minutes)}
            </span>
            <span className="h-1.5 w-px bg-foreground" />
          </div>
          <div className="flex h-2.5 w-full gap-px overflow-hidden rounded-full">
            {SESSION_BLOCKS.map((b) => (
              <div
                key={b.id}
                className={STATE_META[b.state].bar}
                style={{ width: `${((b.end - b.start) / 1440) * 100}%` }}
              />
            ))}
          </div>
        </div>
        <div className="mt-1.5 flex justify-between font-mono text-[9px] text-muted-foreground" aria-hidden="true">
          {HOUR_TICKS.map((t) => (
            <span key={t}>{t}</span>
          ))}
        </div>
      </div>

      <ul className="mt-5 grid gap-1.5 sm:grid-cols-2">
        {SESSION_BLOCKS.map((b) => {
          const meta = STATE_META[b.state];
          const isLive = !state.weekend && b.id === state.block.id;
          const isActive = b.id === selected.id;
          return (
            <li key={b.id}>
              <button
                type="button"
                aria-pressed={isActive}
                onClick={() => setPickedId(b.id)}
                className={cn(
                  "w-full rounded-md border px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isActive
                    ? "border-foreground/25 bg-secondary"
                    : "border-border bg-background/40 hover:border-foreground/20 hover:bg-secondary/60",
                )}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] tabular-nums text-muted-foreground">{blockRange(b)}</span>
                  <span
                    className={cn(
                      "rounded-sm border px-1.5 py-px font-mono text-[9px] uppercase tracking-wider",
                      meta.chip,
                    )}
                  >
                    {meta.label}
                    {isLive ? " · now" : ""}
                  </span>
                </span>
                <span className="mt-0.5 block text-xs font-medium text-foreground">{b.title}</span>
                <span className="mt-0.5 block font-mono text-[10px] text-muted-foreground">
                  {b.moduleId ? `Module ${b.moduleId} · risk ${b.riskPct}%` : meta.label.toLowerCase()}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="mt-3 rounded-md border border-border bg-background/60 p-3" aria-live="polite">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-sm font-semibold text-foreground">{selected.title}</h3>
          <span className="font-mono text-[11px] text-muted-foreground">{blockRange(selected)} UTC</span>
        </div>
        <p className="mt-1 text-pretty text-xs leading-relaxed text-muted-foreground">{selected.summary}</p>
        <ul className="mt-2 space-y-1">
          {selected.actions.map((action) => (
            <li key={action} className="flex gap-2 text-xs leading-relaxed text-foreground/90">
              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-accent" aria-hidden="true" />
              <span className="text-pretty">{action}</span>
            </li>
          ))}
        </ul>
      </div>
    </Panel>
  );
};

export default SessionStrip;
