import { EXNESS_FACTS } from "@/lib/scalper/playbook";
import { MicroLabel, Panel } from "./primitives";

const ZERO_SPREAD_NOTES = [
  "Zero spread is a pricing model, not free trading: $11 per lot round turn replaces the spread. Size in R after commission and let the automatic break-even sit at fill + $0.13.",
  "The raw spread is not reliably 0.0 on gold — it is tight in liquid hours and blows out around the 21:58–23:00 UTC break, at the Sunday reopen and around US releases. That is why the EA checks spread before every signal and every hedge.",
  "Market execution means no requotes, but it does mean slippage. Keep stop orders for breakouts, cap deviation at about 20 points, and never chase a fill that moved more than 0.15 × ATR.",
  "Hedging works on MT5 Zero and a fully hedged gold position carries no extra margin — the unhedged net lots still do. Margin is not the risk in hedge mode; the second commission and the hedge leg's spread are.",
  "The Exness server clock is UTC+0 all year, so the chart time is the session table on this page. XAUUSD trades Monday to Friday with a daily break 21:58–23:00 UTC — be flat before it and flat over the weekend.",
  "Run the EA on a VPS close to the broker: on a one-minute horizon, a slow round trip is the difference between the box high and thirty cents past it.",
];

const ExnessNotes = () => (
  <div className="space-y-3">
    <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
      {EXNESS_FACTS.map((fact) => (
        <div key={fact.label} className="rounded-lg border border-border bg-card p-3">
          <MicroLabel>{fact.label}</MicroLabel>
          <div className="mt-1 font-mono text-base font-semibold tabular-nums text-foreground">{fact.value}</div>
          <p className="mt-1 text-pretty text-[11px] leading-relaxed text-muted-foreground">{fact.note}</p>
        </div>
      ))}
    </div>
    <Panel className="p-4">
      <MicroLabel className="text-accent">Trading a zero-spread gold account</MicroLabel>
      <ul className="mt-2 grid gap-1.5 lg:grid-cols-2 lg:gap-x-6">
        {ZERO_SPREAD_NOTES.map((note) => (
          <li key={note} className="flex gap-2 text-xs leading-relaxed text-foreground/90">
            <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-accent" aria-hidden="true" />
            <span className="text-pretty">{note}</span>
          </li>
        ))}
      </ul>
    </Panel>
  </div>
);

export default ExnessNotes;
