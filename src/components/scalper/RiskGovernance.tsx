import { RISK_RULES } from "@/lib/scalper/playbook";
import { MicroLabel, Panel } from "./primitives";

const DAY_ENDS_WHEN = [
  "Daily loss reaches −3% of equity (realised plus floating): close everything, disable entries until 00:00 UTC.",
  "Three losses in a row, or six primaries already traded.",
  "Two hedge legs have been used — no third lock today.",
  "Spread stays above $0.35 for 60 seconds inside an active window.",
  "A high-impact release lands without a 10-minute buffer on either side.",
  "The EA misses a stop or a close: kill it and audit. A stop that did not execute is a bug, not a market event.",
];

const RiskGovernance = () => (
  <div className="grid gap-3 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
    <Panel>
      <div className="border-b border-border px-4 py-3">
        <h3 className="text-sm font-semibold text-foreground">Risk budget & circuit breakers</h3>
      </div>
      <ul className="divide-y divide-border/70">
        {RISK_RULES.map((rule) => (
          <li
            key={rule.rule}
            className="grid gap-0.5 px-4 py-2.5 sm:grid-cols-[8.5rem_6.5rem_minmax(0,1fr)] sm:items-baseline sm:gap-3"
          >
            <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">{rule.rule}</span>
            <span className="font-mono text-xs font-semibold tabular-nums text-foreground">{rule.value}</span>
            <span className="text-pretty text-[11px] leading-relaxed text-muted-foreground">{rule.note}</span>
          </li>
        ))}
      </ul>
    </Panel>
    <Panel className="p-4">
      <MicroLabel className="text-loss">The day ends when</MicroLabel>
      <ul className="mt-2 space-y-1.5">
        {DAY_ENDS_WHEN.map((item) => (
          <li key={item} className="flex gap-2 text-xs leading-relaxed text-foreground/90">
            <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-loss" aria-hidden="true" />
            <span className="text-pretty">{item}</span>
          </li>
        ))}
      </ul>
    </Panel>
  </div>
);

export default RiskGovernance;
