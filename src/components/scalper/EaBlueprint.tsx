import { CHECKLIST, EA_STATES } from "@/lib/scalper/playbook";
import { MicroLabel, Panel } from "./primitives";

const PSEUDOCODE = [
  "on_signal(module, dir, fill):",
  "    atr   = max(ATR14(M1), 3*spread, 0.25)",
  "    D     = clamp(k*atr, spread + 0.21 + stops_level, k_max*atr)",
  "    SL    = round2(fill - dir*D)",
  "    TP1   = round2(fill + dir*tp1_r*D)       // close tp1_close here",
  "    TP2   = round2(fill + dir*tp2_r*D)       // runner",
  "    risk$ = equity * risk_pct / 100",
  "    lots  = floor_0.01( risk$ / (D*100 + 11) )   // $11/lot round turn",
  "    if lots < 0.01 or spread > gate or atr_out_of_regime(): return",
  "    OrderSend(module_magic, dir, lots, SL, TP1, TP2)",
  "",
  "on_tick():",
  "    if profit >= +0.8R or TP1 filled: SL = fill + dir*0.13",
  "    on_new_M1_bar: trail runner SL 0.8*ATR behind the extreme",
  "    if minutes_open > time_stop and R < 0.5: close",
  "    if armed and R <= -0.8 and M1_close beyond lock_line",
  "       and EMA9 crossed against the trade:",
  "           OrderSend(module_magic + 100, -dir, q*lots,",
  "                     hedge_SL = fill - dir*0.05*D,",
  "                     hedge_TP = fill - dir*1.80*D)",
  "    if primary closed by SL while hedge is open:",
  "           move hedge SL to hedge entry + costs",
  "    if session_end or daily_loss_hit: close all, cancel all",
].join("\n");

const ROLLOUT = [
  {
    step: "01",
    title: "Backtest",
    body: "MT5 Strategy Tester, XAUUSD M1, every tick based on real ticks, two to three years. Set commission to $11 per lot round turn and a realistic spread, not zero. Run hedge off and hedge on as two separate passes.",
  },
  {
    step: "02",
    title: "Demo forward",
    body: "Two weeks on a Zero demo account with the exact lot floor and the news filter on. Log every skipped signal with its reason; a silent skip is a bug.",
  },
  {
    step: "03",
    title: "Live micro",
    body: "Start at 0.01 lots with hedge off, then enable the lock after 50 live trades match the demo's slippage and fill profile.",
  },
];

const GATES = [
  { rule: "Go-live gate", value: "200 trades", note: "Net expectancy above +0.05R after commissions, max drawdown at or under 6%, hedge-on pass not worse than hedge-off on the tail." },
  { rule: "Kill criteria", value: "100 trades", note: "Expectancy below +0.05R net, or cost above 35% of gross profit — raise the stop floor or stop trading the module." },
];

const EaBlueprint = () => (
  <div className="space-y-3">
    <div className="grid gap-3 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
      <Panel className="overflow-hidden">
        <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
          <h3 className="text-sm font-semibold text-foreground">BrainPayXauM1.mq5 — engine core</h3>
          <span className="font-mono text-[10px] text-muted-foreground">MQL5 · OnTick · CTrade</span>
        </div>
        <pre className="overflow-x-auto p-4 font-mono text-[11px] leading-relaxed text-foreground/90">
          <code>{PSEUDOCODE}</code>
        </pre>
      </Panel>

      <Panel className="p-4">
        <h3 className="text-sm font-semibold text-foreground">Position state machine</h3>
        <ul className="mt-3 space-y-2.5">
          {EA_STATES.map((row) => (
            <li key={row.state} className="rounded-md border border-border/70 bg-background/40 p-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-mono text-[11px] font-semibold tracking-wider text-accent">{row.state}</span>
                <span className="font-mono text-[10px] leading-relaxed text-muted-foreground">{row.exitsTo}</span>
              </div>
              <p className="mt-1 text-pretty text-xs leading-relaxed text-foreground/90">{row.holds}</p>
            </li>
          ))}
        </ul>
        <div className="mt-4 space-y-1.5 font-mono text-[10px] leading-relaxed text-muted-foreground">
          <p>MAGIC · A 260701 · B 260702 · C 260703 · hedge +100</p>
          <p>STATE · GlobalVariableSet(&quot;bp:&quot; + ticket) survives a restart</p>
          <p>EVENTS · OnTradeTransaction updates the daily counters on every fill</p>
          <p>INIT · read SYMBOL_TRADE_CONTRACT_SIZE, STOPS_LEVEL, FREEZE_LEVEL, filling mode</p>
        </div>
      </Panel>
    </div>

    <div className="grid gap-3 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <Panel className="p-4">
        <h3 className="text-sm font-semibold text-foreground">Rollout</h3>
        <ol className="mt-3 grid gap-3 sm:grid-cols-3">
          {ROLLOUT.map((item) => (
            <li key={item.step}>
              <div className="flex items-center gap-2">
                <span className="font-mono text-[10px] text-accent">{item.step}</span>
                <h4 className="text-xs font-semibold text-foreground">{item.title}</h4>
              </div>
              <p className="mt-1 text-pretty text-[11px] leading-relaxed text-muted-foreground">{item.body}</p>
            </li>
          ))}
        </ol>
        <dl className="mt-4 divide-y divide-border/70 border-t border-border/70">
          {GATES.map((gate) => (
            <div key={gate.rule} className="grid gap-0.5 py-2 sm:grid-cols-[6.5rem_5.5rem_minmax(0,1fr)] sm:items-baseline sm:gap-3">
              <dt className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">{gate.rule}</dt>
              <dd className="font-mono text-xs font-semibold tabular-nums text-foreground">{gate.value}</dd>
              <dd className="text-pretty text-[11px] leading-relaxed text-muted-foreground">{gate.note}</dd>
            </div>
          ))}
        </dl>
      </Panel>

      <Panel className="p-4">
        <MicroLabel className="text-accent">Pre-flight checklist</MicroLabel>
        <ul className="mt-2 space-y-1.5">
          {CHECKLIST.map((item) => (
            <li key={item} className="flex gap-2 text-xs leading-relaxed text-foreground/90">
              <span
                className="mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-sm border border-border font-mono text-[9px] text-muted-foreground"
                aria-hidden="true"
              >
                ✓
              </span>
              <span className="text-pretty">{item}</span>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  </div>
);

export default EaBlueprint;
