import { AlertTriangle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  MODULES,
  MODULE_IDS,
  fmtPrice,
  fmtR,
  fmtSignedUsd,
  fmtUsd,
  type Direction,
  type ModuleId,
  type TradePlan,
} from "@/lib/scalper/engine";
import { MicroLabel, Panel } from "./primitives";

export interface PlannerFields {
  moduleId: ModuleId;
  direction: Direction;
  equity: string;
  entry: string;
  atr: string;
  spread: string;
}

interface TradePlannerProps {
  fields: PlannerFields;
  onChange: (patch: Partial<PlannerFields>) => void;
  plan: TradePlan;
}

type Tone = "tp" | "entry" | "be" | "lock" | "sl";

const TONE_TEXT: Record<Tone, string> = {
  tp: "text-primary",
  entry: "text-foreground",
  be: "text-info",
  lock: "text-accent",
  sl: "text-loss",
};

const TONE_DOT: Record<Tone, string> = {
  tp: "bg-primary",
  entry: "bg-foreground",
  be: "bg-info",
  lock: "bg-accent",
  sl: "bg-loss",
};

function NumberField({
  id,
  label,
  value,
  onChange,
  step,
  hint,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  step: string;
  hint?: string;
}) {
  return (
    <label htmlFor={id} className="block">
      <span className="block font-mono text-[10px] uppercase tracking-wider text-muted-foreground">{label}</span>
      <Input
        id={id}
        type="number"
        inputMode="decimal"
        step={step}
        min="0"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 h-8 bg-background/60 font-mono text-xs tabular-nums"
      />
      {hint ? <span className="mt-0.5 block text-[10px] text-muted-foreground">{hint}</span> : null}
    </label>
  );
}

