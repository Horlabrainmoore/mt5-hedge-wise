import { TP_SL_STATES } from "@/lib/scalper/playbook";
import { MicroLabel, Panel } from "./primitives";

const FORMULAS: { term: string; rule: string }[] = [
  { term: "ATR floor", rule: "max( ATR14(M1), 3 × spread, $0.25 )" },
  { term: "Stop D", rule: "clamp( k × ATR floor, spread + $0.21 + stops level, k_max × ATR floor )" },
  { term: "SL", rule: "fill ∓ D  →  rounded to 2 decimals" },
  { term: "TP1 · TP2", rule: "fill ± 1.0R · then 1.8R (A) / 2.0R (B) / single 0.8R target (C)" },
  { term: "Lots", rule: "floor₀.₀₁( risk$ ÷ (D × 100 + $11) ) — commission sits inside the risk" },
  { term: "Break-even", rule: "fill ± $0.13  =  $0.11 commission + $0.02 buffer" },
];

const TpSlEngine = () => (
  <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
    <Panel className="p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-foreground">Level calculator</h3>
        <span className="font-mono text-[10px] text-muted-foreground">k = 1.2 (A, C) · 1.0 (B)</span>
      </div>
      <dl className="mt-3 divide-y divide-border/70">
        {FORMULAS.map((f) => (
          <div key={f.term} className="grid gap-0.5 py-2 sm:grid-cols-[5.5rem_minmax(0,1fr)] sm:gap-3">
            <dt className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">{f.term}</dt>
            <dd className="break-words font-mono text-[11px] leading-relaxed text-foreground/90">{f.rule}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 font-mono text-[10px] leading-relaxed text-muted-foreground">
        k_max = 2.0 (A) · 1.5 (B) · 1.8 (C). Stops level is read from SYMBOL_TRADE_STOPS_LEVEL and re-checked before every
        modify.
      </p>

      <div className="mt-4 rounded-md border border-info/30 bg-info/10 p-3">
        <MicroLabel className="text-info">Break-even is not the fill</MicroLabel>
        <p className="mt-1 text-pretty text-xs leading-relaxed text-foreground/90">
          Spread is already inside the fill: a long fills at ask and its stop triggers on bid, so D is the true loss.
          The only cost left is the $11 per lot round turn — which is why the stop moves to fill + $0.13, never to the
          fill. On a 1-minute stop that $0.13 is roughly 0.10–0.15R of real money.
        </p>
      </div>
    </Panel>

    <Panel className="p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-foreground">Live management</h3>
        <span className="font-mono text-[10px] text-muted-foreground">every tick · signals on new M1 bar</span>
      </div>
      <ul className="mt-3 divide-y divide-border/70">
        {TP_SL_STATES.map((row) => (
          <li key={row.trigger} className="grid gap-0.5 py-2 sm:grid-cols-[10.5rem_minmax(0,1fr)] sm:gap-3">
            <span className="font-mono text-[11px] font-medium text-accent">{row.trigger}</span>
            <span className="text-pretty text-xs leading-relaxed text-foreground/90">{row.action}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-pretty text-xs leading-relaxed text-muted-foreground">
        The same engine runs in the EA and in the planner below: change ATR, spread, module or equity and watch every
        level move with the rules instead of with discretion.
      </p>
    </Panel>
  </div>
);

export default TpSlEngine;
