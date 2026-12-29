import { Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import { fmtPrice, fmtR, fmtUsd, type HedgePlan, type TradePlan } from "@/lib/scalper/engine";
import { MicroLabel, Panel } from "./primitives";

interface HedgePlannerProps {
  plan: TradePlan;
  hedge: HedgePlan;
  ratio: number;
  onRatioChange: (ratio: number) => void;
}

const RATIOS = [0.25, 0.5, 0.75, 1];

function OutcomeBar({
  label,
  value,
  maxAbs,
  muted,
}: {
  label: string;
  value: number;
  maxAbs: number;
  muted?: boolean;
}) {
  const width = Math.min(100, (Math.abs(value) / maxAbs) * 100);
  const negative = value < 0;
  return (
    <div className="grid grid-cols-[4.2rem_minmax(0,1fr)] items-center gap-2">
      <span className={cn("font-mono text-[10px]", muted ? "text-muted-foreground" : "text-foreground/80")}>{label}</span>
      <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
        <div
          className={cn(
            "h-full rounded-full transition-[width] duration-200",
            negative ? (muted ? "bg-loss/40" : "bg-loss") : muted ? "bg-primary/40" : "bg-primary",
          )}
          style={{ width: `${width}%` }}
        />
      </div>
    </div>
  );
}

const HedgePlanner = ({ plan, hedge, ratio, onRatioChange }: HedgePlannerProps) => {
  const maxAbs = Math.max(
    0.25,
    ...hedge.outcomes.flatMap((outcome) => [Math.abs(outcome.noHedge), Math.abs(outcome.withHedge)]),
  );
  const hedgeSideLabel = hedge.side === "short" ? "SELL" : "BUY";

  return (
    <Panel className="panel-gradient p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-1.5">
            <Lock className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-foreground">Hedge planner</h3>
          </div>
          <p className="mt-0.5 text-pretty text-[11px] text-muted-foreground">
            What the lock does to the same trade in R terms — net of both commissions.
          </p>
        </div>
        <div>
          <span id="hedge-ratio-label" className="block text-right font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
            Hedge size
          </span>
          <div
            role="group"
            aria-labelledby="hedge-ratio-label"
            className="mt-1 inline-grid grid-cols-4 gap-1 rounded-md border border-border bg-background/40 p-1"
          >
            {RATIOS.map((value) => {
              const active = Math.abs(ratio - value) < 0.001;
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onRatioChange(value)}
                  className={cn(
                    "rounded px-2 py-1 font-mono text-[11px] tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                  )}
                >
                  {Math.round(value * 100)}%
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {!hedge.enabled ? (
        <p className="mt-4 rounded-md border border-border bg-background/50 p-3 text-xs leading-relaxed text-muted-foreground">
          Module C runs without the hedge engine: the Asia range fade is a single-target trade with 0.25% risk, so a
          hedge would cost more in commission than the edge it protects. Switch to module A or B to size a lock.
        </p>
      ) : (
        <>
          <dl className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-md border border-border bg-border sm:grid-cols-4">
            <div className="bg-background/70 p-2.5">
              <dt className="font-mono text-[9px] uppercase tracking-wider text-accent">Lock line</dt>
              <dd className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-foreground">
                {fmtPrice(plan.lockPrice)}
              </dd>
              <dd className="font-mono text-[10px] text-muted-foreground">
                −0.8R = {fmtUsd(hedge.lockDistance)}
              </dd>
            </div>
            <div className="bg-background/70 p-2.5">
              <dt className="font-mono text-[9px] uppercase tracking-wider text-accent">Hedge order</dt>
              <dd className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-foreground">
                {hedgeSideLabel} {hedge.lots.toFixed(2)}
              </dd>
              <dd className="font-mono text-[10px] text-muted-foreground">
                {Math.round(hedge.ratioActual * 100)}% of {plan.lots.toFixed(2)} lots
              </dd>
            </div>
            <div className="bg-background/70 p-2.5">
              <dt className="font-mono text-[9px] uppercase tracking-wider text-loss">Hedge SL</dt>
              <dd className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-foreground">{fmtPrice(hedge.sl)}</dd>
              <dd className="font-mono text-[10px] text-muted-foreground">0.75R risk</dd>
            </div>
            <div className="bg-background/70 p-2.5">
              <dt className="font-mono text-[9px] uppercase tracking-wider text-primary">Hedge TP</dt>
              <dd className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-foreground">{fmtPrice(hedge.tp)}</dd>
              <dd className="font-mono text-[10px] text-muted-foreground">1.0R reward</dd>
            </div>
          </dl>

          <div className="mt-4 space-y-3">
            {hedge.outcomes.map((outcome) => {
              const improves = outcome.withHedge > outcome.noHedge + 0.005;
              return (
                <div key={outcome.key} className="border-t border-border/70 pt-3 first:border-t-0 first:pt-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                    <h4 className="text-xs font-semibold text-foreground">{outcome.label}</h4>
                    <div className="font-mono text-[11px] tabular-nums">
                      <span className="text-muted-foreground">{fmtR(outcome.noHedge)}</span>
                      <span className="mx-1 text-muted-foreground" aria-hidden="true">
                        →
                      </span>
                      <span
                        className={cn(
                          "font-semibold",
                          outcome.withHedge >= 0 ? "text-primary" : improves ? "text-accent" : "text-loss",
                        )}
                      >
                        {fmtR(outcome.withHedge)}
                      </span>
                    </div>
                  </div>
                  <p className="mt-0.5 text-pretty text-[11px] leading-relaxed text-muted-foreground">{outcome.detail}</p>
                  <div className="mt-1.5 space-y-1">
                    <OutcomeBar label="No hedge" value={outcome.noHedge} maxAbs={maxAbs} muted />
                    <OutcomeBar label="Hedged" value={outcome.withHedge} maxAbs={maxAbs} />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-4 rounded-md border border-border bg-background/50 p-3">
            <MicroLabel>Cost of the lock</MicroLabel>
            <p className="mt-1 text-pretty text-xs leading-relaxed text-muted-foreground">
              Hedge commission {fmtUsd(hedge.hedgeCommission)} ({hedge.hedgeCommissionR.toFixed(2)}R) on{" "}
              {hedge.lots.toFixed(2)} lots, plus its spread. Worst hedged path on this ticket:{" "}
              <span className="font-mono text-foreground">{fmtR(hedge.worstCaseR)}</span> versus{" "}
              <span className="font-mono text-foreground">−1.00R</span> with no hedge at all.
            </p>
          </div>
        </>
      )}
    </Panel>
  );
};

export default HedgePlanner;