function PriceLadder({ plan }: { plan: TradePlan }) {
  const levels: { key: string; label: string; price: number; note: string; tone: Tone }[] = [
    {
      key: "sl",
      label: "SL",
      price: plan.sl,
      note: `−1.0R · hard stop · ${fmtUsd(plan.stopDistance * 100, 0)} per lot`,
      tone: "sl",
    },
    { key: "entry", label: "Entry", price: plan.entry, note: `${plan.direction === "long" ? "buy" : "sell"} fill`, tone: "entry" },
    {
      key: "be",
      label: "BE + cost",
      price: plan.bePrice,
      note: "+$0.13 · after +0.8R or TP1",
      tone: "be",
    },
    {
      key: "tp1",
      label: "TP1",
      price: plan.tp1,
      note: `+${plan.module.tp1R.toFixed(1)}R · close ${Math.round(plan.module.tp1Close * 100)}%`,
      tone: "tp",
    },
  ];
  if (plan.module.hedgeAllowed) {
    levels.push({ key: "lock", label: "Lock", price: plan.lockPrice, note: "−0.8R · hedge trigger", tone: "lock" });
  }
  if (plan.tp2 !== null) {
    levels.push({
      key: "tp2",
      label: "TP2",
      price: plan.tp2,
      note: `+${plan.module.tp2R.toFixed(1)}R · runner`,
      tone: "tp",
    });
  }
  levels.sort((a, b) => b.price - a.price);

  return (
    <div className="rounded-md border border-border bg-background/50 p-3">
      <div className="flex items-center justify-between gap-2">
        <MicroLabel>Price ladder</MicroLabel>
        <span className="font-mono text-[10px] text-muted-foreground">1R = {fmtUsd(plan.stopDistance)}</span>
      </div>
      <ol className="relative mt-2 before:absolute before:bottom-2 before:left-[5px] before:top-2 before:w-px before:bg-border">
        {levels.map((level) => (
          <li key={level.key} className="relative flex items-center gap-3 py-1.5">
            <span
              className={cn("z-10 h-2.5 w-2.5 shrink-0 rounded-full ring-4 ring-background", TONE_DOT[level.tone])}
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <span className={cn("font-mono text-xs font-semibold", TONE_TEXT[level.tone])}>{level.label}</span>
                <span className="font-mono text-sm font-semibold tabular-nums text-foreground">
                  {fmtPrice(level.price)}
                </span>
              </div>
              <div className="font-mono text-[10px] text-muted-foreground">{level.note}</div>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

const TradePlanner = ({ fields, onChange, plan }: TradePlannerProps) => {
  const mod = MODULES[fields.moduleId];

  return (
    <Panel className="panel-gradient p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-foreground">Trade planner</h3>
          <p className="mt-0.5 text-pretty text-[11px] text-muted-foreground">
            Auto TP/SL, lot size and net expectancy straight from the rules.
          </p>
        </div>
        <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
          XAUUSD · M1 · Exness Zero
        </span>
      </div>

      <div className="mt-4 space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <span id="planner-module-label" className="block font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              Module
            </span>
            <div role="group" aria-labelledby="planner-module-label" className="mt-1 grid grid-cols-3 gap-1">
              {MODULE_IDS.map((id) => {
                const spec = MODULES[id];
                const active = fields.moduleId === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onChange({ moduleId: id })}
                    className={cn(
                      "rounded-md border px-2 py-1.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      active ? "border-primary/50 bg-primary/10" : "border-border bg-background/40 hover:bg-secondary/60",
                    )}
                  >
                    <span className="block font-mono text-xs font-semibold text-foreground">
                      {id} · {spec.code}
                    </span>
                    <span className="block font-mono text-[10px] text-muted-foreground">{spec.riskPct}% risk</span>
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <span id="planner-direction-label" className="block font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              Direction
            </span>
            <div role="group" aria-labelledby="planner-direction-label" className="mt-1 grid grid-cols-2 gap-1">
              {(["long", "short"] as Direction[]).map((dir) => {
                const active = fields.direction === dir;
                return (
                  <button
                    key={dir}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onChange({ direction: dir })}
                    className={cn(
                      "rounded-md border px-2 py-1.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      active
                        ? dir === "long"
                          ? "border-primary/50 bg-primary/10"
                          : "border-loss/50 bg-loss/10"
                        : "border-border bg-background/40 hover:bg-secondary/60",
                    )}
                  >
                    <span className="block font-mono text-xs font-semibold text-foreground">
                      {dir === "long" ? "Buy" : "Sell"}
                    </span>
                    <span className="block font-mono text-[10px] text-muted-foreground">
                      {dir === "long" ? "long — mirror rules" : "short — mirror rules"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <NumberField
            id="planner-equity"
            label="Equity ($)"
            value={fields.equity}
            onChange={(v) => onChange({ equity: v })}
            step="50"
          />
          <NumberField
            id="planner-atr"
            label="M1 ATR14 ($)"
            value={fields.atr}
            onChange={(v) => onChange({ atr: v })}
            step="0.05"
          />
          <NumberField
            id="planner-entry"
            label="Fill price ($)"
            value={fields.entry}
            onChange={(v) => onChange({ entry: v })}
            step="0.01"
          />
          <NumberField
            id="planner-spread"
            label="Spread ($)"
            value={fields.spread}
            onChange={(v) => onChange({ spread: v })}
            step="0.01"
          />
        </div>
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        <div className="space-y-3">
          <div className="rounded-md border border-border bg-background/50 p-3">
            <div className="flex items-end justify-between gap-3">
              <div>
                <MicroLabel>Suggested lot</MicroLabel>
                <div className="font-mono text-4xl font-semibold leading-none tabular-nums text-foreground">
                  {plan.lots.toFixed(2)}
                </div>
              </div>
              <div className="text-right">
                <MicroLabel>Risk at stop</MicroLabel>
                <div className="font-mono text-sm font-semibold tabular-nums text-loss">
                  {fmtUsd(plan.riskAmount)}{" "}
                  <span className="font-normal text-muted-foreground">· {plan.riskActualPct.toFixed(2)}%</span>
                </div>
                <div className="font-mono text-[10px] text-muted-foreground">
                  {plan.lots.toFixed(2)} × {fmtUsd(plan.lossPerLot)} per lot
                </div>
              </div>
            </div>

            <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <div className="rounded border border-border/70 px-2 py-1.5">
                <dt className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">Stop D</dt>
                <dd className="font-mono text-[11px] tabular-nums text-foreground">
                  {fmtUsd(plan.stopDistance)}{" "}
                  <span className="text-muted-foreground">· {mod.slAtr}× ATR</span>
                </dd>
              </div>
              <div className="rounded border border-border/70 px-2 py-1.5">
                <dt className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">ATR used</dt>
                <dd className="font-mono text-[11px] tabular-nums text-foreground">
                  {fmtUsd(plan.atrUsed)}{" "}
                  <span className="text-muted-foreground">· floor {fmtUsd(Math.max(3 * plan.spread, 0.25))}</span>
                </dd>
              </div>
              <div className="rounded border border-border/70 px-2 py-1.5">
                <dt className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">TP1</dt>
                <dd className="font-mono text-[11px] tabular-nums text-primary">
                  {fmtPrice(plan.tp1)}{" "}
                  <span className="text-muted-foreground">· +{fmtUsd(plan.stopDistance * plan.module.tp1R)}</span>
                </dd>
              </div>
              <div className="rounded border border-border/70 px-2 py-1.5">
                <dt className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">TP2</dt>
                <dd className="font-mono text-[11px] tabular-nums text-primary">
                  {plan.tp2 !== null ? fmtPrice(plan.tp2) : "—"}{" "}
                  <span className="text-muted-foreground">
                    {plan.tp2 !== null ? `· +${fmtUsd(plan.stopDistance * plan.module.tp2R)}` : "single target"}
                  </span>
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-md border border-border bg-background/50 p-3">
            <MicroLabel>Net after costs</MicroLabel>
            <dl className="mt-1.5 space-y-1.5 text-xs">
              <div className="flex items-baseline justify-between gap-2">
                <dt className="text-muted-foreground">Round-turn commission</dt>
                <dd className="font-mono tabular-nums text-foreground">
                  {fmtUsd(plan.commission)}{" "}
                  <span className="text-muted-foreground">· {plan.commissionR.toFixed(2)}R</span>
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <dt className="text-muted-foreground">
                  {plan.tp2 !== null ? "TP1 + TP2 filled" : "Target filled"}
                </dt>
                <dd
                  className={cn(
                    "font-mono font-semibold tabular-nums",
                    plan.netIfTargets >= 0 ? "text-primary" : "text-loss",
                  )}
                >
                  {fmtSignedUsd(plan.netIfTargets)}{" "}
                  <span className="font-normal text-muted-foreground">· {fmtR(plan.netIfTargetsR)}</span>
                </dd>
              </div>
              {plan.tp2 !== null ? (
                <div className="flex items-baseline justify-between gap-2">
                  <dt className="text-muted-foreground">TP1, then break-even</dt>
                  <dd className="font-mono font-semibold tabular-nums text-primary">
                    {fmtSignedUsd(plan.netIfTp1ThenBe)}{" "}
                    <span className="font-normal text-muted-foreground">· {fmtR(plan.netIfTp1ThenBeR)}</span>
                  </dd>
                </div>
              ) : null}
              <div className="flex items-baseline justify-between gap-2 border-t border-border/70 pt-1.5">
                <dt className="text-muted-foreground">Full stop-out</dt>
                <dd className="font-mono font-semibold tabular-nums text-loss">
                  {fmtSignedUsd(-plan.riskAmount)} <span className="font-normal text-muted-foreground">· −1.00R</span>
                </dd>
              </div>
            </dl>
          </div>
        </div>

        <PriceLadder plan={plan} />
      </div>

      {plan.warnings.length > 0 ? (
        <ul className="mt-3 space-y-1.5" role="status">
          {plan.warnings.map((warning) => (
            <li
              key={warning}
              className="flex gap-2 rounded-md border border-accent/30 bg-accent/10 px-3 py-2 text-xs leading-relaxed text-accent"
            >
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="text-pretty">{warning}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </Panel>
  );
};

export default TradePlanner;
